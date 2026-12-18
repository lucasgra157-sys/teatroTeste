import { BACKDROP_BY_ID, FLOOR_BY_ID, PROP_BY_ID, PUPPET_BY_ID } from '../data/catalog';
import {
  BackdropId,
  EpisodeScript,
  FloorId,
  PropId,
  PuppetId,
  StageProp,
  StagePuppet,
  StudioMode,
} from '../types/studio';

export interface YoutubeSeoResult {
  title: string;
  altTitles: string[];
  description: string;
  tags: string[];
  tagsString: string;
  tagsCharCount: number;
  hashtags: string[];
  chapters: Array<{ time: string; label: string }>;
  objectsUsed: string[];
  charactersUsed: string[];
  backdropsUsed: string[];
  durationLabel: string;
}

const formatTimestamp = (sec: number): string => {
  const s = Math.max(0, Math.floor(sec));
  const mm = Math.floor(s / 60);
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
};

const normalizeTag = (raw: string): string =>
  raw
    .toLowerCase()
    .replace(/[·•—–|!?.,;:()[\]{}"']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const toHashtag = (raw: string): string => {
  const cleaned = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]/g, '');
  return cleaned ? `#${cleaned}` : '';
};

const uniquePush = (arr: string[], seen: Set<string>, value: string) => {
  const v = value.trim();
  if (!v) return;
  const key = v.toLowerCase();
  if (seen.has(key)) return;
  seen.add(key);
  arr.push(v);
};

const fitTagsUnder500 = (candidates: string[]): string[] => {
  const result: string[] = [];
  let len = 0;
  for (const tag of candidates) {
    const clean = normalizeTag(tag);
    if (!clean || clean.length < 2) continue;
    const addLen = result.length === 0 ? clean.length : clean.length + 2; // ", "
    if (len + addLen > 500) continue;
    if (!result.includes(clean)) {
      result.push(clean);
      len += addLen;
    }
  }
  return result;
};

export interface BuildSeoInput {
  mode: StudioMode;
  episode: EpisodeScript;
  freePuppets: StagePuppet[];
  freeProps: StageProp[];
  freeBackdrop: BackdropId;
  freeFloor: FloorId;
  channelName: string;
  customStoryTitle?: string;
}

