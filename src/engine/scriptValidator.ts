import {
  ACT_BY_ID,
  BACKDROP_BY_ID,
  FLOOR_BY_ID,
  PROP_BY_ID,
  PUPPET_BY_ID,
  resolveMarkX,
} from '../data/catalog';
import { EpisodeScript, ValidationIssue } from '../types/studio';

export function validateEpisodeScript(episode: EpisodeScript | null | undefined): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (!episode || !Array.isArray(episode.scenes) || episode.scenes.length === 0) {
    issues.push({
      severity: 'error',
      sceneId: 'root',
      sceneTitle: 'Episódio',
      message: 'O roteiro precisa ter pelo menos uma cena válida na lista "scenes".',
    });
    return issues;
  }

  for (const sc of episode.scenes) {
    const label = sc.title || sc.id || 'Cena sem título';
    if (!sc.duration || sc.duration <= 0) {
      issues.push({
        severity: 'error',
        sceneId: sc.id,
        sceneTitle: label,
        message: 'Duração da cena deve ser maior que 0 segundos.',
      });
    }

    if (!(sc.backdrop in BACKDROP_BY_ID)) {
      issues.push({
        severity: 'error',
        sceneId: sc.id,
        sceneTitle: label,
        message: `Cenário "${sc.backdrop}" não existe no catálogo.`,
      });
    }

    if (sc.floor && !(sc.floor in FLOOR_BY_ID)) {
      issues.push({
        severity: 'error',
        sceneId: sc.id,
        sceneTitle: label,
        message: `Chão "${sc.floor}" não existe no catálogo.`,
      });
    }

    // Track character placement for overlap check
    const positions: Array<{ key: string; x: number; depth: string }> = [];
    const charKeys = new Set<string>();

    for (const ch of sc.characters || []) {
      if (!(ch.id in PUPPET_BY_ID)) {
        issues.push({
          severity: 'error',
          sceneId: sc.id,
          sceneTitle: label,
          message: `Personagem "${ch.id}" não existe no elenco.`,
        });
        continue;
      }
      const key = ch.alias || ch.id;
      charKeys.add(ch.id);
      charKeys.add(key);

      const x = resolveMarkX(ch.mark, ch.x, 0.5);
      const depth = ch.depth || 'meio';
      positions.push({ key: PUPPET_BY_ID[ch.id].name, x, depth });

      if (ch.initialAct && !(ch.initialAct in ACT_BY_ID)) {
        issues.push({
          severity: 'error',
          sceneId: sc.id,
          sceneTitle: label,
          message: `Ato inicial "${ch.initialAct}" de ${key} não existe.`,
        });
      }

      if (ch.entryFromProp && !(ch.entryFromProp in PROP_BY_ID)) {
        issues.push({
          severity: 'error',
          sceneId: sc.id,
          sceneTitle: label,
          message: `Objeto de entrada "${ch.entryFromProp}" de ${key} não existe.`,
        });
      }

      for (const act of ch.actions || []) {
        if (act.t < 0 || act.t > sc.duration) {
          issues.push({
            severity: 'warning',
            sceneId: sc.id,
            sceneTitle: label,
            message: `Ato de ${key} em ${act.t}s passa da duração da cena (${sc.duration}s).`,
          });
        }
        if (act.act && !(act.act in ACT_BY_ID)) {
          issues.push({
            severity: 'error',
            sceneId: sc.id,
            sceneTitle: label,
            message: `Ato "${act.act}" de ${key} não existe.`,
          });
        }
      }
    }

    // Warn when two characters occupy nearly the exact same x at same depth
    for (let i = 0; i < positions.length; i++) {
      for (let j = i + 1; j < positions.length; j++) {
        if (
          positions[i].depth === positions[j].depth &&
          Math.abs(positions[i].x - positions[j].x) < 0.06
        ) {
          issues.push({
            severity: 'warning',
            sceneId: sc.id,
            sceneTitle: label,
            message: `${positions[i].key} e ${positions[j].key} estão no mesmo ponto x=${positions[i].x.toFixed(2)} (${positions[i].depth}).`,
          });
        }
      }
    }

    // Check objects
    for (const obj of sc.objects || []) {
      if (!(obj.id in PROP_BY_ID)) {
        issues.push({
          severity: 'error',
          sceneId: sc.id,
          sceneTitle: label,
          message: `Objeto "${obj.id}" não existe no catálogo.`,
        });
      }
      if ((obj.enterAt ?? 0) > sc.duration) {
        issues.push({
          severity: 'warning',
          sceneId: sc.id,
          sceneTitle: label,
          message: `Objeto "${obj.id}" entra em ${obj.enterAt}s, após o fim da cena (${sc.duration}s).`,
        });
      }
    }

    // Check Aria narration bounds
    for (const cue of sc.narration || []) {
      const estDur = cue.duration ?? Math.max(2.2, cue.text.length * 0.062);
      if (cue.t > sc.duration) {
        issues.push({
          severity: 'error',
          sceneId: sc.id,
          sceneTitle: label,
          message: `Fala da Aria ("${cue.text.slice(0, 28)}…") começa em ${cue.t}s após o fim da cena (${sc.duration}s).`,
        });
      } else if (cue.t + estDur > sc.duration + 0.8) {
        issues.push({
          severity: 'warning',
          sceneId: sc.id,
          sceneTitle: label,
          message: `Fala da Aria em ${cue.t}s pode passar da duração (${sc.duration}s): "${cue.text.slice(0, 28)}…".`,
        });
      }
    }

    // Check camera focus targets
    for (const cam of sc.camera || []) {
      if (cam.t > sc.duration) {
        issues.push({
          severity: 'warning',
          sceneId: sc.id,
          sceneTitle: label,
          message: `Corte de câmera em ${cam.t}s passa do fim da cena (${sc.duration}s).`,
        });
      }
      if (cam.focus !== 'wide' && !charKeys.has(cam.focus)) {
        const hasProp = (sc.objects || []).some(
          (o) => o.id === cam.focus || o.uid === cam.focus
        );
        if (!hasProp) {
          issues.push({
            severity: 'warning',
            sceneId: sc.id,
            sceneTitle: label,
            message: `Câmera aponta para "${cam.focus}", que não está nesta cena.`,
          });
        }
      }
    }
  }

  return issues;
}

export function getEpisodeTotalDuration(episode: EpisodeScript): number {
  return episode.scenes.reduce((acc, s) => acc + Math.max(0, s.duration || 0), 0);
}
