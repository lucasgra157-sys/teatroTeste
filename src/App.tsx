import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Camera,
  Download,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Plus,
  Sparkles,
  Square,
  Theater,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import { SidebarPanel, StudioTab } from './components/SidebarPanel';
import { StageCanvas, StageCanvasHandle } from './components/StageCanvas';
import { DEFAULT_SETTINGS, PROP_BY_ID, PUPPET_BY_ID, PUPPET_CATALOG } from './data/catalog';
import {
  ActId,
  LimbState,
  PropId,
  PuppetId,
  StageProp,
  StagePuppet,
  StorySceneSnapshot,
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
    zOrder: number;
    scale: number;
    flip: 1 | -1;
    act: ActId;
    speech: string;
    ropeDown: boolean;
    startRaised: boolean;
  }> = {}
): StagePuppet {
  const def = PUPPET_BY_ID[defId] || PUPPET_CATALOG[0];
  const startRaised = opts.startRaised ?? true;
  return {
    uid: opts.uid || nextUid('puppet'),
    defId,
    label: opts.label || def.name,
    x: opts.x ?? 0.5,
    y: opts.y ?? 0.68,
    zOrder: opts.zOrder ?? ++uidCounter,
    scale: opts.scale ?? 1,
    flip: opts.flip ?? 1,
    act: opts.act ?? def.defaultAct,
    speech: opts.speech ?? '',
    ropeDown: opts.ropeDown ?? true,
    dropY: startRaised ? -1.05 : 0,
    dropVy: 0,
    tug: 0,
    tugV: 0,
    phase: Math.random() * 8,
    swayPhase: Math.random() * 6,
    arms: [emptyLimb(), emptyLimb()],
    legs: [emptyLimb(), emptyLimb()],
    landCooldown: 0,
    bowCooldown: 0,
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
    ropeDown: boolean;
    flip: 1 | -1;
    startRaised: boolean;
  }> = {}
): StageProp {
  const def = PROP_BY_ID[defId];
  const startRaised = opts.startRaised ?? true;
  return {
    uid: opts.uid || nextUid('prop'),
    defId,
    label: opts.label || def.name,
    x: opts.x ?? 0.5,
    y: opts.y ?? def.defaultY,
    scale: opts.scale ?? 1,
    ropeDown: opts.ropeDown ?? true,
    dropY: startRaised ? -1.05 : 0,
    dropVy: 0,
    tug: 0,
    tugV: 0,
    swayPhase: Math.random() * 6,
    flip: opts.flip ?? 1,
    burstTick: 0,
  };
}

