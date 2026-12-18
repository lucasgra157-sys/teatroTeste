import { drawCutoutShape } from './paperTextures';

export type ParticleKind =
  | 'confetti'
  | 'bubble'
  | 'heart'
  | 'note'
  | 'dust'
  | 'snow'
  | 'leaf'
  | 'petal'
  | 'zzz'
  | 'spark';

export interface StageParticle {
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  shape?: 'rect' | 'circle' | 'tri';
}

const CONFETTI_COLORS = ['#FF4FA3', '#FFC861', '#2EC4B6', '#5AA8FF', '#B6E34A', '#FF6B4A', '#FFF8EC'];
const PETAL_COLORS = ['#FBCFE8', '#FDE68A', '#F9A8D4', '#FFFFFF'];
const LEAF_COLORS = ['#84CC16', '#F97316', '#FACC15', '#22C55E'];

export function spawnConfettiBurst(count: number, cx: number, cy: number, spreadW: number): StageParticle[] {
  const out: StageParticle[] = [];
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
    const speed = 180 + Math.random() * 340;
    const life = 2.5 + Math.random() * 1.8;
    out.push({
      kind: 'confetti',
      x: cx + (Math.random() - 0.5) * spreadW,
      y: cy + (Math.random() - 0.5) * 36,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 10,
      size: 6 + Math.random() * 7,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      life,
      maxLife: life,
      shape: i % 3 === 0 ? 'circle' : i % 3 === 1 ? 'tri' : 'rect',
    });
  }
  return out;
}

export function spawnBubbles(count: number, cx: number, cy: number, spreadW: number): StageParticle[] {
  const out: StageParticle[] = [];
  for (let i = 0; i < count; i++) {
    const life = 2.6 + Math.random() * 2.2;
    out.push({
      kind: 'bubble',
      x: cx + (Math.random() - 0.5) * spreadW,
      y: cy + Math.random() * 40,
      vx: (Math.random() - 0.5) * 45,
      vy: -55 - Math.random() * 85,
      rot: 0,
      vrot: 0,
      size: 8 + Math.random() * 12,
      color: '#BAE6FD',
      life,
      maxLife: life,
    });
  }
  return out;
}

export function spawnHearts(count: number, cx: number, cy: number): StageParticle[] {
  const out: StageParticle[] = [];
  const cols = ['#FF4FA3', '#F43F5E', '#FB7185', '#FDA4AF'];
  for (let i = 0; i < count; i++) {
    const life = 2.0 + Math.random() * 1.1;
    out.push({
      kind: 'heart',
      x: cx + (Math.random() - 0.5) * 60,
      y: cy + (Math.random() - 0.5) * 20,
      vx: (Math.random() - 0.5) * 65,
      vy: -70 - Math.random() * 70,
      rot: (Math.random() - 0.5) * 0.4,
      vrot: (Math.random() - 0.5) * 1.2,
      size: 9 + Math.random() * 7,
      color: cols[i % cols.length],
      life,
      maxLife: life,
    });
  }
  return out;
}

export function spawnNotes(count: number, cx: number, cy: number, spreadW = 140): StageParticle[] {
  const out: StageParticle[] = [];
  const cols = ['#FACC15', '#38BDF8', '#FF4FA3', '#A855F7', '#2EC4B6'];
  for (let i = 0; i < count; i++) {
    const life = 2.4 + Math.random() * 1.2;
    out.push({
      kind: 'note',
      x: cx + (Math.random() - 0.5) * spreadW,
      y: cy + (Math.random() - 0.5) * 24,
      vx: (Math.random() - 0.5) * 55,
      vy: -60 - Math.random() * 65,
      rot: (Math.random() - 0.5) * 0.3,
      vrot: (Math.random() - 0.5) * 1.0,
      size: 14 + Math.random() * 6,
      color: cols[i % cols.length],
      life,
      maxLife: life,
    });
  }
  return out;
}

export function spawnDustPuff(cx: number, cy: number): StageParticle[] {
  const out: StageParticle[] = [];
  for (let i = 0; i < 3; i++) {
    const life = 0.65 + Math.random() * 0.35;
    out.push({
      kind: 'dust',
      x: cx + (Math.random() - 0.5) * 24,
      y: cy + (Math.random() - 0.5) * 10,
      vx: (Math.random() - 0.5) * 40,
      vy: -20 - Math.random() * 35,
      rot: 0,
      vrot: 0,
      size: 9 + Math.random() * 8,
      color: '#F5EFE0',
      life,
      maxLife: life,
    });
  }
  return out;
}

export function spawnZzz(cx: number, cy: number): StageParticle[] {
  const life = 2.2;
  return [
    {
      kind: 'zzz',
      x: cx,
      y: cy,
      vx: 22,
      vy: -36,
      rot: -0.1,
      vrot: 0.15,
      size: 16,
      color: '#E0E7FF',
      life,
      maxLife: life,
    },
  ];
}

export function spawnFallingAmbient(
  kind: 'snow' | 'leaf' | 'petal',
  stageW: number,
  count = 4
): StageParticle[] {
  const out: StageParticle[] = [];
  for (let i = 0; i < count; i++) {
    const life = 5.5 + Math.random() * 3.0;
    const color =
      kind === 'snow'
        ? '#FFFFFF'
        : kind === 'leaf'
          ? LEAF_COLORS[i % LEAF_COLORS.length]
          : PETAL_COLORS[i % PETAL_COLORS.length];
    out.push({
      kind,
      x: Math.random() * stageW,
      y: -14 - Math.random() * 50,
      vx: (Math.random() - 0.5) * 35,
      vy: kind === 'snow' ? 42 + Math.random() * 36 : 52 + Math.random() * 44,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 2.5,
      size: kind === 'snow' ? 4 + Math.random() * 4 : 7 + Math.random() * 5,
      color,
      life,
      maxLife: life,
    });
  }
  return out;
}

