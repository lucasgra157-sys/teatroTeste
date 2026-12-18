import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Camera,
  Clapperboard,
  Download,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Sparkles,
  Square,
  Theater,
  Users,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ariaVoice } from './audio/ariaVoice';
import { soundEngine } from './audio/soundEngine';
import { EpisodeBar } from './components/EpisodeBar';
import { SidebarPanel, StudioTab } from './components/SidebarPanel';
import { StageCanvas, StageCanvasHandle } from './components/StageCanvas';
import { DEFAULT_SETTINGS, DEPTH_PRESETS, PROP_BY_ID, PUPPET_BY_ID, PUPPET_CATALOG } from './data/catalog';
import { EPISODE_LIBRARY, generateRandomEpisode } from './data/episodes';
import { getEpisodeTotalDuration, validateEpisodeScript } from './engine/scriptValidator';
import {
  ActId,
  EmotionId,
  EpisodeScript,
  HeldPropId,
  LimbState,
  PropId,
  PuppetId,
  StageDepth,
  StageProp,
  StagePuppet,
  StudioMode,
  StudioSettings,
} from './types/studio';

let uidCounter = 100;
const nextUid = (prefix: string) => `${prefix}-${++uidCounter}`;

function emptyLimb(): LimbState {
  return { a1: 0, a2: 0, v1: 0, v2: 0, hold: null, ik: null };
}

function createStagePuppet(
  defId: PuppetId,
  opts: Partial<{
    uid: string;
    label: string;
    x: number;
    y: number;
    depth: StageDepth;
    zOrder: number;
    scale: number;
    flip: 1 | -1;
    act: ActId;
    emotion: EmotionId;
    heldProp: HeldPropId;
    wearingCrown: boolean;
    speech: string;
    ropeDown: boolean;
    startRaised: boolean;
  }> = {}
): StagePuppet {
  const def = PUPPET_BY_ID[defId] || PUPPET_CATALOG[0];
  const depth = opts.depth ?? 'meio';
  const dPreset = DEPTH_PRESETS[depth];
  const startRaised = opts.startRaised ?? true;
  return {
    uid: opts.uid || nextUid('puppet'),
    defId,
    label: opts.label || def.name,
    x: opts.x ?? 0.5,
    y: opts.y ?? dPreset.y,
    depth,
    zOrder: opts.zOrder ?? ++uidCounter,
    scale: opts.scale ?? dPreset.scale,
    flip: opts.flip ?? 1,
    act: opts.act ?? def.defaultAct,
    emotion: opts.emotion ?? 'feliz',
    speech: opts.speech ?? '',
    heldProp: opts.heldProp ?? 'none',
    wearingCrown: opts.wearingCrown ?? defId === 'rei',
    ropeDown: opts.ropeDown ?? true,
    dropY: startRaised ? -1.05 : 0,
    dropVy: 0,
    tug: 0,
    tugV: 0,
    phase: Math.random() * 8,
    swayPhase: Math.random() * 6,
    alpha: 1,
    extraSpin: 0,
    runDustTimer: 0,
    arms: [emptyLimb(), emptyLimb()],
    legs: [emptyLimb(), emptyLimb()],
    landCooldown: 0,
    bowCooldown: 0,
    isWalking: false,
    headLookAngle: 0,
    blinkSeed: Math.random(),
    scriptRopeActive: true,
  };
}

function createStageProp(
  defId: PropId,
  opts: Partial<{
    uid: string;
    label: string;
    x: number;
    y: number;
    scale: number;
    layer: StageDepth;
    ropeDown: boolean;
    flip: 1 | -1;
    startRaised: boolean;
    textLabel: string;
  }> = {}
): StageProp {
  const def = PROP_BY_ID[defId] || PROP_BY_ID.sol;
  const startRaised = opts.startRaised ?? true;
  return {
    uid: opts.uid || nextUid('prop'),
    defId,
    label: opts.label || def.name,
    x: opts.x ?? 0.5,
    y: opts.y ?? def.defaultY,
    scale: opts.scale ?? 1,
    layer: opts.layer ?? (def.category === 'ceu' ? 'fundo' : 'meio'),
    ropeDown: opts.ropeDown ?? true,
    dropY: startRaised ? -1.05 : 0,
    dropVy: 0,
    tug: 0,
    tugV: 0,
    swayPhase: Math.random() * 6,
    flip: opts.flip ?? 1,
    burstTick: 0,
    textLabel: opts.textLabel,
    openProgress: 0,
    scriptRopeVisible: true,
  };
}

