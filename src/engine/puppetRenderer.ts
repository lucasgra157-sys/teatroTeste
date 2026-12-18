import { PUPPET_BY_ID } from '../data/catalog';
import { ActId, EmotionId, HeldPropId, LimbState, PuppetId, PuppetPalette, StagePuppet, StudioSettings } from '../types/studio';
import { drawBrassBrad, drawCraftRope, drawCutoutShape } from './paperTextures';

export interface PuppetHitTargets {
  uid: string;
  bodyX: number;
  bodyY: number;
  bodyR: number;
  parts: Array<{
    part: 'armL' | 'armR' | 'legL' | 'legR';
    x: number;
    y: number;
    shoulderX: number;
    shoulderY: number;
    r: number;
  }>;
}

const ARM_L1 = 36;
const ARM_L2 = 34;
const LEG_L1 = 41;
const LEG_L2 = 39;
const TORSO_H = 88;
const HEAD_R = 26;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const frac = (v: number) => v - Math.floor(v);
const easeIO = (u: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(u, 0, 1));
const easeOut = (u: number) => 1 - Math.pow(1 - clamp(u, 0, 1), 3);

export interface PoseSample {
  aL: [number, number];
  aR: [number, number];
  lL: [number, number];
  lR: [number, number];
  head: number;
  twist: number;
  bob: number;
  march: number;
  spinScaleX: number;
  land: boolean;
  bow: boolean;
  bodyRot: number;
  squashY: number;
  alphaFactor: number;
  broom: boolean;
  dizzy: boolean;
  juggle: boolean;
  heartBreath: number; // 0..1 progress
  crownDrop: number; // y offset for coroa_cai
  jumpRope: boolean;
}

