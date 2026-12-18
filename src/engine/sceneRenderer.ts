import { BACKDROP_BY_ID, FLOOR_BY_ID } from '../data/catalog';
import { BackdropId, FloorId, LightingId, StudioSettings } from '../types/studio';
import { drawCutoutShape, getPaperPattern } from './paperTextures';

export function renderBackdropLayers(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  backdropId: BackdropId,
  floorId: FloorId,
  time: number,
  settings: StudioSettings,
  parallaxX = 0
) {
  const def = BACKDROP_BY_ID[backdropId] || BACKDROP_BY_ID.bosque;
  const bw = 7 * settings.paperBorder;
  const sd = settings.showLayerDepth ? settings.paperShadow : 0.15;

  // Layer 0: Sky gradient + subtle paper fibers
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

  switch (backdropId) {
    case 'bosque':
      drawBosqueLayers(ctx, w, h, time, bw, sd, parallaxX);
      break;
    case 'praia':
      drawPraiaLayers(ctx, w, h, time, bw, sd, parallaxX);
      break;
    case 'neve':
      drawNeveLayers(ctx, w, h, time, bw, sd, parallaxX);
      break;
    case 'natal':
      drawNatalLayers(ctx, w, h, time, bw, sd, parallaxX);
      break;
    case 'fazenda':
      drawFazendaLayers(ctx, w, h, time, bw, sd, parallaxX);
      break;
    case 'reino':
      drawReinoLayers(ctx, w, h, time, bw, sd, parallaxX);
      break;
    case 'castelo_interior':
      drawCasteloInteriorLayers(ctx, w, h, time, bw, sd, parallaxX);
      break;
    case 'oceano':
      drawOceanoLayers(ctx, w, h, time, bw, sd, parallaxX);
      break;
    case 'espaco':
      drawEspacoLayers(ctx, w, h, time, bw, sd, parallaxX);
      break;
    case 'floresta_noite':
      drawFlorestaNoiteLayers(ctx, w, h, time, bw, sd, parallaxX);
      break;
    case 'circo':
      drawCircoLayers(ctx, w, h, time, bw, sd, parallaxX);
      break;
    case 'cidade':
      drawCidadeLayers(ctx, w, h, time, bw, sd, parallaxX);
      break;
    case 'escola':
      drawEscolaLayers(ctx, w, h, time, bw, sd, parallaxX);
      break;
    case 'cozinha':
      drawCozinhaLayers(ctx, w, h, time, bw, sd, parallaxX);
      break;
  }

  // Separable Paper Floor Layer
  const effectiveFloor: FloorId = floorId === 'padrao' ? def.defaultFloor : floorId;
  drawFloorLayer(ctx, w, h, effectiveFloor, time, bw, sd);
}

/**
 * Draws the separable paper cutout floor surface
 */
