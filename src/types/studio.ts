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
  | 'raio'
  // Interactive / usable props
  | 'guardachuva'
  | 'balao_mao'
  | 'varinha'
  | 'espada'
  | 'mapa'
  | 'microfone'
  | 'livro_gigante'
  | 'telefone'
  | 'binoculo'
  | 'lanterna'
  | 'bau'
  // Scenic stage props
  | 'porta'
  | 'janela'
  | 'ponte'
  | 'escada'
  | 'gangorra'
  | 'balanco'
  | 'cerca'
  | 'placa'
  | 'tapete'
  | 'nuvem_chao'
  | 'trono'
  | 'caldeirao';

export type ActId =
  // Generic acts (all 14 characters)
  | 'idle'
  | 'marcha'
  | 'correr'
  | 'ponta_pe'
  | 'salto'
  | 'pular_alegria'
  | 'pular_corda'
  | 'danca'
  | 'rodinha'
  | 'fila_danca'
  | 'congelada'
  | 'aceno'
  | 'aceno_duplo'
  | 'piao'
  | 'tontura'
  | 'sentar'
  | 'deitar'
  | 'dormir'
  | 'abracar'
  | 'apontar'
  | 'olhar_cima'
  | 'olhar_baixo'
  | 'comemorar'
  | 'surpresa'
  | 'procurar'
  | 'bater_palma'
  | 'reverencia'
  | 'gangorra'
  | 'dar_mao'
  // Character signature acts
  | 'plie'
  | 'arabesque'
  | 'soprar_coracao'
  | 'voo_curto'
  | 'cavar'
  | 'remar'
  | 'rir_barriga'
  | 'gravidade_zero'
  | 'nadar'
  | 'cabeca_360'
  | 'voar_vassoura'
  | 'atravessar_fade'
  | 'coroa_cai'
  | 'espreguicar'
  | 'tropecar'
  | 'malabares'
  | 'tremer_frio'
  | 'derreter'
  | 'cambalhota';

export type EmotionId =
  | 'neutro'
  | 'feliz'
  | 'surpreso'
  | 'sonolento'
  | 'apaixonado'
  | 'travesso'
  | 'tonto'
  | 'rindo';

export type BackdropId =
  | 'bosque'
  | 'reino'
  | 'oceano'
  | 'espaco'
  | 'circo'
  | 'praia'
  | 'neve'
  | 'natal'
  | 'fazenda'
  | 'castelo_interior'
  | 'floresta_noite'
  | 'cidade'
  | 'escola'
  | 'cozinha';

export type FloorId =
  | 'padrao'
  | 'grama'
  | 'areia'
  | 'neve'
  | 'tabuas'
  | 'agua'
  | 'nuvem'
  | 'pedra'
  | 'picadeiro'
  | 'rua';

export type LightingId = 'dia' | 'entardecer' | 'noite' | 'holofote';

export type StageMark =
  | 'coxia-esquerda'
  | 'esquerda'
  | 'centro-esquerda'
  | 'centro'
  | 'centro-direita'
  | 'direita'
  | 'coxia-direita';

export type StageDepth = 'fundo' | 'meio' | 'frente';

export type SceneTransition = 'curtain' | 'slide' | 'cut';

export type EntryMode =
  | 'presente'
  | 'corda'
  | 'coxia-esq'
  | 'coxia-dir'
  | 'pulo'
  | 'giro'
  | 'esconder'
  | 'correndo'
  | 'objeto'
  | 'reverencia'
  | 'fila'
  | 'troca';

export type ExitMode =
  | 'nenhuma'
  | 'corda'
  | 'coxia-esq'
  | 'coxia-dir'
  | 'correndo'
  | 'reverencia'
  | 'pulo'
  | 'giro'
  | 'esconder';