function createInitialScenes(): StorySceneSnapshot[] {
  return [
    {
      id: 'cena-1',
      title: 'Cena 1',
      backdrop: 'bosque',
      curtainOpen: 1,
      puppets: [
        {
          uid: 'p-init-1',
          defId: 'arlequim',
          label: 'Arlequim',
          x: 0.23,
          y: 0.69,
          scale: 1,
          flip: 1,
          act: 'danca',
          speech: 'Bem-vindos ao teatro!',
          ropeDown: true,
        },
        {
          uid: 'p-init-2',
          defId: 'bailarina',
          label: 'Bailarina',
          x: 0.42,
          y: 0.67,
          scale: 1,
          flip: 1,
          act: 'piao',
          speech: '',
          ropeDown: true,
        },
        {
          uid: 'p-init-3',
          defId: 'dragao',
          label: 'Dragãozinho',
          x: 0.62,
          y: 0.68,
          scale: 1,
          flip: -1,
          act: 'salto',
          speech: '',
          ropeDown: true,
        },
        {
          uid: 'p-init-4',
          defId: 'coelho',
          label: 'Coelhinho',
          x: 0.79,
          y: 0.69,
          scale: 0.96,
          flip: -1,
          act: 'aceno',
          speech: 'Olá, amiguinhos!',
          ropeDown: true,
        },
      ],
      props: [
        {
          uid: 'pr-init-1',
          defId: 'sol',
          label: 'Sol Sorridente',
          x: 0.16,
          y: 0.21,
          scale: 1,
          ropeDown: true,
          flip: 1,
        },
        {
          uid: 'pr-init-2',
          defId: 'nuvem',
          label: 'Nuvem Fofinha',
          x: 0.83,
          y: 0.22,
          scale: 0.95,
          ropeDown: true,
          flip: 1,
        },
        {
          uid: 'pr-init-3',
          defId: 'presente',
          label: 'Caixa Surpresa',
          x: 0.51,
          y: 0.73,
          scale: 0.85,
          ropeDown: true,
          flip: 1,
        },
      ],
    },
    {
      id: 'cena-2',
      title: 'Cena 2',
      backdrop: 'espaco',
      curtainOpen: 1,
      puppets: [
        {
          uid: 'p-s2-1',
          defId: 'astronauta',
          label: 'Astronauta',
          x: 0.34,
          y: 0.62,
          scale: 1.04,
          flip: 1,
          act: 'salto',
          speech: 'Rumo às estrelas!',
          ropeDown: true,
        },
        {
          uid: 'p-s2-2',
          defId: 'robo',
          label: 'Robô de Lata',
          x: 0.54,
          y: 0.68,
          scale: 1,
          flip: 1,
          act: 'marcha',
          speech: 'Bip-bop!',
          ropeDown: true,
        },
        {
          uid: 'p-s2-3',
          defId: 'fantasma',
          label: 'Fantasminha',
          x: 0.74,
          y: 0.58,
          scale: 0.98,
          flip: -1,
          act: 'danca',
          speech: '',
          ropeDown: true,
        },
      ],
      props: [
        {
          uid: 'pr-s2-1',
          defId: 'foguete',
          label: 'Foguete de Papel',
          x: 0.18,
          y: 0.34,
          scale: 1.05,
          ropeDown: true,
          flip: 1,
        },
        {
          uid: 'pr-s2-2',
          defId: 'lua',
          label: 'Lua Minguante',
          x: 0.84,
          y: 0.22,
          scale: 1,
          ropeDown: true,
          flip: 1,
        },
        {
          uid: 'pr-s2-3',
          defId: 'estrela',
          label: 'Estrela Dourada',
          x: 0.48,
          y: 0.22,
          scale: 0.9,
          ropeDown: true,
          flip: 1,
        },
      ],
    },
  ];
}

