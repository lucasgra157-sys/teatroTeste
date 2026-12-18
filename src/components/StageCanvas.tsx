import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { PUPPET_BY_ID } from '../data/catalog';
import { PropHitTarget, renderProp2D } from '../engine/propRenderer';
import {
  poseForAct,
  PuppetHitTargets,
  renderPuppet2D,
  solveIK2D,
  stepLimbSpring,
} from '../engine/puppetRenderer';
import {
  ConfettiPiece,
  createConfettiBurst,
  renderBackdropLayers,
  renderStageForeground,
  stepAndDrawConfetti,
} from '../engine/sceneRenderer';
import { LimbState, StageProp, StagePuppet, StudioSettings } from '../types/studio';

export const STAGE_W = 1280;
export const STAGE_H = 720;

export interface StageCanvasHandle {
  triggerConfetti: (cx?: number, cy?: number, count?: number) => void;
  capturePhoto: () => void;
  startRecording: (withCurtains: boolean) => boolean;
  stopRecording: () => void;
}

interface StageCanvasProps {
  puppets: StagePuppet[];
  propsList: StageProp[];
  settings: StudioSettings;
  selectedUid: string | null;
  selectedKind: 'puppet' | 'prop' | null;
  onSelect: (uid: string, kind: 'puppet' | 'prop') => void;
  onMutateBackdropCurtain?: (open: number) => void;
  onRecordingStateChange?: (recording: boolean, elapsedSec: number, url?: string, filename?: string) => void;
}

type ActiveDrag =
  | { kind: 'puppetBody'; uid: string; offsetX: number; offsetY: number; startX: number; startY: number; moved: boolean }
  | { kind: 'puppetLimb'; uid: string; part: 'armL' | 'armR' | 'legL' | 'legR'; shoulderX: number; shoulderY: number; moved: boolean }
  | { kind: 'prop'; uid: string; offsetX: number; offsetY: number; startX: number; startY: number; moved: boolean };