export type EffectType =
  | 'confete'
  | 'aplausos'
  | 'bolhas'
  | 'coracoes'
  | 'notas'
  | 'estrelinhas'
  | 'poeira'
  | 'neve'
  | 'folhas'
  | 'petalas'
  | 'arcoBaloes'
  | 'luzBaixa'
  | 'luzNormal'
  | 'cortinaFechar'
  | 'cortinaAbrir';

export type HeldPropId =
  | 'none'
  | 'guardachuva'
  | 'balao_mao'
  | 'varinha'
  | 'espada'
  | 'microfone'
  | 'binoculo'
  | 'lanterna'
  | 'coroa';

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
  signatureActs: ActId[];
}

export interface PropDef {
  id: PropId;
  name: string;
  dot: string;
  defaultY: number; // normalized 0..1 on stage
  baseScale: number;
  category: 'ceu' | 'cenario' | 'interativo' | 'magia';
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
  defaultFloor: FloorId;
  defaultAmbient?: 'neve' | 'folhas' | 'petalas' | 'bolhas' | 'nenhum';
}

export interface FloorDef {
  id: FloorId;
  name: string;
  topColor: string;
  bottomColor: string;
  accentColor: string;
}

export interface ActDef {
  id: ActId;
  label: string;
  short: string;
  group: 'geral' | 'par' | 'assinatura';
  owner?: PuppetId;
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
  y: number; // 0..1 normalized stage target y
  zOrder: number;
  depth: StageDepth;
  scale: number;
  flip: 1 | -1;
  act: ActId;
  emotion: EmotionId;
  speech: string;
  heldProp: HeldPropId;
  wearingCrown: boolean;
  // Rope / entry-exit animation state
  ropeDown: boolean;
  dropY: number; // -1 = pulled up off-screen, 0 = at target y
  dropVy: number;
  tug: number;
  tugV: number;
  phase: number;
  swayPhase: number;
  alpha: number; // for ghost fade / hide
  extraSpin: number; // continuous spin angle for giro/cambalhota
  runDustTimer: number;
  showCountBadge?: number; // visual 1, 2, 3 during fila entry
  arms: [LimbState, LimbState];
  legs: [LimbState, LimbState];
  landCooldown: number;
  bowCooldown: number;
  isWalking: boolean;
  headLookAngle: number; // look up/down tilt
  blinkSeed: number;
  scriptRopeActive: boolean; // whether to draw rope during scripted drop/rise
  scriptTargetX?: number;
  scriptHighlight?: boolean;
  scriptHiddenBehindFront?: boolean;
}

export interface StageProp {
  uid: string;
  defId: PropId;
  label: string;
  x: number; // 0..1
  y: number; // 0..1 target height
  scale: number;
  layer: StageDepth;
  ropeDown: boolean;
  dropY: number; // -1 = retracted up, 0 = at target
  dropVy: number;
  tug: number;
  tugV: number;
  swayPhase: number;
  flip: 1 | -1;
  burstTick: number;
  textLabel?: string; // for placa
  openProgress?: number; // 0..1 for porta/janela/livro_gigante/bau/mapa/guardachuva
  tintColor?: string; // for varinha color change
  scriptRopeVisible?: boolean;
  tilt?: number; // for gangorra
}

export interface StorySceneSnapshot {
  id: string;
  title: string;
  backdrop: BackdropId;
  floor: FloorId;
  lighting: LightingId;
  curtainOpen: number;
  puppets: Array<{
    uid: string;
    defId: PuppetId;
    label: string;
    x: number;
    y: number;
    depth: StageDepth;
    scale: number;
    flip: 1 | -1;
    act: ActId;
    emotion: EmotionId;
    speech: string;
    heldProp: HeldPropId;
    wearingCrown: boolean;
    ropeDown: boolean;
  }>;
  props: Array<{
    uid: string;
    defId: PropId;
    label: string;
    x: number;
    y: number;
    scale: number;
    layer: StageDepth;
    ropeDown: boolean;
    flip: 1 | -1;
    textLabel?: string;
  }>;
}

