import { BACKDROP_BY_ID } from '../data/catalog';
import { BackdropId, StudioSettings } from '../types/studio';
import { drawCutoutShape, getPaperPattern } from './paperTextures';

export interface ConfettiPiece {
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
  shape: 'rect' | 'circle' | 'tri';
}

const CONFETTI_COLORS = ['#FF4FA3', '#FFC861', '#2EC4B6', '#5AA8FF', '#B6E34A', '#FF6B4A', '#FFF8EC'];

export function createConfettiBurst(
  count: number,
  cx: number,
  cy: number,
  spreadW: number
): ConfettiPiece[] {
  const pieces: ConfettiPiece[] = [];
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
    const speed = 180 + Math.random() * 340;
    pieces.push({
      x: cx + (Math.random() - 0.5) * spreadW,
      y: cy + (Math.random() - 0.5) * 40,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 10,
      size: 6 + Math.random() * 7,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      life: 2.6 + Math.random() * 1.8,
      maxLife: 4.4,
      shape: i % 3 === 0 ? 'circle' : i % 3 === 1 ? 'tri' : 'rect',
    });
  }
  return pieces;
}

export function stepAndDrawConfetti(
  ctx: CanvasRenderingContext2D,
  pieces: ConfettiPiece[],
  dt: number,
  stageH: number
) {
  for (let i = pieces.length - 1; i >= 0; i--) {
    const c = pieces[i];
    c.life -= dt;
    if (c.life <= 0 || c.y > stageH + 30) {
      pieces.splice(i, 1);
      continue;
    }
    c.vy += 420 * dt;
    c.vy = Math.min(c.vy, 240);
    c.vx *= 0.992;
    c.x += c.vx * dt + Math.sin(c.life * 6 + i) * 18 * dt;
    c.y += c.vy * dt;
    c.rot += c.vrot * dt;

    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.globalAlpha = Math.min(1, c.life * 1.4);
    ctx.fillStyle = c.color;
    ctx.strokeStyle = '#FFFDF7';
    ctx.lineWidth = 1.5;

    if (c.shape === 'circle') {
      ctx.beginPath();
      ctx.arc(0, 0, c.size * 0.52, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (c.shape === 'tri') {
      ctx.beginPath();
      ctx.moveTo(0, -c.size * 0.65);
      ctx.lineTo(c.size * 0.6, c.size * 0.5);
      ctx.lineTo(-c.size * 0.6, c.size * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillRect(-c.size * 0.6, -c.size * 0.38, c.size * 1.2, c.size * 0.76);
      ctx.strokeRect(-c.size * 0.6, -c.size * 0.38, c.size * 1.2, c.size * 0.76);
    }
    ctx.restore();
  }
}

export function renderBackdropLayers(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  backdropId: BackdropId,
  time: number,
  settings: StudioSettings,
  parallaxX = 0
) {
  const def = BACKDROP_BY_ID[backdropId];
  const bw = 7 * settings.paperBorder;
  const sd = settings.showLayerDepth ? settings.paperShadow : 0.15;

  // Layer 0: Vibrant Sky Gradient + Paper Grain
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, def.skyTop);
  sky.addColorStop(1, def.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  const grain = getPaperPattern(ctx);
  if (grain) {
    ctx.fillStyle = grain;
    ctx.fillRect(0, 0, w, h);
  }

  if (backdropId === 'bosque') {
    drawBosqueLayers(ctx, w, h, time, bw, sd, parallaxX);
  } else if (backdropId === 'reino') {
    drawReinoLayers(ctx, w, h, time, bw, sd, parallaxX);
  } else if (backdropId === 'oceano') {
    drawOceanoLayers(ctx, w, h, time, bw, sd, parallaxX);
  } else if (backdropId === 'espaco') {
    drawEspacoLayers(ctx, w, h, time, bw, sd, parallaxX);
  } else {
    drawCircoLayers(ctx, w, h, time, bw, sd, parallaxX);
  }

  // Layer 3 Base: Vibrant Paper Cutout Stage Floor
  const floorTop = h * 0.82;
  drawCutoutShape(
    ctx,
    () => {
      ctx.moveTo(-20, h + 20);
      ctx.lineTo(-20, floorTop);
      for (let x = 0; x <= w + 40; x += 60) {
        const wave = Math.sin(x * 0.012) * 5;
        ctx.lineTo(x, floorTop + wave);
      }
      ctx.lineTo(w + 20, h + 20);
      ctx.closePath();
    },
    { borderWidth: bw * 1.1, shadowDepth: sd * 1.2, borderColor: '#FFFDF7' },
    () => {
      const fg = ctx.createLinearGradient(0, floorTop, 0, h);
      fg.addColorStop(0, def.floorColor);
      fg.addColorStop(1, def.floorEdge);
      ctx.fillStyle = fg;
      ctx.fillRect(-20, floorTop - 20, w + 40, h - floorTop + 40);
    }
  );
}

function drawPaperCloud(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  bw: number,
  sd: number,
  tint = '#FFFFFF'
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  drawCutoutShape(
    ctx,
    () => {
      ctx.moveTo(-54, 18);
      ctx.arc(-36, 4, 22, Math.PI * 0.6, Math.PI * 1.65);
      ctx.arc(-4, -12, 28, Math.PI * 1.0, Math.PI * 1.9);
      ctx.arc(32, 0, 23, Math.PI * 1.3, Math.PI * 0.45);
      ctx.lineTo(-54, 18);
      ctx.closePath();
    },
    { borderWidth: bw * 0.7, shadowDepth: sd * 0.8 },
    () => {
      ctx.fillStyle = tint;
      ctx.fillRect(-70, -50, 140, 80);
    }
  );
  ctx.restore();
}

function drawBosqueLayers(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  bw: number,
  sd: number,
  px: number
) {
  // Distant clouds (Layer 1)
  drawPaperCloud(ctx, w * 0.18 + Math.sin(time * 0.25) * 14 + px * 8, h * 0.18, 0.95, bw, sd);
  drawPaperCloud(ctx, w * 0.78 + Math.cos(time * 0.2) * 16 + px * 10, h * 0.16, 1.1, bw, sd);

  // Paper Rainbow Arch (Layer 1.5)
  ctx.save();
  ctx.translate(w * 0.5 + px * 12, h * 0.64);
  const bands = ['#FF595E', '#FF924C', '#FFCA3A', '#8AC926', '#1982C4', '#6A4C93'];
  drawCutoutShape(
    ctx,
    () => {
      ctx.arc(0, 0, w * 0.34, Math.PI, 0, false);
      ctx.arc(0, 0, w * 0.23, 0, Math.PI, true);
      ctx.closePath();
    },
    { borderWidth: bw * 0.85, shadowDepth: sd * 0.7 },
    () => {
      bands.forEach((col, idx) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = (w * 0.11) / 5.5;
        ctx.beginPath();
        ctx.arc(0, 0, w * 0.33 - idx * ((w * 0.11) / 6), Math.PI, 0, false);
        ctx.stroke();
      });
    }
  );
  ctx.restore();

  // Back teal hills (Layer 2A)
  drawCutoutShape(
    ctx,
    () => {
      ctx.moveTo(-20, h);
      ctx.lineTo(-20, h * 0.66);
      ctx.quadraticCurveTo(w * 0.25 + px * 16, h * 0.48, w * 0.55 + px * 16, h * 0.64);
      ctx.quadraticCurveTo(w * 0.82 + px * 16, h * 0.74, w + 20, h * 0.58);
      ctx.lineTo(w + 20, h);
      ctx.closePath();
    },
    { borderWidth: bw, shadowDepth: sd },
    () => {
      ctx.fillStyle = '#2EC4B6';
      ctx.fillRect(-30, h * 0.4, w + 60, h * 0.65);
    }
  );

  // Mid lime hills (Layer 2B)
  drawCutoutShape(
    ctx,
    () => {
      ctx.moveTo(-20, h);
      ctx.lineTo(-20, h * 0.75);
      ctx.quadraticCurveTo(w * 0.3 + px * 24, h * 0.64, w * 0.62 + px * 24, h * 0.74);
      ctx.quadraticCurveTo(w * 0.86 + px * 24, h * 0.66, w + 20, h * 0.76);
      ctx.lineTo(w + 20, h);
      ctx.closePath();
    },
    { borderWidth: bw, shadowDepth: sd },
    () => {
      ctx.fillStyle = '#84CC16';
      ctx.fillRect(-30, h * 0.55, w + 60, h * 0.5);
    }
  );

  // Layered side paper trees & flowers (Layer 2C)
  const treePositions = [
    { x: w * 0.08 + px * 26, y: h * 0.68, sc: 1.05, col: '#16A34A' },
    { x: w * 0.92 + px * 26, y: h * 0.7, sc: 1.12, col: '#15803D' },
  ];
  treePositions.forEach((tr) => {
    ctx.save();
    ctx.translate(tr.x, tr.y);
    ctx.scale(tr.sc, tr.sc);
    drawCutoutShape(
      ctx,
      () => {
        ctx.rect(-12, -10, 24, 95);
      },
      { borderWidth: bw * 0.75, shadowDepth: sd },
      () => {
        ctx.fillStyle = '#92400E';
        ctx.fillRect(-16, -15, 32, 105);
      }
    );
    drawCutoutShape(
      ctx,
      () => {
        ctx.arc(0, -45, 48, 0, Math.PI * 2);
        ctx.arc(-34, -22, 34, 0, Math.PI * 2);
        ctx.arc(34, -22, 34, 0, Math.PI * 2);
      },
      { borderWidth: bw * 0.85, shadowDepth: sd },
      () => {
        ctx.fillStyle = tr.col;
        ctx.fillRect(-80, -100, 160, 120);
        ctx.fillStyle = '#4ADE80';
        ctx.beginPath();
        ctx.arc(-10, -56, 26, 0, Math.PI * 2);
        ctx.fill();
      }
    );
    ctx.restore();
  });

  // Cheerful flowers along midground
  const flowerCols = ['#FF4FA3', '#FACC15', '#F97316', '#38BDF8', '#EC4899'];
  for (let i = 0; i < 7; i++) {
    const fx = w * (0.14 + i * 0.12) + px * 28;
    const fy = h * 0.81 + Math.sin(i * 2.1) * 6;
    const sway = Math.sin(time * 2 + i) * 0.08;
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(sway);
    ctx.strokeStyle = '#15803D';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -24);
    ctx.stroke();
    drawCutoutShape(
      ctx,
      () => {
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2;
          ctx.arc(Math.cos(a) * 8, -26 + Math.sin(a) * 8, 6.5, 0, Math.PI * 2);
        }
      },
      { borderWidth: 3.5, shadowDepth: sd * 0.5 },
      () => {
        ctx.fillStyle = flowerCols[i % flowerCols.length];
        ctx.fillRect(-20, -46, 40, 40);
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(0, -26, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
    );
    ctx.restore();
  }
}

function drawReinoLayers(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  bw: number,
  sd: number,
  px: number
) {
  drawPaperCloud(ctx, w * 0.22 + Math.sin(time * 0.22) * 14 + px * 8, h * 0.19, 1.0, bw, sd, '#FFFBEB');
  drawPaperCloud(ctx, w * 0.8 + Math.cos(time * 0.24) * 12 + px * 8, h * 0.22, 0.9, bw, sd, '#FFFBEB');

  // Distant Castle Paper Cutout (Layer 1.5)
  ctx.save();
  ctx.translate(w * 0.5 + px * 14, h * 0.72);
  drawCutoutShape(
    ctx,
    () => {
      ctx.rect(-140, -140, 46, 160);
      ctx.rect(94, -140, 46, 160);
      ctx.rect(-96, -100, 192, 120);
      ctx.rect(-34, -185, 68, 90);
    },
    { borderWidth: bw, shadowDepth: sd },
    () => {
      ctx.fillStyle = '#DDD6FE';
      ctx.fillRect(-160, -200, 320, 230);
      ctx.fillStyle = '#C4B5FD';
      ctx.fillRect(-140, -140, 46, 160);
      ctx.fillRect(94, -140, 46, 160);
      ctx.fillStyle = '#FDE047';
      ctx.fillRect(-124, -110, 14, 22);
      ctx.fillRect(110, -110, 14, 22);
      ctx.fillRect(-8, -155, 16, 26);
    }
  );
  // Roofs
  [
    [-117, -140, 32, 48, '#F43F5E'],
    [117, -140, 32, 48, '#F43F5E'],
    [0, -185, 42, 62, '#EC4899'],
  ].forEach(([rx, ry, rw, rh, col]) => {
    drawCutoutShape(
      ctx,
      () => {
        ctx.moveTo((rx as number) - (rw as number), ry as number);
        ctx.lineTo(rx as number, (ry as number) - (rh as number));
        ctx.lineTo((rx as number) + (rw as number), ry as number);
        ctx.closePath();
      },
      { borderWidth: bw * 0.7, shadowDepth: sd * 0.7 },
      () => {
        ctx.fillStyle = col as string;
        ctx.fillRect(-180, -260, 360, 140);
      }
    );
  });
  ctx.restore();

  // Rolling pastel hills
  drawCutoutShape(
    ctx,
    () => {
      ctx.moveTo(-20, h);
      ctx.lineTo(-20, h * 0.72);
      ctx.quadraticCurveTo(w * 0.32 + px * 22, h * 0.6, w * 0.68 + px * 22, h * 0.73);
      ctx.quadraticCurveTo(w * 0.88 + px * 22, h * 0.65, w + 20, h * 0.74);
      ctx.lineTo(w + 20, h);
      ctx.closePath();
    },
    { borderWidth: bw, shadowDepth: sd },
    () => {
      ctx.fillStyle = '#34D399';
      ctx.fillRect(-30, h * 0.55, w + 60, h * 0.5);
    }
  );
}

function drawOceanoLayers(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  bw: number,
  sd: number,
  px: number
) {
  // Paper Bubbles
  for (let i = 0; i < 14; i++) {
    const bx = w * ((0.08 + i * 0.068) % 0.94) + Math.sin(time * 1.4 + i) * 12;
    const by = h * (0.75 - ((time * 0.08 + i * 0.17) % 0.65));
    const r = 7 + (i % 4) * 4;
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Layered Ocean Waves
  [
    { y: h * 0.62, col: '#0EA5E9', amp: 14, spd: 1.1, off: 0 },
    { y: h * 0.73, col: '#06B6D4', amp: 12, spd: 1.5, off: 2.2 },
  ].forEach((wv) => {
    drawCutoutShape(
      ctx,
      () => {
        ctx.moveTo(-20, h);
        ctx.lineTo(-20, wv.y);
        for (let x = 0; x <= w + 40; x += 48) {
          ctx.lineTo(x, wv.y + Math.sin(x * 0.018 + time * wv.spd + wv.off + px * 0.2) * wv.amp);
        }
        ctx.lineTo(w + 20, h);
        ctx.closePath();
      },
      { borderWidth: bw, shadowDepth: sd },
      () => {
        ctx.fillStyle = wv.col;
        ctx.fillRect(-30, wv.y - 30, w + 60, h - wv.y + 60);
      }
    );
  });

  // Paper Corals at sides
  const corals = [
    { x: w * 0.09 + px * 22, y: h * 0.82, col: '#FB7185' },
    { x: w * 0.91 + px * 22, y: h * 0.82, col: '#F97316' },
  ];
  corals.forEach((cr) => {
    ctx.save();
    ctx.translate(cr.x, cr.y);
    drawCutoutShape(
      ctx,
      () => {
        ctx.moveTo(-16, 10);
        ctx.quadraticCurveTo(-34, -45, -24, -85);
        ctx.arc(-18, -85, 8, Math.PI, 0);
        ctx.quadraticCurveTo(-12, -52, -4, -36);
        ctx.quadraticCurveTo(0, -80, 6, -102);
        ctx.arc(13, -102, 8, Math.PI, 0);
        ctx.quadraticCurveTo(18, -62, 16, -42);
        ctx.quadraticCurveTo(32, -64, 34, -76);
        ctx.arc(40, -76, 7, Math.PI, 0);
        ctx.quadraticCurveTo(38, -28, 16, 10);
        ctx.closePath();
      },
      { borderWidth: bw * 0.75, shadowDepth: sd },
      () => {
        ctx.fillStyle = cr.col;
        ctx.fillRect(-50, -120, 105, 140);
      }
    );
    ctx.restore();
  });
}

function drawEspacoLayers(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  bw: number,
  sd: number,
  px: number
) {
  // Paper Cutout Stars twinkling
  for (let i = 0; i < 20; i++) {
    const sx = w * ((0.06 + i * 0.048 + Math.sin(i * 5) * 0.02) % 0.95) + px * 6;
    const sy = h * ((0.08 + ((i * 0.13) % 0.56)));
    const sc = 0.7 + 0.35 * Math.sin(time * 2.4 + i);
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(sc, sc);
    ctx.fillStyle = i % 3 === 0 ? '#FDE047' : '#FFFBEB';
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = (k * Math.PI) / 5;
      const r = k % 2 === 0 ? 8 : 3.4;
      if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Ringed Saturn Paper Planet
  ctx.save();
  ctx.translate(w * 0.2 + px * 14, h * 0.25);
  ctx.rotate(-0.22);
  drawCutoutShape(
    ctx,
    () => ctx.arc(0, 0, 42, 0, Math.PI * 2),
    { borderWidth: bw * 0.75, shadowDepth: sd },
    () => {
      ctx.fillStyle = '#FB923C';
      ctx.fillRect(-48, -48, 96, 96);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(-48, -12, 96, 14);
    }
  );
  drawCutoutShape(
    ctx,
    () => ctx.ellipse(0, 4, 72, 14, 0, 0, Math.PI),
    { borderWidth: bw * 0.5, shadowDepth: sd * 0.5 },
    () => {
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(-76, -4, 152, 26);
    }
  );
  ctx.restore();

  // Teal Planet on Right
  ctx.save();
  ctx.translate(w * 0.82 + px * 14, h * 0.28);
  drawCutoutShape(
    ctx,
    () => ctx.arc(0, 0, 32, 0, Math.PI * 2),
    { borderWidth: bw * 0.75, shadowDepth: sd },
    () => {
      ctx.fillStyle = '#2DD4BF';
      ctx.fillRect(-38, -38, 76, 76);
      ctx.fillStyle = '#0D9488';
      ctx.beginPath();
      ctx.arc(-10, -8, 8, 0, Math.PI * 2);
      ctx.arc(12, 10, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  );
  ctx.restore();

  // Moon Crater Hill
  drawCutoutShape(
    ctx,
    () => {
      ctx.moveTo(-20, h);
      ctx.lineTo(-20, h * 0.74);
      ctx.quadraticCurveTo(w * 0.5 + px * 20, h * 0.63, w + 20, h * 0.76);
      ctx.lineTo(w + 20, h);
      ctx.closePath();
    },
    { borderWidth: bw, shadowDepth: sd },
    () => {
      ctx.fillStyle = '#6366F1';
      ctx.fillRect(-30, h * 0.55, w + 60, h * 0.5);
    }
  );
}

function drawCircoLayers(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  bw: number,
  sd: number,
  px: number
) {
  // Circus Tent Stripes Layer
  const tentTop = h * 0.14;
  drawCutoutShape(
    ctx,
    () => {
      ctx.moveTo(w * 0.5 + px * 10, tentTop);
      ctx.lineTo(w + 20, h * 0.84);
      ctx.lineTo(-20, h * 0.84);
      ctx.closePath();
    },
    { borderWidth: bw, shadowDepth: sd },
    () => {
      const stripes = 11;
      for (let i = 0; i < stripes; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#FFFBEB' : '#FB7185';
        const x1 = -20 + (i * (w + 40)) / stripes;
        const x2 = -20 + ((i + 1) * (w + 40)) / stripes;
        ctx.beginPath();
        ctx.moveTo(w * 0.5 + px * 10, tentTop);
        ctx.lineTo(x2, h * 0.86);
        ctx.lineTo(x1, h * 0.86);
        ctx.closePath();
        ctx.fill();
      }
    }
  );

  // Scalloped Party Bunting Banner
  const sag = 34 + Math.sin(time * 1.4) * 4;
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, h * 0.14);
  ctx.quadraticCurveTo(w * 0.5, h * 0.14 + sag * 2, w, h * 0.14);
  ctx.stroke();

  const bCols = ['#F43F5E', '#FACC15', '#2EC4B6', '#3B82F6', '#A855F7'];
  for (let i = 1; i < 12; i++) {
    const u = i / 12;
    const bx = u * w;
    const by = h * 0.14 + 4 * u * (1 - u) * sag;
    drawCutoutShape(
      ctx,
      () => {
        ctx.moveTo(bx - 16, by);
        ctx.lineTo(bx + 16, by);
        ctx.lineTo(bx, by + 28);
        ctx.closePath();
      },
      { borderWidth: 3.5, shadowDepth: sd * 0.6 },
      () => {
        ctx.fillStyle = bCols[i % bCols.length];
        ctx.fillRect(bx - 20, by - 4, 40, 36);
      }
    );
  }
}

/**
 * Foreground Paper-Cutout Curtains + Top Rigging Wooden Rail
 */
export function renderStageForeground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  settings: StudioSettings
) {
  const bw = 6 * settings.paperBorder;
  const sd = settings.paperShadow;

  if (settings.showCurtains) {
    const open = settings.curtainOpen; // 0 = closed, 1 = open
    const maxSpan = w * 0.52;
    const minSpan = w * 0.08;
    const span = maxSpan - (maxSpan - minSpan) * open;

    // Left Curtain
    drawCutoutShape(
      ctx,
      () => {
        ctx.moveTo(-10, -10);
        ctx.lineTo(span, -10);
        ctx.quadraticCurveTo(span - 22 * open, h * 0.5, span + Math.sin(time * 1.4) * 5, h + 10);
        ctx.lineTo(-10, h + 10);
        ctx.closePath();
      },
      { borderWidth: bw, shadowDepth: sd * 1.3 },
      () => {
        ctx.fillStyle = settings.curtainColor;
        ctx.fillRect(-20, -20, span + 50, h + 40);
        // Vertical pleated paper folds
        ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
        for (let fx = 16; fx < span; fx += 34) {
          ctx.fillRect(fx, -10, 12, h + 20);
        }
        ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
        for (let fx = 4; fx < span; fx += 34) {
          ctx.fillRect(fx, -10, 8, h + 20);
        }
      }
    );

    // Right Curtain
    drawCutoutShape(
      ctx,
      () => {
        ctx.moveTo(w + 10, -10);
        ctx.lineTo(w - span, -10);
        ctx.quadraticCurveTo(w - span + 22 * open, h * 0.5, w - span - Math.sin(time * 1.4 + 1) * 5, h + 10);
        ctx.lineTo(w + 10, h + 10);
        ctx.closePath();
      },
      { borderWidth: bw, shadowDepth: sd * 1.3 },
      () => {
        ctx.fillStyle = settings.curtainColor;
        ctx.fillRect(w - span - 30, -20, span + 50, h + 40);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
        for (let fx = w - 16; fx > w - span; fx -= 34) {
          ctx.fillRect(fx - 12, -10, 12, h + 20);
        }
      }
    );

    // Scalloped Valance Top Banner
    const scallops = 11;
    const sw = w / scallops;
    drawCutoutShape(
      ctx,
      () => {
        ctx.moveTo(-10, -10);
        ctx.lineTo(w + 10, -10);
        ctx.lineTo(w + 10, 32);
        for (let i = scallops - 1; i >= 0; i--) {
          const x1 = (i + 1) * sw;
          const x2 = i * sw;
          ctx.quadraticCurveTo((x1 + x2) / 2, 66, x2, 32);
        }
        ctx.closePath();
      },
      { borderWidth: bw * 0.9, shadowDepth: sd * 1.2 },
      () => {
        ctx.fillStyle = settings.curtainColor;
        ctx.fillRect(-20, -20, w + 40, 100);
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(-20, 0, w + 40, 12);
      }
    );
  }
}