function drawFloorLayer(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  floorId: FloorId,
  time: number,
  bw: number,
  sd: number
) {
  const fDef = FLOOR_BY_ID[floorId] || FLOOR_BY_ID.grama;
  const floorTop = h * 0.81;

  drawCutoutShape(
    ctx,
    () => {
      ctx.moveTo(-24, h + 24);
      ctx.lineTo(-24, floorTop);
      for (let x = 0; x <= w + 48; x += 52) {
        const wave =
          floorId === 'agua'
            ? Math.sin(x * 0.02 + time * 2.1) * 7
            : floorId === 'nuvem'
              ? -Math.abs(Math.sin(x * 0.018)) * 12
              : Math.sin(x * 0.012) * 4;
        ctx.lineTo(x, floorTop + wave);
      }
      ctx.lineTo(w + 24, h + 24);
      ctx.closePath();
    },
    { borderWidth: bw * 1.05, shadowDepth: sd * 1.15, borderColor: '#FFFDF7' },
    () => {
      const fg = ctx.createLinearGradient(0, floorTop, 0, h);
      fg.addColorStop(0, fDef.topColor);
      fg.addColorStop(1, fDef.bottomColor);
      ctx.fillStyle = fg;
      ctx.fillRect(-24, floorTop - 28, w + 48, h - floorTop + 56);

      // Floor surface texture details
      if (floorId === 'tabuas') {
        ctx.strokeStyle = 'rgba(70, 38, 16, 0.35)';
        ctx.lineWidth = 2.4;
        for (let x = 70; x < w; x += 110) {
          ctx.beginPath();
          ctx.moveTo(x, floorTop);
          ctx.lineTo(x - 16, h + 10);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(0, floorTop + 48);
        ctx.lineTo(w, floorTop + 48);
        ctx.stroke();
      } else if (floorId === 'rua') {
        ctx.fillStyle = fDef.accentColor;
        for (let x = 20; x < w; x += 110) {
          ctx.fillRect(x, floorTop + 52, 58, 12);
        }
      } else if (floorId === 'picadeiro') {
        ctx.fillStyle = '#E11D48';
        for (let i = 0; i < 12; i += 2) {
          ctx.beginPath();
          ctx.moveTo(w * 0.5, floorTop + 12);
          ctx.lineTo((i * w) / 11, h + 10);
          ctx.lineTo(((i + 1) * w) / 11, h + 10);
          ctx.closePath();
          ctx.globalAlpha = 0.25;
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#FFFDF7';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.ellipse(w * 0.5, h * 0.9, w * 0.44, h * 0.08, 0, Math.PI, 0);
        ctx.stroke();
      } else if (floorId === 'pedra') {
        ctx.strokeStyle = 'rgba(51, 65, 85, 0.22)';
        ctx.lineWidth = 2.2;
        for (let x = 0; x < w; x += 120) {
          ctx.beginPath();
          ctx.moveTo(x, floorTop);
          ctx.lineTo(x, h);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(0, floorTop + 55);
        ctx.lineTo(w, floorTop + 55);
        ctx.stroke();
      } else if (floorId === 'grama') {
        ctx.fillStyle = fDef.accentColor;
        for (let x = 35; x < w; x += 88) {
          ctx.beginPath();
          ctx.moveTo(x, floorTop + 34);
          ctx.lineTo(x - 6, floorTop + 16);
          ctx.lineTo(x + 2, floorTop + 26);
          ctx.lineTo(x + 9, floorTop + 14);
          ctx.lineTo(x + 12, floorTop + 34);
          ctx.closePath();
          ctx.fill();
        }
      } else if (floorId === 'areia') {
        ctx.fillStyle = 'rgba(180, 83, 9, 0.14)';
        for (let i = 0; i < 24; i++) {
          ctx.beginPath();
          ctx.arc((i * 73) % w, floorTop + 20 + ((i * 29) % 95), 4 + (i % 3) * 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  );
}

/**
 * Layer 3: Front Occlusion Elements (Bushes / Seaweed / Snowbanks / Bales)
 * Drawn AFTER 'fundo' and 'meio' puppets so characters can genuinely play hide-and-seek!
 */
export function renderFrontOcclusionLayer(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  backdropId: BackdropId,
  time: number,
  settings: StudioSettings,
  parallaxX = 0
) {
  const bw = 5.5 * settings.paperBorder;
  const sd = settings.showLayerDepth ? settings.paperShadow : 0.1;

  if (backdropId === 'bosque' || backdropId === 'floresta_noite' || backdropId === 'fazenda' || backdropId === 'reino') {
    const col =
      backdropId === 'floresta_noite' ? '#064E3B' : backdropId === 'reino' ? '#059669' : '#15803D';
    const hiCol =
      backdropId === 'floresta_noite' ? '#065F46' : backdropId === 'reino' ? '#34D399' : '#4ADE80';
    drawFrontBush(ctx, w * 0.09 + pxOff(parallaxX, 34), h * 0.85, 1.0, col, hiCol, bw, sd);
    drawFrontBush(ctx, w * 0.91 + pxOff(parallaxX, 34), h * 0.85, 1.06, col, hiCol, bw, sd);
  } else if (backdropId === 'oceano') {
    // Swaying front kelp/seaweed & coral
    for (const side of [0.07, 0.93]) {
      const baseX = w * side + pxOff(parallaxX, 34);
      const sw = Math.sin(time * 2.1 + side * 10) * 18;
      drawCutoutShape(
        ctx,
        () => {
          ctx.moveTo(baseX - 18, h + 10);
          ctx.quadraticCurveTo(baseX - 24 + sw, h * 0.78, baseX - 10 + sw * 1.2, h * 0.62);
          ctx.quadraticCurveTo(baseX + 10 + sw, h * 0.74, baseX + 18, h + 10);
          ctx.closePath();
        },
        { borderWidth: bw * 0.75, shadowDepth: sd },
        () => {
          ctx.fillStyle = '#10B981';
          ctx.fillRect(baseX - 60, h * 0.56, 120, h * 0.5);
        }
      );
    }
  } else if (backdropId === 'neve' || backdropId === 'natal') {
    // Front snowdrifts
    for (const sx of [w * 0.08, w * 0.92]) {
      drawCutoutShape(
        ctx,
        () => ctx.ellipse(sx + pxOff(parallaxX, 30), h * 0.88, 125, 58, 0, Math.PI, 0),
        { borderWidth: bw * 0.8, shadowDepth: sd },
        () => {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(sx - 140, h * 0.8, 280, 120);
        }
      );
    }
  }
}

function pxOff(px: number, amt: number) {
  return px * amt;
}

function drawFrontBush(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  sc: number,
  col: string,
  hi: string,
  bw: number,
  sd: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(sc, sc);
  drawCutoutShape(
    ctx,
    () => {
      ctx.arc(-55, 8, 38, 0, Math.PI * 2);
      ctx.arc(0, -18, 48, 0, Math.PI * 2);
      ctx.arc(58, 8, 36, 0, Math.PI * 2);
    },
    { borderWidth: bw * 0.85, shadowDepth: sd * 1.1 },
    () => {
      ctx.fillStyle = col;
      ctx.fillRect(-105, -80, 210, 130);
      ctx.fillStyle = hi;
      ctx.beginPath();
      ctx.arc(-10, -32, 26, 0, Math.PI * 2);
      ctx.fill();
    }
  );
  ctx.restore();
}

/**
 * Dynamic scene lighting overlay (Dia / Entardecer / Noite / Holofote)
 */
export function renderLightingOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  lighting: LightingId,
  spotX?: number,
  spotY?: number
) {
  if (lighting === 'dia') return;

  ctx.save();
  if (lighting === 'entardecer') {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(249, 115, 22, 0.20)');
    g.addColorStop(1, 'rgba(234, 88, 12, 0.12)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  } else if (lighting === 'noite') {
    ctx.fillStyle = 'rgba(15, 23, 52, 0.36)';
    ctx.fillRect(0, 0, w, h);
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.45, w * 0.18, w * 0.5, h * 0.5, w * 0.65);
    vig.addColorStop(0, 'rgba(255, 240, 180, 0.08)');
    vig.addColorStop(1, 'rgba(5, 8, 28, 0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  } else if (lighting === 'holofote') {
    const tx = spotX ?? w * 0.5;
    const ty = spotY ?? h * 0.56;
    ctx.fillStyle = 'rgba(12, 10, 26, 0.58)';
    ctx.fillRect(0, 0, w, h);

    // Cut warm theater cone
    ctx.globalCompositeOperation = 'lighter';
    const cone = ctx.createLinearGradient(tx, 0, tx, ty + 140);
    cone.addColorStop(0, 'rgba(255, 242, 190, 0.42)');
    cone.addColorStop(1, 'rgba(255, 242, 190, 0.06)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(tx - 46, -10);
    ctx.lineTo(tx + 46, -10);
    ctx.lineTo(tx + 175, h + 10);
    ctx.lineTo(tx - 175, h + 10);
    ctx.closePath();
    ctx.fill();

    const pool = ctx.createRadialGradient(tx, ty + 80, 10, tx, ty + 80, 165);
    pool.addColorStop(0, 'rgba(255, 245, 200, 0.36)');
    pool.addColorStop(1, 'rgba(255, 245, 200, 0)');
    ctx.fillStyle = pool;
    ctx.fillRect(tx - 180, ty - 80, 360, 340);
  }
  ctx.restore();
}

// ---------- Common Helpers ----------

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

function drawPineTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  sc: number,
  col1: string,
  col2: string,
  bw: number,
  sd: number
) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.scale(sc, sc);
  drawCutoutShape(
    ctx,
    () => ctx.rect(-10, -24, 20, 34),
    { borderWidth: bw * 0.55, shadowDepth: sd * 0.6 },
    () => {
      ctx.fillStyle = '#78350F';
      ctx.fillRect(-14, -28, 28, 42);
    }
  );
  for (let i = 0; i < 3; i++) {
    const yy = -24 - i * 38;
    const tw = 56 - i * 11;
    drawCutoutShape(
      ctx,
      () => {
        ctx.moveTo(0, yy - 58);
        ctx.lineTo(tw, yy);
        ctx.lineTo(-tw, yy);
        ctx.closePath();
      },
      { borderWidth: bw * 0.6, shadowDepth: sd * 0.7 },
      () => {
        ctx.fillStyle = i % 2 === 0 ? col1 : col2;
        ctx.fillRect(-70, yy - 66, 140, 74);
      }
    );
  }
  ctx.restore();
}

// ---------- 14 Backdrops ----------

function drawBosqueLayers(ctx: CanvasRenderingContext2D, w: number, h: number, time: number, bw: number, sd: number, px: number) {
  drawPaperCloud(ctx, w * 0.18 + Math.sin(time * 0.25) * 14 + px * 8, h * 0.18, 0.95, bw, sd);
  drawPaperCloud(ctx, w * 0.78 + Math.cos(time * 0.2) * 16 + px * 10, h * 0.16, 1.1, bw, sd);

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

  const treePositions = [
    { x: w * 0.08 + px * 26, y: h * 0.68, sc: 1.05, col: '#16A34A' },
    { x: w * 0.92 + px * 26, y: h * 0.7, sc: 1.12, col: '#15803D' },
  ];
  treePositions.forEach((tr) => {
    ctx.save();
    ctx.translate(tr.x, tr.y);
    ctx.scale(tr.sc, tr.sc);
    drawCutoutShape(ctx, () => ctx.rect(-12, -10, 24, 95), { borderWidth: bw * 0.75, shadowDepth: sd }, () => {
      ctx.fillStyle = '#92400E';
      ctx.fillRect(-16, -15, 32, 105);
    });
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
}

function drawPraiaLayers(ctx: CanvasRenderingContext2D, w: number, h: number, time: number, bw: number, sd: number, px: number) {
  drawPaperCloud(ctx, w * 0.25 + Math.sin(time * 0.25) * 14 + px * 8, h * 0.16, 1.0, bw, sd);
  drawPaperCloud(ctx, w * 0.75 + Math.cos(time * 0.2) * 14 + px * 8, h * 0.19, 0.85, bw, sd);

  // Bright Sun
  ctx.save();
  ctx.translate(w * 0.86 + px * 6, h * 0.16);
  drawCutoutShape(ctx, () => ctx.arc(0, 0, 44, 0, Math.PI * 2), { borderWidth: bw * 0.8, shadowDepth: sd * 0.6 }, () => {
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-52, -52, 104, 104);
  });
  ctx.restore();

  // Far Ocean Waves
  drawCutoutShape(
    ctx,
    () => {
      ctx.moveTo(-20, h);
      ctx.lineTo(-20, h * 0.6);
      for (let x = 0; x <= w + 40; x += 48) {
        ctx.lineTo(x, h * 0.6 + Math.sin(x * 0.016 + time * 1.4) * 9);
      }
      ctx.lineTo(w + 20, h);
      ctx.closePath();
    },
    { borderWidth: bw, shadowDepth: sd },
    () => {
      ctx.fillStyle = '#0284C7';
      ctx.fillRect(-20, h * 0.55, w + 40, h * 0.5);
    }
  );
  // Closer Turquoise Sea
  drawCutoutShape(
    ctx,
    () => {
      ctx.moveTo(-20, h);
      ctx.lineTo(-20, h * 0.69);
      for (let x = 0; x <= w + 40; x += 48) {
        ctx.lineTo(x, h * 0.69 + Math.sin(x * 0.02 + time * 1.9 + 1) * 7);
      }
      ctx.lineTo(w + 20, h);
      ctx.closePath();
    },
    { borderWidth: bw, shadowDepth: sd },
    () => {
      ctx.fillStyle = '#22D3EE';
      ctx.fillRect(-20, h * 0.64, w + 40, h * 0.4);
    }
  );

  // Colorful Beach Umbrella on Left
  ctx.save();
  ctx.translate(w * 0.14 + px * 24, h * 0.72);
  ctx.rotate(-0.18);
  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(0, 75);
  ctx.lineTo(0, -68);
  ctx.stroke();
  drawCutoutShape(
    ctx,
    () => ctx.arc(0, -60, 74, Math.PI, 0),
    { borderWidth: bw * 0.7, shadowDepth: sd },
    () => {
      ['#F43F5E', '#FFFBEB', '#38BDF8', '#FFFBEB', '#FACC15'].forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.fillRect(-78 + i * 32, -140, 32, 90);
      });
    }
  );
  ctx.restore();

  // Palm Tree on Right
  ctx.save();
  ctx.translate(w * 0.91 + px * 24, h * 0.8);
  ctx.strokeStyle = '#A16207';
  ctx.lineWidth = 18;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 10);
  ctx.quadraticCurveTo(-24, -120, -40, -240);
  ctx.stroke();
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.translate(-40, -240);
    ctx.rotate(-1.8 + i * 0.82 + Math.sin(time + i) * 0.05);
    drawCutoutShape(
      ctx,
      () => {
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(45, -24, 92, 6);
        ctx.quadraticCurveTo(45, 10, 0, 0);
        ctx.closePath();
      },
      { borderWidth: 3.5, shadowDepth: sd * 0.6 },
      () => {
        ctx.fillStyle = i % 2 === 0 ? '#16A34A' : '#22C55E';
        ctx.fillRect(-10, -35, 115, 55);
      }
    );
    ctx.restore();
  }
  ctx.restore();
}

function drawNeveLayers(ctx: CanvasRenderingContext2D, w: number, h: number, time: number, bw: number, sd: number, px: number) {
  drawPaperCloud(ctx, w * 0.22 + Math.sin(time * 0.2) * 10 + px * 8, h * 0.16, 1.0, bw, sd, '#F0F9FF');
  drawPaperCloud(ctx, w * 0.78 + Math.cos(time * 0.22) * 10 + px * 8, h * 0.2, 0.95, bw, sd, '#F0F9FF');

  drawCutoutShape(
    ctx,
    () => {
      ctx.moveTo(-20, h);
      ctx.lineTo(-20, h * 0.66);
      ctx.quadraticCurveTo(w * 0.3 + px * 16, h * 0.44, w * 0.62 + px * 16, h * 0.66);
      ctx.quadraticCurveTo(w * 0.88 + px * 16, h * 0.5, w + 20, h * 0.64);
      ctx.lineTo(w + 20, h);
      ctx.closePath();
    },
    { borderWidth: bw, shadowDepth: sd },
    () => {
      ctx.fillStyle = '#E0F2FE';
      ctx.fillRect(-30, h * 0.4, w + 60, h * 0.65);
    }
  );

  drawPineTree(ctx, w * 0.12 + px * 22, h * 0.78, 1.05, '#0F766E', '#14B8A6', bw, sd);
  drawPineTree(ctx, w * 0.22 + px * 18, h * 0.72, 0.82, '#0D9488', '#2DD4BF', bw, sd);
  drawPineTree(ctx, w * 0.86 + px * 22, h * 0.78, 1.1, '#0F766E', '#14B8A6', bw, sd);
}

function drawNatalLayers(ctx: CanvasRenderingContext2D, w: number, h: number, time: number, bw: number, sd: number, px: number) {
  // Snowy Window in Center Back
  ctx.save();
  ctx.translate(w * 0.22 + px * 10, h * 0.35);
  drawCutoutShape(ctx, () => ctx.rect(-82, -100, 164, 200), { borderWidth: bw * 0.9, shadowDepth: sd }, () => {
    ctx.fillStyle = '#1E3A8A';
    ctx.fillRect(-90, -110, 180, 220);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(28, -50, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFDF7';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(0, -100);
    ctx.lineTo(0, 100);
    ctx.moveTo(-82, 0);
    ctx.lineTo(82, 0);
    ctx.stroke();
  });
  ctx.restore();

  // Giant Decorated Christmas Tree
  const tx = w * 0.56 + px * 16;
  drawPineTree(ctx, tx, h * 0.8, 1.75, '#15803D', '#16A34A', bw, sd);
  // Star on top
  ctx.save();
  ctx.translate(tx, h * 0.8 - 270);
  drawCutoutShape(
    ctx,
    () => {
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 === 0 ? 28 : 12;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
    },
    { borderWidth: 4, shadowDepth: sd * 0.7 },
    () => {
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(-36, -36, 72, 72);
    }
  );
  ctx.restore();

  // Twinkling Paper Ornaments
  const ornCols = ['#F43F5E', '#FACC15', '#38BDF8', '#FFFFFF'];
  [
    [-38, -95],
    [32, -80],
    [-22, -165],
    [28, -150],
    [0, -210],
  ].forEach(([ox, oy], i) => {
    ctx.save();
    ctx.fillStyle = ornCols[i % ornCols.length];
    ctx.strokeStyle = '#FFFDF7';
    ctx.lineWidth = 2.5;
    const pulse = 1 + 0.14 * Math.sin(time * 4 + i);
    ctx.beginPath();
    ctx.arc(tx + ox, h * 0.8 + oy, 9 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  });
}

function drawFazendaLayers(ctx: CanvasRenderingContext2D, w: number, h: number, time: number, bw: number, sd: number, px: number) {
  drawPaperCloud(ctx, w * 0.18 + Math.sin(time * 0.25) * 12 + px * 8, h * 0.16, 0.95, bw, sd);
  drawPaperCloud(ctx, w * 0.78 + Math.cos(time * 0.2) * 12 + px * 8, h * 0.18, 0.9, bw, sd);

  drawCutoutShape(
    ctx,
    () => {
      ctx.moveTo(-20, h);
      ctx.lineTo(-20, h * 0.68);
      ctx.quadraticCurveTo(w * 0.3 + px * 16, h * 0.54, w * 0.7 + px * 16, h * 0.68);
      ctx.lineTo(w + 20, h * 0.62);
      ctx.lineTo(w + 20, h);
      ctx.closePath();
    },
    { borderWidth: bw, shadowDepth: sd },
    () => {
      ctx.fillStyle = '#65A30D';
      ctx.fillRect(-20, h * 0.5, w + 40, h * 0.55);
    }
  );

  // Red Barn
  ctx.save();
  ctx.translate(w * 0.28 + px * 18, h * 0.76);
  drawCutoutShape(
    ctx,
    () => {
      ctx.moveTo(-110, 20);
      ctx.lineTo(-110, -110);
      ctx.lineTo(-65, -175);
      ctx.lineTo(0, -198);
      ctx.lineTo(65, -175);
      ctx.lineTo(110, -110);
      ctx.lineTo(110, 20);
      ctx.closePath();
    },
    { borderWidth: bw * 0.85, shadowDepth: sd },
    () => {
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(-120, -210, 240, 240);
      // White X barn door
      ctx.fillStyle = '#991B1B';
      ctx.fillRect(-44, -85, 88, 105);
      ctx.strokeStyle = '#FFFDF7';
      ctx.lineWidth = 7;
      ctx.strokeRect(-44, -85, 88, 105);
      ctx.beginPath();
      ctx.moveTo(-44, -85);
      ctx.lineTo(44, 20);
      ctx.moveTo(44, -85);
      ctx.lineTo(-44, 20);
      ctx.stroke();
    }
  );
  ctx.restore();

  // Wooden Fence
  ctx.fillStyle = '#B45309';
  ctx.strokeStyle = '#FFFDF7';
  ctx.lineWidth = 3;
  ctx.fillRect(w * 0.45 + px * 22, h * 0.7, w * 0.56, 12);
  ctx.fillRect(w * 0.45 + px * 22, h * 0.74, w * 0.56, 12);
  for (let i = 0; i < 8; i++) {
    ctx.fillRect(w * 0.48 + i * 82 + px * 22, h * 0.65, 16, 120);
    ctx.strokeRect(w * 0.48 + i * 82 + px * 22, h * 0.65, 16, 120);
  }
}

function drawReinoLayers(ctx: CanvasRenderingContext2D, w: number, h: number, time: number, bw: number, sd: number, px: number) {
  drawPaperCloud(ctx, w * 0.22 + Math.sin(time * 0.22) * 14 + px * 8, h * 0.19, 1.0, bw, sd, '#FFFBEB');
  drawPaperCloud(ctx, w * 0.8 + Math.cos(time * 0.24) * 12 + px * 8, h * 0.22, 0.9, bw, sd, '#FFFBEB');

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

function drawCasteloInteriorLayers(ctx: CanvasRenderingContext2D, w: number, h: number, _time: number, bw: number, sd: number, px: number) {
  // Arched Royal Windows
  for (const wx of [w * 0.22, w * 0.5, w * 0.78]) {
    ctx.save();
    ctx.translate(wx + px * 8, h * 0.38);
    drawCutoutShape(
      ctx,
      () => {
        ctx.moveTo(-58, 160);
        ctx.lineTo(-58, -60);
        ctx.arc(0, -60, 58, Math.PI, 0);
        ctx.lineTo(58, 160);
        ctx.closePath();
      },
      { borderWidth: bw * 0.75, shadowDepth: sd * 0.8 },
      () => {
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(-70, -130, 140, 300);
        ctx.fillStyle = '#FDE047';
        ctx.beginPath();
        ctx.arc(18, -75, 22, 0, Math.PI * 2);
        ctx.fill();
      }
    );
    ctx.restore();
  }
  // Royal Red Carpet on floor backdrop
  drawCutoutShape(
    ctx,
    () => {
      ctx.moveTo(w * 0.38, h * 0.8);
      ctx.lineTo(w * 0.62, h * 0.8);
      ctx.lineTo(w * 0.78, h + 10);
      ctx.lineTo(w * 0.22, h + 10);
      ctx.closePath();
    },
    { borderWidth: 3.5, shadowDepth: 0.3 },
    () => {
      ctx.fillStyle = '#E11D48';
      ctx.fillRect(0, h * 0.78, w, h * 0.25);
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 6;
      ctx.stroke();
    }
  );
}

function drawOceanoLayers(ctx: CanvasRenderingContext2D, w: number, h: number, time: number, bw: number, sd: number, px: number) {
  for (let i = 0; i < 16; i++) {
    const bx = w * ((0.06 + i * 0.062) % 0.94) + Math.sin(time * 1.4 + i) * 12;
    const by = h * (0.78 - ((time * 0.09 + i * 0.16) % 0.7));
    const r = 6 + (i % 4) * 4;
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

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
}

function drawEspacoLayers(ctx: CanvasRenderingContext2D, w: number, h: number, time: number, bw: number, sd: number, px: number) {
  for (let i = 0; i < 28; i++) {
    const sx = w * ((0.04 + i * 0.036 + Math.sin(i * 5) * 0.02) % 0.96) + px * 6;
    const sy = h * (0.06 + ((i * 0.13) % 0.62));
    const sc = 0.65 + 0.4 * Math.sin(time * 2.5 + i);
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

  // Giant Ringed Saturn Planet
  ctx.save();
  ctx.translate(w * 0.22 + px * 12, h * 0.28);
  ctx.rotate(-0.2);
  drawCutoutShape(ctx, () => ctx.arc(0, 0, 68, 0, Math.PI * 2), { borderWidth: bw * 0.85, shadowDepth: sd }, () => {
    ctx.fillStyle = '#FB923C';
    ctx.fillRect(-75, -75, 150, 150);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-75, -18, 150, 22);
    ctx.fillStyle = '#F97316';
    ctx.fillRect(-75, 22, 150, 16);
  });
  drawCutoutShape(ctx, () => ctx.ellipse(0, 6, 118, 22, 0, 0, Math.PI), { borderWidth: bw * 0.55, shadowDepth: sd * 0.5 }, () => {
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(-125, -4, 250, 38);
  });
  ctx.restore();

  ctx.save();
  ctx.translate(w * 0.82 + px * 14, h * 0.25);
  drawCutoutShape(ctx, () => ctx.arc(0, 0, 34, 0, Math.PI * 2), { borderWidth: bw * 0.75, shadowDepth: sd }, () => {
    ctx.fillStyle = '#2DD4BF';
    ctx.fillRect(-40, -40, 80, 80);
  });
  ctx.restore();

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

function drawFlorestaNoiteLayers(ctx: CanvasRenderingContext2D, w: number, h: number, time: number, bw: number, sd: number, px: number) {
  // Full moon glow
  ctx.save();
  ctx.translate(w * 0.78 + px * 8, h * 0.2);
  drawCutoutShape(ctx, () => ctx.arc(0, 0, 46, 0, Math.PI * 2), { borderWidth: bw * 0.7, shadowDepth: sd * 0.6 }, () => {
    ctx.fillStyle = '#FEF9C3';
    ctx.fillRect(-52, -52, 104, 104);
  });
  ctx.restore();

  drawPineTree(ctx, w * 0.1 + px * 18, h * 0.8, 1.3, '#064E3B', '#065F46', bw, sd);
  drawPineTree(ctx, w * 0.24 + px * 14, h * 0.76, 1.0, '#065F46', '#047857', bw, sd);
  drawPineTree(ctx, w * 0.76 + px * 14, h * 0.76, 1.0, '#065F46', '#047857', bw, sd);
  drawPineTree(ctx, w * 0.9 + px * 18, h * 0.8, 1.35, '#064E3B', '#065F46', bw, sd);

  // Drifting fireflies
  for (let i = 0; i < 12; i++) {
    const fx = w * (0.15 + i * 0.065) + Math.sin(time * 1.4 + i * 1.7) * 28;
    const fy = h * (0.35 + (i % 4) * 0.1) + Math.cos(time * 1.8 + i) * 18;
    const glow = 0.5 + 0.5 * Math.sin(time * 4 + i * 2);
    ctx.save();
    ctx.fillStyle = '#FACC15';
    ctx.globalAlpha = 0.35 + glow * 0.65;
    ctx.beginPath();
    ctx.arc(fx, fy, 4 + glow * 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawCircoLayers(ctx: CanvasRenderingContext2D, w: number, h: number, time: number, bw: number, sd: number, px: number) {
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

function drawCidadeLayers(ctx: CanvasRenderingContext2D, w: number, h: number, time: number, bw: number, sd: number, px: number) {
  drawPaperCloud(ctx, w * 0.2 + Math.sin(time * 0.2) * 14 + px * 8, h * 0.15, 0.9, bw, sd);
  drawPaperCloud(ctx, w * 0.8 + Math.cos(time * 0.22) * 14 + px * 8, h * 0.17, 0.95, bw, sd);

  const houses = [
    { x: 0.12, hw: 112, hh: 185, wall: '#FB7185', roof: '#E11D48' },
    { x: 0.3, hw: 120, hh: 225, wall: '#FDE047', roof: '#F97316' },
    { x: 0.5, hw: 132, hh: 205, wall: '#5EEAD4', roof: '#0D9488' },
    { x: 0.7, hw: 118, hh: 245, wall: '#C4B5FD', roof: '#7C3AED' },
    { x: 0.89, hw: 114, hh: 190, wall: '#93C5FD', roof: '#2563EB' },
  ];
  houses.forEach((hs) => {
    const cx = w * hs.x + px * 16;
    const base = h * 0.81;
    drawCutoutShape(
      ctx,
      () => ctx.rect(cx - hs.hw / 2, base - hs.hh, hs.hw, hs.hh + 10),
      { borderWidth: bw * 0.7, shadowDepth: sd },
      () => {
        ctx.fillStyle = hs.wall;
        ctx.fillRect(cx - hs.hw / 2 - 4, base - hs.hh - 4, hs.hw + 8, hs.hh + 18);
        ctx.fillStyle = '#FFFBEB';
        ctx.fillRect(cx - 28, base - hs.hh + 34, 22, 26);
        ctx.fillRect(cx + 8, base - hs.hh + 34, 22, 26);
        ctx.fillStyle = '#78350F';
        ctx.fillRect(cx - 18, base - 64, 36, 68);
      }
    );
    drawCutoutShape(
      ctx,
      () => {
        ctx.moveTo(cx - hs.hw / 2 - 12, base - hs.hh);
        ctx.lineTo(cx, base - hs.hh - 54);
        ctx.lineTo(cx + hs.hw / 2 + 12, base - hs.hh);
        ctx.closePath();
      },
      { borderWidth: bw * 0.65, shadowDepth: sd * 0.7 },
      () => {
        ctx.fillStyle = hs.roof;
        ctx.fillRect(cx - hs.hw, base - hs.hh - 62, hs.hw * 2, 70);
      }
    );
  });
}

function drawEscolaLayers(ctx: CanvasRenderingContext2D, w: number, h: number, _time: number, bw: number, sd: number, px: number) {
  // Big chalkboard in center
  ctx.save();
  ctx.translate(w * 0.5 + px * 10, h * 0.38);
  drawCutoutShape(ctx, () => ctx.rect(-280, -135, 560, 270), { borderWidth: bw * 0.9, shadowDepth: sd }, () => {
    ctx.fillStyle = '#14532D';
    ctx.fillRect(-290, -145, 580, 290);
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 22;
    ctx.strokeRect(-280, -135, 560, 270);
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.font = '700 44px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('A B C   ·   1 2 3', 0, -28);
    ctx.font = '600 28px "Nunito", sans-serif';
    ctx.fillText('Hora da historinha!', 0, 38);
  });
  ctx.restore();
}

function drawCozinhaLayers(ctx: CanvasRenderingContext2D, w: number, h: number, _time: number, bw: number, sd: number, px: number) {
  // Checkered backsplash band
  ctx.save();
  const tileSize = 40;
  for (let y = h * 0.48; y < h * 0.82; y += tileSize) {
    for (let x = 0; x < w; x += tileSize) {
      const alt = (Math.floor(x / tileSize) + Math.floor(y / tileSize)) % 2 === 0;
      ctx.fillStyle = alt ? 'rgba(255,255,255,0.55)' : 'rgba(13,148,136,0.18)';
      ctx.fillRect(x, y, tileSize, tileSize);
    }
  }
  ctx.restore();

  // Window with sunny sky
  ctx.save();
  ctx.translate(w * 0.24 + px * 10, h * 0.34);
  drawCutoutShape(ctx, () => ctx.rect(-95, -90, 190, 180), { borderWidth: bw * 0.8, shadowDepth: sd }, () => {
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(-100, -96, 200, 192);
    ctx.strokeStyle = '#FFFDF7';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(0, -90);
    ctx.lineTo(0, 90);
    ctx.moveTo(-95, 0);
    ctx.lineTo(95, 0);
    ctx.stroke();
  });
  ctx.restore();

  // Cute Stove / Oven on right
  ctx.save();
  ctx.translate(w * 0.8 + px * 14, h * 0.66);
  drawCutoutShape(ctx, () => ctx.rect(-82, -76, 164, 152), { borderWidth: bw * 0.75, shadowDepth: sd }, () => {
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(-88, -82, 176, 164);
    ctx.fillStyle = '#334155';
    ctx.fillRect(-60, -24, 120, 82);
    ctx.fillStyle = '#0D9488';
    ctx.fillRect(-82, -76, 164, 24);
  });
  ctx.restore();
}

/**
 * Foreground Paper-Cutout Curtains + Scalloped Valance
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
    const open = settings.curtainOpen;
    const maxSpan = w * 0.52;
    const minSpan = w * 0.08;
    const span = maxSpan - (maxSpan - minSpan) * open;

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