export function buildProceduralYoutubeSeo(input: BuildSeoInput): YoutubeSeoResult {
  const {
    mode,
    episode,
    freePuppets,
    freeProps,
    freeBackdrop,
    freeFloor,
    channelName,
    customStoryTitle,
  } = input;

  const charIds: PuppetId[] = [];
  const charSeen = new Set<string>();
  const propIds: PropId[] = [];
  const propSeen = new Set<string>();
  const backdropIds: BackdropId[] = [];
  const backdropSeen = new Set<string>();
  const floorNames: string[] = [];
  const floorSeen = new Set<string>();
  const chapters: Array<{ time: string; label: string }> = [];
  let totalSec = 0;

  if (mode === 'episodio') {
    for (const sc of episode.scenes) {
      chapters.push({
        time: formatTimestamp(totalSec),
        label: sc.title.replace(/^Cena\s*\d+\s*[—–-]\s*/i, '').trim() || sc.title,
      });
      totalSec += Math.max(0, sc.duration || 0);

      if (!backdropSeen.has(sc.backdrop)) {
        backdropSeen.add(sc.backdrop);
        backdropIds.push(sc.backdrop);
      }
      if (sc.floor && sc.floor !== 'padrao') {
        const fn = FLOOR_BY_ID[sc.floor]?.name;
        if (fn) uniquePush(floorNames, floorSeen, fn);
      }
      for (const ch of sc.characters || []) {
        if (!charSeen.has(ch.id)) {
          charSeen.add(ch.id);
          charIds.push(ch.id);
        }
        if (ch.heldProp && ch.heldProp !== 'none') {
          const hpId = ch.heldProp as PropId;
          if (PROP_BY_ID[hpId] && !propSeen.has(hpId)) {
            propSeen.add(hpId);
            propIds.push(hpId);
          }
        }
      }
      for (const ob of sc.objects || []) {
        if (!propSeen.has(ob.id)) {
          propSeen.add(ob.id);
          propIds.push(ob.id);
        }
      }
    }
  } else {
    chapters.push({ time: '0:00', label: 'Abertura no Teatro de Papel' });
    if (!backdropSeen.has(freeBackdrop)) {
      backdropSeen.add(freeBackdrop);
      backdropIds.push(freeBackdrop);
    }
    if (freeFloor && freeFloor !== 'padrao') {
      const fn = FLOOR_BY_ID[freeFloor]?.name;
      if (fn) uniquePush(floorNames, floorSeen, fn);
    }
    for (const p of freePuppets) {
      if (!charSeen.has(p.defId)) {
        charSeen.add(p.defId);
        charIds.push(p.defId);
      }
      if (p.heldProp && p.heldProp !== 'none') {
        const hpId = p.heldProp as PropId;
        if (PROP_BY_ID[hpId] && !propSeen.has(hpId)) {
          propSeen.add(hpId);
          propIds.push(hpId);
        }
      }
    }
    for (const pr of freeProps) {
      if (!propSeen.has(pr.defId)) {
        propSeen.add(pr.defId);
        propIds.push(pr.defId);
      }
    }
  }

  const charactersUsed = charIds.map((id) => PUPPET_BY_ID[id]?.name || id);
  const objectsUsed = propIds.map((id) => PROP_BY_ID[id]?.name || id);
  const backdropsUsed = backdropIds.map((id) => BACKDROP_BY_ID[id]?.name || id);

  const rawStoryName =
    customStoryTitle?.trim() ||
    (mode === 'episodio'
      ? episode.title.replace(/^Ep\.\s*\d+\s*[·•-]\s*/i, '').trim()
      : objectsUsed[0]
        ? `Aventura com ${objectsUsed[0]}`
        : `Historinha no ${backdropsUsed[0] || 'Teatro de Papel'}`);

  const heroNames = charactersUsed.slice(0, 2).join(' e ');
  const mainPlace = backdropsUsed[0] || 'Teatro de Papel';
  const mainObj = objectsUsed[0] || 'Surpresa';
  const channelLabel = channelName.trim() || 'Estúdio Papelino';

  const title =
    mode === 'episodio'
      ? `${rawStoryName} | Historinha Infantil de Papel · ${channelLabel}`.slice(0, 100)
      : `${rawStoryName} com ${heroNames || 'Bonecos de Papel'} | ${channelLabel}`.slice(0, 100);

  const altTitles = [
    `${rawStoryName}! ${heroNames ? `${heroNames} no ${mainPlace}` : mainPlace} | Desenho Infantil`.slice(0, 100),
    `Teatro de Papel: ${rawStoryName} (${mainObj} e Diversão!)`.slice(0, 100),
    `História para Crianças: ${rawStoryName} | ${channelLabel}`.slice(0, 100),
  ];

  // Hashtags (YouTube recommends up to 3–5 focused hashtags)
  const hashtagPool: string[] = [];
  const htSeen = new Set<string>();
  uniquePush(hashtagPool, htSeen, '#HistorinhaInfantil');
  uniquePush(hashtagPool, htSeen, '#TeatroDePapel');
  if (charactersUsed[0]) uniquePush(hashtagPool, htSeen, toHashtag(charactersUsed[0]));
  if (backdropsUsed[0]) uniquePush(hashtagPool, htSeen, toHashtag(backdropsUsed[0]));
  if (objectsUsed[0]) uniquePush(hashtagPool, htSeen, toHashtag(objectsUsed[0]));
  const hashtags = hashtagPool.filter(Boolean).slice(0, 5);

  const castLine = charactersUsed.length
    ? charactersUsed.join(', ')
    : 'Nossa turma de bonecos de papel';
  const objectsLine = objectsUsed.length
    ? objectsUsed.join(', ')
    : 'Adereços recortados à mão';
  const placesLine = backdropsUsed.length
    ? backdropsUsed.join(' • ')
    : 'Palco de papel';

  const descLines: string[] = [
    mode === 'episodio' && episode.subtitle
      ? `${episode.subtitle}.`
      : `Venha assistir "${rawStoryName}" no ${channelLabel}, um teatro de papel 2D colorido e cheio de música para crianças!`,
    '',
    `🎭 Personagens desta história: ${castLine}`,
    `🏞️ Cenários: ${placesLine}${floorNames.length ? ` (${floorNames.join(', ')})` : ''}`,
    `🧩 Objetos em cena: ${objectsLine}`,
  ];

  if (mode === 'episodio' && chapters.length > 0) {
    descLines.push('', '⏱️ Capítulos da história:');
    chapters.forEach((ch) => {
      descLines.push(`${ch.time} ${ch.label}`);
    });
  }

  descLines.push(
    '',
    `Inscreva-se no ${channelLabel} e ative o sininho para acompanhar novas historinhas de papel recortado toda semana!`,
    '',
    hashtags.join(' ')
  );

  // Procedural YouTube tags (story title + characters + objects used + backdrops + evergreen kids terms)
  const rawTags: string[] = [
    rawStoryName,
    channelLabel,
    ...charactersUsed.map((c) => `${c} de papel`),
    ...charactersUsed,
    ...objectsUsed,
    ...backdropsUsed,
    ...floorNames.map((f) => `cenário de ${f}`),
    ...(mode === 'episodio' ? episode.scenes.map((s) => s.title.replace(/^Cena\s*\d+\s*[—–-]\s*/i, '')) : []),
    'historinha infantil',
    'teatro de papel',
    'marionetes de papel',
    'história para crianças',
    'animação paper cutout',
    'canal kids',
    'história para dormir',
    'conto infantil',
    'educativo infantil',
  ];

  const tags = fitTagsUnder500(rawTags);
  const tagsString = tags.join(', ');

  return {
    title,
    altTitles,
    description: descLines.join('\n'),
    tags,
    tagsString,
    tagsCharCount: tagsString.length,
    hashtags,
    chapters,
    objectsUsed,
    charactersUsed,
    backdropsUsed,
    durationLabel: mode === 'episodio' ? formatTimestamp(totalSec) : 'Palco Livre',
  };
}
