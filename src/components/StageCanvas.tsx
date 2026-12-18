import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { ariaVoice } from '../audio/ariaVoice';
import { soundEngine } from '../audio/soundEngine';
import { BACKDROP_BY_ID, PUPPET_BY_ID } from '../data/catalog';
import {
  drawBalloonArch,
  spawnBubbles,
  spawnConfettiBurst,
  spawnDustPuff,
  spawnFallingAmbient,
  spawnHearts,
  spawnNotes,
  spawnSparks,
  spawnZzz,
  StageParticle,
  stepAndDrawParticles,
} from '../engine/effectsEngine';
import { createSceneRuntime, evaluateSceneFrame, SceneRuntimeState } from '../engine/episodeEngine';
import { PropHitTarget, renderProp2D } from '../engine/propRenderer';
import {
  poseForAct,
  PuppetHitTargets,
  renderPuppet2D,
  solveIK2D,
  stepLimbSpring,
} from '../engine/puppetRenderer';
import {
  renderBackdropLayers,
  renderFrontOcclusionLayer,
  renderLightingOverlay,
  renderStageForeground,
} from '../engine/sceneRenderer';
import {
  BackdropId,
  EffectType,
  EpisodeScript,
  FloorId,
  LightingId,
  LimbState,
  SceneScript,
  StageProp,
  StagePuppet,
  StudioMode,
  StudioSettings,
} from '../types/studio';

export const STAGE_W = 1280;
export const STAGE_H = 720;

export interface StageCanvasHandle {
  triggerConfetti: (cx?: number, cy?: number, count?: number) => void;
  triggerEffect: (type: EffectType, normX?: number, normY?: number) => void;
  capturePhoto: () => void;
  startRecording: (withCurtains: boolean) => boolean;
  stopRecording: () => void;
  seekToScene: (idx: number) => void;
}

interface StageCanvasProps {
  mode: StudioMode;
  // Livre mode props
  puppets: StagePuppet[];
  propsList: StageProp[];
  settings: StudioSettings;
  selectedUid: string | null;
  selectedKind: 'puppet' | 'prop' | null;
  onSelect: (uid: string, kind: 'puppet' | 'prop') => void;
  onMutateBackdropCurtain?: (open: number) => void;
  onRecordingStateChange?: (recording: boolean, elapsedSec: number, url?: string, filename?: string) => void;
  // Episodio mode props
  episode?: EpisodeScript;
  episodeSceneIndex?: number;
  episodePlaying?: boolean;
  rehearsalMode?: boolean;
  onEpisodeProgress?: (sceneIndex: number, sceneElapsed: number, totalElapsed: number) => void;
  onEpisodeSceneChange?: (newSceneIndex: number) => void;
  onEpisodeFinished?: () => void;
}

type ActiveDrag =
  | { kind: 'puppetBody'; uid: string; offsetX: number; offsetY: number; startX: number; startY: number; moved: boolean }
  | { kind: 'puppetLimb'; uid: string; part: 'armL' | 'armR' | 'legL' | 'legR'; shoulderX: number; shoulderY: number; moved: boolean }
  | { kind: 'prop'; uid: string; offsetX: number; offsetY: number; startX: number; startY: number; moved: boolean };

function clamp(v: number, a: number, b: number) {
  return Math.min(b, Math.max(a, v));
}

