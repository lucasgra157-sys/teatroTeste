import { DEPTH_PRESETS, PROP_BY_ID, PUPPET_BY_ID, resolveMarkX } from '../data/catalog';
import {
  CameraState,
  EffectType,
  LimbState,
  SceneCharacterScript,
  ScenePropScript,
  SceneScript,
  StageProp,
  StagePuppet,
} from '../types/studio';

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const easeOut = (u: number) => 1 - Math.pow(1 - clamp(u, 0, 1), 3);
const easeIO = (u: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(u, 0, 1));

function emptyLimb(): LimbState {
  return { a1: 0, a2: 0, v1: 0, v2: 0, hold: null, ik: null };
}

export interface FiredEffectEvent {
  type: EffectType;
  targetX?: number;
  targetY?: number;
  duration?: number;
}

export interface SceneRuntimeState {
  sceneId: string;
  puppets: StagePuppet[];
  props: StageProp[];
  charMeta: Map<string, { script: SceneCharacterScript; aliasKey: string; baseX: number }>;
  propMeta: Map<string, { script: ScenePropScript; aliasKey: string }>;
  firedEffects: Set<string>;
  firedNarration: Set<string>;
  activeSubtitle: string;
  activeSubtitleUntil: number;
  balloonArchUntil: number;
  lightingOverride: 'dia' | 'entardecer' | 'noite' | 'holofote' | null;
  curtainOverride: number | null;
  camera: CameraState;
  lastCameraCueIndex: number;
  isSlideTravel: boolean;
}

export function createSceneRuntime(scene: SceneScript, uidSeed = 0): SceneRuntimeState {
  const charMeta = new Map<string, { script: SceneCharacterScript; aliasKey: string; baseX: number }>();
  const propMeta = new Map<string, { script: ScenePropScript; aliasKey: string }>();

  const puppets: StagePuppet[] = scene.characters.map((ch, idx) => {
    const def = PUPPET_BY_ID[ch.id] || PUPPET_BY_ID.arlequim;
    const depth = ch.depth || 'meio';
    const dPreset = DEPTH_PRESETS[depth];
    const baseX = resolveMarkX(ch.mark, ch.x, 0.5);
    const aliasKey = (ch.alias || ch.id).toLowerCase();
    const uid = `ep-p-${uidSeed}-${idx}-${aliasKey}`;

    charMeta.set(uid, { script: ch, aliasKey, baseX });

    const startsOffstage = Boolean(ch.entry && ch.entry !== 'presente' && (ch.entryAt ?? 0) >= 0);

    return {
      uid,
      defId: ch.id,
      label: ch.alias || def.name,
      x: baseX,
      y: dPreset.y,
      zOrder: dPreset.zBase + idx,
      depth,
      scale: (ch.scale ?? 1) * dPreset.scale,
      flip: ch.flip ?? 1,
      act: ch.initialAct ?? def.defaultAct,
      emotion: ch.emotion ?? 'neutro',
      speech: '',
      heldProp: ch.heldProp ?? 'none',
      wearingCrown: ch.wearingCrown ?? ch.id === 'rei',
      ropeDown: !startsOffstage,
      dropY: startsOffstage && ch.entry === 'corda' ? -1.12 : 0,
      dropVy: 0,
      tug: 0,
      tugV: 0,
      phase: idx * 1.37,
      swayPhase: idx * 0.9,
      alpha: ch.entry === 'esconder' ? 0 : 1,
      extraSpin: 0,
      runDustTimer: 0,
      showCountBadge: undefined,
      arms: [emptyLimb(), emptyLimb()],
      legs: [emptyLimb(), emptyLimb()],
      landCooldown: 0,
      bowCooldown: 0,
      isWalking: false,
      headLookAngle: 0,
      blinkSeed: (idx * 0.37) % 1,
      scriptRopeActive: ch.entry === 'corda' || ch.exit === 'corda',
      scriptTargetX: baseX,
      scriptHiddenBehindFront: ch.entry === 'esconder',
    };
  });

  const props: StageProp[] = (scene.objects || []).map((ob, idx) => {
    const def = PROP_BY_ID[ob.id] || PROP_BY_ID.sol;
    const layer = ob.layer || (def.category === 'ceu' ? 'fundo' : 'meio');
    const baseX = resolveMarkX(ob.mark, ob.x, 0.5);
    const aliasKey = (ob.uid || ob.id).toLowerCase();
    const uid = `ep-ob-${uidSeed}-${idx}-${aliasKey}`;
    const enterAt = ob.enterAt ?? 0;
    const startUp = enterAt > 0.05 && (ob.useRope ?? true);

    propMeta.set(uid, { script: ob, aliasKey });

    return {
      uid,
      defId: ob.id,
      label: def.name,
      x: baseX,
      y: ob.y ?? def.defaultY,
      scale: ob.scale ?? 1,
      layer,
      ropeDown: enterAt <= 0.05,
      dropY: startUp ? -1.12 : 0,
      dropVy: 0,
      tug: 0,
      tugV: 0,
      swayPhase: idx * 1.15,
      flip: 1,
      burstTick: 0,
      textLabel: ob.textLabel,
      openProgress: 0,
      tintColor: ob.tintColor,
      scriptRopeVisible: ob.useRope ?? (def.category === 'ceu' || def.category === 'magia'),
      tilt: 0,
    };
  });

  return {
    sceneId: scene.id,
    puppets,
    props,
    charMeta,
    propMeta,
    firedEffects: new Set(),
    firedNarration: new Set(),
    activeSubtitle: '',
    activeSubtitleUntil: 0,
    balloonArchUntil: 0,
    lightingOverride: null,
    curtainOverride: null,
    camera: {
      centerX: 0.5,
      centerY: 0.5,
      zoom: 1,
      targetX: 0.5,
      targetY: 0.5,
      targetZoom: 1,
    },
    lastCameraCueIndex: -1,
    isSlideTravel: scene.transition === 'slide',
  };
}