export function spawnSparks(count: number, cx: number, cy: number): StageParticle[] {
  const out: StageParticle[] = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
    const sp = 60 + Math.random() * 140;
    const life = 0.9 + Math.random() * 0.5;
    out.push({
      kind: 'spark',
      x: cx,
      y: cy,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      rot: Math.random() * Math.PI,
      vrot: 4,
      size: 6 + Math.random() * 5,
      color: i % 2 === 0 ? '#FDE047' : '#FFFFFF',
      life,
      maxLife: life,
    });
  }
  return out;
}

export function stepAndDrawParticles(
  ctx: CanvasRenderingContext2D,
  particles: StageParticle[],
  dt: number,
  stageW: number,
  stageH: number
) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0 || p.y > stageH + 40 || p.y < -90 || p.x < -80 || p.x > stageW + 80) {
      particles.splice(i, 1);
      continue;
    }

    if (p.kind === 'confetti') {
      p.vy = Math.min(240, p.vy + 410 * dt);
      p.vx *= 0.992;
      p.x += p.vx * dt + Math.sin(p.life * 6 + i) * 18 * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
    } else if (p.kind === 'snow' || p.kind === 'leaf' || p.kind === 'petal') {
      p.x += (p.vx + Math.sin(p.life * 2.5 + i) * 26) * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
    } else if (p.kind === 'bubble' || p.kind === 'heart' || p.kind === 'note' || p.kind === 'zzz') {
      p.x += (p.vx + Math.sin(p.life * 4 + i) * 14) * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
    } else if (p.kind === 'dust') {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.size += 16 * dt;
    } else {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.95;
      p.vy *= 0.95;
      p.rot += p.vrot * dt;
    }

    const alpha = Math.min(1, p.life / Math.min(0.8, p.maxLife * 0.45));
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.globalAlpha = alpha;

    if (p.kind === 'confetti') {
      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#FFFDF7';
      ctx.lineWidth = 1.4;
      if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (p.shape === 'tri') {
        ctx.beginPath();
        ctx.moveTo(0, -p.size * 0.65);
        ctx.lineTo(p.size * 0.6, p.size * 0.5);
        ctx.lineTo(-p.size * 0.6, p.size * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillRect(-p.size * 0.6, -p.size * 0.36, p.size * 1.2, p.size * 0.72);
        ctx.strokeRect(-p.size * 0.6, -p.size * 0.36, p.size * 1.2, p.size * 0.72);
      }
    } else if (p.kind === 'bubble') {
      ctx.fillStyle = 'rgba(255,255,255,0.34)';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-p.size * 0.18, -p.size * 0.18, p.size * 0.14, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'heart') {
      const s = p.size * 0.65;
      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#FFFDF7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, s);
      ctx.bezierCurveTo(-s * 1.4, -s * 0.2, -s * 0.7, -s * 1.2, 0, -s * 0.35);
      ctx.bezierCurveTo(s * 0.7, -s * 1.2, s * 1.4, -s * 0.2, 0, s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (p.kind === 'note') {
      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#FFFDF7';
      ctx.lineWidth = 2.2;
      ctx.font = `700 ${Math.round(p.size * 1.45)}px "Fredoka", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeText(i % 2 === 0 ? '♪' : '♫', 0, 0);
      ctx.fillText(i % 2 === 0 ? '♪' : '♫', 0, 0);
    } else if (p.kind === 'zzz') {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#312E81';
      ctx.lineWidth = 3;
      ctx.font = `700 ${Math.round(p.size * 1.25)}px "Fredoka", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeText('Zzz', 0, 0);
      ctx.fillText('Zzz', 0, 0);
    } else if (p.kind === 'dust') {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = alpha * 0.65;
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'snow') {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'leaf' || p.kind === 'petal') {
      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#FFFDF7';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size * 0.75, p.size * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (p.kind === 'spark') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        const r = k % 2 === 0 ? p.size : p.size * 0.35;
        if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }
}

export function drawBalloonArch(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number
) {
  const cols = ['#FF4FA3', '#FACC15', '#2EC4B6', '#3B82F6', '#F97316', '#A855F7'];
  const count = 20;
  for (let i = 0; i <= count; i++) {
    const u = i / count;
    const angle = Math.PI - u * Math.PI;
    const rx = w * 0.46;
    const ry = h * 0.68;
    const bx = w * 0.5 + Math.cos(angle) * rx;
    const by = h * 0.8 - Math.sin(angle) * ry + Math.sin(time * 2.2 + i) * 3.5;
    const col = cols[i % cols.length];
    ctx.save();
    ctx.translate(bx, by);
    drawCutoutShape(
      ctx,
      () => ctx.ellipse(0, 0, 22, 26, (u - 0.5) * 0.6, 0, Math.PI * 2),
      { borderWidth: 3.5, shadowDepth: 0.7 },
      () => {
        ctx.fillStyle = col;
        ctx.fillRect(-30, -32, 60, 64);
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.ellipse(-7, -9, 5, 9, -0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    );
    ctx.restore();
  }
}
