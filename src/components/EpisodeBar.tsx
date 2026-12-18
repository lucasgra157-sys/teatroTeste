import React from 'react';
import {
  AlertTriangle,
  FastForward,
  Pause,
  Play,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import { EpisodeScript, ValidationIssue } from '../types/studio';

interface EpisodeBarProps {
  episode: EpisodeScript;
  sceneIndex: number;
  sceneElapsed: number;
  totalElapsed: number;
  totalDuration: number;
  playing: boolean;
  rehearsalMode: boolean;
  recording: boolean;
  validationIssues: ValidationIssue[];
  onTogglePlay: () => void;
  onPrevScene: () => void;
  onNextScene: () => void;
  onJumpToScene: (idx: number) => void;
  onToggleRehearsal: () => void;
  onOpenScriptTab: () => void;
}

const fmt = (sec: number) => {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export const EpisodeBar: React.FC<EpisodeBarProps> = ({
  episode,
  sceneIndex,
  sceneElapsed,
  totalElapsed,
  totalDuration,
  playing,
  rehearsalMode,
  recording,
  validationIssues,
  onTogglePlay,
  onPrevScene,
  onNextScene,
  onJumpToScene,
  onToggleRehearsal,
  onOpenScriptTab,
}) => {
  const currentScene = episode.scenes[sceneIndex];
  const errCount = validationIssues.filter((i) => i.severity === 'error').length;
  const warnCount = validationIssues.filter((i) => i.severity === 'warning').length;

  return (
    <div className="bg-white border border-[#E5DEC9] rounded-xl px-3 py-2.5 space-y-2">
      {/* Top Row: Transport + Active Scene Title + Clock */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            disabled={recording || sceneIndex === 0}
            onClick={onPrevScene}
            title="Cena anterior"
            className="p-1.5 rounded-lg bg-[#FAF7F0] hover:bg-[#F3ECE0] border border-[#E5DEC9] text-[#1E1B2E] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#E11D48] hover:bg-[#BE123C] text-white whitespace-nowrap cursor-pointer"
          >
            {playing ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                <span>Pausar</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                <span>Tocar</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={recording || sceneIndex >= episode.scenes.length - 1}
            onClick={onNextScene}
            title="Próxima cena"
            className="p-1.5 rounded-lg bg-[#FAF7F0] hover:bg-[#F3ECE0] border border-[#E5DEC9] text-[#1E1B2E] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>

          <div className="ml-1 min-w-0">
            <div className="text-xs font-bold text-[#1E1B2E] truncate">
              {currentScene ? currentScene.title : episode.title}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {(errCount > 0 || warnCount > 0) && (
            <button
              type="button"
              onClick={onOpenScriptTab}
              className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold border cursor-pointer whitespace-nowrap ${
                errCount > 0
                  ? 'bg-[#FEE2E2] text-[#B91C1C] border-[#FCA5A5]'
                  : 'bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]'
              }`}
              title="Ver validação do roteiro"
            >
              <AlertTriangle className="w-3 h-3" />
              <span>
                {errCount > 0 ? `${errCount} erro(s)` : `${warnCount} aviso(s)`}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleRehearsal}
            title="Roda 2× mais rápido e sem a voz da Aria para conferir movimentos"
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap cursor-pointer ${
              rehearsalMode
                ? 'bg-[#0D9488] text-white border-[#0D9488]'
                : 'bg-[#FAF7F0] text-[#4B455A] border-[#E5DEC9] hover:text-[#1E1B2E]'
            }`}
          >
            <FastForward className="w-3.5 h-3.5" />
            <span>Ensaio 2×</span>
          </button>

          <span className="text-xs font-bold text-[#645D75] tabular-nums whitespace-nowrap">
            {fmt(totalElapsed)} / {fmt(totalDuration)}
          </span>
        </div>
      </div>

      {/* Segmented Scene Progress Bar */}
      <div className="flex items-center gap-1 h-3 w-full">
        {episode.scenes.map((sc, idx) => {
          const share = totalDuration > 0 ? (sc.duration / totalDuration) * 100 : 100 / episode.scenes.length;
          const pct =
            idx < sceneIndex
              ? 100
              : idx === sceneIndex
                ? Math.min(100, Math.max(0, (sceneElapsed / Math.max(1, sc.duration)) * 100))
                : 0;
          return (
            <button
              key={sc.id}
              type="button"
              disabled={recording}
              onClick={() => onJumpToScene(idx)}
              style={{ width: `${share}%` }}
              title={`${sc.title} (${sc.duration}s)`}
              className="group relative h-2.5 rounded-full bg-[#EFE9D8] overflow-hidden cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-[#E11D48]"
            >
              <span
                className={`block h-full rounded-full transition-[width] duration-75 ${
                  idx === sceneIndex ? 'bg-[#E11D48]' : 'bg-[#0D9488]'
                }`}
                style={{ width: `${pct}%` }}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
};