function findEntityX(state: SceneRuntimeState, target: string): number | null {
  const key = target.toLowerCase();
  for (const p of state.puppets) {
    const meta = state.charMeta.get(p.uid);
    if (p.defId.toLowerCase() === key || meta?.aliasKey === key || p.label.toLowerCase() === key) {
      return p.x;
    }
  }
  for (const pr of state.props) {
    const meta = state.propMeta.get(pr.uid);
    if (pr.defId.toLowerCase() === key || meta?.aliasKey === key || pr.uid.toLowerCase() === key) {
      return pr.x;
    }
  }
  return null;
}

function findEntityCoords(state: SceneRuntimeState, target: string): { x: number; y: number } | null {
  const key = target.toLowerCase();
  for (const p of state.puppets) {
    const meta = state.charMeta.get(p.uid);
    if (p.defId.toLowerCase() === key || meta?.aliasKey === key || p.label.toLowerCase() === key) {
      return { x: p.x, y: p.y - 0.14 };
    }
  }
  for (const pr of state.props) {
    const meta = state.propMeta.get(pr.uid);
    if (pr.defId.toLowerCase() === key || meta?.aliasKey === key || pr.uid.toLowerCase() === key) {
      return { x: pr.x, y: pr.y };
    }
  }
  return null;
}

/**
 * Evaluates a single frame of a declarative SceneScript at time `sceneElapsed` (seconds).
 * Mutates `state` in place for zero-allocation smoothness and returns one-shot effect / narration triggers.
 */