export function poseForAct(act: ActId, t: number): PoseSample {
  const o: PoseSample = {
    aL: [0.22, 0.2],
    aR: [0.22, 0.2],
    lL: [0.08, 0.12],
    lR: [0.08, 0.12],
    head: 0,
    twist: 0,
    bob: 0,
    march: 0,
    spinScaleX: 1,
    land: false,
    bow: false,
    bodyRot: 0,
    squashY: 1,
    alphaFactor: 1,
    broom: false,
    dizzy: false,
    juggle: false,
    heartBreath: 0,
    crownDrop: 0,
    jumpRope: false,
  };
  const s = Math.sin(t * 2.3);
  const c = Math.cos(t * 2.3);

  switch (act) {
    case 'danca': {
      o.aL = [1.35 + 1.05 * s, 0.55 + 0.45 * c];
      o.aR = [1.35 - 1.05 * s, 0.55 - 0.45 * c];
      o.lL = [0.32 + 0.38 * s, 0.25 + 0.26 * Math.max(0, -s)];
      o.lR = [0.32 - 0.38 * s, 0.25 + 0.26 * Math.max(0, s)];
      o.head = -0.14 * s;
      o.twist = 0.09 * s;
      o.bob = -10 * Math.abs(s);
      break;
    }
    case 'rodinha': {
      const r = Math.sin(t * 3.0);
      o.aL = [1.28, 0.22 + 0.1 * r];
      o.aR = [1.28, 0.22 - 0.1 * r];
      o.lL = [0.2 + 0.32 * r, 0.18 + 0.22 * Math.max(0, r)];
      o.lR = [0.2 - 0.32 * r, 0.18 + 0.22 * Math.max(0, -r)];
      o.bob = -12 * Math.abs(r);
      o.twist = 0.12 * r;
      break;
    }
    case 'fila_danca': {
      const k = Math.sin(t * 4.2);
      o.aL = [0.85 + 0.35 * k, 0.75];
      o.aR = [0.85 - 0.35 * k, 0.75];
      o.lL = [0.18 + 0.38 * Math.max(0, k), 0.2 + 0.5 * Math.max(0, k)];
      o.lR = [0.18 + 0.38 * Math.max(0, -k), 0.2 + 0.5 * Math.max(0, -k)];
      o.bob = -14 * Math.abs(k);
      o.head = 0.12 * k;
      break;
    }
    case 'congelada': {
      // Silly frozen statue pose!
      o.aL = [2.25, 0.6];
      o.aR = [0.55, 1.1];
      o.lL = [0.35, 0.55];
      o.lR = [0.05, 0.08];
      o.head = 0.22;
      o.twist = -0.1;
      o.bob = -2;
      break;
    }
    case 'marcha': {
      const m = Math.sin(t * 3.1);
      o.aL = [0.28 - 0.42 * m, 0.55];
      o.aR = [0.28 + 0.42 * m, 0.55];
      o.lL = [0.08 + 0.36 * m, 0.12 + 0.48 * Math.max(0, m)];
      o.lR = [0.08 - 0.36 * m, 0.12 + 0.48 * Math.max(0, -m)];
      o.head = 0.06 * m;
      o.bob = -6 * Math.abs(m);
      o.march = 10 * Math.sin(t * 0.55);
      break;
    }
    case 'correr': {
      const m = Math.sin(t * 7.8);
      o.aL = [0.45 - 0.9 * m, 1.0];
      o.aR = [0.45 + 0.9 * m, 1.0];
      o.lL = [0.15 + 0.72 * m, 0.15 + 0.85 * Math.max(0, m)];
      o.lR = [0.15 - 0.72 * m, 0.15 + 0.85 * Math.max(0, -m)];
      o.twist = 0.14;
      o.head = -0.08 + 0.08 * Math.abs(m);
      o.bob = -14 * Math.abs(m);
      break;
    }
    case 'ponta_pe': {
      const m = Math.sin(t * 2.2);
      o.aL = [0.65, 1.15];
      o.aR = [0.75 + 0.1 * m, 1.2];
      o.lL = [0.06 + 0.25 * Math.max(0, m), 0.14 + 0.3 * Math.max(0, m)];
      o.lR = [0.06 + 0.25 * Math.max(0, -m), 0.14 + 0.3 * Math.max(0, -m)];
      o.bob = -9 - 4 * Math.abs(m);
      o.head = 0.14 * m;
      break;
    }
    case 'salto': {
      const u = frac(t / 2.2);
      if (u < 0.22) {
        const k = easeOut(u / 0.22);
        o.aL = [0.1 - 0.22 * k, 0.2 + 0.35 * k];
        o.aR = [0.1 - 0.22 * k, 0.2 + 0.35 * k];
        o.lL = [0.12, 0.15 + 0.9 * k];
        o.lR = [0.12, 0.15 + 0.9 * k];
        o.bob = 14 * k;
        o.head = -0.1 * k;
        o.squashY = 1 - 0.08 * k;
      } else if (u < 0.62) {
        const f = Math.sin((Math.PI * (u - 0.22)) / 0.4);
        o.aL = [0.2 + 2.25 * f, 0.25];
        o.aR = [0.2 + 2.25 * f, 0.25];
        o.lL = [0.24, 0.15 + 0.78 * f];
        o.lR = [0.24, 0.15 + 0.78 * f];
        o.bob = -62 * f;
        o.head = 0.12 * f;
        o.squashY = 1 + 0.05 * f;
      } else if (u < 0.8) {
        const k = 1 - easeOut((u - 0.62) / 0.18);
        o.aL = [0.35 * k + 0.16, 0.3 * k + 0.2];
        o.aR = [0.35 * k + 0.16, 0.3 * k + 0.2];
        o.lL = [0.12, 0.15 + 0.8 * k];
        o.lR = [0.12, 0.15 + 0.8 * k];
        o.bob = 12 * k;
        o.land = u < 0.66;
        o.squashY = 1 - 0.08 * k;
      } else {
        o.bob = -2 * Math.sin(t * 3);
      }
      break;
    }
    case 'pular_alegria': {
      const f = Math.abs(Math.sin(t * 4.4));
      o.aL = [2.45 + 0.25 * f, 0.25];
      o.aR = [2.45 + 0.25 * f, 0.25];
      o.lL = [0.26 * f, 0.25 * f];
      o.lR = [0.26 * f, 0.25 * f];
      o.bob = -42 * f;
      o.head = 0.08 * Math.sin(t * 8.8);
      o.squashY = 0.96 + 0.08 * f;
      break;
    }
    case 'pular_corda': {
      const f = Math.max(0, Math.sin(t * 5.2));
      const swing = Math.sin(t * 5.2);
      o.aL = [0.75, 0.65 + 0.25 * swing];
      o.aR = [0.75, 0.65 + 0.25 * swing];
      o.lL = [0.14, 0.2 + 0.6 * f];
      o.lR = [0.14, 0.2 + 0.6 * f];
      o.bob = -34 * f;
      o.jumpRope = true;
      break;
    }
    case 'aceno': {
      const wv = Math.sin(t * 6.4);
      o.aR = [2.35 + 0.1 * wv, 0.35 + 0.5 * wv];
      o.aL = [0.2, 0.24];
      o.lL = [0.08, 0.12];
      o.lR = [0.12, 0.15];
      o.head = 0.14 + 0.05 * wv;
      o.bob = -3.5 * Math.sin(t * 1.7);
      o.twist = 0.05;
      break;
    }
    case 'aceno_duplo': {
      const wv = Math.sin(t * 6.8);
      o.aL = [2.38 + 0.14 * wv, 0.32 + 0.45 * wv];
      o.aR = [2.38 - 0.14 * wv, 0.32 - 0.45 * wv];
      o.lL = [0.12, 0.14];
      o.lR = [0.12, 0.14];
      o.bob = -8 * Math.abs(Math.sin(t * 3.4));
      o.head = 0.09 * wv;
      break;
    }
    case 'reverencia': {
      const u = frac(t / 3.8);
      let bw = 0;
      if (u < 0.3) bw = easeIO(u / 0.3);
      else if (u < 0.62) bw = 1;
      else if (u < 0.92) bw = 1 - easeIO((u - 0.62) / 0.3);
      o.aL = [0.2 + 0.95 * bw, 0.25 + 0.55 * bw];
      o.aR = [0.2 + 0.95 * bw, 0.25 + 0.55 * bw];
      o.lL = [0.08 + 0.16 * bw, 0.12 + 0.2 * bw];
      o.lR = [0.08 + 0.2 * bw, 0.12 + 0.24 * bw];
      o.head = 0.28 * bw;
      o.twist = 0.16 * bw;
      o.bob = 10 * bw;
      o.bow = u > 0.62 && u < 0.7;
      break;
    }
    case 'piao': {
      o.aL = [1.45 + 0.24 * Math.sin(t * 1.4), 0.55];
      o.aR = [1.45 - 0.24 * Math.sin(t * 1.4), 0.55];
      o.lL = [0.06, 0.08];
      o.lR = [0.22, 0.38];
      const cosSpin = Math.cos(t * 2.8);
      o.spinScaleX = Math.abs(cosSpin) < 0.18 ? (cosSpin >= 0 ? 0.18 : -0.18) : cosSpin;
      o.bob = -8 * Math.abs(Math.sin(t * 2.8));
      o.head = 0.08 * Math.sin(t * 0.9);
      break;
    }
    case 'tontura': {
      o.dizzy = true;
      o.twist = 0.24 * Math.sin(t * 3.8);
      o.head = 0.22 * Math.cos(t * 4.5);
      o.aL = [1.2 + 0.3 * s, 0.65];
      o.aR = [1.2 - 0.3 * s, 0.65];
      o.lL = [0.2, 0.3];
      o.lR = [0.2, 0.3];
      o.bob = 12 + 8 * Math.sin(t * 3.8);
      break;
    }
    case 'sentar': {
      o.aL = [0.45, 0.45];
      o.aR = [0.45, 0.45];
      o.lL = [1.25, 0.25];
      o.lR = [1.1, 0.35];
      o.bob = 32;
      o.head = 0.05 * Math.sin(t * 1.1);
      break;
    }
    case 'deitar': {
      o.bodyRot = -Math.PI * 0.44;
      o.bob = 58;
      o.aL = [1.9, 0.6];
      o.aR = [0.35, 0.4];
      o.lL = [0.1, 0.18];
      o.lR = [0.2, 0.3];
      break;
    }
    case 'dormir': {
      const br = Math.sin(t * 1.2);
      o.bodyRot = -Math.PI * 0.45;
      o.bob = 60 + br * 2.5;
      o.aL = [0.4, 0.9];
      o.aR = [0.4, 0.9];
      o.lL = [0.12, 0.28];
      o.lR = [0.18, 0.35];
      o.head = 0.14;
      break;
    }
    case 'abracar': {
      const sw = Math.sin(t * 2.6);
      o.aL = [1.45, 0.38];
      o.aR = [1.55, 0.34];
      o.twist = 0.08 * sw;
      o.head = 0.12;
      o.bob = -3 * Math.abs(sw);
      break;
    }
    case 'dar_mao': {
      const sw = Math.sin(t * 2.8);
      o.aL = [1.15, 0.18];
      o.aR = [1.15, 0.18];
      o.lL = [0.1 + 0.12 * sw, 0.12];
      o.lR = [0.1 - 0.12 * sw, 0.12];
      o.bob = -5 * Math.abs(sw);
      o.head = 0.06 * sw;
      break;
    }
    case 'gangorra': {
      const g = Math.sin(t * 2.2);
      o.aL = [0.85, 0.6];
      o.aR = [0.85, 0.6];
      o.lL = [0.95, 0.35];
      o.lR = [0.95, 0.35];
      o.bob = 20 - 26 * g;
      o.head = 0.08 * g;
      break;
    }
    case 'apontar': {
      const pv = Math.sin(t * 2.8);
      o.aR = [1.62 + 0.08 * pv, 0.05];
      o.aL = [0.22, 0.35];
      o.head = -0.06;
      o.twist = 0.06;
      break;
    }
    case 'olhar_cima': {
      o.aL = [0.4, 0.5];
      o.aR = [1.8, 0.45];
      o.head = -0.26;
      o.bob = -3;
      break;
    }
    case 'olhar_baixo': {
      o.aL = [0.25, 0.45];
      o.aR = [0.25, 0.45];
      o.head = 0.3;
      o.twist = 0.08;
      o.bob = 4;
      break;
    }
    case 'comemorar': {
      const f = Math.abs(Math.sin(t * 5.2));
      o.aL = [2.65, 0.15];
      o.aR = [2.65, 0.15];
      o.lL = [0.25, 0.2];
      o.lR = [0.25, 0.2];
      o.bob = -22 * f;
      o.twist = 0.07 * Math.sin(t * 5.2);
      break;
    }
    case 'surpresa': {
      const p = Math.min(1, frac(t * 0.8) * 3);
      o.aL = [2.1 + 0.15 * Math.sin(t * 10), 0.75];
      o.aR = [2.1 - 0.15 * Math.sin(t * 10), 0.75];
      o.lL = [0.25, 0.2];
      o.lR = [0.25, 0.2];
      o.bob = -18 * (1 - p * 0.5);
      o.squashY = 1.06;
      break;
    }
    case 'procurar': {
      const sw = Math.sin(t * 1.9);
      o.aR = [2.05, 1.35];
      o.aL = [0.22, 0.4];
      o.twist = 0.16 * sw;
      o.head = 0.15 * sw;
      o.bob = -3 * Math.abs(sw);
      break;
    }
    case 'bater_palma': {
      const cl = Math.abs(Math.sin(t * 6.5));
      o.aL = [1.45 - 0.35 * cl, 1.05];
      o.aR = [1.45 - 0.35 * cl, 1.05];
      o.bob = -5 * cl;
      o.head = 0.08 * Math.sin(t * 3.25);
      break;
    }
    // ---------- Character Signature Acts ----------
    case 'plie': {
      const u = 0.5 - 0.5 * Math.cos(t * 2.2);
      o.aL = [1.6 + 0.35 * u, 0.55];
      o.aR = [1.6 + 0.35 * u, 0.55];
      o.lL = [0.45 * u, 0.9 * u];
      o.lR = [0.45 * u, 0.9 * u];
      o.bob = 24 * u;
      o.squashY = 1 - 0.06 * u;
      break;
    }
    case 'arabesque': {
      const sw = Math.sin(t * 1.8);
      o.aL = [1.8, 0.12];
      o.aR = [1.25, 0.18];
      o.lL = [0.04, 0.06];
      o.lR = [1.18 + 0.1 * sw, 0.12];
      o.twist = 0.22;
      o.head = -0.14;
      o.bob = -6;
      break;
    }
    case 'soprar_coracao': {
      o.heartBreath = frac(t / 2.2);
      o.aL = [0.45, 0.5];
      o.aR = [0.45, 0.5];
      o.head = 0.1 * Math.sin(t * 2.8);
      o.squashY = 1 + 0.05 * Math.sin(t * 2.8);
      break;
    }
    case 'voo_curto': {
      const f = Math.sin(t * 5.0);
      o.bob = -48 - 18 * Math.sin(t * 2.5);
      o.aL = [1.5 + 0.5 * f, 0.2];
      o.aR = [1.5 + 0.5 * f, 0.2];
      o.lL = [0.35, 0.5];
      o.lR = [0.35, 0.5];
      o.twist = 0.12;
      break;
    }
    case 'cavar': {
      const d = Math.sin(t * 7.2);
      o.aL = [0.8 + 0.5 * d, 0.7];
      o.aR = [0.8 - 0.5 * d, 0.7];
      o.lL = [0.22, 0.45];
      o.lR = [0.22, 0.45];
      o.twist = 0.24;
      o.head = 0.25;
      o.bob = 16 + 4 * Math.abs(d);
      break;
    }
    case 'remar': {
      const r = Math.sin(t * 3.2);
      o.aL = [1.35 + 0.55 * r, 0.8];
      o.aR = [1.35 + 0.55 * r, 0.8];
      o.twist = 0.2 * r;
      o.lL = [0.4, 0.5];
      o.lR = [0.4, 0.5];
      o.bob = 12;
      break;
    }
    case 'rir_barriga': {
      const h = Math.sin(t * 11.5);
      o.aL = [0.55, 1.35];
      o.aR = [0.55, 1.35];
      o.twist = -0.1 + 0.08 * h;
      o.head = -0.16 + 0.08 * h;
      o.bob = -5 * Math.abs(h);
      o.squashY = 0.96 + 0.06 * Math.abs(h);
      break;
    }
    case 'gravidade_zero': {
      const f = Math.sin(t * 1.4);
      o.bob = -42 - 22 * f;
      o.bodyRot = 0.22 * Math.sin(t * 0.9);
      o.aL = [1.1 + 0.4 * f, 0.35];
      o.aR = [1.1 - 0.4 * f, 0.35];
      o.lL = [0.28 + 0.25 * Math.cos(t * 1.2), 0.32];
      o.lR = [0.28 - 0.25 * Math.cos(t * 1.2), 0.32];
      break;
    }
    case 'nadar': {
      const n = Math.sin(t * 3.6);
      o.bodyRot = 0.35;
      o.bob = -22 - 14 * Math.sin(t * 2.0);
      o.aL = [1.6 + 0.8 * n, 0.5];
      o.aR = [1.6 - 0.8 * n, 0.5];
      o.lL = [0.2 + 0.35 * n, 0.2];
      o.lR = [0.2 - 0.35 * n, 0.2];
      break;
    }
    case 'cabeca_360': {
      o.head = (t * 4.5) % (Math.PI * 2);
      o.aL = [1.45, 0.95];
      o.aR = [1.45, 0.95];
      o.bob = -2 * Math.sin(t * 6);
      break;
    }
    case 'voar_vassoura': {
      o.broom = true;
      o.bob = -34 - 16 * Math.sin(t * 2.6);
      o.bodyRot = 0.1 + 0.08 * Math.sin(t * 2.2);
      o.aL = [1.2, 0.6];
      o.aR = [1.3, 0.5];
      o.lL = [0.45, 0.65];
      o.lR = [0.35, 0.55];
      break;
    }
    case 'atravessar_fade': {
      o.alphaFactor = 0.22 + 0.78 * (0.5 + 0.5 * Math.sin(t * 2.4));
      o.bob = -20 - 12 * Math.sin(t * 2.0);
      o.aL = [1.4 + 0.3 * s, 0.4];
      o.aR = [1.4 - 0.3 * s, 0.4];
      break;
    }
    case 'coroa_cai': {
      const u = frac(t / 2.6);
      o.crownDrop = u < 0.4 ? -28 * Math.sin((u / 0.4) * Math.PI) : 0;
      o.aL = [2.05, 0.9];
      o.aR = [2.05, 0.9];
      o.head = u < 0.5 ? 0.16 : 0;
      o.bob = -6 * Math.sin(u * Math.PI);
      break;
    }
    case 'espreguicar': {
      const st = 0.5 - 0.5 * Math.cos(t * 2.0);
      o.aL = [2.55 * st + 0.2, 0.15];
      o.aR = [2.55 * st + 0.2, 0.15];
      o.lL = [0.15 * st, 0.1];
      o.lR = [0.15 * st, 0.1];
      o.squashY = 1 + 0.1 * st;
      o.bob = -10 * st;
      o.head = -0.18 * st;
      break;
    }
    case 'tropecar': {
      const u = frac(t / 2.2);
      if (u < 0.5) {
        o.bodyRot = 0.65 * easeIO(u / 0.5);
        o.aL = [1.8, 0.3];
        o.aR = [1.8, 0.3];
        o.bob = 22 * (u / 0.5);
      } else {
        const k = 1 - easeIO((u - 0.5) / 0.5);
        o.bodyRot = 0.65 * k;
        o.bob = 22 * k;
        o.aL = [0.6, 0.6];
        o.aR = [0.6, 0.6];
      }
      o.dizzy = u > 0.35 && u < 0.8;
      break;
    }
    case 'malabares': {
      o.juggle = true;
      const m = Math.sin(t * 6.5);
      o.aL = [1.1 + 0.35 * m, 1.0];
      o.aR = [1.1 - 0.35 * m, 1.0];
      o.head = 0.12 * m;
      o.bob = -4 * Math.abs(m);
      break;
    }
    case 'tremer_frio': {
      const sh = Math.sin(t * 28);
      o.aL = [0.85, 1.35];
      o.aR = [0.85, 1.35];
      o.march = sh * 3.5;
      o.head = sh * 0.05;
      o.bob = 4;
      break;
    }
    case 'derreter': {
      const m = 0.5 - 0.5 * Math.cos(t * 1.4);
      o.squashY = 1 - 0.42 * m;
      o.bob = 38 * m;
      o.aL = [0.4 + 0.6 * m, 0.5];
      o.aR = [0.4 + 0.6 * m, 0.5];
      break;
    }
    case 'cambalhota': {
      o.bodyRot = t * 5.2;
      o.bob = -34 * Math.abs(Math.sin(t * 2.6));
      o.aL = [0.6, 1.1];
      o.aR = [0.6, 1.1];
      o.lL = [0.55, 1.0];
      o.lR = [0.55, 1.0];
      break;
    }
    default: {
      // Alive idle breathing
      o.aL = [0.16 + 0.07 * Math.sin(t * 1.3), 0.22 + 0.08 * Math.sin(t * 1.5)];
      o.aR = [0.16 + 0.07 * Math.sin(t * 1.3 + 1.1), 0.22 + 0.08 * Math.sin(t * 1.5 + 1.1)];
      o.lL = [0.06 + 0.03 * Math.sin(t * 0.9), 0.12];
      o.lR = [0.06 + 0.03 * Math.sin(t * 0.9 + 2), 0.12];
      o.head = 0.055 * Math.sin(t * 0.85);
      o.bob = -3.2 * Math.sin(t * 1.7);
      o.squashY = 1 + 0.018 * Math.sin(t * 1.7);
      break;
    }
  }
  return o;
}

/**
 * 2-bone 2D Inverse Kinematics solver for dragging hands and feet
 * (downward limb coordinates: +y is down, +x is right)
 */