function buildDefaultFreeCast(): StagePuppet[] {
  return [
    createStagePuppet('arlequim', { x: 0.23, act: 'danca', speech: 'Bem-vindos!', startRaised: true }),
    createStagePuppet('bailarina', { x: 0.42, act: 'piao', startRaised: true }),
    createStagePuppet('dragao', { x: 0.62, flip: -1, act: 'salto', startRaised: true }),
    createStagePuppet('coelho', { x: 0.79, flip: -1, act: 'aceno', speech: 'Olá, turma!', startRaised: true }),
  ];
}

function buildDefaultFreeProps(): StageProp[] {
  return [
    createStageProp('sol', { x: 0.16, y: 0.21, layer: 'fundo', startRaised: true }),
    createStageProp('nuvem', { x: 0.83, y: 0.22, layer: 'fundo', startRaised: true }),
    createStageProp('presente', { x: 0.51, y: 0.71, scale: 0.9, layer: 'meio', startRaised: true }),
  ];
}

export default function App() {
  const stageRef = useRef<StageCanvasHandle | null>(null);

  const [mode, setMode] = useState<StudioMode>('episodio');
  const [episodeLibrary, setEpisodeLibrary] = useState<EpisodeScript[]>(EPISODE_LIBRARY);
  const [activeEpisode, setActiveEpisode] = useState<EpisodeScript>(EPISODE_LIBRARY[0]);
  const [epSceneIndex, setEpSceneIndex] = useState(0);
  const [epSceneElapsed, setEpSceneElapsed] = useState(0);
  const [epTotalElapsed, setEpTotalElapsed] = useState(0);
  const [epPlaying, setEpPlaying] = useState(true);
  const [rehearsalMode, setRehearsalMode] = useState(false);

  const [puppets, setPuppets] = useState<StagePuppet[]>(() => buildDefaultFreeCast());
  const [propsList, setPropsList] = useState<StageProp[]>(() => buildDefaultFreeProps());
  const [settings, setSettings] = useState<StudioSettings>(DEFAULT_SETTINGS);
  const [activeTab, setActiveTab] = useState<StudioTab>('roteiro');
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [selectedKind, setSelectedKind] = useState<'puppet' | 'prop' | null>(null);
  const [theaterMode, setTheaterMode] = useState(false);
  const [channelName, setChannelName] = useState<string>(() => {
    try {
      return localStorage.getItem('papelino_channel_name') || 'Estúdio Papelino';
    } catch {
      return 'Estúdio Papelino';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('papelino_channel_name', channelName);
    } catch {
      // ignore storage errors
    }
  }, [channelName]);

  const [recState, setRecState] = useState<{
    recording: boolean;
    elapsed: number;
    videoUrl: string | null;
    filename: string;
  }>({
    recording: false,
    elapsed: 0,
    videoUrl: null,
    filename: '',
  });

  const validationIssues = useMemo(
    () => validateEpisodeScript(activeEpisode),
    [activeEpisode]
  );
  const epTotalDuration = useMemo(
    () => getEpisodeTotalDuration(activeEpisode),
    [activeEpisode]
  );

  // Sync audio settings
  useEffect(() => {
    soundEngine.setEnabled(settings.soundEnabled);
  }, [settings.soundEnabled]);

  useEffect(() => {
    soundEngine.setStyle(settings.musicStyle);
  }, [settings.musicStyle]);

  useEffect(() => {
    soundEngine.setVolume(settings.musicVolume);
  }, [settings.musicVolume]);

  const handleEpisodeProgress = useCallback((idx: number, scEl: number, totEl: number) => {
    setEpSceneIndex(idx);
    setEpSceneElapsed(scEl);
    setEpTotalElapsed(totEl);
  }, []);

  const handleEpisodeSceneChange = useCallback((idx: number) => {
    setEpSceneIndex(idx);
    setEpSceneElapsed(0);
  }, []);

  const handleEpisodeFinished = useCallback(() => {
    setEpPlaying(false);
    ariaVoice.cancel();
  }, []);

  const handleSelectEpisode = (ep: EpisodeScript) => {
    soundEngine.unlock();
    ariaVoice.cancel();
    setActiveEpisode(ep);
    setEpSceneIndex(0);
    setEpSceneElapsed(0);
    setEpTotalElapsed(0);
    setEpPlaying(true);
  };

  const handleRandomEpisode = () => {
    soundEngine.unlock();
    const randomEp = generateRandomEpisode();
    setEpisodeLibrary((prev) => [randomEp, ...prev.slice(0, 7)]);
    handleSelectEpisode(randomEp);
    soundEngine.pluck(640, 0.25);
  };

  const handleApplyCustomJson = (jsonText: string): string | null => {
    try {
      const parsed = JSON.parse(jsonText) as EpisodeScript;
      if (!parsed || !Array.isArray(parsed.scenes) || parsed.scenes.length === 0) {
        return 'O roteiro precisa ter uma lista "scenes" com pelo menos 1 cena.';
      }
      const ep: EpisodeScript = {
        id: parsed.id || `custom-${Date.now()}`,
        title: parsed.title || 'Episódio Personalizado',
        subtitle: parsed.subtitle || 'Carregado pelo editor de roteiro',
        castSummary: Array.isArray(parsed.castSummary) ? parsed.castSummary : [],
        scenes: parsed.scenes,
      };
      handleSelectEpisode(ep);
      setMode('episodio');
      return null;
    } catch (e) {
      return `JSON inválido: ${(e as Error).message}`;
    }
  };

  const handleSwitchMode = (nextMode: StudioMode) => {
    soundEngine.unlock();
    setMode(nextMode);
    if (nextMode === 'livre') {
      ariaVoice.cancel();
      if (activeTab === 'roteiro') setActiveTab('elenco');
    } else {
      setActiveTab('roteiro');
    }
  };

  const handleSelectItem = useCallback((uid: string, kind: 'puppet' | 'prop') => {
    setSelectedUid(uid);
    setSelectedKind(kind);
  }, []);

  const handleAddPuppet = (id: PuppetId) => {
    soundEngine.unlock();
    const def = PUPPET_BY_ID[id];
    const existingCount = puppets.filter((p) => p.defId === id).length;
    const xSlot = 0.18 + ((puppets.length * 0.17) % 0.68);
    const newPuppet = createStagePuppet(id, {
      label: existingCount > 0 ? `${def.name} ${existingCount + 1}` : def.name,
      x: xSlot,
      ropeDown: true,
      startRaised: true,
    });
    setPuppets((prev) => [...prev, newPuppet]);
    setSelectedUid(newPuppet.uid);
    setSelectedKind('puppet');
    setMode('livre');
    soundEngine.whoosh(true);
  };

  const handleRemovePuppet = (uid: string) => {
    soundEngine.unlock();
    setPuppets((prev) => {
      const next = prev.filter((p) => p.uid !== uid);
      if (selectedUid === uid) {
        setSelectedUid(next[0]?.uid || null);
        setSelectedKind(next[0] ? 'puppet' : null);
      }
      return next;
    });
    soundEngine.pluck(260, 0.22);
  };

  const handleUpdatePuppet = (uid: string, patch: Partial<StagePuppet>) => {
    soundEngine.unlock();
    if (patch.ropeDown !== undefined) soundEngine.whoosh(patch.ropeDown);
    setPuppets((prev) => prev.map((p) => (p.uid === uid ? { ...p, ...patch } : p)));
  };

  const handleTugPuppet = (uid: string) => {
    soundEngine.unlock();
    soundEngine.pluck(440, 0.28);
    setPuppets((prev) =>
      prev.map((p) => {
        if (p.uid !== uid) return p;
        p.tugV += 4.5;
        p.arms.concat(p.legs).forEach((l) => {
          l.v1 += (Math.random() - 0.5) * 8;
          l.v2 += (Math.random() - 0.5) * 8;
        });
        return { ...p };
      })
    );
  };

  const handleAddProp = (id: PropId) => {
    soundEngine.unlock();
    const def = PROP_BY_ID[id];
    const xSlot = 0.2 + ((propsList.length * 0.19) % 0.65);
    const newProp = createStageProp(id, {
      x: xSlot,
      y: def.defaultY,
      ropeDown: true,
      startRaised: true,
    });
    setPropsList((prev) => [...prev, newProp]);
    setSelectedUid(newProp.uid);
    setSelectedKind('prop');
    setMode('livre');
    soundEngine.whoosh(true);
  };

  const handleRemoveProp = (uid: string) => {
    soundEngine.unlock();
    setPropsList((prev) => {
      const next = prev.filter((p) => p.uid !== uid);
      if (selectedUid === uid) {
        setSelectedUid(next[0]?.uid || null);
        setSelectedKind(next[0] ? 'prop' : null);
      }
      return next;
    });
    soundEngine.pluck(260, 0.2);
  };

  const handleUpdateProp = (uid: string, patch: Partial<StageProp>) => {
    soundEngine.unlock();
    if (patch.ropeDown !== undefined) soundEngine.whoosh(patch.ropeDown);
    setPropsList((prev) => prev.map((p) => (p.uid === uid ? { ...p, ...patch } : p)));
  };

  const handleTugProp = (uid: string) => {
    soundEngine.unlock();
    soundEngine.pluck(580, 0.28);
    setPropsList((prev) =>
      prev.map((p) => {
        if (p.uid !== uid) return p;
        p.tugV += 4.8;
        if (p.defId === 'presente') {
          stageRef.current?.triggerConfetti(p.x * 1280, p.y * 720, 40);
          soundEngine.applause();
        }
        return { ...p };
      })
    );
  };

  const handleSetAllRopes = (down: boolean) => {
    soundEngine.unlock();
    soundEngine.whoosh(down);
    setPuppets((prev) => prev.map((p) => ({ ...p, ropeDown: down })));
    setPropsList((prev) => prev.map((pr) => ({ ...pr, ropeDown: down })));
  };

  const handleResetCast = () => {
    soundEngine.unlock();
    const nextP = buildDefaultFreeCast();
    setPuppets(nextP);
    setSelectedUid(nextP[0]?.uid || null);
    setSelectedKind('puppet');
    soundEngine.whoosh(true);
  };

  const handleUpdateSettings = (patch: Partial<StudioSettings>) => {
    soundEngine.unlock();
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const handleToggleRecording = () => {
    soundEngine.unlock();
    if (recState.recording) {
      stageRef.current?.stopRecording();
    } else {
      if (recState.videoUrl) URL.revokeObjectURL(recState.videoUrl);
      setRecState((prev) => ({ ...prev, videoUrl: null, filename: '' }));
      stageRef.current?.startRecording(settings.showCurtains);
    }
  };

  const handleRecordingStateChange = useCallback(
    (recording: boolean, elapsed: number, url?: string, filename?: string) => {
      setRecState((prev) => ({
        recording,
        elapsed,
        videoUrl: url ?? prev.videoUrl,
        filename: filename ?? prev.filename,
      }));
    },
    []
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toUpperCase() || '';
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(tag)) return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (mode === 'episodio') setEpPlaying((p) => !p);
        else setSettings((prev) => ({ ...prev, playing: !prev.playing }));
      } else if (e.code === 'KeyC' && mode === 'livre') {
        setSettings((prev) => {
          const nextOpen = prev.curtainOpen > 0.5 ? 0 : 1;
          soundEngine.whoosh(nextOpen === 1);
          return { ...prev, curtainOpen: nextOpen };
        });
      } else if (e.code === 'Escape' && theaterMode) {
        setTheaterMode(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [theaterMode, mode]);

  const formatTimer = (sec: number) => {
    const s = Math.max(0, Math.floor(sec));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-[#FAF6EE] text-[#1E1B2E]">
      {/* Top Studio Bar */}
      <header className="h-14 shrink-0 px-4 lg:px-6 bg-white border-b border-[#E5DEC9] flex items-center justify-between gap-4">
        <span className="font-display text-lg lg:text-xl font-bold tracking-tight text-[#1E1B2E] whitespace-nowrap shrink-0">
          Estúdio Papelino
        </span>

        {/* Mode Switcher */}
        <nav
          aria-label="Modo do estúdio"
          className="flex items-center gap-1 p-1 bg-[#FAF7F0] border border-[#ECE6D5] rounded-xl shrink-0"
        >
          <button
            type="button"
            onClick={() => handleSwitchMode('episodio')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'episodio'
                ? 'bg-white text-[#1E1B2E] shadow-xs border border-[#E5DEC9]'
                : 'text-[#645D75] hover:text-[#1E1B2E]'
            }`}
          >
            <Clapperboard className="w-3.5 h-3.5 text-[#E11D48]" />
            <span>Episódio</span>
          </button>

          <button
            type="button"
            onClick={() => handleSwitchMode('livre')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'livre'
                ? 'bg-white text-[#1E1B2E] shadow-xs border border-[#E5DEC9]'
                : 'text-[#645D75] hover:text-[#1E1B2E]'
            }`}
          >
            <Users className="w-3.5 h-3.5 text-[#0D9488]" />
            <span>Palco Livre</span>
          </button>
        </nav>

        {/* Primary Action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleToggleRecording}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              recState.recording
                ? 'bg-[#1E1B2E] text-white hover:bg-[#332E4A]'
                : 'bg-[#E11D48] text-white hover:bg-[#BE123C]'
            }`}
          >
            {recState.recording ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" />
                <span className="tabular-nums">Parar ({formatTimer(recState.elapsed)})</span>
              </>
            ) : (
              <>
                <Video className="w-3.5 h-3.5" />
                <span>{settings.recordingFhd ? 'Gravar 1080p' : 'Gravar Vídeo'}</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main Studio Workspace */}
      <main className="flex-1 min-h-0 p-3 lg:p-5 flex flex-col lg:flex-row gap-4 lg:gap-5 max-w-[1600px] w-full mx-auto">
        {/* Left / Center: 16:9 2D Stage + Timeline/Transport */}
        <section className="flex-1 min-w-0 flex flex-col justify-center gap-3">
          <div
            className={`relative w-full aspect-video bg-[#1E1B2E] rounded-2xl p-1.5 shadow-md border border-[#D8CEBA] ${
              theaterMode ? 'max-h-[80vh] mx-auto' : ''
            }`}
          >
            <StageCanvas
              ref={stageRef}
              mode={mode}
              puppets={puppets}
              propsList={propsList}
              settings={settings}
              selectedUid={selectedUid}
              selectedKind={selectedKind}
              onSelect={handleSelectItem}
              onMutateBackdropCurtain={(open) =>
                setSettings((prev) => ({ ...prev, curtainOpen: open }))
              }
              onRecordingStateChange={handleRecordingStateChange}
              episode={activeEpisode}
              episodeSceneIndex={epSceneIndex}
              episodePlaying={epPlaying}
              rehearsalMode={rehearsalMode}
              onEpisodeProgress={handleEpisodeProgress}
              onEpisodeSceneChange={handleEpisodeSceneChange}
              onEpisodeFinished={handleEpisodeFinished}
            />
          </div>

          {mode === 'episodio' ? (
            <EpisodeBar
              episode={activeEpisode}
              sceneIndex={epSceneIndex}
              sceneElapsed={epSceneElapsed}
              totalElapsed={epTotalElapsed}
              totalDuration={epTotalDuration}
              playing={epPlaying}
              rehearsalMode={rehearsalMode}
              recording={recState.recording}
              validationIssues={validationIssues}
              onTogglePlay={() => {
                soundEngine.unlock();
                setEpPlaying((p) => !p);
              }}
              onPrevScene={() => {
                soundEngine.unlock();
                stageRef.current?.seekToScene(Math.max(0, epSceneIndex - 1));
              }}
              onNextScene={() => {
                soundEngine.unlock();
                stageRef.current?.seekToScene(Math.min(activeEpisode.scenes.length - 1, epSceneIndex + 1));
              }}
              onJumpToScene={(idx) => {
                soundEngine.unlock();
                stageRef.current?.seekToScene(idx);
              }}
              onToggleRehearsal={() => {
                soundEngine.unlock();
                setRehearsalMode((r) => !r);
              }}
              onOpenScriptTab={() => {
                setTheaterMode(false);
                setActiveTab('roteiro');
              }}
            />
          ) : (
            <div className="bg-white border border-[#E5DEC9] rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleUpdateSettings({ playing: !settings.playing })}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#FAF7F0] hover:bg-[#F3ECE0] border border-[#E5DEC9] text-[#1E1B2E] whitespace-nowrap cursor-pointer"
                >
                  {settings.playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{settings.playing ? 'Pausar' : 'Animar'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSetAllRopes(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#FAF7F0] hover:bg-[#F3ECE0] border border-[#E5DEC9] text-[#1E1B2E] whitespace-nowrap cursor-pointer"
                >
                  <ArrowDownToLine className="w-3.5 h-3.5 text-[#0D9488]" />
                  <span>Descer todos</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSetAllRopes(false)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#FAF7F0] hover:bg-[#F3ECE0] border border-[#E5DEC9] text-[#1E1B2E] whitespace-nowrap cursor-pointer"
                >
                  <ArrowUpFromLine className="w-3.5 h-3.5 text-[#D97706]" />
                  <span>Subir todos</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextOpen = settings.curtainOpen > 0.5 ? 0 : 1;
                    soundEngine.whoosh(nextOpen === 1);
                    handleUpdateSettings({ curtainOpen: nextOpen });
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#FAF7F0] hover:bg-[#F3ECE0] border border-[#E5DEC9] text-[#1E1B2E] whitespace-nowrap cursor-pointer"
                >
                  <Theater className="w-3.5 h-3.5 text-[#E11D48]" />
                  <span>{settings.curtainOpen > 0.5 ? 'Fechar cortina' : 'Abrir cortina'}</span>
                </button>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.unlock();
                    soundEngine.applause();
                    stageRef.current?.triggerConfetti();
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#FAF7F0] hover:bg-[#F3ECE0] border border-[#E5DEC9] text-[#1E1B2E] whitespace-nowrap cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#F59E0B]" />
                  <span>Confete</span>
                </button>
              </div>
            </div>
          )}

          {/* Secondary Utility Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#645D75]">
            <span>
              {mode === 'episodio'
                ? `${activeEpisode.title} · Use Ensaio 2× para revisar movimentos sem gastar voz`
                : 'Arraste mãos e pés para articular · arraste boneco ou objeto para mover · clique para puxar a corda'}
            </span>

            <div className="flex items-center gap-2">
              {recState.videoUrl && (
                <a
                  href={recState.videoUrl}
                  download={recState.filename}
                  className="inline-flex items-center gap-1.5 font-bold text-[#0D9488] hover:underline"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Baixar vídeo ({formatTimer(recState.elapsed)})</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => stageRef.current?.capturePhoto()}
                className="inline-flex items-center gap-1 font-bold text-[#1E1B2E] hover:text-[#E11D48] cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>PNG</span>
              </button>
              <button
                type="button"
                onClick={() => handleUpdateSettings({ soundEnabled: !settings.soundEnabled })}
                title={settings.soundEnabled ? 'Desligar som' : 'Ligar som'}
                className="p-1.5 rounded-lg hover:bg-white border border-transparent hover:border-[#E5DEC9] cursor-pointer"
              >
                {settings.soundEnabled ? (
                  <Volume2 className="w-3.5 h-3.5 text-[#0D9488]" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5 text-[#645D75]" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setTheaterMode((v) => !v)}
                title={theaterMode ? 'Mostrar painel lateral' : 'Expandir palco'}
                className="p-1.5 rounded-lg hover:bg-white border border-transparent hover:border-[#E5DEC9] cursor-pointer"
              >
                {theaterMode ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        </section>

        {/* Right: Studio Controls Sidebar */}
        {!theaterMode && (
          <SidebarPanel
            activeTab={activeTab}
            onTabChange={setActiveTab}
            puppets={puppets}
            propsList={propsList}
            selectedUid={selectedUid}
            selectedKind={selectedKind}
            settings={settings}
            onSelect={handleSelectItem}
            onAddPuppet={handleAddPuppet}
            onRemovePuppet={handleRemovePuppet}
            onUpdatePuppet={handleUpdatePuppet}
            onTugPuppet={handleTugPuppet}
            onAddProp={handleAddProp}
            onRemoveProp={handleRemoveProp}
            onUpdateProp={handleUpdateProp}
            onTugProp={handleTugProp}
            onUpdateSettings={handleUpdateSettings}
            onSetAllRopes={handleSetAllRopes}
            onResetCast={handleResetCast}
            episodeLibrary={episodeLibrary}
            activeEpisode={activeEpisode}
            validationIssues={validationIssues}
            onSelectEpisode={handleSelectEpisode}
            onRandomEpisode={handleRandomEpisode}
            onApplyCustomJson={handleApplyCustomJson}
            onSwitchToEpisodeMode={() => setMode('episodio')}
            mode={mode}
            channelName={channelName}
            onChannelNameChange={setChannelName}
          />
        )}
      </main>
    </div>
  );
}