export const StageCanvas = forwardRef<StageCanvasHandle, StageCanvasProps>(function StageCanvas(
  {
    puppets,
    propsList,
    settings,
    selectedUid,
    selectedKind,
    onSelect,
    onMutateBackdropCurtain,
    onRecordingStateChange,
  },
  ref
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const puppetsRef = useRef(puppets);
  const propsRef = useRef(propsList);
  const settingsRef = useRef(settings);
  const selectedRef = useRef({ uid: selectedUid, kind: selectedKind });

  puppetsRef.current = puppets;
  propsRef.current = propsList;
  settingsRef.current = settings;
  selectedRef.current = { uid: selectedUid, kind: selectedKind };

  const confettiRef = useRef<ConfettiPiece[]>([]);
  const puppetHitsRef = useRef<PuppetHitTargets[]>([]);
  const propHitsRef = useRef<PropHitTarget[]>([]);
  const dragRef = useRef<ActiveDrag | null>(null);
  const pointerNormXRef = useRef(0);
  const animTimeRef = useRef(0);
  const realTimeRef = useRef(0);
  const curtainSmoothRef = useRef(settings.curtainOpen);

  // Recording state
  const recRef = useRef<{
    active: boolean;
    mr: MediaRecorder | null;
    chunks: Blob[];
    startTime: number;
    withCurtains: boolean;
    closing: boolean;
    closeStart: number;
    filename: string;
    mime: string;
  }>({
    active: false,
    mr: null,
    chunks: [],
    startTime: 0,
    withCurtains: true,
    closing: false,
    closeStart: 0,
    filename: 'historia-papelino.webm',
    mime: 'video/webm',
  });

  useImperativeHandle(ref, () => ({
    triggerConfetti(cx = STAGE_W * 0.5, cy = STAGE_H * 0.25, count = 65) {
      confettiRef.current.push(...createConfettiBurst(count, cx, cy, STAGE_W * 0.6));
    },
    capturePhoto() {
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `cena-papelino-${Date.now()}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
      }, 'image/png');
    },
    startRecording(withCurtains: boolean) {
      const canvas = canvasRef.current;
      if (!canvas || recRef.current.active) return false;
      if (typeof MediaRecorder === 'undefined' || !canvas.captureStream) return false;

      const stream = canvas.captureStream(30);
      const audioStream = soundEngine.getRecordingAudioStream();
      if (audioStream) {
        audioStream.getAudioTracks().forEach((tr) => stream.addTrack(tr));
      }

      const candidates = [
        'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
        'video/mp4',
        'video/webm;codecs=vp9,opus',
        'video/webm;codecs=vp8,opus',
        'video/webm',
      ];
      let mime = '';
      for (const c of candidates) {
        if (MediaRecorder.isTypeSupported(c)) {
          mime = c;
          break;
        }
      }
      const isMp4 = mime.includes('mp4');
      const filename = `historia-papelino-${Date.now()}.${isMp4 ? 'mp4' : 'webm'}`;

      let mr: MediaRecorder;
      try {
        mr = new MediaRecorder(stream, {
          mimeType: mime || undefined,
          videoBitsPerSecond: 6_000_000,
          audioBitsPerSecond: 128_000,
        });
      } catch {
        mr = new MediaRecorder(stream);
      }

      recRef.current = {
        active: true,
        mr,
        chunks: [],
        startTime: performance.now(),
        withCurtains,
        closing: false,
        closeStart: 0,
        filename,
        mime: mime || 'video/webm',
      };

      if (withCurtains && onMutateBackdropCurtain) {
        curtainSmoothRef.current = 0;
        onMutateBackdropCurtain(0);
        setTimeout(() => {
          if (recRef.current.active && !recRef.current.closing && onMutateBackdropCurtain) {
            onMutateBackdropCurtain(1);
            soundEngine.whoosh(true);
          }
        }, 350);
      }

      mr.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) recRef.current.chunks.push(ev.data);
      };

      mr.onstop = () => {
        const blob = new Blob(recRef.current.chunks, { type: recRef.current.mime });
        const url = URL.createObjectURL(blob);
        const elapsed = (performance.now() - recRef.current.startTime) / 1000;
        recRef.current.active = false;
        recRef.current.closing = false;
        recRef.current.mr = null;
        onRecordingStateChange?.(false, elapsed, url, recRef.current.filename);
      };

      mr.start(250);
      onRecordingStateChange?.(true, 0);
      return true;
    },
    stopRecording() {
      const r = recRef.current;
      if (!r.active || !r.mr) return;
      if (r.withCurtains && !r.closing) {
        r.closing = true;
        r.closeStart = performance.now();
        onMutateBackdropCurtain?.(0);
        soundEngine.whoosh(false);
        soundEngine.applause();
        confettiRef.current.push(...createConfettiBurst(60, STAGE_W * 0.5, STAGE_H * 0.2, STAGE_W * 0.6));
        setTimeout(() => {
          if (r.mr && r.mr.state !== 'inactive') r.mr.stop();
        }, 1250);
      } else {
        if (r.mr.state !== 'inactive') r.mr.stop();
      }
    },
  }));

  // Animation & Physics Loop
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let recUiTick = 0;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const rawDt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      realTimeRef.current += rawDt;

      const curSettings = settingsRef.current;
      const sdt = curSettings.playing ? rawDt * curSettings.speed : 0;
      animTimeRef.current += sdt;

      // Smooth curtain interpolation
      curtainSmoothRef.current +=
        (curSettings.curtainOpen - curtainSmoothRef.current) * Math.min(1, rawDt * 4.5);

      // Step Prop Rope Physics
      for (const prop of propsRef.current) {
        const targetDrop = prop.ropeDown ? 0 : -1.08;
        const k = prop.ropeDown ? 42 : 55;
        const damp = prop.ropeDown ? 8.2 : 11;
        prop.dropVy += (k * (targetDrop - prop.dropY) - damp * prop.dropVy) * rawDt;
        prop.dropY += prop.dropVy * rawDt;

        prop.tugV += (-48 * prop.tug - 7.5 * prop.tugV) * rawDt;
        prop.tug += prop.tugV * rawDt;
      }

      // Step Puppet Rope + Joint Physics
      for (const p of puppetsRef.current) {
        const targetDrop = p.ropeDown ? 0 : -1.12;
        const k = p.ropeDown ? 40 : 54;
        const damp = p.ropeDown ? 8.0 : 11;
        p.dropVy += (k * (targetDrop - p.dropY) - damp * p.dropVy) * rawDt;
        p.dropY += p.dropVy * rawDt;

        p.tugV += (-46 * p.tug - 7.2 * p.tugV) * rawDt;
        p.tug += p.tugV * rawDt;

        const t = animTimeRef.current + p.phase;
        const pose = poseForAct(p.act, t);

        if (p.landCooldown > 0) p.landCooldown -= rawDt;
        if (pose.land && p.landCooldown <= 0 && curSettings.playing && p.ropeDown) {
          p.landCooldown = 1.2;
          soundEngine.thump();
          if (curSettings.confettiEnabled) {
            confettiRef.current.push(...createConfettiBurst(10, p.x * STAGE_W, p.y * STAGE_H + 50, 90));
          }
        }
        if (p.bowCooldown > 0) p.bowCooldown -= rawDt;
        if (pose.bow && p.bowCooldown <= 0 && curSettings.playing && p.ropeDown) {
          p.bowCooldown = 8;
          soundEngine.applause();
        }

        const limbs: LimbState[] = [p.arms[0], p.arms[1], p.legs[0], p.legs[1]];
        const targets: Array<[number, number]> = [pose.aL, pose.aR, pose.lL, pose.lR];
        const amps = [curSettings.armsAmp, curSettings.armsAmp, curSettings.legsAmp, curSettings.legsAmp];
        const sides: Array<-1 | 1> = [-1, 1, -1, 1];
        const L1s = [36, 36, 41, 41];
        const L2s = [34, 34, 39, 39];

        for (let i = 0; i < 4; i++) {
          const lb = limbs[i];
          let t1: number;
          let t2: number;
          let held = false;
          if (lb.ik) {
            const solved = solveIK2D(lb.ik.x, lb.ik.y, L1s[i], L2s[i], sides[i]);
            t1 = solved[0];
            t2 = solved[1];
            held = true;
          } else if (curSettings.keepPose && lb.hold) {
            t1 = lb.hold[0];
            t2 = lb.hold[1];
            held = true;
          } else {
            // Note: negative angle swings outward for right side (+1), positive for left (-1)
            t1 = -targets[i][0] * amps[i] * sides[i];
            t2 = targets[i][1] * amps[i] * sides[i];
          }
          const simH = Math.max(sdt, held ? rawDt : 0);
          if (simH > 0) {
            stepLimbSpring(lb, t1, t2, Math.min(simH, 0.03), held);
          } else {
            lb.v1 *= 0.88;
            lb.v2 *= 0.88;
          }
        }
      }

      // Render 2D Paper-Cutout Scene
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const effectiveSettings: StudioSettings = {
        ...curSettings,
        curtainOpen: curtainSmoothRef.current,
      };

      ctx.save();
      ctx.clearRect(0, 0, STAGE_W, STAGE_H);

      // 1. Layered 2D Paper-Cutout Backdrop & Hills
      renderBackdropLayers(
        ctx,
        STAGE_W,
        STAGE_H,
        curSettings.backdrop,
        realTimeRef.current,
        effectiveSettings,
        pointerNormXRef.current
      );

      // 2. Descending Story Props on Strings (behind or mixed by depth)
      const nextPropHits: PropHitTarget[] = [];
      for (const prop of propsRef.current) {
        if (prop.dropY <= -1.06 && !prop.ropeDown) continue;
        const hit = renderProp2D(
          ctx,
          prop,
          STAGE_W,
          STAGE_H,
          realTimeRef.current,
          effectiveSettings,
          selectedRef.current.kind === 'prop' && selectedRef.current.uid === prop.uid
        );
        nextPropHits.push(hit);
      }
      propHitsRef.current = nextPropHits;

      // 3. Isolated 2D Articulated Paper Puppets
      const nextPuppetHits: PuppetHitTargets[] = [];
      const sortedPuppets = [...puppetsRef.current].sort((a, b) => a.zOrder - b.zOrder);
      for (const puppet of sortedPuppets) {
        if (puppet.dropY <= -1.09 && !puppet.ropeDown) continue;
        const hit = renderPuppet2D(
          ctx,
          puppet,
          STAGE_W,
          STAGE_H,
          animTimeRef.current,
          effectiveSettings,
          selectedRef.current.kind === 'puppet' && selectedRef.current.uid === puppet.uid
        );
        nextPuppetHits.push(hit);
      }
      puppetHitsRef.current = nextPuppetHits;

      // 4. Paper Confetti
      if (confettiRef.current.length > 0) {
        stepAndDrawConfetti(ctx, confettiRef.current, rawDt, STAGE_H);
      }

      // 5. Foreground Paper-Cutout Curtains
      renderStageForeground(ctx, STAGE_W, STAGE_H, realTimeRef.current, effectiveSettings);

      ctx.restore();

      if (recRef.current.active) {
        recUiTick += rawDt;
        if (recUiTick > 0.25) {
          recUiTick = 0;
          onRecordingStateChange?.(true, (now - recRef.current.startTime) / 1000);
        }
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onRecordingStateChange]);

  const toStageCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * STAGE_W,
      y: ((clientY - rect.top) / rect.height) * STAGE_H,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    soundEngine.unlock();
    const { x, y } = toStageCoords(e.clientX, e.clientY);
    e.currentTarget.setPointerCapture(e.pointerId);

    // 1. Check puppet limbs first (highest precision!)
    for (let i = puppetHitsRef.current.length - 1; i >= 0; i--) {
      const ph = puppetHitsRef.current[i];
      for (const pt of ph.parts) {
        if (Math.hypot(x - pt.x, y - pt.y) <= pt.r) {
          onSelect(ph.uid, 'puppet');
          const p = puppetsRef.current.find((item) => item.uid === ph.uid);
          if (p) {
            const limb =
              pt.part === 'armL'
                ? p.arms[0]
                : pt.part === 'armR'
                  ? p.arms[1]
                  : pt.part === 'legL'
                    ? p.legs[0]
                    : p.legs[1];
            limb.hold = null;
          }
          soundEngine.jointClick(0.2);
          dragRef.current = {
            kind: 'puppetLimb',
            uid: ph.uid,
            part: pt.part,
            shoulderX: pt.shoulderX,
            shoulderY: pt.shoulderY,
            moved: false,
          };
          return;
        }
      }
    }

    // 2. Check puppet bodies
    for (let i = puppetHitsRef.current.length - 1; i >= 0; i--) {
      const ph = puppetHitsRef.current[i];
      if (Math.hypot(x - ph.bodyX, y - ph.bodyY) <= ph.bodyR) {
        const p = puppetsRef.current.find((item) => item.uid === ph.uid);
        if (!p) continue;
        onSelect(ph.uid, 'puppet');
        // Bring slightly to front
        const maxZ = Math.max(0, ...puppetsRef.current.map((q) => q.zOrder));
        p.zOrder = maxZ + 1;
        soundEngine.pluck(380, 0.22);
        dragRef.current = {
          kind: 'puppetBody',
          uid: ph.uid,
          offsetX: p.x * STAGE_W - x,
          offsetY: p.y * STAGE_H - y,
          startX: x,
          startY: y,
          moved: false,
        };
        return;
      }
    }

    // 3. Check descending props
    for (let i = propHitsRef.current.length - 1; i >= 0; i--) {
      const prh = propHitsRef.current[i];
      if (Math.hypot(x - prh.x, y - prh.y) <= prh.r) {
        const pr = propsRef.current.find((item) => item.uid === prh.uid);
        if (!pr) continue;
        onSelect(prh.uid, 'prop');
        soundEngine.pluck(520, 0.22);
        dragRef.current = {
          kind: 'prop',
          uid: prh.uid,
          offsetX: pr.x * STAGE_W - x,
          offsetY: pr.y * STAGE_H - y,
          startX: x,
          startY: y,
          moved: false,
        };
        return;
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = toStageCoords(e.clientX, e.clientY);
    pointerNormXRef.current = ((x / STAGE_W) - 0.5) * 1.4;

    const d = dragRef.current;
    if (!d) return;

    if (d.kind === 'puppetBody') {
      const p = puppetsRef.current.find((item) => item.uid === d.uid);
      if (!p) return;
      if (Math.hypot(x - d.startX, y - d.startY) > 6) d.moved = true;
      p.x = Math.min(0.92, Math.max(0.08, (x + d.offsetX) / STAGE_W));
      p.y = Math.min(0.84, Math.max(0.24, (y + d.offsetY) / STAGE_H));
    } else if (d.kind === 'prop') {
      const pr = propsRef.current.find((item) => item.uid === d.uid);
      if (!pr) return;
      if (Math.hypot(x - d.startX, y - d.startY) > 6) d.moved = true;
      pr.x = Math.min(0.94, Math.max(0.06, (x + d.offsetX) / STAGE_W));
      pr.y = Math.min(0.82, Math.max(0.12, (y + d.offsetY) / STAGE_H));
    } else if (d.kind === 'puppetLimb') {
      const p = puppetsRef.current.find((item) => item.uid === d.uid);
      if (!p) return;
      d.moved = true;
      const def = PUPPET_BY_ID[p.defId];
      const sc = p.scale * def.baseScale * (Math.min(STAGE_W / 1280, STAGE_H / 720) * 1.15);
      const dx = ((x - d.shoulderX) / sc) * p.flip;
      const dy = (y - d.shoulderY) / sc;
      const limb =
        d.part === 'armL'
          ? p.arms[0]
          : d.part === 'armR'
            ? p.arms[1]
            : d.part === 'legL'
              ? p.legs[0]
              : p.legs[1];
      limb.ik = { x: dx, y: dy };
    }
  };

  const handlePointerUp = () => {
    const d = dragRef.current;
    dragRef.current = null;
    if (!d) return;

    if (d.kind === 'puppetLimb') {
      const p = puppetsRef.current.find((item) => item.uid === d.uid);
      if (p) {
        const limb =
          d.part === 'armL'
            ? p.arms[0]
            : d.part === 'armR'
              ? p.arms[1]
              : d.part === 'legL'
                ? p.legs[0]
                : p.legs[1];
        if (settingsRef.current.keepPose) {
          limb.hold = [limb.a1, limb.a2];
        }
        limb.ik = null;
        soundEngine.jointClick(0.15);
      }
    } else if (d.kind === 'puppetBody' && !d.moved) {
      const p = puppetsRef.current.find((item) => item.uid === d.uid);
      if (p) {
        p.tugV += 4.2;
        p.arms.concat(p.legs).forEach((l) => {
          l.v1 += (Math.random() - 0.5) * 8;
          l.v2 += (Math.random() - 0.5) * 8;
        });
        soundEngine.pluck(460, 0.28);
      }
    } else if (d.kind === 'prop' && !d.moved) {
      const pr = propsRef.current.find((item) => item.uid === d.uid);
      if (pr) {
        pr.tugV += 4.6;
        soundEngine.pluck(580, 0.28);
        if (pr.defId === 'presente' && settingsRef.current.confettiEnabled) {
          confettiRef.current.push(
            ...createConfettiBurst(38, pr.x * STAGE_W, pr.y * STAGE_H - 20, 110)
          );
          soundEngine.applause();
        }
      }
    }
  };

  return (
    <canvas
      ref={canvasRef}
      width={STAGE_W}
      height={STAGE_H}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className="w-full h-full block touch-none cursor-grab active:cursor-grabbing rounded-xl"
      aria-label="Palco 2D de papel recortado com personagens articulados e objetos na corda"
    />
  );
});