export function solveIK2D(
  tx: number,
  ty: number,
  L1: number,
  L2: number,
  side: -1 | 1
): [number, number] {
  let d = Math.hypot(tx, ty);
  d = clamp(d, Math.abs(L1 - L2) + 2, L1 + L2 - 1);
  const base = Math.atan2(-tx, ty); // angle 0 points straight down (0, +1); +rot swings counter-clockwise
  const a = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
  const b = Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
  // In canvas rotate(angle): rotating (0, L) by angle theta gives (-L*sin(theta), L*cos(theta))
  // Side -1 (left) bends outward to -x -> positive angle; Side +1 (right) bends outward to +x -> negative angle
  const a1 = clamp(base - side * a, -3.05, 3.05);
  const a2 = clamp(side * (Math.PI - b), -2.7, 2.7);
  return [a1, a2];
}

export function stepLimbSpring(
  limb: LimbState,
  t1: number,
  t2: number,
  dt: number,
  held: boolean
) {
  const k = (45 + 155) * (held ? 2.4 : 1);
  const c = (6 + 13) * (held ? 1.5 : 1);
  limb.v1 += (k * (t1 - limb.a1) - c * limb.v1) * dt;
  limb.v2 += (k * (t2 - limb.a2) - c * limb.v2) * dt;
  limb.v1 = clamp(limb.v1, -26, 26);
  limb.v2 = clamp(limb.v2, -26, 26);
  limb.a1 = clamp(limb.a1 + limb.v1 * dt, -3.1, 3.1);
  limb.a2 = clamp(limb.a2 + limb.v2 * dt, -2.75, 2.75);
}

// ---------- Vector Path Builders ----------

function starPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  ro: number,
  ri: number,
  pts = 5,
  rot = -Math.PI / 2
) {
  for (let i = 0; i < pts * 2; i++) {
    const a = rot + (i * Math.PI) / pts;
    const r = i % 2 === 0 ? ro : ri;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

// ---------- Pattern Helpers ----------

function paintDiamonds(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  w: number,
  h: number,
  c1: string,
  c2: string,
  s = 16
) {
  ctx.fillStyle = c1;
  ctx.fillRect(x0, y0, w, h);
  ctx.fillStyle = c2;
  let row = 0;
  for (let y = y0 - s; y < y0 + h + s; y += s) {
    const ox = row % 2 ? s : 0;
    for (let x = x0 - s; x < x0 + w + s; x += s * 2) {
      ctx.beginPath();
      ctx.moveTo(x + ox, y);
      ctx.lineTo(x + ox + s, y + s * 0.5);
      ctx.lineTo(x + ox, y + s);
      ctx.lineTo(x + ox - s, y + s * 0.5);
      ctx.closePath();
      ctx.fill();
    }
    row++;
  }
}

function paintStripes(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  w: number,
  h: number,
  c1: string,
  c2: string,
  s = 9,
  vertical = false
) {
  ctx.fillStyle = c1;
  ctx.fillRect(x0, y0, w, h);
  ctx.fillStyle = c2;
  if (vertical) {
    for (let x = x0; x < x0 + w; x += s * 2) ctx.fillRect(x, y0, s, h);
  } else {
    for (let y = y0; y < y0 + h; y += s * 2) ctx.fillRect(x0, y, w, s);
  }
}

function paintDots(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  w: number,
  h: number,
  col: string,
  spacing = 14,
  r = 2.6
) {
  ctx.fillStyle = col;
  let row = 0;
  for (let y = y0; y < y0 + h + spacing; y += spacing) {
    const ox = row % 2 ? spacing * 0.5 : 0;
    for (let x = x0; x < x0 + w + spacing; x += spacing) {
      ctx.beginPath();
      ctx.arc(x + ox, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    row++;
  }
}

function paintScales(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  w: number,
  h: number,
  c1: string,
  c2: string,
  s = 12
) {
  ctx.fillStyle = c1;
  ctx.fillRect(x0, y0, w, h);
  ctx.strokeStyle = c2;
  ctx.lineWidth = 2;
  let row = 0;
  for (let y = y0; y < y0 + h + s; y += s * 0.65) {
    const ox = row % 2 ? s * 0.5 : 0;
    for (let x = x0 - s; x < x0 + w + s; x += s) {
      ctx.beginPath();
      ctx.arc(x + ox, y, s * 0.5, 0, Math.PI);
      ctx.stroke();
    }
    row++;
  }
}

// ---------- Facial Feature Helpers ----------

function drawEyes(
  ctx: CanvasRenderingContext2D,
  dx: number,
  cy: number,
  r: number,
  pupilColor: string
) {
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#FFFDF6';
    ctx.beginPath();
    ctx.ellipse(s * dx, cy, r, r * 1.18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3A2230';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = pupilColor;
    ctx.beginPath();
    ctx.arc(s * dx + r * 0.14, cy + r * 0.08, r * 0.55, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(s * dx + r * 0.34, cy - r * 0.25, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCheeks(ctx: CanvasRenderingContext2D, dx: number, cy: number, r: number, col: string) {
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = col;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(s * dx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSmile(
  ctx: CanvasRenderingContext2D,
  cy: number,
  r: number,
  col: string,
  lw = 2.8
) {
  ctx.strokeStyle = col;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, cy, r, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
}

// ---------- Main Character Renderer ----------

export function renderPuppet2D(
  ctx: CanvasRenderingContext2D,
  puppet: StagePuppet,
  stageW: number,
  stageH: number,
  time: number,
  settings: StudioSettings,
  isSelected: boolean
): PuppetHitTargets {
  const def = PUPPET_BY_ID[puppet.defId];
  const P = def.pal;
  const t = time * 1 + puppet.phase;
  const pose = poseForAct(puppet.act, t);

  const px = puppet.x * stageW + pose.march * settings.swayAmount;
  // Base ground anchor + rope drop offset
  const targetY = puppet.y * stageH;
  const dropOffset = puppet.dropY * (stageH * 0.85);
  const py = targetY + dropOffset + pose.bob + puppet.tug * 22;

  const sc = puppet.scale * def.baseScale * (Math.min(stageW / 1280, stageH / 720) * 1.15);
  const bw = 6.2 * settings.paperBorder;
  const sd = settings.paperShadow;
  const cutOpts = { borderWidth: bw, shadowDepth: sd };

  // Gentle pendulum sway
  const swayAngle =
    (0.065 * settings.swayAmount * Math.sin(t * 0.72 + puppet.swayPhase) +
      puppet.tug * 0.08 * Math.sin(t * 6)) *
    (puppet.ropeDown ? 1 : 0.4);

  const showRope = settings.showStrings && (puppet.scriptRopeActive ?? true);

  // Wooden marionette cross-bar above puppet (or top anchor)
  const barY = Math.max(18, py - 195 * sc);
  const topAnchorY = -10;
  const effectiveAlpha = clamp(puppet.alpha * pose.alphaFactor, 0, 1);

  if (effectiveAlpha <= 0.02) {
    return { uid: puppet.uid, bodyX: px, bodyY: py - 40 * sc, bodyR: 48 * sc, parts: [] };
  }

  ctx.save();
  ctx.globalAlpha = effectiveAlpha;

  // Draw overhead master string to bar
  if (showRope) {
    drawCraftRope(ctx, px, topAnchorY, px, barY, settings.ropeThickness, Math.sin(t * 1.3 + puppet.swayPhase) * 3, '#E8D2B0');
  }

  // Draw puppeteer control bar
  if (showRope) {
    ctx.save();
    ctx.translate(px, barY);
    ctx.rotate(swayAngle * 0.55);
    drawCutoutShape(
      ctx,
      () => roundRectPath(ctx, -46 * sc, -5 * sc, 92 * sc, 10 * sc, 4 * sc),
      { borderWidth: 3 * settings.paperBorder, shadowDepth: sd * 0.7, borderColor: '#FFF9EE' },
      () => {
        ctx.fillStyle = '#B87A44';
        ctx.fillRect(-50 * sc, -8 * sc, 100 * sc, 16 * sc);
        ctx.fillStyle = '#D1955C';
        ctx.fillRect(-46 * sc, -4 * sc, 92 * sc, 4 * sc);
      }
    );
    drawBrassBrad(ctx, 0, 0, 4 * sc);
    ctx.restore();
  }

  // Compute world positions for strings & hit targets
  const hitParts: PuppetHitTargets['parts'] = [];

  const totalRot = swayAngle + pose.twist * settings.swayAmount + pose.bodyRot + puppet.extraSpin;
  const sx = sc * puppet.flip * pose.spinScaleX;
  const sy = sc * pose.squashY;

  // Transform helper for puppet root
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(totalRot);
  ctx.scale(sx, sy);

  // Selection ring on stage floor if selected
  if (isSelected && puppet.ropeDown && puppet.dropY > -0.2) {
    ctx.save();
    ctx.scale(1 / (puppet.flip * pose.spinScaleX), 1 / Math.max(0.4, pose.squashY));
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.ellipse(0, 86, 48, 12, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // ---- Jump Rope Arc ----
  if (pose.jumpRope) {
    const swingY = Math.sin(t * 5.2) * 95;
    ctx.save();
    ctx.strokeStyle = '#E11D48';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-48, -28);
    ctx.quadraticCurveTo(0, swingY, 48, -28);
    ctx.stroke();
    ctx.restore();
  }

  // ---- Witch Broom (voar_vassoura) ----
  if (pose.broom) {
    drawCutoutShape(
      ctx,
      () => {
        roundRectPath(ctx, -68, -4, 122, 8, 4);
      },
      { borderWidth: 3, shadowDepth: sd * 0.5 },
      () => {
        ctx.fillStyle = '#92400E';
        ctx.fillRect(-72, -8, 130, 16);
      }
    );
    drawCutoutShape(
      ctx,
      () => {
        ctx.moveTo(-64, 0);
        ctx.lineTo(-96, -16);
        ctx.lineTo(-102, 0);
        ctx.lineTo(-96, 16);
        ctx.closePath();
      },
      { borderWidth: 3, shadowDepth: sd * 0.5 },
      () => {
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(-108, -22, 48, 44);
      }
    );
  }

  // ---- BACK ACCESSORIES (Cape, Wings, Tail, Backpack) ----
  drawBackAccessories(ctx, puppet.defId, P, t, settings, cutOpts);

  // ---- LEGS (Behind torso) ----
  const legHitL = drawArticulatedLimb(
    ctx,
    -16,
    2,
    puppet.legs[0],
    LEG_L1,
    LEG_L2,
    18,
    14,
    -7,
    P,
    puppet.defId,
    'leg',
    cutOpts
  );
  const legHitR = drawArticulatedLimb(
    ctx,
    16,
    2,
    puppet.legs[1],
    LEG_L1,
    LEG_L2,
    18,
    14,
    7,
    P,
    puppet.defId,
    'leg',
    cutOpts
  );

  // ---- TORSO ----
  drawTorso(ctx, puppet.defId, P, cutOpts);

  // ---- HEAD & HATS ----
  const headCenterY = -TORSO_H - 4;
  ctx.save();
  ctx.translate(0, headCenterY);
  ctx.rotate(pose.head * clamp(settings.armsAmp, 0.3, 1.5) + puppet.headLookAngle);
  drawHeadAndHat(ctx, puppet.defId, P, cutOpts);

  // Optional swapped golden paper crown (troca or rei crown toggle)
  if (puppet.wearingCrown && puppet.defId !== 'rei') {
    drawOverlayCrown(ctx, 0, -48 + pose.crownDrop, cutOpts);
  } else if (puppet.defId === 'rei' && pose.crownDrop !== 0) {
    drawOverlayCrown(ctx, 0, -48 + pose.crownDrop, cutOpts);
  }

  // Natural auto-blink + facial emotion overlay
  const blinkCycle = frac(t * 0.24 + puppet.blinkSeed);
  const isBlinking =
    puppet.act === 'dormir' ||
    puppet.emotion === 'sonolento' ||
    (blinkCycle > 0.94 && puppet.emotion !== 'surpreso');

  drawEmotionOverlay(ctx, puppet.defId, puppet.emotion, isBlinking, t);
  drawBrassBrad(ctx, 0, 2, 4.4);

  // Dragon heart breath
  if (pose.heartBreath > 0) {
    const u = pose.heartBreath;
    ctx.save();
    ctx.translate(22 + u * 52, -16 - u * 18);
    ctx.scale(0.6 + u * 0.65, 0.6 + u * 0.65);
    ctx.globalAlpha = 1 - u * 0.7;
    ctx.fillStyle = '#FF4FA3';
    ctx.strokeStyle = '#FFFDF7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.bezierCurveTo(-14, -2, -7, -12, 0, -3);
    ctx.bezierCurveTo(7, -12, 14, -2, 0, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();

  // ---- ARMS (In front of torso) ----
  const armHitL = drawArticulatedLimb(
    ctx,
    -28,
    -TORSO_H + 13,
    puppet.arms[0],
    ARM_L1,
    ARM_L2,
    14,
    11,
    0,
    P,
    puppet.defId,
    'arm',
    cutOpts
  );
  const armHitR = drawArticulatedLimb(
    ctx,
    28,
    -TORSO_H + 13,
    puppet.arms[1],
    ARM_L1,
    ARM_L2,
    14,
    11,
    0,
    P,
    puppet.defId,
    'arm',
    cutOpts
  );

  // Signature built-in hand props (Pirate Hook, Bunny Carrot) or script heldProp
  if (puppet.heldProp && puppet.heldProp !== 'none') {
    drawCustomHeldProp(ctx, puppet.heldProp, armHitR.endX, armHitR.endY, armHitR.totalAngle, t, cutOpts);
  } else {
    drawHandHeldProp(ctx, puppet.defId, armHitR.endX, armHitR.endY, armHitR.totalAngle, cutOpts);
  }

  // Juggling balls (malabares)
  if (pose.juggle) {
    const jCols = ['#EF4444', '#FACC15', '#2EC4B6'];
    for (let i = 0; i < 3; i++) {
      const a = t * 5.2 + (i * Math.PI * 2) / 3;
      const jx = Math.cos(a) * 44;
      const jy = -125 + Math.sin(a) * 32 - Math.abs(Math.sin(a)) * 24;
      ctx.fillStyle = jCols[i];
      ctx.strokeStyle = '#FFFDF7';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(jx, jy, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // DPR-safe manual world coordinate transform
  const cos = Math.cos(totalRot);
  const sin = Math.sin(totalRot);
  const toStage = (lx: number, ly: number) => {
    const xScaled = lx * sx;
    const yScaled = ly * sy;
    return {
      x: px + xScaled * cos - yScaled * sin,
      y: py + xScaled * sin + yScaled * cos,
    };
  };

  const headAnchorY = getHeadStringAnchorY(puppet.defId) + headCenterY;
  const headTopWorld = toStage(0, headAnchorY);
  const handLWorld = toStage(armHitL.endX, armHitL.endY);
  const handRWorld = toStage(armHitR.endX, armHitR.endY);
  const shoulderLWorld = toStage(-28, -TORSO_H + 13);
  const shoulderRWorld = toStage(28, -TORSO_H + 13);
  const footLWorld = toStage(legHitL.endX, legHitL.endY);
  const footRWorld = toStage(legHitR.endX, legHitR.endY);
  const hipLWorld = toStage(-16, 2);
  const hipRWorld = toStage(16, 2);
  const bodyCenterWorld = toStage(0, -TORSO_H * 0.55);

  ctx.restore();

  // Draw puppet strings from cross-bar down to head & hands
  if (showRope) {
    const barCos = Math.cos(swayAngle * 0.55);
    const barSin = Math.sin(swayAngle * 0.55);
    const barX = (ox: number) => px + ox * sc * barCos;
    const barYAt = (ox: number) => barY + ox * sc * barSin;

    drawCraftRope(ctx, barX(0), barYAt(0), headTopWorld.x, headTopWorld.y, settings.ropeThickness * 0.78, 0, '#EFE2CC');
    drawCraftRope(ctx, barX(-38 * puppet.flip), barYAt(-38 * puppet.flip), handLWorld.x, handLWorld.y, settings.ropeThickness * 0.72, -3, '#EFE2CC');
    drawCraftRope(ctx, barX(38 * puppet.flip), barYAt(38 * puppet.flip), handRWorld.x, handRWorld.y, settings.ropeThickness * 0.72, 3, '#EFE2CC');
  }

  // Orbiting dizzy stars when act === 'tontura' or emotion === 'tonto'
  if (pose.dizzy || puppet.emotion === 'tonto') {
    for (let i = 0; i < 3; i++) {
      const a = t * 4.5 + (i * Math.PI * 2) / 3;
      const sxw = headTopWorld.x + Math.cos(a) * 30 * sc;
      const syw = headTopWorld.y - 10 * sc + Math.sin(a) * 10 * sc;
      ctx.save();
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#FFFDF7';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      starPath(ctx, sxw, syw, 8 * sc, 3.6 * sc, 5, a);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // Count badge (1, 2, 3) during fila entry
  if (typeof puppet.showCountBadge === 'number' && puppet.showCountBadge > 0) {
    const bx = headTopWorld.x;
    const by = headTopWorld.y - 30 * sc;
    ctx.save();
    ctx.fillStyle = '#E11D48';
    ctx.strokeStyle = '#FFFDF7';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(bx, by, 18 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.round(20 * sc)}px "Fredoka", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(puppet.showCountBadge), bx, by + 1);
    ctx.restore();
  }

  ctx.restore(); // end globalAlpha

  // Draw paper speech bubble if puppet has dialogue!
  if (puppet.speech.trim() && effectiveAlpha > 0.25) {
    drawSpeechBubble(ctx, headTopWorld.x, headTopWorld.y - (puppet.showCountBadge ? 48 : 24) * sc, puppet.speech.trim(), stageW);
  }

  hitParts.push(
    { part: 'armL', x: handLWorld.x, y: handLWorld.y, shoulderX: shoulderLWorld.x, shoulderY: shoulderLWorld.y, r: 24 * sc },
    { part: 'armR', x: handRWorld.x, y: handRWorld.y, shoulderX: shoulderRWorld.x, shoulderY: shoulderRWorld.y, r: 24 * sc },
    { part: 'legL', x: footLWorld.x, y: footLWorld.y, shoulderX: hipLWorld.x, shoulderY: hipLWorld.y, r: 24 * sc },
    { part: 'legR', x: footRWorld.x, y: footRWorld.y, shoulderX: hipRWorld.x, shoulderY: hipRWorld.y, r: 24 * sc }
  );

  return {
    uid: puppet.uid,
    bodyX: bodyCenterWorld.x,
    bodyY: bodyCenterWorld.y,
    bodyR: 52 * sc,
    parts: hitParts,
  };
}

function getHeadStringAnchorY(id: PuppetId): number {
  if (id === 'coelho') return -86;
  if (id === 'bruxa') return -94;
  if (id === 'neve') return -80;
  if (id === 'arlequim') return -72;
  if (id === 'rei' || id === 'palhaco') return -72;
  return -56;
}

function drawSpeechBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  text: string,
  stageW: number
) {
  ctx.save();
  ctx.font = '700 15px "Nunito", sans-serif';
  const maxW = 210;
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const test = current ? current + ' ' + w : w;
    if (ctx.measureText(test).width > maxW - 24 && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);

  const lineH = 19;
  const boxW = Math.min(maxW, Math.max(82, ...lines.map((l) => ctx.measureText(l).width + 28)));
  const boxH = lines.length * lineH + 20;
  const bx = clamp(x - boxW / 2, 18, stageW - boxW - 18);
  const by = Math.max(14, y - boxH - 12);

  drawCutoutShape(
    ctx,
    () => {
      roundRectPath(ctx, bx, by, boxW, boxH, 14);
    },
    { borderWidth: 4, shadowDepth: 1.1, borderColor: '#FFFDF7', inkOutline: '#1E1B2E' },
    () => {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(bx - 10, by - 10, boxW + 20, boxH + 20);
    }
  );

  // Tail triangle
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#1E1B2E';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  const tailX = clamp(x, bx + 18, bx + boxW - 18);
  ctx.moveTo(tailX - 7, by + boxH - 1);
  ctx.lineTo(tailX, by + boxH + 11);
  ctx.lineTo(tailX + 8, by + boxH - 1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1E1B2E';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((line, i) => {
    ctx.fillText(line, bx + boxW / 2, by + 13 + lineH * 0.5 + i * lineH);
  });

  ctx.restore();
}

// ---------- Articulated 2-Segment Limb ----------

function drawArticulatedLimb(
  ctx: CanvasRenderingContext2D,
  ax: number,
  ay: number,
  limb: LimbState,
  L1: number,
  L2: number,
  wt: number,
  wb: number,
  footDx: number,
  P: PuppetPalette,
  defId: PuppetId,
  kind: 'arm' | 'leg',
  cutOpts: { borderWidth: number; shadowDepth: number }
): { endX: number; endY: number; totalAngle: number } {
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(limb.a1);

  // Upper segment
  drawCutoutShape(
    ctx,
    () => buildLimbPath(ctx, L1, wt, wb, wt * 0.36, 0),
    cutOpts,
    () => paintLimbSegment(ctx, defId, kind, 'upper', P, L1, wt)
  );

  // Lower segment
  ctx.translate(0, L1);
  ctx.rotate(limb.a2);

  const endR = kind === 'leg' ? 10.5 : 9.5;
  drawCutoutShape(
    ctx,
    () => buildLimbPath(ctx, L2, wb * 0.95, wb * 0.8, endR, footDx),
    cutOpts,
    () => paintLimbSegment(ctx, defId, kind, 'lower', P, L2, wb, footDx)
  );

  // Brass brads at shoulder/hip and elbow/knee
  drawBrassBrad(ctx, 0, 0, 3.8);
  ctx.restore();

  ctx.save();
  ctx.translate(ax, ay);
  drawBrassBrad(ctx, 0, 0, 4.1);
  ctx.restore();

  // Compute endpoint in body local space
  const totalAngle = limb.a1 + limb.a2;
  const elbowX = ax - Math.sin(limb.a1) * L1;
  const elbowY = ay + Math.cos(limb.a1) * L1;
  const lx = footDx;
  const ly = L2 + endR * 0.4;
  const endX = elbowX + lx * Math.cos(totalAngle) - ly * Math.sin(totalAngle);
  const endY = elbowY + lx * Math.sin(totalAngle) + ly * Math.cos(totalAngle);

  return { endX, endY, totalAngle };
}

function buildLimbPath(
  ctx: CanvasRenderingContext2D,
  L: number,
  wt: number,
  wb: number,
  endR: number,
  endDX: number
) {
  const ht = wt / 2;
  const hb = wb / 2;
  ctx.moveTo(-ht, 0);
  ctx.quadraticCurveTo(-ht, -ht * 1.15, 0, -ht * 1.15);
  ctx.quadraticCurveTo(ht, -ht * 1.15, ht, 0);
  ctx.lineTo(hb, L - endR * 0.55);
  ctx.quadraticCurveTo(hb + endR * 0.8, L - endR * 0.3, endDX + endR * 0.98, L + endR * 0.15);
  ctx.quadraticCurveTo(endDX + endR * 0.95, L + endR * 1.15, endDX, L + endR * 1.1);
  ctx.quadraticCurveTo(endDX - endR * 0.95, L + endR * 1.05, -hb - endR * 0.78, L + endR * 0.05);
  ctx.quadraticCurveTo(-hb - endR * 0.52, L - endR * 0.35, -hb, L - endR * 0.55);
  ctx.closePath();
}

function paintLimbSegment(
  ctx: CanvasRenderingContext2D,
  id: PuppetId,
  kind: 'arm' | 'leg',
  seg: 'upper' | 'lower',
  P: PuppetPalette,
  L: number,
  w: number,
  footDx = 0
) {
  const bx = -28;
  const by = -20;
  const bw = 64;
  const bh = L + 44;

  if (kind === 'arm') {
    if (seg === 'upper') {
      if (id === 'arlequim') paintDiamonds(ctx, bx, by, bw, bh, P.alt, P.main, 12);
      else if (id === 'robo') paintStripes(ctx, bx, by, bw, bh, P.alt, P.main, 7, false);
      else if (id === 'pirata') paintStripes(ctx, bx, by, bw, bh, P.alt, P.main, 7, false);
      else if (id === 'dragao') paintScales(ctx, bx, by, bw, bh, P.main, P.alt, 10);
      else if (id === 'palhaco') paintStripes(ctx, bx, by, bw, bh, P.alt, P.main, 7, true);
      else if (id === 'neve') {
        ctx.fillStyle = '#6B4526';
        ctx.fillRect(bx, by, bw, bh);
      } else if (id === 'bailarina' || id === 'sereia') {
        ctx.fillStyle = P.skin;
        ctx.fillRect(bx, by, bw, bh);
      } else {
        ctx.fillStyle = P.main;
        ctx.fillRect(bx, by, bw, bh);
        if (id === 'astronauta') {
          ctx.fillStyle = P.accent;
          ctx.fillRect(bx, 18, bw, 5);
        }
      }
    } else {
      // Lower arm + hand
      if (id === 'neve') {
        ctx.fillStyle = '#6B4526';
        ctx.fillRect(bx, by, bw, bh);
      } else {
        ctx.fillStyle = id === 'astronauta' ? P.alt : P.skin;
        ctx.fillRect(bx, by, bw, bh);
        if (id === 'arlequim' || id === 'bailarina' || id === 'rei' || id === 'pirata' || id === 'bruxa' || id === 'palhaco') {
          ctx.fillStyle = id === 'palhaco' ? P.accent : P.main;
          ctx.fillRect(bx, -6, bw, 12);
        }
        if (id === 'gato' || id === 'coelho') {
          ctx.fillStyle = id === 'gato' ? '#F2E6D8' : P.accent;
          ctx.beginPath();
          ctx.arc(0, L + 2, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  } else {
    // Legs & feet
    if (seg === 'upper') {
      if (id === 'arlequim') paintStripes(ctx, bx, by, bw, bh, P.main, P.accent, 8, false);
      else if (id === 'bailarina') paintStripes(ctx, bx, by, bw, bh, '#FFF1F7', '#FFE0EE', 10, false);
      else if (id === 'robo') paintStripes(ctx, bx, by, bw, bh, P.main, P.alt, 8, false);
      else if (id === 'rei') paintStripes(ctx, bx, by, bw, bh, '#F2ECE0', '#E0D4C0', 9, false);
      else if (id === 'pirata') paintStripes(ctx, bx, by, bw, bh, '#3A2230', '#2A1A24', 9, true);
      else if (id === 'bruxa') paintStripes(ctx, bx, by, bw, bh, '#2A1240', '#6B3FA0', 7, false);
      else if (id === 'dragao' || id === 'sereia') paintScales(ctx, bx, by, bw, bh, P.main, P.alt, 11);
      else if (id === 'palhaco') paintStripes(ctx, bx, by, bw, bh, P.main, P.accent, 8, true);
      else {
        ctx.fillStyle = P.main;
        ctx.fillRect(bx, by, bw, bh);
      }
    } else {
      if (id === 'arlequim') paintStripes(ctx, bx, by, bw, bh, P.alt, P.accent, 8, false);
      else if (id === 'sereia') paintScales(ctx, bx, by, bw, bh, P.main, P.alt, 10);
      else if (id === 'bruxa') paintStripes(ctx, bx, by, bw, bh, '#2A1240', '#6B3FA0', 7, false);
      else if (id === 'palhaco') paintStripes(ctx, bx, by, bw, bh, P.main, P.accent, 8, true);
      else {
        ctx.fillStyle = P.main;
        ctx.fillRect(bx, by, bw, bh);
      }
      // Shoe / paw / fin tip
      ctx.fillStyle = id === 'gato' ? '#F2E6D8' : id === 'sereia' ? P.alt : P.shoe;
      ctx.fillRect(bx, L - 10, bw, 28);
      if (id === 'bailarina') {
        ctx.strokeStyle = P.shoe;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-6, L - 14);
        ctx.lineTo(6, L - 6);
        ctx.moveTo(6, L - 14);
        ctx.lineTo(-6, L - 6);
        ctx.stroke();
      } else if (id === 'rei' || id === 'palhaco') {
        ctx.fillStyle = P.accent;
        ctx.beginPath();
        ctx.arc(footDx * 0.6, L + 2, 3.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  void w;
}

// ---------- Back Accessories ----------

function drawBackAccessories(
  ctx: CanvasRenderingContext2D,
  id: PuppetId,
  P: PuppetPalette,
  t: number,
  settings: StudioSettings,
  cutOpts: { borderWidth: number; shadowDepth: number }
) {
  if (id === 'rei') {
    drawCutoutShape(
      ctx,
      () => {
        ctx.moveTo(-26, -TORSO_H + 6);
        ctx.lineTo(26, -TORSO_H + 6);
        ctx.quadraticCurveTo(56, -24, 48, 12);
        ctx.quadraticCurveTo(0, 26, -48, 12);
        ctx.quadraticCurveTo(-56, -24, -26, -TORSO_H + 6);
        ctx.closePath();
      },
      cutOpts,
      () => {
        ctx.fillStyle = P.alt;
        ctx.fillRect(-60, -TORSO_H, 120, 125);
        ctx.fillStyle = '#F2ECE0';
        ctx.fillRect(-60, 4, 120, 22);
        ctx.fillStyle = '#2A1220';
        for (let i = -40; i <= 40; i += 14) {
          ctx.beginPath();
          ctx.ellipse(i, 12, 2, 3.5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    );
  } else if (id === 'dragao') {
    const flap = 0.25 + 0.45 * Math.sin(t * 3.8) * clamp(settings.armsAmp, 0.3, 1.5);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 18, -TORSO_H + 22);
      ctx.rotate(side * (-0.35 + flap));
      drawCutoutShape(
        ctx,
        () => {
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(side * 36, -28, side * 62, -18);
          ctx.quadraticCurveTo(side * 50, -6, side * 56, 4);
          ctx.quadraticCurveTo(side * 40, 2, side * 42, 16);
          ctx.quadraticCurveTo(side * 24, 6, 0, 12);
          ctx.closePath();
        },
        cutOpts,
        () => {
          ctx.fillStyle = P.alt;
          ctx.fillRect(-70, -40, 140, 80);
          ctx.strokeStyle = P.accent;
          ctx.lineWidth = 2.2;
          for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.moveTo(0, 3);
            ctx.lineTo(side * (52 - i * 12), -16 + i * 14);
            ctx.stroke();
          }
        }
      );
      ctx.restore();
    }
    // Tail
    ctx.save();
    ctx.translate(18, -14);
    ctx.rotate(0.45 + 0.28 * Math.sin(t * 2.4));
    drawCutoutShape(
      ctx,
      () => {
        ctx.moveTo(0, -6);
        ctx.quadraticCurveTo(32, -8, 48, -22);
        ctx.lineTo(42, -8);
        ctx.quadraticCurveTo(28, 8, 0, 8);
        ctx.closePath();
      },
      cutOpts,
      () => {
        paintScales(ctx, -5, -30, 65, 50, P.main, P.alt, 9);
      }
    );
    ctx.restore();
  } else if (id === 'gato') {
    ctx.save();
    ctx.translate(18, -10);
    ctx.rotate(-0.35 + 0.38 * Math.sin(t * 2.2));
    drawCutoutShape(
      ctx,
      () => {
        ctx.moveTo(0, -5);
        ctx.bezierCurveTo(26, -6, 36, -34, 24, -52);
        ctx.arc(20, -52, 5, 0, Math.PI, true);
        ctx.bezierCurveTo(26, -32, 18, -14, 0, 6);
        ctx.closePath();
      },
      cutOpts,
      () => {
        ctx.fillStyle = P.main;
        ctx.fillRect(-10, -65, 60, 80);
      }
    );
    ctx.restore();
  } else if (id === 'astronauta') {
    drawCutoutShape(
      ctx,
      () => roundRectPath(ctx, -34, -TORSO_H + 6, 68, 66, 10),
      cutOpts,
      () => {
        ctx.fillStyle = P.alt;
        ctx.fillRect(-40, -TORSO_H, 80, 80);
      }
    );
  } else if (id === 'coelho') {
    ctx.save();
    ctx.translate(22, -14);
    drawCutoutShape(
      ctx,
      () => ctx.arc(0, 0, 12, 0, Math.PI * 2),
      cutOpts,
      () => {
        ctx.fillStyle = '#FFF6FA';
        ctx.fillRect(-16, -16, 32, 32);
      }
    );
    ctx.restore();
  } else if (id === 'fantasma') {
    for (let i = 0; i < 3; i++) {
      const a = t * 1.4 + i * ((Math.PI * 2) / 3);
      const sx = Math.cos(a) * 44;
      const sy = -TORSO_H * 0.7 + Math.sin(a) * 18;
      drawCutoutShape(
        ctx,
        () => starPath(ctx, sx, sy, 8, 3.6, 5, a),
        { borderWidth: 3, shadowDepth: cutOpts.shadowDepth * 0.6 },
        () => {
          ctx.fillStyle = '#FFC861';
          ctx.fillRect(sx - 12, sy - 12, 24, 24);
        }
      );
    }
  }
}

// ---------- Torso ----------

function drawTorso(
  ctx: CanvasRenderingContext2D,
  id: PuppetId,
  P: PuppetPalette,
  cutOpts: { borderWidth: number; shadowDepth: number }
) {
  drawCutoutShape(
    ctx,
    () => {
      if (id === 'fantasma') {
        const hw = 34;
        ctx.moveTo(-hw, -10);
        ctx.quadraticCurveTo(-hw - 4, -TORSO_H * 0.75, -hw * 0.6, -TORSO_H);
        ctx.quadraticCurveTo(0, -TORSO_H - 10, hw * 0.6, -TORSO_H);
        ctx.quadraticCurveTo(hw + 4, -TORSO_H * 0.75, hw, -10);
        const n = 4;
        const step = (hw * 2) / n;
        for (let i = 0; i < n; i++) {
          const x1 = hw - i * step;
          const x2 = x1 - step;
          ctx.quadraticCurveTo((x1 + x2) / 2, 12, x2, -10);
        }
        ctx.closePath();
      } else {
        const wt = id === 'robo' || id === 'astronauta' || id === 'palhaco' ? 56 : id === 'bailarina' || id === 'sereia' ? 44 : 52;
        const wb = id === 'rei' || id === 'neve' || id === 'bruxa' ? 64 : id === 'bailarina' || id === 'sereia' ? 40 : 48;
        const bulge = id === 'neve' || id === 'coelho' || id === 'dragao' ? 9 : 4;
        const a = wt / 2;
        const b = wb / 2;
        ctx.moveTo(-b, 0);
        ctx.quadraticCurveTo(-b - bulge, -TORSO_H * 0.5, -a, -TORSO_H + 8);
        ctx.quadraticCurveTo(-a, -TORSO_H, -a + 8, -TORSO_H);
        ctx.lineTo(a - 8, -TORSO_H);
        ctx.quadraticCurveTo(a, -TORSO_H, a, -TORSO_H + 8);
        ctx.quadraticCurveTo(b + bulge, -TORSO_H * 0.5, b, 0);
        ctx.quadraticCurveTo(0, 7, -b, 0);
        ctx.closePath();
      }
    },
    cutOpts,
    () => {
      const x0 = -45;
      const y0 = -TORSO_H - 12;
      const w = 90;
      const h = TORSO_H + 28;
      if (id === 'arlequim') {
        paintDiamonds(ctx, x0, y0, w, h, P.main, P.alt, 15);
        paintDots(ctx, x0, y0, w, h, P.accent, 15, 2.2);
      } else if (id === 'bailarina') {
        ctx.fillStyle = P.main;
        ctx.fillRect(x0, y0, w, h);
        paintDots(ctx, x0, y0, w, h, P.alt, 14, 2);
        // Heart motif
        ctx.fillStyle = P.alt;
        ctx.beginPath();
        ctx.arc(-5, -50, 5, 0, Math.PI * 2);
        ctx.arc(5, -50, 5, 0, Math.PI * 2);
        ctx.moveTo(-10, -48);
        ctx.lineTo(0, -36);
        ctx.lineTo(10, -48);
        ctx.fill();
      } else if (id === 'robo') {
        paintStripes(ctx, x0, y0, w, h, P.main, P.alt, 11, false);
        ctx.fillStyle = P.dark;
        ctx.fillRect(-16, -64, 32, 30);
        ctx.strokeStyle = '#C8D6E6';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(-16, -64, 32, 30);
        const cols = ['#FF5D5D', '#FFC861', '#2EC4B6', '#B6E34A'];
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = cols[i];
          ctx.beginPath();
          ctx.arc(-10 + i * 6.8, -55, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#5AA8FF';
        ctx.fillRect(-11, -44, 22, 6);
      } else if (id === 'gato') {
        ctx.fillStyle = P.main;
        ctx.fillRect(x0, y0, w, h);
        ctx.fillStyle = '#F2E6D8';
        ctx.beginPath();
        ctx.ellipse(0, -34, 13, 22, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (id === 'rei') {
        ctx.fillStyle = P.main;
        ctx.fillRect(x0, y0, w, h);
        ctx.fillStyle = '#F2ECE0';
        ctx.fillRect(-8, y0, 16, h);
        ctx.fillStyle = P.accent;
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.arc(0, -68 + i * 17, 3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#F2ECE0';
        ctx.fillRect(x0, -10, w, 14);
      } else if (id === 'pirata') {
        paintStripes(ctx, x0, y0, w, h, P.alt, P.main, 9, true);
        ctx.fillStyle = P.alt;
        ctx.beginPath();
        ctx.moveTo(-14, -TORSO_H);
        ctx.lineTo(0, -TORSO_H + 22);
        ctx.lineTo(14, -TORSO_H);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = P.dark;
        ctx.fillRect(x0, -20, w, 12);
        ctx.fillStyle = P.accent;
        ctx.fillRect(-8, -20, 16, 12);
        ctx.fillStyle = P.dark;
        ctx.fillRect(-4, -17, 8, 6);
      } else if (id === 'bruxa') {
        ctx.fillStyle = P.main;
        ctx.fillRect(x0, y0, w, h);
        ctx.fillStyle = P.accent;
        [
          [-12, -62],
          [11, -50],
          [-8, -22],
          [14, -16],
        ].forEach(([sx, sy]) => {
          ctx.beginPath();
          starPath(ctx, sx, sy, 5, 2.2, 5, 0.2);
          ctx.fill();
        });
        ctx.fillStyle = P.alt;
        ctx.fillRect(x0, -34, w, 8);
        ctx.fillStyle = P.accent;
        ctx.fillRect(-5, -34, 10, 8);
      } else if (id === 'dragao') {
        paintScales(ctx, x0, y0, w, h, P.main, P.alt, 12);
        ctx.fillStyle = P.skin;
        ctx.beginPath();
        ctx.ellipse(0, -40, 15, 30, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#6FAE4A';
        ctx.lineWidth = 1.6;
        for (let i = 0; i < 5; i++) {
          ctx.beginPath();
          ctx.moveTo(-12, -60 + i * 10);
          ctx.lineTo(12, -60 + i * 10);
          ctx.stroke();
        }
      } else if (id === 'astronauta') {
        ctx.fillStyle = P.main;
        ctx.fillRect(x0, y0, w, h);
        ctx.fillStyle = P.alt;
        ctx.fillRect(x0, -TORSO_H, w, 12);
        ctx.fillStyle = P.accent;
        ctx.fillRect(x0, -TORSO_H + 12, w, 4);
        ctx.fillStyle = P.dark;
        ctx.fillRect(-15, -56, 30, 22);
        ctx.fillStyle = '#2EC4B6';
        ctx.fillRect(-11, -52, 22, 6);
        ['#FF5D5D', '#FFC861', '#B6E34A'].forEach((c, i) => {
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.arc(-8 + i * 8, -40, 2.3, 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (id === 'fantasma') {
        ctx.fillStyle = P.main;
        ctx.fillRect(x0, y0, w, h);
        ctx.fillStyle = 'rgba(216, 207, 240, 0.5)';
        for (let x = -28; x <= 28; x += 14) ctx.fillRect(x, y0, 4, h);
        ctx.fillStyle = P.accent;
        ctx.beginPath();
        starPath(ctx, -14, -46, 5, 2.2, 5, 0);
        starPath(ctx, 14, -30, 4.5, 2, 5, 0.4);
        ctx.fill();
      } else if (id === 'sereia') {
        ctx.fillStyle = P.skin;
        ctx.fillRect(x0, y0, w, h);
        paintScales(ctx, x0, -48, w, 58, P.main, P.alt, 11);
        ctx.fillStyle = P.accent;
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(s * 9, -62, 8.5, Math.PI, 0);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = P.alt;
        ctx.fillRect(x0, -50, w, 5);
      } else if (id === 'coelho') {
        ctx.fillStyle = P.main;
        ctx.fillRect(x0, y0, w, h);
        ctx.fillStyle = P.alt;
        ctx.fillRect(x0, -48, w, 56);
        ctx.fillRect(-16, -TORSO_H, 7, 45);
        ctx.fillRect(9, -TORSO_H, 7, 45);
        ctx.fillStyle = P.accent;
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(s * 12.5, -45, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (id === 'palhaco') {
        ctx.fillStyle = P.main;
        ctx.fillRect(x0, y0, w, h);
        paintDots(ctx, x0, y0, w, h, P.alt, 18, 4.8);
        paintDots(ctx, x0, y0, w, h, P.accent, 18, 2);
        const pCols = ['#FF4FA3', '#2EC4B6', '#5AA8FF'];
        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = pCols[i];
          ctx.beginPath();
          ctx.arc(0, -56 + i * 18, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (id === 'neve') {
        ctx.fillStyle = P.main;
        ctx.fillRect(x0, y0, w, h);
        ctx.fillStyle = 'rgba(186, 218, 245, 0.55)';
        ctx.beginPath();
        ctx.ellipse(-18, -42, 10, 36, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = P.dark;
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.arc(0, -64 + i * 19, 3.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  );

  // Front collars / tutus / scarves / mermaid fin
  if (id === 'arlequim') {
    drawCutoutShape(
      ctx,
      () => ctx.ellipse(0, -TORSO_H + 3, 30, 9, 0, 0, Math.PI * 2),
      cutOpts,
      () => paintDiamonds(ctx, -35, -TORSO_H - 12, 70, 30, P.alt, P.accent, 10)
    );
  } else if (id === 'bailarina') {
    drawCutoutShape(
      ctx,
      () => ctx.ellipse(0, -6, 52, 16, 0, 0, Math.PI * 2),
      cutOpts,
      () => {
        ctx.fillStyle = P.alt;
        ctx.fillRect(-58, -26, 116, 40);
        ctx.strokeStyle = P.main;
        ctx.lineWidth = 1.6;
        for (let i = 0; i < 18; i++) {
          const a = (i / 18) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(0, -6);
          ctx.lineTo(Math.cos(a) * 52, -6 + Math.sin(a) * 16);
          ctx.stroke();
        }
      }
    );
  } else if (id === 'palhaco') {
    drawCutoutShape(
      ctx,
      () => ctx.ellipse(0, -TORSO_H + 3, 34, 11, 0, 0, Math.PI * 2),
      cutOpts,
      () => {
        ctx.fillStyle = P.alt;
        ctx.fillRect(-40, -TORSO_H - 14, 80, 34);
        ctx.strokeStyle = P.main;
        ctx.lineWidth = 1.8;
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(0, -TORSO_H + 3);
          ctx.lineTo(Math.cos(a) * 34, -TORSO_H + 3 + Math.sin(a) * 11);
          ctx.stroke();
        }
      }
    );
  } else if (id === 'neve') {
    drawCutoutShape(
      ctx,
      () => {
        roundRectPath(ctx, -30, -TORSO_H - 4, 60, 14, 7);
      },
      cutOpts,
      () => paintStripes(ctx, -34, -TORSO_H - 6, 68, 22, '#C8214A', '#FFC861', 7, true)
    );
    drawCutoutShape(
      ctx,
      () => roundRectPath(ctx, 10, -TORSO_H + 4, 11, 26, 4),
      cutOpts,
      () => paintStripes(ctx, 8, -TORSO_H + 2, 16, 30, '#C8214A', '#FFC861', 7, false)
    );
  } else if (id === 'fantasma') {
    drawCutoutShape(
      ctx,
      () => {
        ctx.moveTo(0, -TORSO_H + 6);
        ctx.lineTo(-14, -TORSO_H - 2);
        ctx.lineTo(-14, -TORSO_H + 14);
        ctx.closePath();
        ctx.moveTo(0, -TORSO_H + 6);
        ctx.lineTo(14, -TORSO_H - 2);
        ctx.lineTo(14, -TORSO_H + 14);
        ctx.closePath();
      },
      { borderWidth: 3, shadowDepth: cutOpts.shadowDepth * 0.6 },
      () => {
        ctx.fillStyle = P.accent;
        ctx.fillRect(-18, -TORSO_H - 5, 36, 25);
      }
    );
  } else if (id === 'sereia') {
    drawCutoutShape(
      ctx,
      () => ctx.ellipse(0, -TORSO_H + 8, 17, 6, 0, 0, Math.PI * 2),
      { borderWidth: 3, shadowDepth: cutOpts.shadowDepth * 0.5 },
      () => {
        ctx.fillStyle = '#FFF6EA';
        ctx.fillRect(-20, -TORSO_H, 40, 18);
        ctx.fillStyle = P.accent;
        for (let i = -12; i <= 12; i += 6) {
          ctx.beginPath();
          ctx.arc(i, -TORSO_H + 8, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    );
  }
}

// ---------- Head & Hats ----------

function drawHeadAndHat(
  ctx: CanvasRenderingContext2D,
  id: PuppetId,
  P: PuppetPalette,
  cutOpts: { borderWidth: number; shadowDepth: number }
) {
  // Bunny ears behind head or integrated
  drawCutoutShape(
    ctx,
    () => {
      if (id === 'robo' || id === 'astronauta') {
        roundRectPath(ctx, -27, -50, 54, 50, 9);
      } else if (id === 'gato') {
        ctx.moveTo(-14, 0);
        ctx.quadraticCurveTo(-28, -14, -26, -32);
        ctx.lineTo(-27, -56);
        ctx.lineTo(-9, -43);
        ctx.quadraticCurveTo(0, -47, 9, -43);
        ctx.lineTo(27, -56);
        ctx.lineTo(26, -32);
        ctx.quadraticCurveTo(28, -14, 14, 0);
        ctx.closePath();
      } else if (id === 'coelho') {
        ctx.moveTo(-14, 0);
        ctx.quadraticCurveTo(-28, -12, -25, -30);
        ctx.quadraticCurveTo(-30, -56, -20, -84);
        ctx.quadraticCurveTo(-12, -96, -8, -74);
        ctx.quadraticCurveTo(-7, -54, -6, -46);
        ctx.quadraticCurveTo(0, -52, 6, -46);
        ctx.quadraticCurveTo(7, -54, 8, -74);
        ctx.quadraticCurveTo(12, -96, 20, -84);
        ctx.quadraticCurveTo(30, -56, 25, -30);
        ctx.quadraticCurveTo(28, -12, 14, 0);
        ctx.closePath();
      } else {
        ctx.ellipse(0, -HEAD_R, HEAD_R, HEAD_R * 1.03, 0, 0, Math.PI * 2);
      }
    },
    cutOpts,
    () => {
      ctx.fillStyle = id === 'astronauta' ? P.main : P.skin;
      ctx.fillRect(-36, -100, 72, 110);

      if (id === 'arlequim') {
        ctx.fillStyle = P.dark;
        ctx.beginPath();
        ctx.moveTo(-19, -30);
        ctx.lineTo(-10, -40);
        ctx.lineTo(-1, -30);
        ctx.lineTo(-10, -20);
        ctx.closePath();
        ctx.fill();
        drawEyes(ctx, 10, -30, 4.6, '#2A1220');
        drawCheeks(ctx, 16, -20, 4.6, '#FF5D7A');
        drawSmile(ctx, -22, 11, '#C8214A', 2.8);
        ctx.fillStyle = '#FF5D7A';
        ctx.beginPath();
        ctx.arc(0, -23, 3.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (id === 'bailarina') {
        ctx.fillStyle = P.hair;
        ctx.beginPath();
        ctx.arc(0, -32, 28, Math.PI, 0);
        ctx.fill();
        drawEyes(ctx, 10, -27, 4.4, '#4A2038');
        drawCheeks(ctx, 16, -18, 4.8, '#FF7FB0');
        drawSmile(ctx, -20, 8, '#C8214A', 2.3);
      } else if (id === 'robo') {
        ctx.fillStyle = P.dark;
        ctx.fillRect(-20, -38, 40, 22);
        ctx.fillStyle = '#2EC4B6';
        ctx.fillRect(-14, -33, 9, 10);
        ctx.fillRect(5, -33, 9, 10);
        ctx.strokeStyle = '#8FA8C8';
        ctx.lineWidth = 1.8;
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.moveTo(-12, -11 + i * 3.5);
          ctx.lineTo(12, -11 + i * 3.5);
          ctx.stroke();
        }
      } else if (id === 'gato') {
        ctx.fillStyle = '#FF9FC0';
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(s * 16, -38);
          ctx.lineTo(s * 22, -52);
          ctx.lineTo(s * 10, -40);
          ctx.closePath();
          ctx.fill();
        }
        for (const s of [-1, 1]) {
          ctx.fillStyle = P.accent;
          ctx.beginPath();
          ctx.ellipse(s * 10, -28, 6, 7.2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#171021';
          ctx.beginPath();
          ctx.ellipse(s * 10, -28, 2, 5.8, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#FF9FC0';
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.lineTo(-3.5, -22);
        ctx.lineTo(3.5, -22);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#F2E6D8';
        ctx.lineWidth = 1.2;
        for (const s of [-1, 1]) {
          for (let k = 0; k < 2; k++) {
            ctx.beginPath();
            ctx.moveTo(s * 8, -19 + k * 3);
            ctx.lineTo(s * 25, -22 + k * 4);
            ctx.stroke();
          }
        }
      } else if (id === 'rei') {
        ctx.fillStyle = P.hair;
        ctx.beginPath();
        ctx.arc(0, -32, 28, Math.PI, 0);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-22, -20);
        ctx.quadraticCurveTo(0, 8, 22, -20);
        ctx.quadraticCurveTo(0, -10, -22, -20);
        ctx.fill();
        drawEyes(ctx, 10, -29, 4.3, '#2A1220');
        ctx.fillStyle = P.hair;
        ctx.beginPath();
        ctx.ellipse(0, -17, 11, 3.5, 0, 0, Math.PI * 2);
        ctx.fill();
        drawSmile(ctx, -16, 7, '#C8214A', 2.2);
      } else if (id === 'pirata') {
        ctx.fillStyle = P.main;
        ctx.beginPath();
        ctx.arc(0, -32, 28, Math.PI, 0);
        ctx.fill();
        paintDots(ctx, -26, -56, 52, 24, '#FFF8EC', 9, 1.8);
        ctx.strokeStyle = '#2A1220';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-26, -34);
        ctx.lineTo(26, -24);
        ctx.stroke();
        ctx.fillStyle = '#2A1220';
        ctx.beginPath();
        ctx.ellipse(-10, -28, 6.5, 5.8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFDF6';
        ctx.beginPath();
        ctx.arc(10, -28, 4.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#2A1220';
        ctx.beginPath();
        ctx.arc(10.5, -27.5, 2.5, 0, Math.PI * 2);
        ctx.fill();
        drawSmile(ctx, -20, 9, '#8C1233', 2.4);
      } else if (id === 'bruxa') {
        ctx.fillStyle = P.hair;
        ctx.beginPath();
        ctx.arc(0, -32, 28, Math.PI, 0);
        ctx.fill();
        ctx.fillRect(-26, -34, 8, 28);
        ctx.fillRect(18, -34, 8, 28);
        drawEyes(ctx, 10, -27, 4.4, '#6B3FA0');
        drawCheeks(ctx, 16, -18, 4.4, '#8F5FD0');
        drawSmile(ctx, -19, 9, '#2A1240', 2.4);
      } else if (id === 'dragao') {
        paintScales(ctx, -30, -56, 60, 60, P.main, P.alt, 11);
        ctx.fillStyle = P.skin;
        ctx.beginPath();
        ctx.ellipse(0, -15, 17, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        for (const s of [-1, 1]) {
          ctx.fillStyle = '#FFC861';
          ctx.beginPath();
          ctx.ellipse(s * 11, -31, 6, 6.8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#123A2A';
          ctx.beginPath();
          ctx.ellipse(s * 11, -31, 2, 5.5, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        drawSmile(ctx, -18, 10, '#123A2A', 2.2);
      } else if (id === 'astronauta') {
        ctx.fillStyle = '#1B2A44';
        roundRectPath(ctx, -20, -40, 40, 26, 6);
        ctx.fill();
        ctx.fillStyle = P.skin;
        ctx.beginPath();
        ctx.arc(0, -26, 12, 0, Math.PI * 2);
        ctx.fill();
        drawEyes(ctx, 5, -28, 3.2, '#22303F');
        drawSmile(ctx, -22, 5, '#C8214A', 1.8);
        ctx.fillStyle = 'rgba(191, 228, 255, 0.25)';
        ctx.beginPath();
        ctx.moveTo(-18, -38);
        ctx.lineTo(-4, -38);
        ctx.lineTo(-14, -14);
        ctx.lineTo(-18, -14);
        ctx.closePath();
        ctx.fill();
      } else if (id === 'fantasma') {
        for (const s of [-1, 1]) {
          ctx.fillStyle = P.dark;
          ctx.beginPath();
          ctx.ellipse(s * 10, -28, 5, 7.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(s * 12, -31, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = P.dark;
        ctx.beginPath();
        ctx.ellipse(0, -14, 4, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        drawCheeks(ctx, 17, -20, 4.5, '#A99CF0');
      } else if (id === 'sereia') {
        ctx.fillStyle = P.hair;
        ctx.beginPath();
        ctx.arc(0, -32, 29, Math.PI, 0);
        ctx.fill();
        ctx.fillRect(-28, -34, 9, 34);
        ctx.fillRect(19, -34, 9, 34);
        drawEyes(ctx, 10, -26, 4.4, '#0F5F60');
        drawCheeks(ctx, 16, -18, 4.5, '#FF7FB0');
        drawSmile(ctx, -19, 8, '#C8214A', 2.2);
      } else if (id === 'coelho') {
        ctx.fillStyle = P.alt;
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.ellipse(s * 15, -66, 4.5, 16, s * -0.1, 0, Math.PI * 2);
          ctx.fill();
        }
        drawEyes(ctx, 10, -27, 4.4, '#4A2038');
        ctx.fillStyle = P.accent;
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.lineTo(-4, -22);
        ctx.lineTo(4, -22);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#FFFDF6';
        ctx.fillRect(-3, -15, 6, 5);
        drawCheeks(ctx, 17, -19, 4.5, '#FF9FC0');
      } else if (id === 'palhaco') {
        ctx.fillStyle = P.hair;
        for (const s of [-1, 1]) {
          for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.arc(s * (22 + i * 2), -34 + i * 8, 6.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        drawEyes(ctx, 10, -30, 4.2, '#2A1220');
        ctx.fillStyle = '#E0263C';
        ctx.beginPath();
        ctx.arc(0, -22, 5.5, 0, Math.PI * 2);
        ctx.fill();
        drawCheeks(ctx, 17, -17, 4.6, '#FF5D7A');
        drawSmile(ctx, -19, 11, '#C8214A', 3);
      } else if (id === 'neve') {
        for (const s of [-1, 1]) {
          ctx.fillStyle = P.dark;
          ctx.beginPath();
          ctx.arc(s * 10, -30, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = P.accent;
        ctx.beginPath();
        ctx.moveTo(-2, -25);
        ctx.lineTo(19, -21);
        ctx.lineTo(-2, -18);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = P.dark;
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.arc(i * 4.2, -12 + Math.abs(i) * -1.1, 1.7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  );

  // ---- Hats, Crowns, Horns, Hairpieces ----
  if (id === 'arlequim') {
    drawCutoutShape(
      ctx,
      () => {
        ctx.moveTo(-22, -46);
        ctx.quadraticCurveTo(-36, -64, -30, -76);
        ctx.quadraticCurveTo(-20, -58, -10, -64);
        ctx.quadraticCurveTo(-6, -80, 0, -86);
        ctx.quadraticCurveTo(6, -80, 10, -64);
        ctx.quadraticCurveTo(20, -58, 30, -76);
        ctx.quadraticCurveTo(36, -64, 22, -46);
        ctx.closePath();
      },
      cutOpts,
      () => paintDiamonds(ctx, -40, -92, 80, 52, P.main, P.alt, 12)
    );
    drawBrassBrad(ctx, -30, -76, 4);
    drawBrassBrad(ctx, 0, -86, 4);
    drawBrassBrad(ctx, 30, -76, 4);
  } else if (id === 'bailarina') {
    drawCutoutShape(
      ctx,
      () => ctx.arc(0, -54, 11, 0, Math.PI * 2),
      cutOpts,
      () => {
        ctx.fillStyle = P.hair;
        ctx.fillRect(-15, -70, 30, 30);
      }
    );
    drawCutoutShape(
      ctx,
      () => starPath(ctx, 11, -50, 7, 3.2, 5, 0),
      { borderWidth: 3, shadowDepth: cutOpts.shadowDepth * 0.5 },
      () => {
        ctx.fillStyle = '#FFC861';
        ctx.fillRect(2, -60, 18, 18);
      }
    );
  } else if (id === 'robo') {
    ctx.strokeStyle = '#B47614';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -50);
    ctx.lineTo(0, -68);
    ctx.stroke();
    drawCutoutShape(
      ctx,
      () => ctx.arc(0, -72, 6, 0, Math.PI * 2),
      { borderWidth: 3, shadowDepth: cutOpts.shadowDepth * 0.5 },
      () => {
        ctx.fillStyle = '#FF5D5D';
        ctx.fillRect(-10, -82, 20, 20);
      }
    );
  } else if (id === 'rei') {
    drawCutoutShape(
      ctx,
      () => {
        ctx.moveTo(-22, -48);
        ctx.lineTo(22, -48);
        ctx.lineTo(22, -63);
        ctx.lineTo(11, -54);
        ctx.lineTo(8, -74);
        ctx.lineTo(0, -57);
        ctx.lineTo(-8, -74);
        ctx.lineTo(-11, -54);
        ctx.lineTo(-22, -63);
        ctx.closePath();
      },
      cutOpts,
      () => {
        ctx.fillStyle = '#FFC861';
        ctx.fillRect(-28, -80, 56, 38);
        ['#C8214A', '#2EC4B6', '#5AA8FF'].forEach((c, i) => {
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.arc(-11 + i * 11, -54, 2.8, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    );
  } else if (id === 'bruxa') {
    drawCutoutShape(
      ctx,
      () => {
        ctx.moveTo(-36, -45);
        ctx.lineTo(36, -45);
        ctx.quadraticCurveTo(22, -54, 15, -66);
        ctx.quadraticCurveTo(8, -88, -3, -98);
        ctx.quadraticCurveTo(-8, -78, -16, -64);
        ctx.quadraticCurveTo(-24, -52, -36, -45);
        ctx.closePath();
      },
      cutOpts,
      () => {
        ctx.fillStyle = P.main;
        ctx.fillRect(-42, -104, 84, 66);
        ctx.fillStyle = P.alt;
        ctx.fillRect(-40, -53, 80, 8);
        ctx.fillStyle = P.accent;
        ctx.beginPath();
        starPath(ctx, 2, -68, 6, 2.6, 5, 0);
        ctx.fill();
      }
    );
  } else if (id === 'dragao') {
    for (const s of [-1, 1]) {
      drawCutoutShape(
        ctx,
        () => {
          ctx.moveTo(s * 10, -48);
          ctx.lineTo(s * 18, -68);
          ctx.lineTo(s * 22, -46);
          ctx.closePath();
        },
        { borderWidth: 3.5, shadowDepth: cutOpts.shadowDepth * 0.5 },
        () => {
          ctx.fillStyle = '#FFC861';
          ctx.fillRect(s * 8, -72, s * 18, 30);
        }
      );
    }
  } else if (id === 'sereia') {
    drawCutoutShape(
      ctx,
      () => starPath(ctx, -18, -44, 8, 3.5, 5, -0.3),
      { borderWidth: 3.5, shadowDepth: cutOpts.shadowDepth * 0.5 },
      () => {
        ctx.fillStyle = '#FFC861';
        ctx.fillRect(-28, -54, 20, 20);
      }
    );
  } else if (id === 'palhaco') {
    ctx.save();
    ctx.translate(6, -47);
    ctx.rotate(0.24);
    drawCutoutShape(
      ctx,
      () => {
        ctx.moveTo(-13, 0);
        ctx.lineTo(0, -28);
        ctx.lineTo(13, 0);
        ctx.closePath();
      },
      cutOpts,
      () => {
        ctx.fillStyle = '#FF4FA3';
        ctx.fillRect(-16, -32, 32, 36);
      }
    );
    drawBrassBrad(ctx, 0, -29, 4.2);
    ctx.restore();
  } else if (id === 'neve') {
    drawCutoutShape(
      ctx,
      () => {
        roundRectPath(ctx, -30, -52, 60, 8, 4);
        roundRectPath(ctx, -18, -80, 36, 30, 4);
      },
      cutOpts,
      () => {
        ctx.fillStyle = '#22303F';
        ctx.fillRect(-36, -84, 72, 46);
        ctx.fillStyle = '#C8214A';
        ctx.fillRect(-20, -60, 40, 7);
        ctx.fillStyle = '#FFC861';
        ctx.fillRect(-4, -60, 8, 7);
      }
    );
  }
}

function drawHandHeldProp(
  ctx: CanvasRenderingContext2D,
  id: PuppetId,
  hx: number,
  hy: number,
  angle: number,
  cutOpts: { borderWidth: number; shadowDepth: number }
) {
  if (id === 'pirata') {
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(angle);
    drawCutoutShape(
      ctx,
      () => {
        ctx.arc(0, 7, 7, Math.PI, 0, true);
        ctx.arc(0, 7, 4, 0, Math.PI, false);
        ctx.closePath();
      },
      { borderWidth: 3, shadowDepth: cutOpts.shadowDepth * 0.5 },
      () => {
        ctx.fillStyle = '#FFC861';
        ctx.fillRect(-12, -4, 24, 24);
      }
    );
    ctx.restore();
  } else if (id === 'coelho') {
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(angle + 0.35);
    drawCutoutShape(
      ctx,
      () => {
        ctx.moveTo(-5, 0);
        ctx.lineTo(5, 0);
        ctx.lineTo(0, 22);
        ctx.closePath();
      },
      { borderWidth: 3, shadowDepth: cutOpts.shadowDepth * 0.5 },
      () => {
        ctx.fillStyle = '#FF9F43';
        ctx.fillRect(-8, -2, 16, 26);
      }
    );
    drawCutoutShape(
      ctx,
      () => {
        ctx.moveTo(-6, 0);
        ctx.lineTo(-2, -9);
        ctx.lineTo(0, -1);
        ctx.lineTo(3, -10);
        ctx.lineTo(6, 0);
        ctx.closePath();
      },
      { borderWidth: 2, shadowDepth: 0.3 },
      () => {
        ctx.fillStyle = '#2FA06A';
        ctx.fillRect(-10, -14, 20, 16);
      }
    );
    ctx.restore();
  }
}

function drawOverlayCrown(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  cutOpts: { borderWidth: number; shadowDepth: number }
) {
  ctx.save();
  ctx.translate(x, y);
  drawCutoutShape(
    ctx,
    () => {
      ctx.moveTo(-20, 0);
      ctx.lineTo(20, 0);
      ctx.lineTo(20, -14);
      ctx.lineTo(10, -7);
      ctx.lineTo(6, -24);
      ctx.lineTo(0, -10);
      ctx.lineTo(-6, -24);
      ctx.lineTo(-10, -7);
      ctx.lineTo(-20, -14);
      ctx.closePath();
    },
    { borderWidth: 3, shadowDepth: cutOpts.shadowDepth * 0.55 },
    () => {
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(-24, -28, 48, 32);
      ['#E11D48', '#0EA5E9', '#10B981'].forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.arc(-10 + i * 10, -6, 2.5, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  );
  ctx.restore();
}

function drawEmotionOverlay(
  ctx: CanvasRenderingContext2D,
  defId: PuppetId,
  emotion: EmotionId,
  isBlinking: boolean,
  t: number
) {
  const ey = defId === 'astronauta' ? -28 : -28;
  const ex = defId === 'astronauta' ? 5 : 10;
  const mouthY = defId === 'astronauta' ? -20 : -15;

  if (isBlinking && emotion !== 'surpreso' && emotion !== 'apaixonado' && emotion !== 'tonto') {
    ctx.save();
    ctx.strokeStyle = defId === 'robo' ? '#38BDF8' : '#2A1220';
    ctx.lineWidth = defId === 'astronauta' ? 2 : 2.6;
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * ex - 4.5, ey);
      ctx.quadraticCurveTo(s * ex, ey + 3.2, s * ex + 4.5, ey);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (emotion === 'neutro' || emotion === 'feliz') {
    if (emotion === 'feliz') {
      ctx.save();
      ctx.fillStyle = 'rgba(255, 93, 122, 0.35)';
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(s * (ex + 5), ey + 8, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    return;
  }

  ctx.save();
  if (emotion === 'rindo') {
    ctx.strokeStyle = '#2A1220';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(s * ex, ey + 1, 4.5, Math.PI, 0);
      ctx.stroke();
    }
    ctx.fillStyle = '#E11D48';
    ctx.beginPath();
    ctx.arc(0, mouthY - 2, 7.5, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#2A1220';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  } else if (emotion === 'surpreso') {
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#2A1220';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(s * ex, ey, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#2A1220';
      ctx.beginPath();
      ctx.arc(s * ex, ey, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#7F1D1D';
    ctx.strokeStyle = '#2A1220';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, mouthY + 1, 4.2, 5.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (emotion === 'apaixonado') {
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(s * ex, ey);
      ctx.scale(0.55, 0.55);
      ctx.fillStyle = '#F43F5E';
      ctx.beginPath();
      ctx.moveTo(0, 8);
      ctx.bezierCurveTo(-12, -2, -6, -12, 0, -3);
      ctx.bezierCurveTo(6, -12, 12, -2, 0, 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  } else if (emotion === 'travesso') {
    ctx.strokeStyle = '#2A1220';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-ex - 5, ey - 7);
    ctx.lineTo(-ex + 4, ey - 4);
    ctx.moveTo(ex + 5, ey - 7);
    ctx.lineTo(ex - 4, ey - 4);
    ctx.stroke();
  } else if (emotion === 'tonto') {
    ctx.strokeStyle = '#2A1220';
    ctx.lineWidth = 2.0;
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(s * ex, ey);
      ctx.rotate(t * 4 * s);
      ctx.beginPath();
      for (let k = 0; k < 14; k++) {
        const a = k * 0.7;
        const r = k * 0.42;
        if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();
}

function drawCustomHeldProp(
  ctx: CanvasRenderingContext2D,
  held: HeldPropId,
  hx: number,
  hy: number,
  angle: number,
  t: number,
  cutOpts: { borderWidth: number; shadowDepth: number }
) {
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(angle * 0.55);

  const opts = { borderWidth: 2.8, shadowDepth: cutOpts.shadowDepth * 0.5 };
  if (held === 'guardachuva') {
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.lineTo(0, -48);
    ctx.stroke();
    drawCutoutShape(
      ctx,
      () => {
        ctx.arc(0, -42, 34, Math.PI, 0);
        ctx.closePath();
      },
      opts,
      () => {
        ctx.fillStyle = '#F43F5E';
        ctx.fillRect(-38, -80, 76, 44);
        ctx.fillStyle = '#FDE047';
        ctx.beginPath();
        ctx.arc(0, -42, 16, Math.PI, 0);
        ctx.fill();
      }
    );
  } else if (held === 'balao_mao') {
    const sw = Math.sin(t * 2.5) * 6;
    ctx.strokeStyle = '#E5DEC9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(sw, -28, sw * 1.4, -56);
    ctx.stroke();
    drawCutoutShape(
      ctx,
      () => ctx.ellipse(sw * 1.4, -76, 19, 23, 0, 0, Math.PI * 2),
      opts,
      () => {
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(sw * 1.4 - 24, -104, 48, 56);
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.ellipse(sw * 1.4 - 6, -84, 4, 8, -0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    );
  } else if (held === 'varinha') {
    ctx.strokeStyle = '#7C3AED';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(14, -36);
    ctx.stroke();
    drawCutoutShape(
      ctx,
      () => starPath(ctx, 16, -40, 12, 5, 5, t * 1.2),
      opts,
      () => {
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(0, -56, 32, 32);
      }
    );
  } else if (held === 'espada') {
    drawCutoutShape(
      ctx,
      () => {
        ctx.moveTo(-4, -2);
        ctx.lineTo(4, -2);
        ctx.lineTo(3, -44);
        ctx.lineTo(0, -52);
        ctx.lineTo(-3, -44);
        ctx.closePath();
      },
      opts,
      () => {
        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(-10, -56, 20, 58);
      }
    );
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(-11, -6, 22, 6);
  } else if (held === 'microfone') {
    ctx.fillStyle = '#334155';
    ctx.fillRect(-3, -18, 6, 24);
    drawCutoutShape(
      ctx,
      () => ctx.arc(0, -24, 9, 0, Math.PI * 2),
      opts,
      () => {
        ctx.fillStyle = '#64748B';
        ctx.fillRect(-12, -36, 24, 24);
      }
    );
  } else if (held === 'binoculo') {
    drawCutoutShape(
      ctx,
      () => {
        ctx.arc(-8, -6, 8, 0, Math.PI * 2);
        ctx.arc(8, -6, 8, 0, Math.PI * 2);
      },
      opts,
      () => {
        ctx.fillStyle = '#334155';
        ctx.fillRect(-20, -18, 40, 24);
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.arc(-8, -6, 4.5, 0, Math.PI * 2);
        ctx.arc(8, -6, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    );
  } else if (held === 'lanterna') {
    ctx.fillStyle = 'rgba(253, 224, 71, 0.35)';
    ctx.beginPath();
    ctx.arc(0, 14, 24 + Math.sin(t * 6) * 3, 0, Math.PI * 2);
    ctx.fill();
    drawCutoutShape(
      ctx,
      () => roundRectPath(ctx, -9, 2, 18, 22, 5),
      opts,
      () => {
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(-14, 0, 28, 28);
      }
    );
  } else if (held === 'coroa') {
    drawOverlayCrown(ctx, 0, -4, cutOpts);
  }
  ctx.restore();
}

