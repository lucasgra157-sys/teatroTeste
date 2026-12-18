import { PROP_BY_ID } from '../data/catalog';
import { PropId, StageProp, StudioSettings } from '../types/studio';
import { drawBrassBrad, drawCraftRope, drawCutoutShape } from './paperTextures';

export interface PropHitTarget {
  uid: string;
  x: number;
  y: number;
  r: number;
}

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

export function renderProp2D(
  ctx: CanvasRenderingContext2D,
  prop: StageProp,
  stageW: number,
  stageH: number,
  time: number,
  settings: StudioSettings,
  isSelected: boolean
): PropHitTarget {
  const def = PROP_BY_ID[prop.defId];
  const sc = prop.scale * def.baseScale * (Math.min(stageW / 1280, stageH / 720) * 1.1);
  const px = prop.x * stageW;
  const targetY = prop.y * stageH;
  const py = targetY + prop.dropY * (stageH * 0.9) + prop.tug * 20;

  const sway =
    0.07 * settings.swayAmount * Math.sin(time * 1.1 + prop.swayPhase) +
    prop.tug * 0.09 * Math.sin(time * 6.5);

  const bw = 6 * settings.paperBorder;
  const sd = settings.paperShadow;
  const cutOpts = { borderWidth: bw, shadowDepth: sd };

  // Anchor top of prop where the string ties on
  const attachOffsetY = getPropTopOffset(prop.defId) * sc;
  const attachX = px - Math.sin(sway) * attachOffsetY;
  const attachY = py + Math.cos(sway) * attachOffsetY;

  if (settings.showStrings) {
    drawCraftRope(
      ctx,
      px,
      -8,
      attachX,
      attachY,
      settings.ropeThickness * 0.9,
      Math.sin(time * 1.2 + prop.swayPhase) * 4,
      '#EAD6B8'
    );
  }

  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(sway);
  ctx.scale(sc * prop.flip, sc);

  if (isSelected && prop.ropeDown && prop.dropY > -0.2) {
    ctx.save();
    ctx.scale(prop.flip, 1);
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  drawPropArtwork(ctx, prop.defId, time, cutOpts);
  if (settings.showStrings) {
    drawBrassBrad(ctx, 0, getPropTopOffset(prop.defId) + 4, 3.8);
  }

  ctx.restore();

  return {
    uid: prop.uid,
    x: px,
    y: py,
    r: 52 * sc,
  };
}

function getPropTopOffset(id: PropId): number {
  switch (id) {
    case 'arvore':
    case 'castelo':
      return -58;
    case 'balao':
      return -46;
    case 'foguete':
      return -54;
    case 'arcoiris':
      return -34;
    default:
      return -40;
  }
}

function drawPropArtwork(
  ctx: CanvasRenderingContext2D,
  id: PropId,
  time: number,
  cutOpts: { borderWidth: number; shadowDepth: number }
) {
  if (id === 'sol') {
    // Sun rays outer paper layer
    drawCutoutShape(
      ctx,
      () => starPath(ctx, 0, 0, 48, 33, 12, time * 0.25),
      cutOpts,
      () => {
        ctx.fillStyle = '#FB923C';
        ctx.fillRect(-55, -55, 110, 110);
      }
    );
    // Sun center circle
    drawCutoutShape(
      ctx,
      () => ctx.arc(0, 0, 31, 0, Math.PI * 2),
      { borderWidth: cutOpts.borderWidth * 0.7, shadowDepth: cutOpts.shadowDepth * 0.7 },
      () => {
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(-36, -36, 72, 72);
        // Cute face
        ctx.fillStyle = '#78350F';
        ctx.beginPath();
        ctx.arc(-10, -4, 3.2, 0, Math.PI * 2);
        ctx.arc(10, -4, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(244, 63, 94, 0.45)';
        ctx.beginPath();
        ctx.arc(-17, 4, 4.5, 0, Math.PI * 2);
        ctx.arc(17, 4, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 3, 9, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    );
  } else if (id === 'nuvem') {
    // Paper raindrops hanging by tiny threads below cloud
    for (let i = -1; i <= 1; i++) {
      const rx = i * 22;
      const ry = 36 + Math.sin(time * 2.5 + i) * 4;
      ctx.strokeStyle = '#E5D5BA';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(rx, 16);
      ctx.lineTo(rx, ry);
      ctx.stroke();
      drawCutoutShape(
        ctx,
        () => {
          ctx.moveTo(rx, ry - 7);
          ctx.quadraticCurveTo(rx + 8, ry + 3, rx, ry + 8);
          ctx.quadraticCurveTo(rx - 8, ry + 3, rx, ry - 7);
          ctx.closePath();
        },
        { borderWidth: 2.5, shadowDepth: 0.4 },
        () => {
          ctx.fillStyle = '#38BDF8';
          ctx.fillRect(rx - 10, ry - 10, 20, 22);
        }
      );
    }
    drawCutoutShape(
      ctx,
      () => {
        ctx.moveTo(-36, 18);
        ctx.arc(-26, 4, 18, Math.PI * 0.65, Math.PI * 1.65);
        ctx.arc(-4, -10, 24, Math.PI * 1.05, Math.PI * 1.9);
        ctx.arc(24, 0, 20, Math.PI * 1.35, Math.PI * 0.45);
        ctx.lineTo(-36, 18);
        ctx.closePath();
      },
      cutOpts,
      () => {
        ctx.fillStyle = '#F0F9FF';
        ctx.fillRect(-55, -45, 110, 75);
        ctx.fillStyle = '#BAE6FD';
        ctx.fillRect(-55, 8, 110, 20);
        ctx.fillStyle = '#0369A1';
        ctx.beginPath();
        ctx.arc(-10, 2, 2.8, 0, Math.PI * 2);
        ctx.arc(10, 2, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0369A1';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, 5, 6, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    );
  } else if (id === 'lua') {
    drawCutoutShape(
      ctx,
      () => {
        ctx.arc(0, 0, 38, -Math.PI * 0.42, Math.PI * 0.58, false);
        ctx.quadraticCurveTo(-2, 8, 4, -36);
        ctx.closePath();
      },
      cutOpts,
      () => {
        ctx.fillStyle = '#FDE047';
        ctx.fillRect(-45, -45, 90, 90);
        ctx.fillStyle = '#F59E0B';
        ctx.globalAlpha = 0.28;
        ctx.beginPath();
        ctx.arc(16, 10, 6, 0, Math.PI * 2);
        ctx.arc(22, -12, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    );
    // Dangling tiny star
    drawCutoutShape(
      ctx,
      () => starPath(ctx, -18, 8, 11, 4.8, 5, time * 0.5),
      { borderWidth: 3, shadowDepth: cutOpts.shadowDepth * 0.6 },
      () => {
        ctx.fillStyle = '#FFFBEB';
        ctx.fillRect(-32, -6, 28, 28);
      }
    );
  } else if (id === 'estrela') {
    drawCutoutShape(
      ctx,
      () => starPath(ctx, 0, 0, 44, 20, 5, -Math.PI / 2),
      cutOpts,
      () => {
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(-50, -50, 100, 100);
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        starPath(ctx, 0, 0, 26, 12, 5, -Math.PI / 2);
        ctx.fill();
        ctx.fillStyle = '#78350F';
        ctx.beginPath();
        ctx.arc(-7, -2, 2.6, 0, Math.PI * 2);
        ctx.arc(7, -2, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, 3, 6, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    );
  } else if (id === 'arcoiris') {
    drawCutoutShape(
      ctx,
      () => {
        ctx.arc(0, 20, 58, Math.PI, 0, false);
        ctx.arc(0, 20, 24, 0, Math.PI, true);
        ctx.closePath();
      },
      cutOpts,
      () => {
        const bands = ['#EF4444', '#F97316', '#FACC15', '#22C55E', '#3B82F6', '#A855F7'];
        bands.forEach((col, i) => {
          ctx.strokeStyle = col;
          ctx.lineWidth = 6.2;
          ctx.beginPath();
          ctx.arc(0, 20, 55 - i * 5.6, Math.PI, 0, false);
          ctx.stroke();
        });
      }
    );
    // Two little clouds at the ends
    for (const sx of [-42, 42]) {
      drawCutoutShape(
        ctx,
        () => {
          ctx.arc(sx, 20, 14, 0, Math.PI * 2);
          ctx.arc(sx - 10, 22, 10, 0, Math.PI * 2);
          ctx.arc(sx + 10, 22, 10, 0, Math.PI * 2);
        },
        { borderWidth: 3.5, shadowDepth: cutOpts.shadowDepth * 0.6 },
        () => {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(sx - 24, 4, 48, 34);
        }
      );
    }
  } else if (id === 'arvore') {
    // Trunk
    drawCutoutShape(
      ctx,
      () => roundRectPath(ctx, -11, 4, 22, 52, 5),
      cutOpts,
      () => {
        ctx.fillStyle = '#92400E';
        ctx.fillRect(-15, 0, 30, 60);
        ctx.fillStyle = '#B45309';
        ctx.fillRect(-4, 4, 8, 52);
      }
    );
    // Layered green canopy
    drawCutoutShape(
      ctx,
      () => {
        ctx.arc(0, -18, 32, 0, Math.PI * 2);
        ctx.arc(-24, -4, 22, 0, Math.PI * 2);
        ctx.arc(24, -4, 22, 0, Math.PI * 2);
        ctx.arc(0, -40, 24, 0, Math.PI * 2);
      },
      cutOpts,
      () => {
        ctx.fillStyle = '#22C55E';
        ctx.fillRect(-55, -70, 110, 95);
        ctx.fillStyle = '#4ADE80';
        ctx.beginPath();
        ctx.arc(-8, -32, 20, 0, Math.PI * 2);
        ctx.fill();
        // Little red apples
        [
          [-18, -10],
          [16, -24],
          [4, 2],
        ].forEach(([ax, ay]) => {
          ctx.fillStyle = '#EF4444';
          ctx.beginPath();
          ctx.arc(ax, ay, 5, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    );
  } else if (id === 'castelo') {
    // Main castle wall + side towers
    drawCutoutShape(
      ctx,
      () => {
        roundRectPath(ctx, -44, -22, 22, 74, 4);
        roundRectPath(ctx, 22, -22, 22, 74, 4);
        roundRectPath(ctx, -24, -6, 48, 58, 4);
        roundRectPath(ctx, -12, -38, 24, 40, 4);
      },
      cutOpts,
      () => {
        ctx.fillStyle = '#C4B5FD';
        ctx.fillRect(-50, -45, 100, 105);
        ctx.fillStyle = '#A78BFA';
        ctx.fillRect(-44, -22, 22, 74);
        ctx.fillRect(22, -22, 22, 74);
        // Wooden arched door
        ctx.fillStyle = '#78350F';
        ctx.beginPath();
        ctx.moveTo(-11, 52);
        ctx.lineTo(-11, 28);
        ctx.arc(0, 28, 11, Math.PI, 0);
        ctx.lineTo(11, 52);
        ctx.closePath();
        ctx.fill();
        // Gold windows
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(-36, -6, 7, 11);
        ctx.fillRect(29, -6, 7, 11);
        ctx.fillRect(-4, -28, 8, 12);
      }
    );
    // Pointy roofs
    [
      [-33, -22, 16, 24, '#F43F5E'],
      [33, -22, 16, 24, '#F43F5E'],
      [0, -38, 18, 28, '#EC4899'],
    ].forEach(([rx, ry, rw, rh, col]) => {
      drawCutoutShape(
        ctx,
        () => {
          ctx.moveTo((rx as number) - (rw as number), ry as number);
          ctx.lineTo(rx as number, (ry as number) - (rh as number));
          ctx.lineTo((rx as number) + (rw as number), ry as number);
          ctx.closePath();
        },
        { borderWidth: 3.5, shadowDepth: cutOpts.shadowDepth * 0.6 },
        () => {
          ctx.fillStyle = col as string;
          ctx.fillRect(-60, -80, 120, 70);
        }
      );
    });
  } else if (id === 'balao') {
    drawCutoutShape(
      ctx,
      () => {
        ctx.ellipse(0, -6, 30, 38, 0, 0, Math.PI * 2);
        ctx.moveTo(-6, 32);
        ctx.lineTo(6, 32);
        ctx.lineTo(0, 40);
        ctx.closePath();
      },
      cutOpts,
      () => {
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(-40, -50, 80, 96);
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.ellipse(-6, -6, 12, 36, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath();
        ctx.ellipse(-12, -20, 6, 12, -0.35, 0, Math.PI * 2);
        ctx.fill();
      }
    );
  } else if (id === 'presente') {
    drawCutoutShape(
      ctx,
      () => roundRectPath(ctx, -34, -22, 68, 56, 7),
      cutOpts,
      () => {
        ctx.fillStyle = '#F43F5E';
        ctx.fillRect(-40, -28, 80, 68);
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(-8, -28, 16, 68);
        ctx.fillRect(-40, -2, 80, 14);
      }
    );
    // Lid + Bow
    drawCutoutShape(
      ctx,
      () => roundRectPath(ctx, -38, -32, 76, 16, 5),
      cutOpts,
      () => {
        ctx.fillStyle = '#FB7185';
        ctx.fillRect(-42, -36, 84, 24);
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(-8, -36, 16, 24);
      }
    );
    drawCutoutShape(
      ctx,
      () => {
        ctx.ellipse(-12, -38, 12, 7, -0.4, 0, Math.PI * 2);
        ctx.ellipse(12, -38, 12, 7, 0.4, 0, Math.PI * 2);
      },
      { borderWidth: 3.5, shadowDepth: cutOpts.shadowDepth * 0.6 },
      () => {
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(-30, -50, 60, 24);
      }
    );
  } else if (id === 'foguete') {
    // Flame
    const flameLen = 22 + Math.sin(time * 16) * 5;
    drawCutoutShape(
      ctx,
      () => {
        ctx.moveTo(-11, 26);
        ctx.quadraticCurveTo(0, 26 + flameLen, 11, 26);
        ctx.closePath();
      },
      { borderWidth: 3, shadowDepth: 0.4 },
      () => {
        ctx.fillStyle = '#F97316';
        ctx.fillRect(-15, 22, 30, 35);
        ctx.fillStyle = '#FDE047';
        ctx.beginPath();
        ctx.arc(0, 29, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    );
    // Side fins
    for (const s of [-1, 1]) {
      drawCutoutShape(
        ctx,
        () => {
          ctx.moveTo(s * 16, 6);
          ctx.lineTo(s * 34, 26);
          ctx.lineTo(s * 16, 26);
          ctx.closePath();
        },
        cutOpts,
        () => {
          ctx.fillStyle = '#EF4444';
          ctx.fillRect(-40, 0, 80, 34);
        }
      );
    }
    // Rocket body
    drawCutoutShape(
      ctx,
      () => {
        ctx.moveTo(0, -52);
        ctx.quadraticCurveTo(24, -20, 18, 26);
        ctx.lineTo(-18, 26);
        ctx.quadraticCurveTo(-24, -20, 0, -52);
        ctx.closePath();
      },
      cutOpts,
      () => {
        ctx.fillStyle = '#F8FAFC';
        ctx.fillRect(-26, -56, 52, 86);
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(-26, -56, 52, 24);
        ctx.fillStyle = '#0EA5E9';
        ctx.beginPath();
        ctx.arc(0, -10, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    );
  } else if (id === 'coroa') {
    drawCutoutShape(
      ctx,
      () => {
        ctx.moveTo(-36, 20);
        ctx.lineTo(-42, -22);
        ctx.lineTo(-18, -4);
        ctx.lineTo(0, -34);
        ctx.lineTo(18, -4);
        ctx.lineTo(42, -22);
        ctx.lineTo(36, 20);
        ctx.closePath();
      },
      cutOpts,
      () => {
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(-48, -40, 96, 66);
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(-48, 8, 96, 16);
        ['#EF4444', '#14B8A6', '#3B82F6'].forEach((c, i) => {
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.arc(-20 + i * 20, 0, 5.5, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    );
  } else if (id === 'livro') {
    drawCutoutShape(
      ctx,
      () => roundRectPath(ctx, -44, -26, 88, 56, 7),
      cutOpts,
      () => {
        ctx.fillStyle = '#0D9488';
        ctx.fillRect(-48, -30, 96, 64);
        ctx.fillStyle = '#FFFDF7';
        roundRectPath(ctx, -38, -21, 36, 44, 3);
        roundRectPath(ctx, 2, -21, 36, 44, 3);
        ctx.fill();
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 2;
        for (let y = -10; y <= 14; y += 8) {
          ctx.beginPath();
          ctx.moveTo(-31, y);
          ctx.lineTo(-9, y);
          ctx.moveTo(9, y);
          ctx.lineTo(31, y);
          ctx.stroke();
        }
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        starPath(ctx, 20, -10, 7, 3, 5, 0);
        ctx.fill();
      }
    );
  } else if (id === 'maca') {
    drawCutoutShape(
      ctx,
      () => {
        ctx.moveTo(0, -24);
        ctx.bezierCurveTo(22, -38, 40, -12, 32, 14);
        ctx.bezierCurveTo(24, 36, 6, 36, 0, 28);
        ctx.bezierCurveTo(-6, 36, -24, 36, -32, 14);
        ctx.bezierCurveTo(-40, -12, -22, -38, 0, -24);
        ctx.closePath();
      },
      cutOpts,
      () => {
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(-42, -40, 84, 80);
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath();
        ctx.ellipse(-14, -8, 6, 12, -0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    );
    // Leaf
    drawCutoutShape(
      ctx,
      () => ctx.ellipse(11, -34, 12, 6, -0.5, 0, Math.PI * 2),
      { borderWidth: 3, shadowDepth: 0.4 },
      () => {
        ctx.fillStyle = '#22C55E';
        ctx.fillRect(-5, -45, 32, 24);
      }
    );
  } else if (id === 'raio') {
    drawCutoutShape(
      ctx,
      () => starPath(ctx, 0, 0, 46, 24, 8, time * 0.4),
      cutOpts,
      () => {
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(-52, -52, 104, 104);
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        starPath(ctx, 0, 0, 26, 13, 8, time * 0.4 + 0.2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 18px "Fredoka", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('POP!', 0, 1);
      }
    );
  }
}