export const StageCanvas = forwardRef<StageCanvasHandle, StageCanvasProps>(function StageCanvas(
  {
    mode,
    puppets,
    propsList,
    settings,
    selectedUid,
    selectedKind,
    onSelect,
    onMutateBackdropCurtain,
    onRecordingStateChange,
    episode,
    episodeSceneIndex = 0,
    episodePlaying = true,
    rehearsalMode = false,
    onEpisodeProgress,
    onEpisodeSceneChange,
    onEpisodeFinished,
  },
  ref
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modeRef = useRef(mode);
  const puppetsRef = useRef(puppets);
  const propsRef = useRef(propsList);
  const settingsRef = useRef(settings);
  const selectedRef = useRef({ uid: selectedUid, kind: selectedKind });
  const episodeRef = useRef(episode);
  const epPlayingRef = useRef(episodePlaying);
  const rehearsalRef = useRef(rehearsalMode);
  const epCallbacksRef = useRef({ onEpisodeProgress, onEpisodeSceneChange, onEpisodeFinished });

  modeRef.current = mode;
  puppetsRef.current = puppets;
  propsRef.current = propsList;
  settingsRef.current = settings;
  selectedRef.current = { uid: selectedUid, kind: selectedKind };
  episodeRef.current = episode;
  epPlayingRef.current = episodePlaying;
  rehearsalRef.current = rehearsalMode;
  epCallbacksRef.current = { onEpisodeProgress, onEpisodeSceneChange, onEpisodeFinished };

  const particlesRef = useRef<StageParticle[]>([]);
  const puppetHitsRef = useRef<PuppetHitTargets[]>([]);
  const propHitsRef = useRef<PropHitTarget[]>([]);
  const dragRef = useRef<ActiveDrag | null>(null);
  const pointerNormXRef = useRef(0);
  const animTimeRef = useRef(0);
  const realTimeRef = useRef(0);
  const curtainSmoothRef = useRef(settings.curtainOpen);
  const ambientTimerRef = useRef(0);
  const zzzTimerRef = useRef(0);
  const balloonArchTimerRef = useRef(0);

  // Episode runtime & transition state
  const epRunRef = useRef<{
    episodeId: string;
    sceneIndex: number;
    sceneElapsed: number;
    runtime: SceneRuntimeState | null;
    transitioning: 'none' | 'curtain_close' | 'curtain_open' | 'slide';
    transProgress: number;
    outgoingBackdrop: BackdropId;
    outgoingFloor: FloorId;
    pendingSceneIndex: number;
    seed: number;
    uiTick: number;
    finished: boolean;
  }>({
    episodeId: '',
    sceneIndex: 0,
    sceneElapsed: 0,
    runtime: null,
    transitioning: 'none',
    transProgress: 0,
    outgoingBackdrop: 'bosque',
    outgoingFloor: 'grama',
    pendingSceneIndex: 0,
    seed: 1,
    uiTick: 0,
    finished: false,
  });

  // Recording state
  const recRef = useRef<{
    active: boolean;
    mr: MediaRecorder | null;
    chunks: Blob[];
    startTime: number;
    withCurtains: boolean;
    closing: boolean;
    filename: string;
    mime: string;
  }>({
    active: false,
    mr: null,
    chunks: [],
    startTime: 0,
    withCurtains: true,
    closing: false,
    filename: 'historia-papelino.webm',
    mime: 'video/webm',
  });

  const fireEffectInternal = (type: EffectType, normX?: number, normY?: number) => {
    const cx = (normX ?? 0.5) * STAGE_W;
    const cy = (normY ?? 0.3) * STAGE_H;
    switch (type) {
      case 'confete':
        particlesRef.current.push(...spawnConfettiBurst(68, cx, cy, STAGE_W * 0.55));
        break;
      case 'aplausos':
        soundEngine.applause();
        break;
      case 'bolhas':
        particlesRef.current.push(...spawnBubbles(18, cx, cy + 120, STAGE_W * 0.5));
        break;
      case 'coracoes':
        particlesRef.current.push(...spawnHearts(14, cx, cy));
        break;
      case 'notas':
        particlesRef.current.push(...spawnNotes(12, cx, cy));
        break;
      case 'estrelinhas':
        particlesRef.current.push(...spawnSparks(22, cx, cy));
        break;
      case 'poeira':
        particlesRef.current.push(...spawnDustPuff(cx, cy + 80));
        break;
      case 'neve':
        particlesRef.current.push(...spawnFallingAmbient('snow', STAGE_W, 18));
        break;
      case 'folhas':
        particlesRef.current.push(...spawnFallingAmbient('leaf', STAGE_W, 14));
        break;
      case 'petalas':
        particlesRef.current.push(...spawnFallingAmbient('petal', STAGE_W, 16));
        break;
      case 'arcoBaloes':
        balloonArchTimerRef.current = realTimeRef.current + 12;
        break;
      case 'luzBaixa':
        break;
      case 'luzNormal':
        break;
      case 'cortinaFechar':
        curtainSmoothRef.current = 0;
        break;
      case 'cortinaAbrir':
        curtainSmoothRef.current = 1;
        break;
    }
    if (particlesRef.current.length > 220) {
      particlesRef.current.splice(0, particlesRef.current.length - 220);
    }
  };

  const loadEpisodeScene = (ep: EpisodeScript, idx: number, skipTransition = false) => {
    const clampedIdx = Math.max(0, Math.min(ep.scenes.length - 1, idx));
    const scene = ep.scenes[clampedIdx];
    const run = epRunRef.current;
    const prevScene = run.runtime ? ep.scenes[run.sceneIndex] : null;
    ariaVoice.cancel();

    const startNow = () => {
      run.episodeId = ep.id;
      run.sceneIndex = clampedIdx;
      run.sceneElapsed = 0;
      run.finished = false;
      run.seed += 1;
      run.runtime = createSceneRuntime(scene, run.seed);
      particlesRef.current = [];
      epCallbacksRef.current.onEpisodeSceneChange?.(clampedIdx);
    };

    if (skipTransition || !prevScene || scene.transition === 'cut' || !scene.transition) {
      run.transitioning = 'none';
      run.transProgress = 0;
      startNow();
      return;
    }

    if (scene.transition === 'slide') {
      run.outgoingBackdrop = prevScene.backdrop;
      run.outgoingFloor = prevScene.floor || BACKDROP_BY_ID[prevScene.backdrop]?.defaultFloor || 'grama';
      run.pendingSceneIndex = clampedIdx;
      run.transitioning = 'slide';
      run.transProgress = 0;
      soundEngine.whoosh(true);
      startNow();
      return;
    }

    // Curtain close -> swap -> open
    run.pendingSceneIndex = clampedIdx;
    run.transitioning = 'curtain_close';
    run.transProgress = 0;
    soundEngine.whoosh(false);
  };

  // Sync external episode changes
  useEffect(() => {
    if (mode === 'episodio' && episode && episode.scenes.length > 0) {
      if (epRunRef.current.episodeId !== episode.id) {
        loadEpisodeScene(episode, episodeSceneIndex, true);
      }
    } else if (mode === 'livre') {
      ariaVoice.cancel();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, episode?.id]);

  // Sync play/pause with Aria voice
  useEffect(() => {
    if (mode === 'episodio') {
      if (!episodePlaying) ariaVoice.pause();
      else if (!rehearsalMode && settings.ariaVoiceEnabled) ariaVoice.resume();
    }
  }, [episodePlaying, mode, rehearsalMode, settings.ariaVoiceEnabled]);

  useEffect(() => {
    ariaVoice.setEnabled(settings.ariaVoiceEnabled && !rehearsalMode && mode === 'episodio');
  }, [settings.ariaVoiceEnabled, rehearsalMode, mode]);

  useImperativeHandle(ref, () => ({
    triggerConfetti(cx = STAGE_W * 0.5, cy = STAGE_H * 0.25, count = 65) {
      particlesRef.current.push(...spawnConfettiBurst(count, cx, cy, STAGE_W * 0.6));
      if (particlesRef.current.length > 220) {
        particlesRef.current.splice(0, particlesRef.current.length - 220);
      }
    },
    triggerEffect(type: EffectType, normX?: number, normY?: number) {
      fireEffectInternal(type, normX, normY);
    },
    seekToScene(idx: number) {
      const ep = episodeRef.current;
      if (!ep || !ep.scenes.length) return;
      loadEpisodeScene(ep, idx, false);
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
          videoBitsPerSecond: settingsRef.current.recordingFhd ? 8_000_000 : 5_500_000,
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
        filename,
        mime: mime || 'video/webm',
      };

      if (withCurtains && onMutateBackdropCurtain && modeRef.current === 'livre') {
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
        if (modeRef.current === 'episodio' && epRunRef.current.runtime) {
          epRunRef.current.runtime.curtainOverride = 0;
        }
        onMutateBackdropCurtain?.(0);
        soundEngine.whoosh(false);
        setTimeout(() => {
          if (r.mr && r.mr.state !== 'inactive') r.mr.stop();
        }, 1250);
      } else {
        if (r.mr.state !== 'inactive') r.mr.stop();
      }
    },
  }));

  // Helper to step limbs & springs for a list of puppets
  const stepPuppetPhysics = (list: StagePuppet[], rawDt: number, sdt: number, curSettings: StudioSettings, isScripted: boolean) => {
    for (const p of list) {
      if (!isScripted) {
        const targetDrop = p.ropeDown ? 0 : -1.12;
        const k = p.ropeDown ? 40 : 54;
        const damp = p.ropeDown ? 8.0 : 11;
        p.dropVy += (k * (targetDrop - p.dropY) - damp * p.dropVy) * rawDt;
        p.dropY += p.dropVy * rawDt;
      }

      p.tugV += (-46 * p.tug - 7.2 * p.tugV) * rawDt;
      p.tug += p.tugV * rawDt;

      const t = animTimeRef.current + p.phase;
      const pose = poseForAct(p.act, t);

      if (p.landCooldown > 0) p.landCooldown -= rawDt;
      if (pose.land && p.landCooldown <= 0 && sdt > 0 && p.ropeDown && p.alpha > 0.3) {
        p.landCooldown = 1.2;
        soundEngine.thump();
        if (curSettings.confettiEnabled && !isScripted) {
          particlesRef.current.push(...spawnConfettiBurst(8, p.x * STAGE_W, p.y * STAGE_H + 46, 80));
        }
      }
      if (p.bowCooldown > 0) p.bowCooldown -= rawDt;
      if (pose.bow && p.bowCooldown <= 0 && sdt > 0 && p.ropeDown && p.alpha > 0.3) {
        p.bowCooldown = 8;
        soundEngine.applause();
      }

      // Running dust puff emitter
      if (p.act === 'correr' && p.alpha > 0.5 && sdt > 0) {
        p.runDustTimer -= rawDt;
        if (p.runDustTimer <= 0) {
          p.runDustTimer = 0.24;
          particlesRef.current.push(...spawnDustPuff(p.x * STAGE_W - p.flip * 18, p.y * STAGE_H + 74));
        }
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
        } else if (curSettings.keepPose && lb.hold && !isScripted) {
          t1 = lb.hold[0];
          t2 = lb.hold[1];
          held = true;
        } else {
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
  };

  // Main Animation, Episode Engine & Render Loop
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
      const isEp = modeRef.current === 'episodio' && Boolean(episodeRef.current?.scenes.length);
      const speedMult = isEp ? (rehearsalRef.current ? 2.0 : 1.0) : curSettings.speed;
      const activePlaying = isEp ? epPlayingRef.current : curSettings.playing;
      const sdt = activePlaying ? rawDt * speedMult : 0;
      animTimeRef.current += sdt;

      let activeBackdrop: BackdropId = curSettings.backdrop;
      let activeFloor: FloorId = curSettings.floor;
      let activeLighting: LightingId = curSettings.lighting;
      let activeSpotlightTarget: string | null = curSettings.spotlightTargetUid;
      let activePuppets: StagePuppet[] = puppetsRef.current;
      let activeProps: StageProp[] = propsRef.current;
      let activeSubtitle = '';
      let slideOffset = 0;
      let camCenterX = 0.5;
      let camCenterY = 0.5;
      let camZoom = 1;
      let balloonArchActive = realTimeRef.current < balloonArchTimerRef.current;

      // ---- Episode Mode Update ----
      if (isEp && episodeRef.current) {
        const ep = episodeRef.current;
        const run = epRunRef.current;

        if (!run.runtime) {
          loadEpisodeScene(ep, 0, true);
        }

        const scene: SceneScript = ep.scenes[run.sceneIndex] || ep.scenes[0];

        // Handle transitions
        if (run.transitioning === 'curtain_close') {
          run.transProgress += rawDt * 2.2;
          curtainSmoothRef.current = Math.max(0, 1 - run.transProgress);
          if (run.transProgress >= 1) {
            run.episodeId = ep.id;
            run.sceneIndex = run.pendingSceneIndex;
            run.sceneElapsed = 0;
            run.finished = false;
            run.seed += 1;
            const nextSc = ep.scenes[run.sceneIndex];
            run.runtime = createSceneRuntime(nextSc, run.seed);
            particlesRef.current = [];
            run.transitioning = 'curtain_open';
            run.transProgress = 0;
            soundEngine.whoosh(true);
            epCallbacksRef.current.onEpisodeSceneChange?.(run.sceneIndex);
          }
        } else if (run.transitioning === 'curtain_open') {
          run.transProgress += rawDt * 2.2;
          curtainSmoothRef.current = Math.min(1, run.transProgress);
          if (run.transProgress >= 1) {
            run.transitioning = 'none';
            curtainSmoothRef.current = 1;
          }
        } else if (run.transitioning === 'slide') {
          run.transProgress += rawDt * 1.15;
          if (run.transProgress >= 1) {
            run.transitioning = 'none';
            slideOffset = 0;
          } else {
            slideOffset = run.transProgress;
          }
          curtainSmoothRef.current = 1;
        } else {
          const desiredCurtain = run.runtime?.curtainOverride ?? 1;
          curtainSmoothRef.current += (desiredCurtain - curtainSmoothRef.current) * Math.min(1, rawDt * 4.5);
        }

        if (run.runtime && scene) {
          if (run.transitioning !== 'curtain_close') {
            run.sceneElapsed += sdt;
            const evalRes = evaluateSceneFrame(scene, run.sceneElapsed, run.runtime, sdt);
            evalRes.effectsToFire.forEach((ev) => fireEffectInternal(ev.type, ev.targetX, ev.targetY));
            if (evalRes.narrationToSpeak && !rehearsalRef.current && curSettings.ariaVoiceEnabled && activePlaying) {
              ariaVoice.speak(evalRes.narrationToSpeak);
            }
          }

          activeBackdrop = scene.backdrop;
          activeFloor = scene.floor || BACKDROP_BY_ID[scene.backdrop]?.defaultFloor || 'grama';
          activeLighting = run.runtime.lightingOverride ?? scene.lighting ?? 'dia';
          activeSpotlightTarget = scene.spotlightTarget || null;
          activePuppets = run.runtime.puppets;
          activeProps = run.runtime.props;
          activeSubtitle = run.runtime.activeSubtitle;
          camCenterX = run.runtime.camera.centerX;
          camCenterY = run.runtime.camera.centerY;
          camZoom = run.runtime.camera.zoom;
          if (run.sceneElapsed < run.runtime.balloonArchUntil) balloonArchActive = true;

          // Step prop rope physics smoothly
          for (const pr of activeProps) {
            const targetDrop = pr.ropeDown ? 0 : -1.12;
            pr.dropVy += (38 * (targetDrop - pr.dropY) - 8.2 * pr.dropVy) * rawDt;
            pr.dropY += pr.dropVy * rawDt;
            pr.tugV += (-48 * pr.tug - 7.5 * pr.tugV) * rawDt;
            pr.tug += pr.tugV * rawDt;
          }

          stepPuppetPhysics(activePuppets, rawDt, sdt, curSettings, true);

          // Advance to next scene when duration completes (close curtain cleanly once at end)
          if (run.sceneElapsed >= scene.duration && run.transitioning === 'none') {
            if (run.sceneIndex < ep.scenes.length - 1) {
              loadEpisodeScene(ep, run.sceneIndex + 1, false);
            } else if (!run.finished) {
              run.finished = true;
              run.runtime.curtainOverride = 0;
              particlesRef.current = [];
              soundEngine.whoosh(false);
              epCallbacksRef.current.onEpisodeFinished?.();
            }
          }

          // Report progress ~8x/sec
          run.uiTick += rawDt;
          if (run.uiTick > 0.12) {
            run.uiTick = 0;
            let priorDur = 0;
            for (let i = 0; i < run.sceneIndex; i++) priorDur += ep.scenes[i].duration;
            epCallbacksRef.current.onEpisodeProgress?.(run.sceneIndex, run.sceneElapsed, priorDur + run.sceneElapsed);
          }
        }
      } else {
        // ---- Livre Mode Update ----
        curtainSmoothRef.current += (curSettings.curtainOpen - curtainSmoothRef.current) * Math.min(1, rawDt * 4.5);
        for (const prop of activeProps) {
          const targetDrop = prop.ropeDown ? 0 : -1.08;
          const k = prop.ropeDown ? 42 : 55;
          const damp = prop.ropeDown ? 8.2 : 11;
          prop.dropVy += (k * (targetDrop - prop.dropY) - damp * prop.dropVy) * rawDt;
          prop.dropY += prop.dropVy * rawDt;
          prop.tugV += (-48 * prop.tug - 7.5 * prop.tugV) * rawDt;
          prop.tug += prop.tugV * rawDt;
        }
        stepPuppetPhysics(activePuppets, rawDt, sdt, curSettings, false);
      }

      // Ambient falling snow / leaves / petals / bubbles for current backdrop
      const bgDef = BACKDROP_BY_ID[activeBackdrop];
      if (bgDef?.defaultAmbient && bgDef.defaultAmbient !== 'nenhum') {
        ambientTimerRef.current -= rawDt;
        if (ambientTimerRef.current <= 0) {
          ambientTimerRef.current = bgDef.defaultAmbient === 'bolhas' ? 0.9 : 0.65;
          if (bgDef.defaultAmbient === 'bolhas') {
            particlesRef.current.push(...spawnBubbles(2, Math.random() * STAGE_W, STAGE_H * 0.85, 220));
          } else {
            const k =
              bgDef.defaultAmbient === 'neve'
                ? 'snow'
                : bgDef.defaultAmbient === 'folhas'
                  ? 'leaf'
                  : 'petal';
            particlesRef.current.push(...spawnFallingAmbient(k, STAGE_W, 2));
          }
        }
      }

      // Sleep Zzz emitter
      zzzTimerRef.current -= rawDt;
      if (zzzTimerRef.current <= 0) {
        zzzTimerRef.current = 1.1;
        for (const p of activePuppets) {
          if (p.act === 'dormir' && p.alpha > 0.4) {
            particlesRef.current.push(...spawnZzz(p.x * STAGE_W + 26, p.y * STAGE_H - 42));
          }
        }
      }

      // Render 2D Scene at full backing resolution (1920x1080 or 1280x720)
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const scaleX = canvas.width / STAGE_W;
      const scaleY = canvas.height / STAGE_H;

      const effectiveSettings: StudioSettings = {
        ...curSettings,
        backdrop: activeBackdrop,
        floor: activeFloor,
        lighting: activeLighting,
        curtainOpen: curtainSmoothRef.current,
      };

      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Base coordinate system scale (sharp vector 1920x1080 zoom!)
      ctx.scale(scaleX, scaleY);

      // Apply smooth stage camera zoom/pan
      ctx.save();
      if (camZoom > 1.001) {
        ctx.translate(STAGE_W * 0.5, STAGE_H * 0.5);
        ctx.scale(camZoom, camZoom);
        ctx.translate(-camCenterX * STAGE_W, -camCenterY * STAGE_H);
      }

      // 1. Backdrop (with optional scenic slide transition)
      if (slideOffset > 0 && slideOffset < 1) {
        ctx.save();
        ctx.translate(-slideOffset * STAGE_W, 0);
        renderBackdropLayers(
          ctx,
          STAGE_W,
          STAGE_H,
          epRunRef.current.outgoingBackdrop,
          epRunRef.current.outgoingFloor,
          realTimeRef.current,
          effectiveSettings,
          pointerNormXRef.current
        );
        ctx.restore();

        ctx.save();
        ctx.translate((1 - slideOffset) * STAGE_W, 0);
        renderBackdropLayers(
          ctx,
          STAGE_W,
          STAGE_H,
          activeBackdrop,
          activeFloor,
          realTimeRef.current,
          effectiveSettings,
          pointerNormXRef.current
        );
        ctx.restore();
      } else {
        renderBackdropLayers(
          ctx,
          STAGE_W,
          STAGE_H,
          activeBackdrop,
          activeFloor,
          realTimeRef.current,
          effectiveSettings,
          pointerNormXRef.current
        );
      }

      const nextPropHits: PropHitTarget[] = [];
      const nextPuppetHits: PuppetHitTargets[] = [];

      const drawPropGroup = (layer: 'fundo' | 'meio' | 'frente') => {
        for (const prop of activeProps) {
          if ((prop.layer || 'meio') !== layer) continue;
          if (prop.dropY <= -1.06 && !prop.ropeDown) continue;
          const hit = renderProp2D(
            ctx,
            prop,
            STAGE_W,
            STAGE_H,
            realTimeRef.current,
            effectiveSettings,
            !isEp && selectedRef.current.kind === 'prop' && selectedRef.current.uid === prop.uid
          );
          nextPropHits.push(hit);
        }
      };

      const drawPuppetGroup = (depthFilter: (p: StagePuppet) => boolean) => {
        const list = activePuppets
          .filter(depthFilter)
          .sort((a, b) => a.zOrder - b.zOrder);
        for (const puppet of list) {
          if (puppet.dropY <= -1.09 && !puppet.ropeDown) continue;
          const hit = renderPuppet2D(
            ctx,
            puppet,
            STAGE_W,
            STAGE_H,
            animTimeRef.current,
            effectiveSettings,
            !isEp && selectedRef.current.kind === 'puppet' && selectedRef.current.uid === puppet.uid
          );
          nextPuppetHits.push(hit);
        }
      };

      // Exact occlusion layering order for real hide-and-seek!
      drawPropGroup('fundo');
      drawPuppetGroup((p) => p.depth === 'fundo' || Boolean(p.scriptHiddenBehindFront));
      drawPropGroup('meio');
      drawPuppetGroup((p) => p.depth === 'meio' && !p.scriptHiddenBehindFront);
      renderFrontOcclusionLayer(ctx, STAGE_W, STAGE_H, activeBackdrop, realTimeRef.current, effectiveSettings, pointerNormXRef.current);
      drawPropGroup('frente');
      drawPuppetGroup((p) => p.depth === 'frente' && !p.scriptHiddenBehindFront);

      propHitsRef.current = nextPropHits;
      puppetHitsRef.current = nextPuppetHits;

      // Spotlight target coordinates
      let spotX: number | undefined;
      let spotY: number | undefined;
      if (activeLighting === 'holofote' && activeSpotlightTarget) {
        const tPup = activePuppets.find(
          (p) => p.uid === activeSpotlightTarget || p.defId === activeSpotlightTarget || p.label === activeSpotlightTarget
        );
        if (tPup) {
          spotX = tPup.x * STAGE_W;
          spotY = tPup.y * STAGE_H - 36;
        }
      }

      // 6. Lighting overlay
      renderLightingOverlay(ctx, STAGE_W, STAGE_H, activeLighting, spotX, spotY);

      // 7. Particles & optional Balloon Arch
      if (balloonArchActive) {
        drawBalloonArch(ctx, STAGE_W, STAGE_H, realTimeRef.current);
      }
      if (particlesRef.current.length > 0) {
        stepAndDrawParticles(ctx, particlesRef.current, rawDt, STAGE_W, STAGE_H);
      }

      ctx.restore(); // end camera zoom transform

      // 8. Stage Foreground Curtains (unzoomed)
      renderStageForeground(ctx, STAGE_W, STAGE_H, realTimeRef.current, effectiveSettings);

      // 9. Clean Aria Subtitle Bar (unzoomed)
      if (isEp && activeSubtitle.trim()) {
        drawSubtitleBanner(ctx, STAGE_W, STAGE_H, activeSubtitle.trim());
      }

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    if (modeRef.current !== 'livre') return;
    const { x, y } = toStageCoords(e.clientX, e.clientY);
    e.currentTarget.setPointerCapture(e.pointerId);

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

    for (let i = puppetHitsRef.current.length - 1; i >= 0; i--) {
      const ph = puppetHitsRef.current[i];
      if (Math.hypot(x - ph.bodyX, y - ph.bodyY) <= ph.bodyR) {
        const p = puppetsRef.current.find((item) => item.uid === ph.uid);
        if (!p) continue;
        onSelect(ph.uid, 'puppet');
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
    pointerNormXRef.current = (x / STAGE_W - 0.5) * 1.4;

    const d = dragRef.current;
    if (!d) return;

    if (d.kind === 'puppetBody') {
      const p = puppetsRef.current.find((item) => item.uid === d.uid);
      if (!p) return;
      if (Math.hypot(x - d.startX, y - d.startY) > 6) d.moved = true;
      p.x = clamp((x + d.offsetX) / STAGE_W, 0.08, 0.92);
      p.y = clamp((y + d.offsetY) / STAGE_H, 0.24, 0.84);
    } else if (d.kind === 'prop') {
      const pr = propsRef.current.find((item) => item.uid === d.uid);
      if (!pr) return;
      if (Math.hypot(x - d.startX, y - d.startY) > 6) d.moved = true;
      pr.x = clamp((x + d.offsetX) / STAGE_W, 0.06, 0.94);
      pr.y = clamp((y + d.offsetY) / STAGE_H, 0.12, 0.82);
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
          particlesRef.current.push(...spawnConfettiBurst(38, pr.x * STAGE_W, pr.y * STAGE_H - 20, 110));
          soundEngine.applause();
        }
      }
    }
  };

  const backingW = settings.recordingFhd ? 1920 : STAGE_W;
  const backingH = settings.recordingFhd ? 1080 : STAGE_H;

  return (
    <canvas
      ref={canvasRef}
      width={backingW}
      height={backingH}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`w-full h-full block touch-none rounded-xl ${
        mode === 'livre' ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
      }`}
      aria-label="Palco 2D de papel recortado com episódios e bonecos articulados"
    />
  );
});

function drawSubtitleBanner(ctx: CanvasRenderingContext2D, w: number, h: number, text: string) {
  ctx.save();
  ctx.font = '700 26px "Nunito", sans-serif';
  const maxW = w - 180;
  const measured = Math.min(maxW, ctx.measureText(text).width + 48);
  const bh = 54;
  const bx = (w - measured) * 0.5;
  const by = h - 72;

  ctx.fillStyle = 'rgba(30, 27, 46, 0.86)';
  ctx.beginPath();
  ctx.roundRect(bx, by, measured, bh, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 253, 247, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#FFFDF7';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w * 0.5, by + bh * 0.5 + 1, maxW - 12);
  ctx.restore();
}