export function evaluateSceneFrame(
  scene: SceneScript,
  sceneElapsed: number,
  state: SceneRuntimeState,
  dt: number
): {
  effectsToFire: FiredEffectEvent[];
  narrationToSpeak: string | null;
} {
  const effectsToFire: FiredEffectEvent[] = [];
  let narrationToSpeak: string | null = null;

  // 1. Evaluate Props
  for (const prop of state.props) {
    const meta = state.propMeta.get(prop.uid);
    if (!meta) continue;
    const sc = meta.script;
    const enterAt = sc.enterAt ?? 0;
    const exitAt = sc.exitAt;
    const isOut = exitAt !== undefined && sceneElapsed >= exitAt;
    const isIn = sceneElapsed >= enterAt && !isOut;

    prop.ropeDown = isIn;
    if (!sc.useRope && isIn) {
      prop.dropY = 0;
    } else if (sc.useRope && isIn) {
      // Smooth spring target handled in StageCanvas
      prop.scriptRopeVisible = true;
    }

    // Animated open progress (presente / bau / porta / janela / livro_gigante / mapa)
    if (sc.openAt !== undefined) {
      const dur = sc.openCloseDuration ?? 1.1;
      const u = clamp((sceneElapsed - sc.openAt) / dur, 0, 1);
      prop.openProgress = easeOut(u);
    }

    // Gangorra rhythmic tilt
    if (prop.defId === 'gangorra') {
      prop.tilt = Math.sin(sceneElapsed * 2.2) * 0.22;
    }
  }

  // 2. Evaluate Characters: Entry -> Beats (walk, act, lookAt, emotion, heldProp, speech) -> Exit
  for (const puppet of state.puppets) {
    const meta = state.charMeta.get(puppet.uid);
    if (!meta) continue;
    const ch = meta.script;
    const entry = ch.entry ?? 'presente';
    const entryAt = ch.entryAt ?? 0;
    const entryDur = ch.entryDuration ?? 1.6;
    const exit = ch.exit ?? 'nenhuma';
    const exitAt = ch.exitAt;
    const exitDur = ch.exitDuration ?? 1.5;

    // Reset transient visual states
    puppet.extraSpin = 0;
    puppet.showCountBadge = undefined;
    puppet.isWalking = false;
    puppet.headLookAngle = 0;
    puppet.scriptHiddenBehindFront = false;
    puppet.scriptRopeActive = entry === 'corda' || (exit === 'corda' && exitAt !== undefined && sceneElapsed >= exitAt - 0.1);

    // Base desired state from initial setup
    let desiredX = meta.baseX;
    let desiredAct = ch.initialAct ?? (PUPPET_BY_ID[ch.id]?.defaultAct || 'idle');
    let desiredEmotion = ch.emotion ?? 'neutro';
    let desiredHeld = ch.heldProp ?? 'none';
    let desiredCrown = ch.wearingCrown ?? ch.id === 'rei';
    let desiredSpeech = '';
    let desiredLookAt = ch.lookAt;
    let alpha = 1;
    let dropOverride: number | null = null;

    // Walk interpolation along action beats sorted by t
    const sortedBeats = [...(ch.actions || [])].sort((a, b) => a.t - b.t);
    let currentOriginX = meta.baseX;
    let currentOriginT = entryAt + (entry === 'presente' ? 0 : entryDur);

    for (const beat of sortedBeats) {
      if (sceneElapsed < beat.t) break;

      if (beat.act) desiredAct = beat.act;
      if (beat.emotion) desiredEmotion = beat.emotion;
      if (beat.heldProp !== undefined) desiredHeld = beat.heldProp;
      if (beat.wearingCrown !== undefined) desiredCrown = beat.wearingCrown;
      if (beat.lookAt) desiredLookAt = beat.lookAt;

      const spDur = beat.speechDuration ?? 3.6;
      if (beat.speech && sceneElapsed >= beat.t && sceneElapsed <= beat.t + spDur) {
        desiredSpeech = beat.speech;
      }

      // Smooth walk interpolation (never teleports!)
      if (beat.toMark !== undefined || beat.toX !== undefined) {
        const destX = resolveMarkX(beat.toMark, beat.toX, currentOriginX);
        const dist = Math.abs(destX - currentOriginX);
        const speed = Math.max(0.08, beat.speed ?? 0.24);
        const walkDur = Math.max(0.25, dist / speed);
        const u = clamp((sceneElapsed - beat.t) / walkDur, 0, 1);
        const k = easeIO(u);
        desiredX = currentOriginX + (destX - currentOriginX) * k;
        if (u < 0.99) {
          puppet.isWalking = true;
          puppet.flip = destX >= currentOriginX ? 1 : -1;
          if (!beat.act || beat.act === 'idle') desiredAct = 'marcha';
        }
        currentOriginX = destX;
        currentOriginT = beat.t + walkDur;
      }
      void currentOriginT;
    }

    // Apply entry choreography
    if (entry !== 'presente') {
      if (sceneElapsed < entryAt) {
        alpha = 0;
        puppet.ropeDown = false;
        if (entry === 'corda') dropOverride = -1.12;
        if (entry === 'esconder') puppet.scriptHiddenBehindFront = true;
      } else {
        const u = clamp((sceneElapsed - entryAt) / entryDur, 0, 1);
        const k = easeOut(u);
        puppet.ropeDown = true;

        if (entry === 'corda') {
          dropOverride = -1.12 * (1 - k);
          puppet.scriptRopeActive = u < 0.99;
        } else if (entry === 'coxia-esq' || (entry === 'correndo' && meta.baseX < 0.5)) {
          desiredX = -0.14 + (meta.baseX - -0.14) * k;
          if (u < 0.98) {
            puppet.flip = 1;
            puppet.isWalking = true;
            if (entry === 'correndo') desiredAct = 'correr';
            else if (desiredAct === 'idle') desiredAct = 'marcha';
          }
        } else if (entry === 'coxia-dir' || entry === 'correndo') {
          desiredX = 1.14 + (meta.baseX - 1.14) * k;
          if (u < 0.98) {
            puppet.flip = -1;
            puppet.isWalking = true;
            if (entry === 'correndo') desiredAct = 'correr';
            else if (desiredAct === 'idle') desiredAct = 'marcha';
          }
        } else if (entry === 'pulo') {
          dropOverride = -0.65 * (1 - k) - Math.sin(u * Math.PI) * 0.28;
          if (u < 0.95) desiredAct = 'pular_alegria';
        } else if (entry === 'giro') {
          const fromX = meta.baseX > 0.5 ? 1.12 : -0.12;
          desiredX = fromX + (meta.baseX - fromX) * k;
          puppet.extraSpin = (1 - u) * Math.PI * 4 * (fromX > 0.5 ? -1 : 1);
          if (u < 0.95) desiredAct = 'piao';
        } else if (entry === 'esconder') {
          dropOverride = 0.25 * (1 - k);
          puppet.scriptHiddenBehindFront = u < 0.45;
          if (u < 0.9) desiredAct = 'ponta_pe';
        } else if (entry === 'objeto') {
          const fromProp = ch.entryFromProp ? findEntityCoords(state, ch.entryFromProp) : null;
          const ox = fromProp?.x ?? meta.baseX;
          desiredX = ox + (meta.baseX - ox) * k;
          dropOverride = -0.28 * Math.sin(u * Math.PI);
          puppet.scale = (ch.scale ?? 1) * DEPTH_PRESETS[puppet.depth].scale * (0.25 + 0.75 * k);
        } else if (entry === 'reverencia') {
          alpha = k;
          if (u < 0.95) desiredAct = 'reverencia';
        } else if (entry === 'fila') {
          desiredX = -0.12 + (meta.baseX - -0.12) * k;
          if (ch.queueIndex && sceneElapsed < entryAt + entryDur + 2.2) {
            puppet.showCountBadge = ch.queueIndex;
          }
          if (u < 0.98) {
            puppet.flip = 1;
            puppet.isWalking = true;
            desiredAct = 'marcha';
          }
        } else if (entry === 'troca') {
          puppet.extraSpin = u < 0.6 ? u * Math.PI * 4 : (1 - u) * 0.2;
          if (u > 0.35 && ch.swapToCrown) desiredCrown = true;
        }
      }
    } else {
      puppet.ropeDown = true;
    }

    // Apply exit choreography
    if (exit !== 'nenhuma' && exitAt !== undefined && sceneElapsed >= exitAt) {
      const u = clamp((sceneElapsed - exitAt) / exitDur, 0, 1);
      const k = easeIO(u);

      if (exit === 'corda') {
        puppet.scriptRopeActive = true;
        puppet.ropeDown = false;
        dropOverride = -1.12 * k;
      } else if (exit === 'coxia-esq') {
        desiredX = desiredX + (-0.16 - desiredX) * k;
        puppet.flip = -1;
        puppet.isWalking = u < 0.95;
        desiredAct = 'marcha';
      } else if (exit === 'coxia-dir') {
        desiredX = desiredX + (1.16 - desiredX) * k;
        puppet.flip = 1;
        puppet.isWalking = u < 0.95;
        desiredAct = 'marcha';
      } else if (exit === 'correndo') {
        const dir = desiredX < 0.5 ? -0.16 : 1.16;
        desiredX = desiredX + (dir - desiredX) * k;
        puppet.flip = dir > desiredX ? 1 : -1;
        puppet.isWalking = u < 0.95;
        desiredAct = 'correr';
      } else if (exit === 'reverencia') {
        desiredAct = 'reverencia';
        alpha = 1 - Math.max(0, (u - 0.55) / 0.45);
      } else if (exit === 'pulo') {
        dropOverride = -0.85 * Math.sin(u * Math.PI * 0.5);
        desiredAct = 'pular_alegria';
        alpha = 1 - Math.max(0, (u - 0.7) / 0.3);
      } else if (exit === 'giro') {
        puppet.extraSpin = u * Math.PI * 6;
        alpha = 1 - k;
      } else if (exit === 'esconder') {
        dropOverride = 0.25 * k;
        puppet.scriptHiddenBehindFront = true;
        alpha = 1 - k;
      }
    }

    // LookAt auto-flip (unless walking away during entry/exit)
    if (desiredLookAt && !puppet.isWalking) {
      const targetX = findEntityX(state, desiredLookAt);
      if (targetX !== null && Math.abs(targetX - desiredX) > 0.02) {
        puppet.flip = targetX >= desiredX ? 1 : -1;
      }
    }

    // Subtle head look tilt
    if (desiredAct === 'olhar_cima') puppet.headLookAngle = -0.18;
    else if (desiredAct === 'olhar_baixo') puppet.headLookAngle = 0.22;

    puppet.x = desiredX;
    puppet.act = desiredAct;
    puppet.emotion = desiredEmotion;
    puppet.heldProp = desiredHeld;
    puppet.wearingCrown = desiredCrown;
    puppet.speech = desiredSpeech;
    puppet.alpha = alpha;
    if (dropOverride !== null) {
      puppet.dropY = dropOverride;
      puppet.dropVy = 0;
    }

    // Run dust timer for StageCanvas particles
    if (puppet.act === 'correr' && puppet.alpha > 0.5) {
      puppet.runDustTimer -= dt;
    }
  }

  // 3. Evaluate Scene Camera Keyframes (camera may cut; characters never do!)
  const camCues = [...(scene.camera || [])].sort((a, b) => a.t - b.t);
  let activeCueIdx = -1;
  for (let i = 0; i < camCues.length; i++) {
    if (sceneElapsed >= camCues[i].t) activeCueIdx = i;
  }

  if (activeCueIdx >= 0) {
    const cue = camCues[activeCueIdx];
    let tx = 0.5;
    let ty = 0.5;
    let tz = clamp(cue.zoom ?? 1, 1.0, 1.85);
    if (cue.focus && cue.focus !== 'wide') {
      const pt = findEntityCoords(state, cue.focus);
      if (pt) {
        tx = clamp(pt.x, 0.22, 0.78);
        ty = clamp(pt.y, 0.26, 0.72);
      } else {
        tz = 1.0;
      }
    }
    state.camera.targetX = tx;
    state.camera.targetY = ty;
    state.camera.targetZoom = tz;

    if (cue.cut && state.lastCameraCueIndex !== activeCueIdx) {
      state.camera.centerX = tx;
      state.camera.centerY = ty;
      state.camera.zoom = tz;
    }
    state.lastCameraCueIndex = activeCueIdx;
  } else {
    state.camera.targetX = 0.5;
    state.camera.targetY = 0.5;
    state.camera.targetZoom = 1.0;
  }

  // Smooth zoom/pan interpolation
  const camLerp = Math.min(1, dt * 3.8);
  state.camera.centerX += (state.camera.targetX - state.camera.centerX) * camLerp;
  state.camera.centerY += (state.camera.targetY - state.camera.centerY) * camLerp;
  state.camera.zoom += (state.camera.targetZoom - state.camera.zoom) * camLerp;

  // 4. One-shot Effect Cues
  for (let i = 0; i < (scene.effects || []).length; i++) {
    const ef = scene.effects![i];
    const key = `${scene.id}-ef-${i}`;
    if (sceneElapsed >= ef.t && !state.firedEffects.has(key)) {
      state.firedEffects.add(key);
      let targetX: number | undefined;
      let targetY: number | undefined;
      if (ef.target) {
        const pt = findEntityCoords(state, ef.target);
        if (pt) {
          targetX = pt.x;
          targetY = pt.y;
        }
      }
      if (ef.type === 'arcoBaloes') {
        state.balloonArchUntil = sceneElapsed + (ef.duration ?? 12);
      } else if (ef.type === 'luzBaixa') {
        state.lightingOverride = 'noite';
      } else if (ef.type === 'luzNormal') {
        state.lightingOverride = 'dia';
      } else if (ef.type === 'cortinaFechar') {
        state.curtainOverride = 0;
      } else if (ef.type === 'cortinaAbrir') {
        state.curtainOverride = 1;
      }
      effectsToFire.push({ type: ef.type, targetX, targetY, duration: ef.duration });
    }
  }

  // 5. Serial Aria Narration Cues
  const narList = scene.narration || [];
  for (let i = 0; i < narList.length; i++) {
    const cue = narList[i];
    const key = `${scene.id}-nar-${i}`;
    if (sceneElapsed >= cue.t && !state.firedNarration.has(key)) {
      state.firedNarration.add(key);
      const dur = cue.duration ?? Math.max(3.5, cue.text.length * 0.068);
      state.activeSubtitle = cue.text;
      state.activeSubtitleUntil = sceneElapsed + dur;
      narrationToSpeak = cue.text;
    }
  }
  if (state.activeSubtitle && sceneElapsed > state.activeSubtitleUntil) {
    state.activeSubtitle = '';
  }

  return { effectsToFire, narrationToSpeak };
}