export interface StudioSettings {
  playing: boolean;
  speed: number;
  backdrop: BackdropId;
  floor: FloorId;
  lighting: LightingId;
  spotlightTargetUid: string | null;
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
  paperBorder: number; // 0.3 .. 1.7
  paperShadow: number; // 0 .. 1.6
  ropeThickness: number; // 0.5 .. 2.2
  soundEnabled: boolean;
  ariaVoiceEnabled: boolean;
  musicStyle: number;
  musicVolume: number;
  recordingFhd: boolean; // 1920x1080 toggle
}

// ---------- Declarative Episode Script Format ----------

export interface CharacterActionBeat {
  t: number; // seconds relative to scene start
  duration?: number; // optional duration override
  act?: ActId;
  repeat?: number;
  toMark?: StageMark;
  toX?: number;
  speed?: number; // normalized stage units per second (default ~0.22)
  lookAt?: string; // character id or alias or prop id
  with?: string; // partner character id/alias for pair acts (abracar, gangorra, dar_mao, rodinha)
  emotion?: EmotionId;
  heldProp?: HeldPropId;
  wearingCrown?: boolean;
  speech?: string;
  speechDuration?: number;
}

export interface SceneCharacterScript {
  id: PuppetId;
  alias?: string;
  mark?: StageMark;
  x?: number; // 0..1 fine adjustment
  depth?: StageDepth;
  scale?: number;
  flip?: 1 | -1;
  lookAt?: string;
  emotion?: EmotionId;
  heldProp?: HeldPropId;
  wearingCrown?: boolean;
  initialAct?: ActId;
  entry?: EntryMode;
  entryAt?: number; // default 0
  entryDuration?: number;
  entryFromProp?: PropId;
  queueIndex?: number; // 1, 2, 3 badge for fila entry
  exit?: ExitMode;
  exitAt?: number; // relative seconds from scene start
  exitDuration?: number;
  swapToCrown?: boolean; // for troca entry
  actions?: CharacterActionBeat[];
}

export interface ScenePropScript {
  uid?: string;
  id: PropId;
  mark?: StageMark;
  x?: number;
  y?: number;
  scale?: number;
  layer?: StageDepth;
  enterAt?: number; // seconds relative to scene start (default 0)
  exitAt?: number;
  openAt?: number; // seconds to open porta/janela/bau/livro/mapa
  openCloseDuration?: number;
  textLabel?: string; // for placa
  tintColor?: string;
  useRope?: boolean;
}

export interface SceneNarrationCue {
  t: number; // seconds relative to scene start
  text: string;
  duration?: number; // fallback subtitle display time
}

export interface SceneCameraCue {
  t: number;
  focus: string; // 'wide' | character id/alias | prop id/uid
  zoom: number; // 1.0 .. 1.85
  cut?: boolean; // true = instant teleport cut (camera rule!)
  follow?: boolean; // pan gently following moving target
}

export interface SceneEffectCue {
  t: number;
  type: EffectType;
  target?: string; // optional character/prop id/alias
  duration?: number;
}

export interface SceneScript {
  id: string;
  title: string;
  duration: number; // seconds
  backdrop: BackdropId;
  floor?: FloorId;
  lighting?: LightingId;
  spotlightTarget?: string;
  transition?: SceneTransition;
  characters: SceneCharacterScript[];
  objects?: ScenePropScript[];
  narration?: SceneNarrationCue[];
  camera?: SceneCameraCue[];
  effects?: SceneEffectCue[];
}

export interface EpisodeScript {
  id: string;
  title: string;
  subtitle: string;
  castSummary: PuppetId[];
  scenes: SceneScript[];
}

export interface ValidationIssue {
  severity: 'error' | 'warning';
  sceneId: string;
  sceneTitle: string;
  message: string;
}

export interface CameraState {
  centerX: number; // normalized 0..1
  centerY: number; // normalized 0..1
  zoom: number; // 1.0..1.9
  targetX: number;
  targetY: number;
  targetZoom: number;
}

export type StudioMode = 'episodio' | 'livre';