export default function App() {
  const stageRef = useRef<StageCanvasHandle | null>(null);
  const initialScenes = useRef<StorySceneSnapshot[]>(createInitialScenes());

  const [scenes, setScenes] = useState<StorySceneSnapshot[]>(initialScenes.current);
  const [activeSceneId, setActiveSceneId] = useState<string>(initialScenes.current[0].id);

  const [puppets, setPuppets] = useState<StagePuppet[]>(() =>
    initialScenes.current[0].puppets.map((p) =>
      createStagePuppet(p.defId, { ...p, startRaised: true })
    )
  );
  const [propsList, setPropsList] = useState<StageProp[]>(() =>
    initialScenes.current[0].props.map((pr) =>
      createStageProp(pr.defId, { ...pr, startRaised: true })
    )
  );

  const [settings, setSettings] = useState<StudioSettings>(DEFAULT_SETTINGS);
  const [activeTab, setActiveTab] = useState<StudioTab>('elenco');
  const [selectedUid, setSelectedUid] = useState<string | null>(
    initialScenes.current[0].puppets[0]?.uid || null
  );
  const [selectedKind, setSelectedKind] = useState<'puppet' | 'prop' | null>('puppet');
  const [theaterMode, setTheaterMode] = useState(false);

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

  // Keep audio engine synced
  useEffect(() => {
    soundEngine.setEnabled(settings.soundEnabled);
  }, [settings.soundEnabled]);

  useEffect(() => {
    soundEngine.setStyle(settings.musicStyle);
  }, [settings.musicStyle]);

  useEffect(() => {
    soundEngine.setVolume(settings.musicVolume);
  }, [settings.musicVolume]);

  // Helper to snapshot current stage into scenes array before switching
  const snapshotCurrentScene = useCallback(
    (list: StorySceneSnapshot[], sceneId: string): StorySceneSnapshot[] =>
      list.map((sc) =>
        sc.id !== sceneId
          ? sc
          : {
              ...sc,
              backdrop: settings.backdrop,
              curtainOpen: settings.curtainOpen,
              puppets: puppets.map((p) => ({
                uid: p.uid,
                defId: p.defId,
                label: p.label,
                x: p.x,
                y: p.y,
                scale: p.scale,
                flip: p.flip,
                act: p.act,
                speech: p.speech,
                ropeDown: p.ropeDown,
              })),
              props: propsList.map((pr) => ({
                uid: pr.uid,
                defId: pr.defId,
                label: pr.label,
                x: pr.x,
                y: pr.y,
                scale: pr.scale,
                ropeDown: pr.ropeDown,
                flip: pr.flip,
              })),
            }
      ),
    [puppets, propsList, settings.backdrop, settings.curtainOpen]
  );

  const handleSelectScene = (targetId: string) => {
    if (targetId === activeSceneId) return;
    soundEngine.unlock();
    const updated = snapshotCurrentScene(scenes, activeSceneId);
    const nextScene = updated.find((s) => s.id === targetId);
    if (!nextScene) return;

    setScenes(updated);
    setActiveSceneId(targetId);
    setSettings((prev) => ({
      ...prev,
      backdrop: nextScene.backdrop,
      curtainOpen: nextScene.curtainOpen,
    }));
    const newPuppets = nextScene.puppets.map((p) =>
      createStagePuppet(p.defId, { ...p, startRaised: true })
    );
    const newProps = nextScene.props.map((pr) =>
      createStageProp(pr.defId, { ...pr, startRaised: true })
    );
    setPuppets(newPuppets);
    setPropsList(newProps);
    setSelectedUid(newPuppets[0]?.uid || newProps[0]?.uid || null);
    setSelectedKind(newPuppets[0] ? 'puppet' : newProps[0] ? 'prop' : null);
    soundEngine.whoosh(true);
  };

  const handleAddScene = () => {
    soundEngine.unlock();
    const updated = snapshotCurrentScene(scenes, activeSceneId);
    const idx = updated.length + 1;
    const newId = `cena-${Date.now()}`;
    const newScene: StorySceneSnapshot = {
      id: newId,
      title: `Cena ${idx}`,
      backdrop: settings.backdrop,
      curtainOpen: 1,
      puppets: puppets.map((p) => ({
        uid: nextUid('puppet'),
        defId: p.defId,
        label: p.label,
        x: p.x,
        y: p.y,
        scale: p.scale,
        flip: p.flip,
        act: p.act,
        speech: '',
        ropeDown: true,
      })),
      props: propsList.map((pr) => ({
        uid: nextUid('prop'),
        defId: pr.defId,
        label: pr.label,
        x: pr.x,
        y: pr.y,
        scale: pr.scale,
        ropeDown: true,
        flip: pr.flip,
      })),
    };
    setScenes([...updated, newScene]);
    setActiveSceneId(newId);
    setPuppets(newScene.puppets.map((p) => createStagePuppet(p.defId, { ...p, startRaised: true })));
    setPropsList(newScene.props.map((pr) => createStageProp(pr.defId, { ...pr, startRaised: true })));
    soundEngine.pluck(620, 0.24);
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
      y: 0.68,
      ropeDown: true,
      startRaised: true,
    });
    setPuppets((prev) => [...prev, newPuppet]);
    setSelectedUid(newPuppet.uid);
    setSelectedKind('puppet');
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
    if (patch.ropeDown !== undefined) {
      soundEngine.whoosh(patch.ropeDown);
    }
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
    if (patch.ropeDown !== undefined) {
      soundEngine.whoosh(patch.ropeDown);
    }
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
    const s0 = createInitialScenes()[0];
    const nextP = s0.puppets.map((p) => createStagePuppet(p.defId, { ...p, startRaised: true }));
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
        setSettings((prev) => ({ ...prev, playing: !prev.playing }));
      } else if (e.code === 'KeyC') {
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
  }, [theaterMode]);

  const formatTimer = (sec: number) => {
    const s = Math.max(0, Math.floor(sec));
    const mm = Math.floor(s / 60);
    const ss = String(s % 60).padStart(2, '0');
    return `${mm}:${ss}`;
  };

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-[#FAF6EE] text-[#1E1B2E]">
      {/* Top Studio Bar: 3 clean zones */}
      <header className="h-14 shrink-0 px-4 lg:px-6 bg-white border-b border-[#E5DEC9] flex items-center justify-between gap-8">
        <span className="font-display text-lg lg:text-xl font-bold tracking-tight text-[#1E1B2E] whitespace-nowrap shrink-0">
          Estúdio Papelino
        </span>

        {/* Storyboard Scene Switcher */}
        <nav
          aria-label="Cenas da história"
          className="flex items-center gap-1 p-1 bg-[#FAF7F0] border border-[#ECE6D5] rounded-xl overflow-x-auto max-w-[44vw] sm:max-w-none"
        >
          {scenes.map((sc) => {
            const active = sc.id === activeSceneId;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => handleSelectScene(sc.id)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-[#1E1B2E] shadow-xs border border-[#E5DEC9]'
                    : 'text-[#645D75] hover:text-[#1E1B2E]'
                }`}
              >
                {sc.title}
              </button>
            );
          })}
          <button
            type="button"
            onClick={handleAddScene}
            title="Adicionar nova cena à história"
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold text-[#0D9488] hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nova Cena</span>
          </button>
        </nav>

        {/* Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleToggleRecording}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
                <span>Gravar História</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main Studio Workspace */}
      <main className="flex-1 min-h-0 p-3 lg:p-5 flex flex-col lg:flex-row gap-4 lg:gap-5 max-w-[1600px] w-full mx-auto">
        {/* Left / Center: 16:9 2D Paper Cutout Stage + Transport */}
        <section className="flex-1 min-w-0 flex flex-col justify-center gap-3">
          {/* 16:9 Paper Cutout Stage Frame */}
          <div
            className={`relative w-full aspect-video bg-[#1E1B2E] rounded-2xl p-1.5 shadow-md border border-[#D8CEBA] ${
              theaterMode ? 'max-h-[82vh] mx-auto' : ''
            }`}
          >
            <StageCanvas
              ref={stageRef}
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
            />
          </div>

          {/* Stage Transport Controls */}
          <div className="bg-white border border-[#E5DEC9] rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleUpdateSettings({ playing: !settings.playing })}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#FAF7F0] hover:bg-[#F3ECE0] border border-[#E5DEC9] text-[#1E1B2E] whitespace-nowrap cursor-pointer"
              >
                {settings.playing ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pausar</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>Animar</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleSetAllRopes(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#FAF7F0] hover:bg-[#F3ECE0] border border-[#E5DEC9] text-[#1E1B2E] whitespace-nowrap cursor-pointer"
              >
                <ArrowDownToLine className="w-3.5 h-3.5 text-[#0D9488]" />
                <span>Descer na corda</span>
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

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => stageRef.current?.capturePhoto()}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#FAF7F0] hover:bg-[#F3ECE0] border border-[#E5DEC9] text-[#1E1B2E] whitespace-nowrap cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Foto PNG</span>
              </button>

              <button
                type="button"
                onClick={() => handleUpdateSettings({ soundEnabled: !settings.soundEnabled })}
                title={settings.soundEnabled ? 'Desligar som' : 'Ligar som'}
                className="p-2 rounded-lg bg-[#FAF7F0] hover:bg-[#F3ECE0] border border-[#E5DEC9] text-[#1E1B2E] cursor-pointer"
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
                className="p-2 rounded-lg bg-[#FAF7F0] hover:bg-[#F3ECE0] border border-[#E5DEC9] text-[#1E1B2E] cursor-pointer"
              >
                {theaterMode ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          {/* Unboxed helper instruction line + recorded video download bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[#645D75]">
            <span>
              Arraste mãos e pés para articular · arraste o boneco ou objeto para mover · clique para puxar a corda
            </span>
            {recState.videoUrl && (
              <a
                href={recState.videoUrl}
                download={recState.filename}
                className="inline-flex items-center gap-1.5 font-bold text-[#0D9488] hover:underline"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Baixar vídeo gravado ({formatTimer(recState.elapsed)})</span>
              </a>
            )}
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
          />
        )}
      </main>
    </div>
  );
}
