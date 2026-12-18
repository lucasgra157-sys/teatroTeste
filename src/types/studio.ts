export type PuppetId =
  | 'arlequim'
  | 'bailarina'
  | 'robo'
  | 'gato'
  | 'rei'
  | 'pirata'
  | 'bruxa'
  | 'dragao'
  | 'astronauta'
  | 'fantasma'
  | 'sereia'
  | 'coelho'
  | 'palhaco'
  | 'neve';

export type PropId =
  | 'sol'
  | 'nuvem'
  | 'lua'
  | 'estrela'
  | 'arcoiris'
  | 'castelo'
  | 'arvore'
  | 'balao'
  | 'presente'
  | 'foguete'
  | 'coroa'
  | 'livro'
  | 'maca'
  | 'raio';

export type ActId = 'danca' | 'marcha' | 'aceno' | 'salto' | 'reverencia' | 'piao' | 'idle';

export type BackdropId = 'bosque' | 'reino' | 'oceano' | 'espaco' | 'circo';

export interface PuppetPalette {
  main: string;
  alt: string;
  skin: string;
  accent: string;
  dark: string;
  shoe: string;
  hair: string;
}

export interface PuppetDef {
  id: PuppetId;
  name: string;
  dot: string;
  defaultAct: ActId;
  baseScale: number;
  pal: PuppetPalette;
  subtitle: string;
}

export interface PropDef {
  id: PropId;
  name: string;
  dot: string;
  defaultY: number; // normalized 0..1 on stage (0.15 = high, 0.72 = low)
  baseScale: number;
  category: 'ceu' | 'cenario' | 'magia';
}

export interface BackdropDef {
  id: BackdropId;
  name: string;
  subtitle: string;
  skyTop: string;
  skyBottom: string;
  accentColor: string;
  floorColor: string;
  floorEdge: string;
}

export interface LimbState {
  a1: number;
  a2: number;
  v1: number;
  v2: number;
  hold: [number, number] | null;
  ik: { x: number; y: number } | null;
}

export interface StagePuppet {
  uid: string;
  defId: PuppetId;
  label: string;
  x: number; // 0..1 normalized stage width
  y: number; // 0..1 normalized stage target y (feet/center anchor)
  zOrder: number;
  scale: number;
  flip: 1 | -1;
  act: ActId;
  speech: string;
  // String / rope drop animation
  ropeDown: boolean; // true = lowered on stage, false = pulled up above stage
  dropY: number; // current animated y offset (-1 = pulled up off-screen, 0 = at target y)
  dropVy: number;
  tug: number;
  tugV: number;
  phase: number;
  swayPhase: number;
  arms: [LimbState, LimbState];
  legs: [LimbState, LimbState];
  landCooldown: number;
  bowCooldown: number;
}

export interface StageProp {
  uid: string;
  defId: PropId;
  label: string;
  x: number; // 0..1
  y: number; // 0..1 target height
  scale: number;
  ropeDown: boolean;
  dropY: number; // -1 = retracted up, 0 = at target
  dropVy: number;
  tug: number;
  tugV: number;
  swayPhase: number;
  flip: 1 | -1;
  burstTick: number;
}

export interface StorySceneSnapshot {
  id: string;
  title: string;
  backdrop: BackdropId;
  curtainOpen: number;
  puppets: Array<{
    uid: string;
    defId: PuppetId;
    label: string;
    x: number;
    y: number;
    scale: number;
    flip: 1 | -1;
    act: ActId;
    speech: string;
    ropeDown: boolean;
  }>;
  props: Array<{
    uid: string;
    defId: PropId;
    label: string;
    x: number;
    y: number;
    scale: number;
    ropeDown: boolean;
    flip: 1 | -1;
  }>;
}

export interface StudioSettings {
  playing: boolean;
  speed: number;
  backdrop: BackdropId;
  curtainOpen: number; // 0 (closed) .. 1 (open)
  curtainColor: string;
  showCurtains: boolean;
  showStrings: boolean;
  showLayerDepth: boolean;
  confettiEnabled: boolean;
  keepPose: boolean;
  swayAmount: number;
  armsAmp: number;
  legsAmp: number;
  paperBorder: number; // 0.6 .. 1.6
  paperShadow: number; // 0 .. 1.5
  ropeThickness: number; // 0.5 .. 2.2
  soundEnabled: boolean;
  musicStyle: number;
  musicVolume: number;
}
