import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  CheckCircle2,
  ClipboardCopy,
  Clapperboard,
  Dice5,
  FlipHorizontal2,
  MessageSquare,
  Music,
  Palette,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Users,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import {
  ACTS,
  BACKDROPS,
  DEPTH_PRESETS,
  EMOTIONS,
  FLOORS,
  LIGHTINGS,
  MUSIC_STYLES,
  PROP_CATALOG,
  PUPPET_CATALOG,
} from '../data/catalog';
import { getEpisodeTotalDuration } from '../engine/scriptValidator';
import { buildProceduralYoutubeSeo } from '../utils/youtubeSeo';
import {
  ActId,
  BackdropId,
  EmotionId,
  EpisodeScript,
  FloorId,
  HeldPropId,
  LightingId,
  PropId,
  PuppetId,
  StageDepth,
  StageProp,
  StagePuppet,
  StudioMode,
  StudioSettings,
  ValidationIssue,
} from '../types/studio';

export type StudioTab = 'roteiro' | 'elenco' | 'objetos' | 'cenario' | 'seo';

const HELD_PROP_OPTIONS: Array<{ id: HeldPropId; label: string }> = [
  { id: 'none', label: 'Nenhum' },
  { id: 'guardachuva', label: 'Guarda-chuva' },
  { id: 'balao_mao', label: 'Balão na mão' },
  { id: 'varinha', label: 'Varinha mágica' },
  { id: 'espada', label: 'Espada' },
  { id: 'microfone', label: 'Microfone' },
  { id: 'binoculo', label: 'Binóculo' },
  { id: 'lanterna', label: 'Lanterna' },
  { id: 'coroa', label: 'Coroa na mão' },
];

const OPENABLE_PROPS = new Set<PropId>(['presente', 'bau', 'porta', 'janela', 'livro_gigante', 'mapa']);

interface SidebarPanelProps {
  activeTab: StudioTab;
  onTabChange: (tab: StudioTab) => void;
  puppets: StagePuppet[];
  propsList: StageProp[];
  selectedUid: string | null;
  selectedKind: 'puppet' | 'prop' | null;
  settings: StudioSettings;
  onSelect: (uid: string, kind: 'puppet' | 'prop') => void;
  onAddPuppet: (id: PuppetId) => void;
  onRemovePuppet: (uid: string) => void;
  onUpdatePuppet: (uid: string, patch: Partial<StagePuppet>) => void;
  onTugPuppet: (uid: string) => void;
  onAddProp: (id: PropId) => void;
  onRemoveProp: (uid: string) => void;
  onUpdateProp: (uid: string, patch: Partial<StageProp>) => void;
  onTugProp: (uid: string) => void;
  onUpdateSettings: (patch: Partial<StudioSettings>) => void;
  onSetAllRopes: (down: boolean) => void;
  onResetCast: () => void;
  // Episode / Script props
  episodeLibrary: EpisodeScript[];
  activeEpisode: EpisodeScript;
  validationIssues: ValidationIssue[];
  onSelectEpisode: (ep: EpisodeScript) => void;
  onRandomEpisode: () => void;
  onApplyCustomJson: (jsonText: string) => string | null;
  onSwitchToEpisodeMode: () => void;
  // SEO props
  mode: StudioMode;
  channelName: string;
  onChannelNameChange: (name: string) => void;
}

