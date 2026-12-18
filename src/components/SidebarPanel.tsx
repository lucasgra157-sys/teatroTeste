import React from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  FlipHorizontal2,
  MessageSquare,
  Music,
  Palette,
  Plus,
  Sparkles,
  Trash2,
  Users,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { ACTS, BACKDROPS, MUSIC_STYLES, PROP_CATALOG, PUPPET_CATALOG } from '../data/catalog';
import { ActId, BackdropId, PropId, PuppetId, StageProp, StagePuppet, StudioSettings } from '../types/studio';

export type StudioTab = 'elenco' | 'objetos' | 'cenario';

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
}) => {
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

  return (
    <aside
      aria-label="Controles do estúdio"
      className="w-full lg:w-[376px] shrink-0 bg-white border border-[#E5DEC9] rounded-2xl flex flex-col overflow-hidden shadow-sm lg:h-full"
    >
      {/* Segmented Navigation Tabs */}
      <div className="p-2 border-b border-[#EFE9D8] bg-[#FAF7F0] grid grid-cols-3 gap-1">
        <button
          type="button"
          onClick={() => onTabChange('elenco')}
          className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E11D48] ${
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
          className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E11D48] ${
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
          className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E11D48] ${
            activeTab === 'cenario'
              ? 'bg-white text-[#1E1B2E] shadow-xs border border-[#E5DEC9]'
              : 'text-[#645D75] hover:text-[#1E1B2E]'
          }`}
        >
          <Palette className="w-3.5 h-3.5" />
          <span>Cenário</span>
        </button>
      </div>

      {/* Scrollable Tab Body */}
      <div className="flex-1 overflow-y-auto studio-scroll p-4 space-y-5">
        {activeTab === 'elenco' && (
          <>
            {/* Active Cast Strip */}
            <section className="space-y-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-sm font-bold text-[#1E1B2E]">No Palco Agora</h2>
                <span className="text-xs text-[#645D75] tabular-nums">
                  {puppets.length} em cena · clique para selecionar
                </span>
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
                          {p.ropeDown ? (
                            <ArrowUpFromLine className="w-3.5 h-3.5" />
                          ) : (
                            <ArrowDownToLine className="w-3.5 h-3.5" />
                          )}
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

            {/* Selected Puppet Controls */}
            {selectedPuppet && (
              <section className="pt-4 border-t border-[#EFE9D8] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#1E1B2E] truncate">
                    {selectedPuppet.label}
                  </h3>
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
                        onUpdatePuppet(selectedPuppet.uid, {
                          flip: selectedPuppet.flip === 1 ? -1 : 1,
                        })
                      }
                      title="Virar boneco"
                      className="p-1.5 rounded-lg bg-[#FAF7F0] hover:bg-[#F3ECE0] border border-[#E5DEC9] text-[#1E1B2E] cursor-pointer"
                    >
                      <FlipHorizontal2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold text-[#645D75] mb-1">
                      Movimento
                    </label>
                    <select
                      value={selectedPuppet.act}
                      onChange={(e) =>
                        onUpdatePuppet(selectedPuppet.uid, { act: e.target.value as ActId })
                      }
                      className="w-full text-xs font-semibold bg-[#FAF7F0] border border-[#E5DEC9] rounded-lg px-2.5 py-2 text-[#1E1B2E]"
                    >
                      {ACTS.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[#645D75] mb-1">
                      Corda no palco
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdatePuppet(selectedPuppet.uid, {
                          ropeDown: !selectedPuppet.ropeDown,
                        })
                      }
                      className={`w-full py-2 px-3 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                        selectedPuppet.ropeDown
                          ? 'bg-[#0D9488] text-white border-[#0D9488]'
                          : 'bg-[#FAF7F0] text-[#1E1B2E] border-[#E5DEC9]'
                      }`}
                    >
                      {selectedPuppet.ropeDown ? 'Em cena (desceu)' : 'Recolhido ↑'}
                    </button>
                  </div>
                </div>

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
                    onChange={(e) =>
                      onUpdatePuppet(selectedPuppet.uid, { speech: e.target.value })
                    }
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
                        onUpdatePuppet(selectedPuppet.uid, {
                          scale: parseFloat(e.target.value),
                        })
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
                        onUpdatePuppet(selectedPuppet.uid, {
                          y: parseFloat(e.target.value),
                        })
                      }
                      className="w-full accent-[#0D9488] cursor-pointer"
                    />
                  </div>
                </div>
              </section>
            )}

            {/* Catalog of all 14 Isolated Paper Puppets */}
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
                        <span className="text-[11px] font-bold text-[#0D9488] tabular-nums">
                          ×{count}
                        </span>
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

        {activeTab === 'objetos' && (
          <>
            {/* Active Props on Strings */}
            <section className="space-y-2.5">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-sm font-bold text-[#1E1B2E]">Objetos na Corda</h2>
                <span className="text-xs text-[#645D75] tabular-nums">
                  {propsList.length} pendurados
                </span>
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

              {propsList.length === 0 ? (
                <p className="text-xs text-[#645D75] py-3 border border-dashed border-[#E5DEC9] rounded-xl text-center">
                  Nenhum objeto pendurado. Adicione estrelas, nuvens ou castelo abaixo.
                </p>
              ) : (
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
                            {pr.ropeDown ? 'Em cena' : 'Recolhido ↑'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onUpdateProp(pr.uid, { ropeDown: !pr.ropeDown })}
                          title={pr.ropeDown ? 'Subir pela corda' : 'Descer pela corda'}
                          className="p-1.5 rounded-lg text-[#4B455A] hover:bg-white hover:text-[#1E1B2E] transition-colors cursor-pointer"
                        >
                          {pr.ropeDown ? (
                            <ArrowUpFromLine className="w-3.5 h-3.5" />
                          ) : (
                            <ArrowDownToLine className="w-3.5 h-3.5" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => onRemoveProp(pr.uid)}
                          title="Remover objeto"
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

            {/* Selected Prop Controls */}
            {selectedProp && (
              <section className="pt-4 border-t border-[#EFE9D8] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[#1E1B2E] truncate">
                    {selectedProp.label}
                  </h3>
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
                        onUpdateProp(selectedProp.uid, {
                          flip: selectedProp.flip === 1 ? -1 : 1,
                        })
                      }
                      title="Espelhar objeto"
                      className="p-1.5 rounded-lg bg-[#FAF7F0] hover:bg-[#F3ECE0] border border-[#E5DEC9] text-[#1E1B2E] cursor-pointer"
                    >
                      <FlipHorizontal2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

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
                        onUpdateProp(selectedProp.uid, {
                          scale: parseFloat(e.target.value),
                        })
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
                      max={0.78}
                      step={0.02}
                      value={selectedProp.y}
                      onChange={(e) =>
                        onUpdateProp(selectedProp.uid, {
                          y: parseFloat(e.target.value),
                        })
                      }
                      className="w-full accent-[#0D9488] cursor-pointer"
                    />
                  </div>
                </div>
              </section>
            )}

            {/* Prop Catalog */}
            <section className="pt-4 border-t border-[#EFE9D8] space-y-2.5">
              <h2 className="text-sm font-bold text-[#1E1B2E]">Objetos para Descer com Corda</h2>
              <div className="grid grid-cols-2 gap-2">
                {PROP_CATALOG.map((def) => {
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
                        <span className="text-[11px] font-bold text-[#0D9488] tabular-nums">
                          ×{count}
                        </span>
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

        {activeTab === 'cenario' && (
          <>
            {/* 5 Vibrant Layered Paper-Cutout Worlds */}
            <section className="space-y-2.5">
              <h2 className="text-sm font-bold text-[#1E1B2E]">Cenário 2D em Camadas</h2>
              <div className="space-y-2">
                {BACKDROPS.map((bg) => {
                  const active = settings.backdrop === bg.id;
                  return (
                    <button
                      key={bg.id}
                      type="button"
                      onClick={() => onUpdateSettings({ backdrop: bg.id as BackdropId })}
                      className={`w-full flex items-center gap-3 p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#FFF7ED] border-[#F59E0B]'
                          : 'bg-[#FAF7F0] border-[#ECE6D5] hover:border-[#D5CCB6]'
                      }`}
                    >
                      <span
                        className="w-8 h-8 rounded-lg shrink-0 border border-black/10"
                        style={{
                          background: `linear-gradient(180deg, ${bg.skyTop} 0%, ${bg.skyBottom} 65%, ${bg.floorColor} 100%)`,
                        }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-[#1E1B2E]">{bg.name}</div>
                        <div className="text-[11px] text-[#645D75] truncate">{bg.subtitle}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Paper Cutout & Rigging Settings */}
            <section className="pt-4 border-t border-[#EFE9D8] space-y-3">
              <h2 className="text-sm font-bold text-[#1E1B2E]">Papel, Cortinas &amp; Cordas</h2>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex justify-between text-[11px] font-bold text-[#645D75] mb-1">
                    <span>Borda do recorte</span>
                    <span className="tabular-nums text-[#1E1B2E]">
                      {settings.paperBorder.toFixed(1)}×
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.3}
                    max={1.7}
                    step={0.1}
                    value={settings.paperBorder}
                    onChange={(e) =>
                      onUpdateSettings({ paperBorder: parseFloat(e.target.value) })
                    }
                    className="w-full accent-[#E11D48] cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[11px] font-bold text-[#645D75] mb-1">
                    <span>Sombra de camada</span>
                    <span className="tabular-nums text-[#1E1B2E]">
                      {Math.round(settings.paperShadow * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1.6}
                    step={0.1}
                    value={settings.paperShadow}
                    onChange={(e) =>
                      onUpdateSettings({ paperShadow: parseFloat(e.target.value) })
                    }
                    className="w-full accent-[#E11D48] cursor-pointer"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex justify-between text-[11px] font-bold text-[#645D75] mb-1">
                    <span>Abertura da cortina</span>
                    <span className="tabular-nums text-[#1E1B2E]">
                      {Math.round(settings.curtainOpen * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={settings.curtainOpen}
                    onChange={(e) =>
                      onUpdateSettings({ curtainOpen: parseFloat(e.target.value) })
                    }
                    className="w-full accent-[#E11D48] cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[11px] font-bold text-[#645D75] mb-1">
                    <span>Grossura da corda</span>
                    <span className="tabular-nums text-[#1E1B2E]">
                      {settings.ropeThickness.toFixed(1)}×
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={2.2}
                    step={0.1}
                    value={settings.ropeThickness}
                    onChange={(e) =>
                      onUpdateSettings({ ropeThickness: parseFloat(e.target.value) })
                    }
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
                  <span className="text-xs font-semibold text-[#1E1B2E]">
                    Mostrar cortinas nas laterais
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.showCurtains}
                    onChange={(e) => onUpdateSettings({ showCurtains: e.target.checked })}
                    className="w-4 h-4 accent-[#E11D48] cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-xs font-semibold text-[#1E1B2E]">
                    Mostrar cordas e cruzetas
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.showStrings}
                    onChange={(e) => onUpdateSettings({ showStrings: e.target.checked })}
                    className="w-4 h-4 accent-[#0D9488] cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-xs font-semibold text-[#1E1B2E]">
                    Manter pose do braço/perna ao soltar
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.keepPose}
                    onChange={(e) => onUpdateSettings({ keepPose: e.target.checked })}
                    className="w-4 h-4 accent-[#E11D48] cursor-pointer"
                  />
                </label>
              </div>
            </section>

            {/* Kids Channel Music & SFX */}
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
                  {settings.soundEnabled ? (
                    <>
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Ligado</span>
                    </>
                  ) : (
                    <>
                      <VolumeX className="w-3.5 h-3.5" />
                      <span>Mudo</span>
                    </>
                  )}
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#645D75] mb-1">
                  Musiquinha de fundo
                </label>
                <select
                  value={settings.musicStyle}
                  onChange={(e) =>
                    onUpdateSettings({ musicStyle: parseInt(e.target.value, 10) })
                  }
                  className="w-full text-xs font-semibold bg-[#FAF7F0] border border-[#E5DEC9] rounded-lg px-2.5 py-2 text-[#1E1B2E]"
                >
                  {MUSIC_STYLES.map((m, idx) => (
                    <option key={m.name} value={idx}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex justify-between text-[11px] font-bold text-[#645D75] mb-1">
                  <span className="flex items-center gap-1">
                    <Wind className="w-3 h-3" /> Ritmo da cena
                  </span>
                  <span className="tabular-nums text-[#1E1B2E]">
                    {settings.speed.toFixed(1)}×
                  </span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={2}
                  step={0.1}
                  value={settings.speed}
                  onChange={(e) =>
                    onUpdateSettings({ speed: parseFloat(e.target.value) })
                  }
                  className="w-full accent-[#E11D48] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-[11px] font-bold text-[#645D75] mb-1">
                  <span>Volume da música</span>
                  <span className="tabular-nums text-[#1E1B2E]">
                    {Math.round(settings.musicVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.musicVolume}
                  onChange={(e) =>
                    onUpdateSettings({ musicVolume: parseFloat(e.target.value) })
                  }
                  className="w-full accent-[#0D9488] cursor-pointer"
                />
              </div>
            </section>
          </>
        )}
      </div>
    </aside>
  );
};