export const SidebarPanel: React.FC<SidebarPanelProps> = ({
  activeTab,
  onTabChange,
  puppets,
  propsList,
  selectedUid,
  selectedKind,
  settings,
  onSelect,
  onAddPuppet,
  onRemovePuppet,
  onUpdatePuppet,
  onTugPuppet,
  onAddProp,
  onRemoveProp,
  onUpdateProp,
  onTugProp,
  onUpdateSettings,
  onSetAllRopes,
  onResetCast,
  episodeLibrary,
  activeEpisode,
  validationIssues,
  onSelectEpisode,
  onRandomEpisode,
  onApplyCustomJson,
  onSwitchToEpisodeMode,
  mode,
  channelName,
  onChannelNameChange,
}) => {
  const [jsonDraft, setJsonDraft] = useState('');
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [propFilter, setPropFilter] = useState<'todos' | 'ceu' | 'interativo' | 'cenario' | 'magia'>('todos');

  // YouTube SEO state (procedural baseline + user edits)
  const [seoStoryTitle, setSeoStoryTitle] = useState('');
  const [seoTitleDraft, setSeoTitleDraft] = useState('');
  const [seoDescDraft, setSeoDescDraft] = useState('');
  const [seoTagsDraft, setSeoTagsDraft] = useState('');
  const [seoCopiedKey, setSeoCopiedKey] = useState<string | null>(null);

  const generatedSeo = useMemo(
    () =>
      buildProceduralYoutubeSeo({
        mode,
        episode: activeEpisode,
        freePuppets: puppets,
        freeProps: propsList,
        freeBackdrop: settings.backdrop,
        freeFloor: settings.floor,
        channelName,
        customStoryTitle: seoStoryTitle,
      }),
    [mode, activeEpisode, puppets, propsList, settings.backdrop, settings.floor, channelName, seoStoryTitle]
  );

  useEffect(() => {
    setSeoTitleDraft(generatedSeo.title);
    setSeoDescDraft(generatedSeo.description);
    setSeoTagsDraft(generatedSeo.tagsString);
  }, [generatedSeo.title, generatedSeo.description, generatedSeo.tagsString]);

  useEffect(() => {
    setJsonDraft(JSON.stringify(activeEpisode, null, 2));
    setJsonError(null);
  }, [activeEpisode]);

  const selectedPuppet =
    selectedKind === 'puppet' ? puppets.find((p) => p.uid === selectedUid) || null : null;
  const selectedProp =
    selectedKind === 'prop' ? propsList.find((p) => p.uid === selectedUid) || null : null;

  const puppetCounts: Record<string, number> = {};
  puppets.forEach((p) => {
    puppetCounts[p.defId] = (puppetCounts[p.defId] || 0) + 1;
  });

  const propCounts: Record<string, number> = {};
  propsList.forEach((p) => {
    propCounts[p.defId] = (propCounts[p.defId] || 0) + 1;
  });

  const filteredProps =
    propFilter === 'todos' ? PROP_CATALOG : PROP_CATALOG.filter((p) => p.category === propFilter);

  const generalActs = ACTS.filter((a) => a.group === 'geral');
  const pairActs = ACTS.filter((a) => a.group === 'par');
  const signatureActs = ACTS.filter((a) => a.group === 'assinatura');

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(jsonDraft);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleApplyJson = () => {
    const err = onApplyCustomJson(jsonDraft);
    setJsonError(err);
  };

  const formatDur = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

  return (
    <aside
      aria-label="Controles do estúdio"
      className="w-full lg:w-[388px] shrink-0 bg-white border border-[#E5DEC9] rounded-2xl flex flex-col overflow-hidden shadow-sm lg:h-full"
    >
      {/* Segmented Navigation Tabs */}
      <div className="p-2 border-b border-[#EFE9D8] bg-[#FAF7F0] grid grid-cols-5 gap-1">
        <button
          type="button"
          onClick={() => onTabChange('roteiro')}
          className={`flex items-center justify-center gap-1 py-2 px-1 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'roteiro'
              ? 'bg-white text-[#1E1B2E] shadow-xs border border-[#E5DEC9]'
              : 'text-[#645D75] hover:text-[#1E1B2E]'
          }`}
        >
          <Clapperboard className="w-3.5 h-3.5" />
          <span>Roteiro</span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange('elenco')}
          className={`flex items-center justify-center gap-1 py-2 px-1 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'elenco'
              ? 'bg-white text-[#1E1B2E] shadow-xs border border-[#E5DEC9]'
              : 'text-[#645D75] hover:text-[#1E1B2E]'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Bonecos</span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange('objetos')}
          className={`flex items-center justify-center gap-1 py-2 px-1 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'objetos'
              ? 'bg-white text-[#1E1B2E] shadow-xs border border-[#E5DEC9]'
              : 'text-[#645D75] hover:text-[#1E1B2E]'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Objetos</span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange('cenario')}
          className={`flex items-center justify-center gap-1 py-2 px-1 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'cenario'
              ? 'bg-white text-[#1E1B2E] shadow-xs border border-[#E5DEC9]'
              : 'text-[#645D75] hover:text-[#1E1B2E]'
          }`}
        >
          <Palette className="w-3.5 h-3.5" />
          <span>Cenário</span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange('seo')}
          className={`flex items-center justify-center gap-1 py-2 px-1 rounded-lg text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            activeTab === 'seo'
              ? 'bg-white text-[#1E1B2E] shadow-xs border border-[#E5DEC9]'
              : 'text-[#645D75] hover:text-[#1E1B2E]'
          }`}
        >
          <Search className="w-3.5 h-3.5" />
          <span>SEO</span>
        </button>
      </div>

      {/* Scrollable Tab Body */}
      <div className="flex-1 overflow-y-auto studio-scroll p-4 space-y-5">
        {/* ==================== TAB: ROTEIRO ==================== */}
        {activeTab === 'roteiro' && (
          <>
            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[#1E1B2E]">Biblioteca de Episódios</h2>
                <button
                  type="button"
                  onClick={() => {
                    onRandomEpisode();
                    onSwitchToEpisodeMode();
                  }}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-[#0D9488] hover:bg-[#0F766E] text-white cursor-pointer whitespace-nowrap"
                >
                  <Dice5 className="w-3.5 h-3.5" />
                  <span>Sortear Episódio</span>
                </button>
              </div>

              <div className="space-y-2">
                {episodeLibrary.map((ep) => {
                  const active = activeEpisode.id === ep.id;
                  const dur = getEpisodeTotalDuration(ep);
                  return (
                    <button
                      key={ep.id}
                      type="button"
                      onClick={() => {
                        onSelectEpisode(ep);
                        onSwitchToEpisodeMode();
                      }}
                      className={`w-full text-left p-2.5 rounded-xl border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#FFF7ED] border-[#F59E0B]'
                          : 'bg-[#FAF7F0] border-[#ECE6D5] hover:border-[#D5CCB6]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#1E1B2E] truncate">{ep.title}</span>
                        <span className="text-[11px] font-bold text-[#0D9488] tabular-nums whitespace-nowrap">
                          {ep.scenes.length} cenas · {formatDur(dur)}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#645D75] mt-0.5 line-clamp-2">{ep.subtitle}</p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Validation Status */}
            <section className="pt-4 border-t border-[#EFE9D8] space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-[#1E1B2E]">Validação do Roteiro</h3>
                {validationIssues.length === 0 ? (
                  <span className="flex items-center gap-1 text-[11px] font-bold text-[#0D9488]">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Tudo certo
                  </span>
                ) : (
                  <span className="text-[11px] font-bold text-[#B91C1C]">
                    {validationIssues.length} aviso(s)
                  </span>
                )}
              </div>

              {validationIssues.length > 0 && (
                <div className="space-y-1.5 max-h-36 overflow-y-auto studio-scroll">
                  {validationIssues.map((iss, idx) => (
                    <div
                      key={idx}
                      className={`flex items-start gap-2 p-2 rounded-lg text-[11px] border ${
                        iss.severity === 'error'
                          ? 'bg-[#FEE2E2] border-[#FCA5A5] text-[#991B1B]'
                          : 'bg-[#FEF3C7] border-[#FCD34D] text-[#92400E]'
                      }`}
                    >
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold">{iss.sceneTitle}: </span>
                        {iss.message}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Voice & FHD Recording */}
            <section className="pt-4 border-t border-[#EFE9D8] space-y-2">
              <h3 className="text-xs font-bold text-[#1E1B2E]">Narração &amp; Gravação</h3>
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-xs font-semibold text-[#1E1B2E]">Voz da Aria (pt-BR)</span>
                <input
                  type="checkbox"
                  checked={settings.ariaVoiceEnabled}
                  onChange={(e) => onUpdateSettings({ ariaVoiceEnabled: e.target.checked })}
                  className="w-4 h-4 accent-[#0D9488] cursor-pointer"
                />
              </label>
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-xs font-semibold text-[#1E1B2E]">
                  Gravar em Full HD (1920×1080)
                </span>
                <input
                  type="checkbox"
                  checked={settings.recordingFhd}
                  onChange={(e) => onUpdateSettings({ recordingFhd: e.target.checked })}
                  className="w-4 h-4 accent-[#E11D48] cursor-pointer"
                />
              </label>
            </section>

            {/* Declarative JSON Script Editor */}
            <section className="pt-4 border-t border-[#EFE9D8] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-[#1E1B2E]">Roteiro (JSON)</h3>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleCopyJson}
                    className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold bg-[#FAF7F0] hover:bg-[#F3ECE0] border border-[#E5DEC9] text-[#1E1B2E] cursor-pointer"
                  >
                    <ClipboardCopy className="w-3 h-3" />
                    <span>{copied ? 'Copiado!' : 'Copiar'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyJson}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#E11D48] hover:bg-[#BE123C] text-white cursor-pointer"
                  >
                    Aplicar
                  </button>
                </div>
              </div>
              {jsonError && (
                <p className="text-[11px] text-[#B91C1C] bg-[#FEE2E2] p-2 rounded-lg border border-[#FCA5A5]">
                  {jsonError}
                </p>
              )}
              <textarea
                value={jsonDraft}
                onChange={(e) => setJsonDraft(e.target.value)}
                spellCheck={false}
                rows={10}
                className="w-full font-mono text-[11px] leading-relaxed bg-[#FAF7F0] border border-[#E5DEC9] rounded-xl p-2.5 text-[#1E1B2E] focus:outline-2 focus:outline-[#E11D48]"
              />
            </section>
          </>
        )}

        {/* ==================== TAB: BONECOS ==================== */}
        {activeTab === 'elenco' && (
          <>
            <section className="space-y-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-sm font-bold text-[#1E1B2E]">No Palco Agora (Modo Livre)</h2>
                <span className="text-xs text-[#645D75] tabular-nums">{puppets.length} em cena</span>
              </div>

              {puppets.length === 0 ? (
                <p className="text-xs text-[#645D75] py-3 border border-dashed border-[#E5DEC9] rounded-xl text-center">
                  Nenhum boneco no palco. Escolha abaixo para descer na corda.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {puppets.map((p) => {
                    const def = PUPPET_CATALOG.find((d) => d.id === p.defId);
                    const isSel = selectedPuppet?.uid === p.uid;
                    const actShort = ACTS.find((a) => a.id === p.act)?.short || p.act;
                    return (
                      <div
                        key={p.uid}
                        className={`flex items-center gap-2 rounded-xl border px-2.5 py-1.5 transition-colors ${
                          isSel
                            ? 'bg-[#FFF7ED] border-[#F59E0B]'
                            : 'bg-[#FAF7F0] border-[#ECE6D5] hover:border-[#D5CCB6]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onSelect(p.uid, 'puppet')}
                          className="flex-1 min-w-0 flex items-center gap-2 text-left cursor-pointer"
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: def?.dot || '#F43F5E' }}
                          />
                          <span className="text-xs font-bold text-[#1E1B2E] truncate">{p.label}</span>
                          <span className="text-[11px] text-[#645D75] ml-auto whitespace-nowrap">
                            {p.ropeDown ? actShort : 'Na corda ↑'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onUpdatePuppet(p.uid, { ropeDown: !p.ropeDown })}
                          title={p.ropeDown ? 'Subir pela corda' : 'Descer pela corda'}
                          className="p-1.5 rounded-lg text-[#4B455A] hover:bg-white hover:text-[#1E1B2E] transition-colors cursor-pointer"
                        >
                          {p.ropeDown ? <ArrowUpFromLine className="w-3.5 h-3.5" /> : <ArrowDownToLine className="w-3.5 h-3.5" />}
                        </button>

                        <button
                          type="button"
                          onClick={() => onRemovePuppet(p.uid)}
                          title="Remover do palco"
                          className="p-1.5 rounded-lg text-[#645D75] hover:bg-[#FEE2E2] hover:text-[#DC2626] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {selectedPuppet && (
              <section className="pt-4 border-t border-[#EFE9D8] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#1E1B2E] truncate">{selectedPuppet.label}</h3>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onTugPuppet(selectedPuppet.uid)}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-[#FAF7F0] hover:bg-[#F3ECE0] border border-[#E5DEC9] text-[#1E1B2E] cursor-pointer whitespace-nowrap"
                    >
                      Puxar corda
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdatePuppet(selectedPuppet.uid, { flip: selectedPuppet.flip === 1 ? -1 : 1 })
                      }
                      title="Virar boneco"
                      className="p-1.5 rounded-lg bg-[#FAF7F0] hover:bg-[#F3ECE0] border border-[#E5DEC9] text-[#1E1B2E] cursor-pointer"
                    >
                      <FlipHorizontal2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Grouped Act + Emotion */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold text-[#645D75] mb-1">Ato / Movimento</label>
                    <select
                      value={selectedPuppet.act}
                      onChange={(e) => onUpdatePuppet(selectedPuppet.uid, { act: e.target.value as ActId })}
                      className="w-full text-xs font-semibold bg-[#FAF7F0] border border-[#E5DEC9] rounded-lg px-2 py-2 text-[#1E1B2E]"
                    >
                      <optgroup label="Gerais">
                        {generalActs.map((a) => (
                          <option key={a.id} value={a.id}>{a.label}</option>
                        ))}
                      </optgroup>
                      <optgroup label="Em Par">
                        {pairActs.map((a) => (
                          <option key={a.id} value={a.id}>{a.label}</option>
                        ))}
                      </optgroup>
                      <optgroup label="Assinatura">
                        {signatureActs.map((a) => (
                          <option key={a.id} value={a.id}>{a.label}</option>
                        ))}
                      </optgroup>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[#645D75] mb-1">Rosto / Emoção</label>
                    <select
                      value={selectedPuppet.emotion}
                      onChange={(e) =>
                        onUpdatePuppet(selectedPuppet.uid, { emotion: e.target.value as EmotionId })
                      }
                      className="w-full text-xs font-semibold bg-[#FAF7F0] border border-[#E5DEC9] rounded-lg px-2 py-2 text-[#1E1B2E]"
                    >
                      {EMOTIONS.map((em) => (
                        <option key={em.id} value={em.id}>{em.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Depth + Held Prop */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold text-[#645D75] mb-1">Profundidade</label>
                    <select
                      value={selectedPuppet.depth}
                      onChange={(e) => {
                        const d = e.target.value as StageDepth;
                        onUpdatePuppet(selectedPuppet.uid, {
                          depth: d,
                          y: DEPTH_PRESETS[d].y,
                          scale: DEPTH_PRESETS[d].scale,
                        });
                      }}
                      className="w-full text-xs font-semibold bg-[#FAF7F0] border border-[#E5DEC9] rounded-lg px-2 py-2 text-[#1E1B2E]"
                    >
                      {(['fundo', 'meio', 'frente'] as StageDepth[]).map((d) => (
                        <option key={d} value={d}>{DEPTH_PRESETS[d].label}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[#645D75] mb-1">Objeto na mão</label>
                    <select
                      value={selectedPuppet.heldProp}
                      onChange={(e) =>
                        onUpdatePuppet(selectedPuppet.uid, { heldProp: e.target.value as HeldPropId })
                      }
                      className="w-full text-xs font-semibold bg-[#FAF7F0] border border-[#E5DEC9] rounded-lg px-2 py-2 text-[#1E1B2E]"
                    >
                      {HELD_PROP_OPTIONS.map((hp) => (
                        <option key={hp.id} value={hp.id}>{hp.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-xs font-semibold text-[#1E1B2E]">Usar coroa real (troca)</span>
                  <input
                    type="checkbox"
                    checked={selectedPuppet.wearingCrown}
                    onChange={(e) =>
                      onUpdatePuppet(selectedPuppet.uid, { wearingCrown: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#F59E0B] cursor-pointer"
                  />
                </label>

                <div>
                  <label className="flex items-center justify-between text-[11px] font-bold text-[#645D75] mb-1">
                    <span className="flex items-center gap-1">
                      <MessageSquare className="w-3 h-3" />
                      Balão de história
                    </span>
                    {selectedPuppet.speech && (
                      <button
                        type="button"
                        onClick={() => onUpdatePuppet(selectedPuppet.uid, { speech: '' })}
                        className="text-[#E11D48] hover:underline cursor-pointer"
                      >
                        Limpar
                      </button>
                    )}
                  </label>
                  <input
                    type="text"
                    maxLength={68}
                    placeholder="Escreva uma fala para o personagem..."
                    value={selectedPuppet.speech}
                    onChange={(e) => onUpdatePuppet(selectedPuppet.uid, { speech: e.target.value })}
                    className="w-full text-xs bg-[#FAF7F0] border border-[#E5DEC9] rounded-lg px-2.5 py-2 text-[#1E1B2E] placeholder:text-[#9A92A6] focus:outline-2 focus:outline-[#E11D48]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between text-[11px] font-bold text-[#645D75] mb-1">
                      <span>Tamanho</span>
                      <span className="tabular-nums text-[#1E1B2E]">
                        {Math.round(selectedPuppet.scale * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.6}
                      max={1.45}
                      step={0.05}
                      value={selectedPuppet.scale}
                      onChange={(e) =>
                        onUpdatePuppet(selectedPuppet.uid, { scale: parseFloat(e.target.value) })
                      }
                      className="w-full accent-[#E11D48] cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] font-bold text-[#645D75] mb-1">
                      <span>Altura da corda</span>
                      <span className="tabular-nums text-[#1E1B2E]">
                        {Math.round((1 - selectedPuppet.y) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.28}
                      max={0.82}
                      step={0.02}
                      value={selectedPuppet.y}
                      onChange={(e) =>
                        onUpdatePuppet(selectedPuppet.uid, { y: parseFloat(e.target.value) })
                      }
                      className="w-full accent-[#0D9488] cursor-pointer"
                    />
                  </div>
                </div>
              </section>
            )}

            <section className="pt-4 border-t border-[#EFE9D8] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[#1E1B2E]">14 Personagens Recortados</h2>
                <button
                  type="button"
                  onClick={onResetCast}
                  className="text-xs font-bold text-[#0D9488] hover:underline cursor-pointer"
                >
                  Elenco padrão
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {PUPPET_CATALOG.map((def) => {
                  const count = puppetCounts[def.id] || 0;
                  return (
                    <button
                      key={def.id}
                      type="button"
                      onClick={() => onAddPuppet(def.id)}
                      className="group flex items-center gap-2 p-2 rounded-xl border border-[#ECE6D5] bg-[#FAF7F0] hover:bg-white hover:border-[#E11D48] text-left transition-colors cursor-pointer"
                    >
                      <span
                        className="w-3 h-3 rounded-full shrink-0 border border-black/10"
                        style={{ backgroundColor: def.dot }}
                      />
                      <span className="text-xs font-bold text-[#1E1B2E] truncate flex-1">
                        {def.name}
                      </span>
                      {count > 0 ? (
                        <span className="text-[11px] font-bold text-[#0D9488] tabular-nums">×{count}</span>
                      ) : (
                        <Plus className="w-3.5 h-3.5 text-[#9A92A6] group-hover:text-[#E11D48] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {/* ==================== TAB: OBJETOS ==================== */}
        {activeTab === 'objetos' && (
          <>
            <section className="space-y-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-sm font-bold text-[#1E1B2E]">Objetos na Corda</h2>
                <span className="text-xs text-[#645D75] tabular-nums">{propsList.length} em cena</span>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onSetAllRopes(true)}
                  className="flex-1 py-1.5 px-3 rounded-lg text-xs font-bold bg-[#FAF7F0] hover:bg-[#F3ECE0] border border-[#E5DEC9] text-[#1E1B2E] cursor-pointer"
                >
                  Descer todos
                </button>
                <button
                  type="button"
                  onClick={() => onSetAllRopes(false)}
                  className="flex-1 py-1.5 px-3 rounded-lg text-xs font-bold bg-[#FAF7F0] hover:bg-[#F3ECE0] border border-[#E5DEC9] text-[#1E1B2E] cursor-pointer"
                >
                  Subir todos
                </button>
              </div>

              {propsList.length > 0 && (
                <div className="space-y-1.5">
                  {propsList.map((pr) => {
                    const def = PROP_CATALOG.find((d) => d.id === pr.defId);
                    const isSel = selectedProp?.uid === pr.uid;
                    return (
                      <div
                        key={pr.uid}
                        className={`flex items-center gap-2 rounded-xl border px-2.5 py-1.5 transition-colors ${
                          isSel
                            ? 'bg-[#FFF7ED] border-[#F59E0B]'
                            : 'bg-[#FAF7F0] border-[#ECE6D5] hover:border-[#D5CCB6]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onSelect(pr.uid, 'prop')}
                          className="flex-1 min-w-0 flex items-center gap-2 text-left cursor-pointer"
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: def?.dot || '#F59E0B' }}
                          />
                          <span className="text-xs font-bold text-[#1E1B2E] truncate">{pr.label}</span>
                          <span className="text-[11px] text-[#645D75] ml-auto whitespace-nowrap">
                            {pr.layer}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateProp(pr.uid, { ropeDown: !pr.ropeDown })}
                          className="p-1.5 rounded-lg text-[#4B455A] hover:bg-white cursor-pointer"
                        >
                          {pr.ropeDown ? <ArrowUpFromLine className="w-3.5 h-3.5" /> : <ArrowDownToLine className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveProp(pr.uid)}
                          className="p-1.5 rounded-lg text-[#645D75] hover:bg-[#FEE2E2] hover:text-[#DC2626] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {selectedProp && (
              <section className="pt-4 border-t border-[#EFE9D8] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#1E1B2E] truncate">{selectedProp.label}</h3>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onTugProp(selectedProp.uid)}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-[#FAF7F0] hover:bg-[#F3ECE0] border border-[#E5DEC9] text-[#1E1B2E] cursor-pointer"
                    >
                      Balançar
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateProp(selectedProp.uid, { flip: selectedProp.flip === 1 ? -1 : 1 })
                      }
                      className="p-1.5 rounded-lg bg-[#FAF7F0] hover:bg-[#F3ECE0] border border-[#E5DEC9] text-[#1E1B2E] cursor-pointer"
                    >
                      <FlipHorizontal2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#645D75] mb-1">Camada do Palco</label>
                  <div className="grid grid-cols-3 gap-1">
                    {(['fundo', 'meio', 'frente'] as StageDepth[]).map((ly) => (
                      <button
                        key={ly}
                        type="button"
                        onClick={() => onUpdateProp(selectedProp.uid, { layer: ly })}
                        className={`py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                          selectedProp.layer === ly
                            ? 'bg-[#0D9488] text-white border-[#0D9488]'
                            : 'bg-[#FAF7F0] text-[#4B455A] border-[#E5DEC9]'
                        }`}
                      >
                        {DEPTH_PRESETS[ly].label}
                      </button>
                    ))}
                  </div>
                </div>

                {selectedProp.defId === 'placa' && (
                  <div>
                    <label className="block text-[11px] font-bold text-[#645D75] mb-1">Texto da placa</label>
                    <input
                      type="text"
                      maxLength={24}
                      placeholder="Ex: PRAIA, FIM, OI!"
                      value={selectedProp.textLabel || ''}
                      onChange={(e) => onUpdateProp(selectedProp.uid, { textLabel: e.target.value })}
                      className="w-full text-xs bg-[#FAF7F0] border border-[#E5DEC9] rounded-lg px-2.5 py-2 text-[#1E1B2E]"
                    />
                  </div>
                )}

                {OPENABLE_PROPS.has(selectedProp.defId) && (
                  <div>
                    <div className="flex justify-between text-[11px] font-bold text-[#645D75] mb-1">
                      <span>Abrir / Fechar</span>
                      <span className="tabular-nums text-[#1E1B2E]">
                        {Math.round((selectedProp.openProgress ?? 0) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={selectedProp.openProgress ?? 0}
                      onChange={(e) =>
                        onUpdateProp(selectedProp.uid, { openProgress: parseFloat(e.target.value) })
                      }
                      className="w-full accent-[#F59E0B] cursor-pointer"
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between text-[11px] font-bold text-[#645D75] mb-1">
                      <span>Tamanho</span>
                      <span className="tabular-nums text-[#1E1B2E]">
                        {Math.round(selectedProp.scale * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.55}
                      max={1.6}
                      step={0.05}
                      value={selectedProp.scale}
                      onChange={(e) =>
                        onUpdateProp(selectedProp.uid, { scale: parseFloat(e.target.value) })
                      }
                      className="w-full accent-[#E11D48] cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] font-bold text-[#645D75] mb-1">
                      <span>Altura da corda</span>
                      <span className="tabular-nums text-[#1E1B2E]">
                        {Math.round((1 - selectedProp.y) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.14}
                      max={0.8}
                      step={0.02}
                      value={selectedProp.y}
                      onChange={(e) =>
                        onUpdateProp(selectedProp.uid, { y: parseFloat(e.target.value) })
                      }
                      className="w-full accent-[#0D9488] cursor-pointer"
                    />
                  </div>
                </div>
              </section>
            )}

            <section className="pt-4 border-t border-[#EFE9D8] space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#1E1B2E]">Catálogo ({PROP_CATALOG.length} objetos)</h2>
              </div>
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    ['todos', 'Todos'],
                    ['interativo', 'Usáveis'],
                    ['cenario', 'Cenário'],
                    ['magia', 'Magia'],
                    ['ceu', 'Céu'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPropFilter(key)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                      propFilter === key
                        ? 'bg-[#1E1B2E] text-white border-[#1E1B2E]'
                        : 'bg-[#FAF7F0] text-[#645D75] border-[#E5DEC9]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {filteredProps.map((def) => {
                  const count = propCounts[def.id] || 0;
                  return (
                    <button
                      key={def.id}
                      type="button"
                      onClick={() => onAddProp(def.id)}
                      className="group flex items-center gap-2 p-2 rounded-xl border border-[#ECE6D5] bg-[#FAF7F0] hover:bg-white hover:border-[#0D9488] text-left transition-colors cursor-pointer"
                    >
                      <span
                        className="w-3 h-3 rounded-full shrink-0 border border-black/10"
                        style={{ backgroundColor: def.dot }}
                      />
                      <span className="text-xs font-bold text-[#1E1B2E] truncate flex-1">
                        {def.name}
                      </span>
                      {count > 0 ? (
                        <span className="text-[11px] font-bold text-[#0D9488] tabular-nums">×{count}</span>
                      ) : (
                        <Plus className="w-3.5 h-3.5 text-[#9A92A6] group-hover:text-[#0D9488] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {/* ==================== TAB: CENÁRIO ==================== */}
        {activeTab === 'cenario' && (
          <>
            <section className="space-y-2.5">
              <h2 className="text-sm font-bold text-[#1E1B2E]">14 Cenários 2D em Camadas</h2>
              <div className="grid grid-cols-2 gap-2">
                {BACKDROPS.map((bg) => {
                  const active = settings.backdrop === bg.id;
                  return (
                    <button
                      key={bg.id}
                      type="button"
                      onClick={() => onUpdateSettings({ backdrop: bg.id as BackdropId })}
                      className={`flex items-center gap-2 p-2 rounded-xl border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#FFF7ED] border-[#F59E0B]'
                          : 'bg-[#FAF7F0] border-[#ECE6D5] hover:border-[#D5CCB6]'
                      }`}
                    >
                      <span
                        className="w-7 h-7 rounded-lg shrink-0 border border-black/10"
                        style={{
                          background: `linear-gradient(180deg, ${bg.skyTop} 0%, ${bg.skyBottom} 65%, ${bg.floorColor} 100%)`,
                        }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-[11px] font-bold text-[#1E1B2E] truncate">{bg.name}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Separable Floor & Lighting */}
            <section className="pt-4 border-t border-[#EFE9D8] space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-[#645D75] mb-1">Chão do Palco</label>
                  <select
                    value={settings.floor}
                    onChange={(e) => onUpdateSettings({ floor: e.target.value as FloorId })}
                    className="w-full text-xs font-semibold bg-[#FAF7F0] border border-[#E5DEC9] rounded-lg px-2 py-2 text-[#1E1B2E]"
                  >
                    {FLOORS.map((f) => (
                      <option key={f.id} value={f.id}>{f.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#645D75] mb-1">Luz do Palco</label>
                  <select
                    value={settings.lighting}
                    onChange={(e) => onUpdateSettings({ lighting: e.target.value as LightingId })}
                    className="w-full text-xs font-semibold bg-[#FAF7F0] border border-[#E5DEC9] rounded-lg px-2 py-2 text-[#1E1B2E]"
                  >
                    {LIGHTINGS.map((l) => (
                      <option key={l.id} value={l.id}>{l.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            <section className="pt-4 border-t border-[#EFE9D8] space-y-3">
              <h2 className="text-sm font-bold text-[#1E1B2E]">Papel, Cortinas &amp; Cordas</h2>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex justify-between text-[11px] font-bold text-[#645D75] mb-1">
                    <span>Borda do recorte</span>
                    <span className="tabular-nums text-[#1E1B2E]">{settings.paperBorder.toFixed(1)}×</span>
                  </div>
                  <input
                    type="range"
                    min={0.3}
                    max={1.7}
                    step={0.1}
                    value={settings.paperBorder}
                    onChange={(e) => onUpdateSettings({ paperBorder: parseFloat(e.target.value) })}
                    className="w-full accent-[#E11D48] cursor-pointer"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] font-bold text-[#645D75] mb-1">
                    <span>Sombra de camada</span>
                    <span className="tabular-nums text-[#1E1B2E]">{Math.round(settings.paperShadow * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1.6}
                    step={0.1}
                    value={settings.paperShadow}
                    onChange={(e) => onUpdateSettings({ paperShadow: parseFloat(e.target.value) })}
                    className="w-full accent-[#E11D48] cursor-pointer"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex justify-between text-[11px] font-bold text-[#645D75] mb-1">
                    <span>Abertura cortina</span>
                    <span className="tabular-nums text-[#1E1B2E]">{Math.round(settings.curtainOpen * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={settings.curtainOpen}
                    onChange={(e) => onUpdateSettings({ curtainOpen: parseFloat(e.target.value) })}
                    className="w-full accent-[#E11D48] cursor-pointer"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] font-bold text-[#645D75] mb-1">
                    <span>Grossura corda</span>
                    <span className="tabular-nums text-[#1E1B2E]">{settings.ropeThickness.toFixed(1)}×</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={2.2}
                    step={0.1}
                    value={settings.ropeThickness}
                    onChange={(e) => onUpdateSettings({ ropeThickness: parseFloat(e.target.value) })}
                    className="w-full accent-[#0D9488] cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs font-bold text-[#1E1B2E]">Cor da cortina de papel</span>
                <input
                  type="color"
                  value={settings.curtainColor}
                  onChange={(e) => onUpdateSettings({ curtainColor: e.target.value })}
                  className="w-10 h-7 rounded-md border border-[#E5DEC9] cursor-pointer bg-transparent"
                />
              </div>

              <div className="space-y-2 pt-1">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-xs font-semibold text-[#1E1B2E]">Mostrar cortinas nas laterais</span>
                  <input
                    type="checkbox"
                    checked={settings.showCurtains}
                    onChange={(e) => onUpdateSettings({ showCurtains: e.target.checked })}
                    className="w-4 h-4 accent-[#E11D48] cursor-pointer"
                  />
                </label>
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-xs font-semibold text-[#1E1B2E]">Mostrar cordas e cruzetas</span>
                  <input
                    type="checkbox"
                    checked={settings.showStrings}
                    onChange={(e) => onUpdateSettings({ showStrings: e.target.checked })}
                    className="w-4 h-4 accent-[#0D9488] cursor-pointer"
                  />
                </label>
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-xs font-semibold text-[#1E1B2E]">Manter pose ao soltar membro</span>
                  <input
                    type="checkbox"
                    checked={settings.keepPose}
                    onChange={(e) => onUpdateSettings({ keepPose: e.target.checked })}
                    className="w-4 h-4 accent-[#E11D48] cursor-pointer"
                  />
                </label>
              </div>
            </section>

            <section className="pt-4 border-t border-[#EFE9D8] space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#1E1B2E] flex items-center gap-1.5">
                  <Music className="w-4 h-4 text-[#0D9488]" />
                  <span>Trilha Sonora Kids</span>
                </h2>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                    settings.soundEnabled
                      ? 'bg-[#0D9488] text-white border-[#0D9488]'
                      : 'bg-[#FAF7F0] text-[#645D75] border-[#E5DEC9]'
                  }`}
                >
                  {settings.soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                  <span>{settings.soundEnabled ? 'Ligado' : 'Mudo'}</span>
                </button>
              </div>

              <select
                value={settings.musicStyle}
                onChange={(e) => onUpdateSettings({ musicStyle: parseInt(e.target.value, 10) })}
                className="w-full text-xs font-semibold bg-[#FAF7F0] border border-[#E5DEC9] rounded-lg px-2.5 py-2 text-[#1E1B2E]"
              >
                {MUSIC_STYLES.map((m, idx) => (
                  <option key={m.name} value={idx}>{m.name}</option>
                ))}
              </select>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex justify-between text-[11px] font-bold text-[#645D75] mb-1">
                    <span className="flex items-center gap-1"><Wind className="w-3 h-3" /> Ritmo</span>
                    <span className="tabular-nums text-[#1E1B2E]">{settings.speed.toFixed(1)}×</span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={2}
                    step={0.1}
                    value={settings.speed}
                    onChange={(e) => onUpdateSettings({ speed: parseFloat(e.target.value) })}
                    className="w-full accent-[#E11D48] cursor-pointer"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] font-bold text-[#645D75] mb-1">
                    <span>Volume</span>
                    <span className="tabular-nums text-[#1E1B2E]">{Math.round(settings.musicVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={settings.musicVolume}
                    onChange={(e) => onUpdateSettings({ musicVolume: parseFloat(e.target.value) })}
                    className="w-full accent-[#0D9488] cursor-pointer"
                  />
                </div>
              </div>
            </section>
          </>
        )}

        {/* ==================== TAB: YOUTUBE SEO ==================== */}
        {activeTab === 'seo' && (
          <>
            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[#1E1B2E]">SEO para YouTube</h2>
                <span className="text-[11px] font-bold text-[#0D9488] tabular-nums">
                  {mode === 'episodio' ? `${activeEpisode.scenes.length} cenas · ${generatedSeo.durationLabel}` : 'Palco Livre'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-[#645D75] mb-1">Nome do canal</label>
                  <input
                    type="text"
                    maxLength={40}
                    placeholder="Estúdio Papelino"
                    value={channelName}
                    onChange={(e) => onChannelNameChange(e.target.value)}
                    className="w-full text-xs bg-[#FAF7F0] border border-[#E5DEC9] rounded-lg px-2.5 py-1.5 text-[#1E1B2E]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#645D75] mb-1">Nome da história</label>
                  <input
                    type="text"
                    maxLength={60}
                    placeholder="Automático da cena"
                    value={seoStoryTitle}
                    onChange={(e) => setSeoStoryTitle(e.target.value)}
                    className="w-full text-xs bg-[#FAF7F0] border border-[#E5DEC9] rounded-lg px-2.5 py-1.5 text-[#1E1B2E]"
                  />
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-[#FAF7F0] border border-[#ECE6D5] space-y-1.5 text-[11px]">
                <div>
                  <span className="font-bold text-[#1E1B2E]">Personagens: </span>
                  <span className="text-[#4B455A]">
                    {generatedSeo.charactersUsed.length ? generatedSeo.charactersUsed.join(', ') : 'Nenhum'}
                  </span>
                </div>
                <div>
                  <span className="font-bold text-[#1E1B2E]">Objetos nas tags: </span>
                  <span className="text-[#4B455A]">
                    {generatedSeo.objectsUsed.length ? generatedSeo.objectsUsed.join(', ') : 'Nenhum'}
                  </span>
                </div>
                <div>
                  <span className="font-bold text-[#1E1B2E]">Cenários: </span>
                  <span className="text-[#4B455A]">
                    {generatedSeo.backdropsUsed.length ? generatedSeo.backdropsUsed.join(', ') : 'Nenhum'}
                  </span>
                </div>
              </div>
            </section>

            {/* Title */}
            <section className="pt-3 border-t border-[#EFE9D8] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-[#1E1B2E]">
                  Título do vídeo <span className="text-[#645D75] font-normal tabular-nums">({seoTitleDraft.length}/100)</span>
                </label>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(seoTitleDraft);
                      setSeoCopiedKey('title');
                      setTimeout(() => setSeoCopiedKey(null), 1600);
                    } catch {
                      // ignore
                    }
                  }}
                  className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold bg-[#FAF7F0] hover:bg-[#F3ECE0] border border-[#E5DEC9] text-[#1E1B2E] cursor-pointer"
                >
                  <ClipboardCopy className="w-3 h-3" />
                  <span>{seoCopiedKey === 'title' ? 'Copiado!' : 'Copiar'}</span>
                </button>
              </div>
              <input
                type="text"
                maxLength={100}
                value={seoTitleDraft}
                onChange={(e) => setSeoTitleDraft(e.target.value)}
                className="w-full text-xs font-semibold bg-[#FAF7F0] border border-[#E5DEC9] rounded-lg px-2.5 py-2 text-[#1E1B2E] focus:outline-2 focus:outline-[#E11D48]"
              />
              <div className="space-y-1">
                <span className="block text-[10px] font-bold text-[#645D75] uppercase tracking-wide">
                  Outras sugestões
                </span>
                {generatedSeo.altTitles.map((alt, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSeoTitleDraft(alt)}
                    className="w-full text-left text-[11px] text-[#4B455A] hover:text-[#1E1B2E] bg-[#FAF7F0] hover:bg-[#FFF7ED] border border-[#ECE6D5] hover:border-[#F59E0B] rounded-lg px-2 py-1.5 transition-colors cursor-pointer line-clamp-2"
                  >
                    {alt}
                  </button>
                ))}
              </div>
            </section>

            {/* Description with Chapters */}
            <section className="pt-3 border-t border-[#EFE9D8] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-[#1E1B2E]">Descrição e capítulos</label>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(seoDescDraft);
                      setSeoCopiedKey('desc');
                      setTimeout(() => setSeoCopiedKey(null), 1600);
                    } catch {
                      // ignore
                    }
                  }}
                  className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold bg-[#FAF7F0] hover:bg-[#F3ECE0] border border-[#E5DEC9] text-[#1E1B2E] cursor-pointer"
                >
                  <ClipboardCopy className="w-3 h-3" />
                  <span>{seoCopiedKey === 'desc' ? 'Copiado!' : 'Copiar'}</span>
                </button>
              </div>
              <textarea
                rows={7}
                value={seoDescDraft}
                onChange={(e) => setSeoDescDraft(e.target.value)}
                className="w-full text-[11px] leading-relaxed bg-[#FAF7F0] border border-[#E5DEC9] rounded-xl p-2.5 text-[#1E1B2E] focus:outline-2 focus:outline-[#E11D48]"
              />
            </section>

            {/* Tags */}
            <section className="pt-3 border-t border-[#EFE9D8] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-[#1E1B2E]">
                  Tags <span className={`font-normal tabular-nums ${seoTagsDraft.length > 500 ? 'text-[#DC2626]' : 'text-[#645D75]'}`}>({seoTagsDraft.length}/500)</span>
                </label>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(seoTagsDraft);
                      setSeoCopiedKey('tags');
                      setTimeout(() => setSeoCopiedKey(null), 1600);
                    } catch {
                      // ignore
                    }
                  }}
                  className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold bg-[#FAF7F0] hover:bg-[#F3ECE0] border border-[#E5DEC9] text-[#1E1B2E] cursor-pointer"
                >
                  <ClipboardCopy className="w-3 h-3" />
                  <span>{seoCopiedKey === 'tags' ? 'Copiado!' : 'Copiar'}</span>
                </button>
              </div>
              <textarea
                rows={4}
                value={seoTagsDraft}
                onChange={(e) => setSeoTagsDraft(e.target.value)}
                className="w-full text-[11px] leading-relaxed bg-[#FAF7F0] border border-[#E5DEC9] rounded-xl p-2.5 text-[#1E1B2E] focus:outline-2 focus:outline-[#0D9488]"
              />
              <button
                type="button"
                onClick={async () => {
                  const full = `TÍTULO:\n${seoTitleDraft}\n\nDESCRIÇÃO:\n${seoDescDraft}\n\nTAGS:\n${seoTagsDraft}`;
                  try {
                    await navigator.clipboard.writeText(full);
                    setSeoCopiedKey('all');
                    setTimeout(() => setSeoCopiedKey(null), 1800);
                  } catch {
                    // ignore
                  }
                }}
                className="w-full flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-bold bg-[#E11D48] hover:bg-[#BE123C] text-white cursor-pointer"
              >
                <ClipboardCopy className="w-3.5 h-3.5" />
                <span>{seoCopiedKey === 'all' ? 'Pacote SEO copiado!' : 'Copiar tudo (Título + Descrição + Tags)'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSeoTitleDraft(generatedSeo.title);
                  setSeoDescDraft(generatedSeo.description);
                  setSeoTagsDraft(generatedSeo.tagsString);
                }}
                className="w-full py-1.5 px-3 rounded-lg text-[11px] font-bold bg-[#FAF7F0] hover:bg-[#F3ECE0] border border-[#E5DEC9] text-[#4B455A] cursor-pointer"
              >
                Regerar SEO automático da cena atual
              </button>
            </section>
          </>
        )}
      </div>
    </aside>
  );
};
