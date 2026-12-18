import { PROP_BY_ID } from '../data/catalog';
import { PropId, StageProp, StudioSettings } from '../types/studio';
import { drawBrassBrad, drawCraftRope, drawCutoutShape } from './paperTextures';

export interface PropHitTarget {
  uid: string;
  x: number;
  y: number;
  r: number;
}

function starPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, ro: number, ri: number, pts = 5, rot = -Math.PI / 2) {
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

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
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
  const def = PROP_BY_ID[prop.defId] || PROP_BY_ID.sol;
  const sc = prop.scale * def.baseScale * (Math.min(stageW / 1280, stageH / 720) * 1.1);
  const px = prop.x * stageW;
  const targetY = prop.y * stageH;
  const py = targetY + prop.dropY * (stageH * 0.92) + prop.tug * 20;

  const drawRope = (prop.scriptRopeVisible ?? true) && settings.showStrings;
  const sway =
    (drawRope ? 0.065 : 0.012) * settings.swayAmount * Math.sin(time * 1.1 + prop.swayPhase) +
    prop.tug * 0.09 * Math.sin(time * 6.5);

  const bw = 6 * settings.paperBorder;
  const sd = settings.paperShadow;
  const cutOpts = { borderWidth: bw, shadowDepth: sd };

  const attachOffsetY = getPropTopOffset(prop.defId) * sc;
  const attachX = px - Math.sin(sway) * attachOffsetY;
  const attachY = py + Math.cos(sway) * attachOffsetY;

  if (drawRope) {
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
  ctx.rotate(prop.defId === 'gangorra' ? (prop.tilt ?? Math.sin(time * 2.2) * 0.24) : sway);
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

  drawPropArtwork(ctx, prop.defId, time, cutOpts, prop);
  if (drawRope) {
    drawBrassBrad(ctx, 0, getPropTopOffset(prop.defId) + 4, 3.8);
  }

  ctx.restore();

  return { uid: prop.uid, x: px, y: py, r: 52 * sc };
}

function getPropTopOffset(id: PropId): number {
  switch (id) {
    case 'arvore':
    case 'castelo':
    case 'porta':
    case 'escada':
    case 'trono':
      return -58;
    case 'balao':
    case 'balao_mao':
    case 'balanco':
      return -48;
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
  cutOpts: { borderWidth: number; shadowDepth: number },
  prop: StageProp
) {
  const open = prop.openProgress ?? 0;

  if (id === 'sol') {
    drawCutoutShape(ctx, () => starPath(ctx, 0, 0, 48, 33, 12, time * 0.25), cutOpts, () => {
      ctx.fillStyle = '#FB923C';
      ctx.fillRect(-55, -55, 110, 110);
    });
    drawCutoutShape(ctx, () => ctx.arc(0, 0, 31, 0, Math.PI * 2), { borderWidth: cutOpts.borderWidth * 0.7, shadowDepth: cutOpts.shadowDepth * 0.7 }, () => {
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(-36, -36, 72, 72);
      ctx.fillStyle = '#78350F';
      ctx.beginPath();
      ctx.arc(-10, -4, 3.2, 0, Math.PI * 2);
      ctx.arc(10, -4, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 3, 9, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    });
  } else if (id === 'nuvem' || id === 'nuvem_chao') {
    const sc = id === 'nuvem_chao' ? 1.4 : 1;
    ctx.save();
    ctx.scale(sc, id === 'nuvem_chao' ? 0.8 : 1);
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
        if (id === 'nuvem') {
          ctx.fillStyle = '#0369A1';
          ctx.beginPath();
          ctx.arc(-10, 2, 2.8, 0, Math.PI * 2);
          ctx.arc(10, 2, 2.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#0369A1';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(0, 5, 6, 0.15 * Math.PI, 0.85 * Math.PI);
          ctx.stroke();
        }
      }
    );
    ctx.restore();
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
      }
    );
  } else if (id === 'estrela') {
    drawCutoutShape(ctx, () => starPath(ctx, 0, 0, 44, 20, 5, -Math.PI / 2), cutOpts, () => {
      ctx.fillStyle = prop.tintColor || '#FACC15';
      ctx.fillRect(-50, -50, 100, 100);
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      starPath(ctx, 0, 0, 24, 11, 5, -Math.PI / 2);
      ctx.fill();
    });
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
        ['#EF4444', '#F97316', '#FACC15', '#22C55E', '#3B82F6', '#A855F7'].forEach((col, i) => {
          ctx.strokeStyle = col;
          ctx.lineWidth = 6.2;
          ctx.beginPath();
          ctx.arc(0, 20, 55 - i * 5.6, Math.PI, 0, false);
          ctx.stroke();
        });
      }
    );
  } else if (id === 'arvore') {
    drawCutoutShape(ctx, () => roundRectPath(ctx, -11, 4, 22, 52, 5), cutOpts, () => {
      ctx.fillStyle = '#92400E';
      ctx.fillRect(-15, 0, 30, 60);
    });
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
        ctx.fillStyle = '#EF4444';
        [[-18, -10], [16, -24], [4, 2]].forEach(([ax, ay]) => {
          ctx.beginPath();
          ctx.arc(ax, ay, 5, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    );
  } else if (id === 'castelo') {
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
        ctx.fillStyle = '#78350F';
        ctx.fillRect(-10, 24, 20, 28);
      }
    );
  } else if (id === 'balao' || id === 'balao_mao') {
    if (id === 'balao_mao') {
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 36);
      ctx.quadraticCurveTo(8, 58, 0, 74);
      ctx.stroke();
    }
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
        ctx.fillStyle = prop.tintColor || (id === 'balao_mao' ? '#EC4899' : '#EF4444');
        ctx.fillRect(-40, -50, 80, 96);
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.ellipse(-6, -6, 12, 36, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    );
  } else if (id === 'presente') {
    drawCutoutShape(ctx, () => roundRectPath(ctx, -34, -22, 68, 56, 7), cutOpts, () => {
      ctx.fillStyle = prop.tintColor || '#F43F5E';
      ctx.fillRect(-40, -28, 80, 68);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(-8, -28, 16, 68);
      ctx.fillRect(-40, -2, 80, 14);
    });
    // Animated opening lid!
    ctx.save();
    ctx.translate(-34, -26);
    ctx.rotate(-open * 1.1);
    ctx.translate(34, 26);
    drawCutoutShape(ctx, () => roundRectPath(ctx, -38, -32, 76, 16, 5), cutOpts, () => {
      ctx.fillStyle = '#FB7185';
      ctx.fillRect(-42, -36, 84, 24);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(-8, -36, 16, 24);
    });
    drawCutoutShape(
      ctx,
      () => {
        ctx.ellipse(-12, -38, 12, 7, -0.4, 0, Math.PI * 2);
        ctx.ellipse(12, -38, 12, 7, 0.4, 0, Math.PI * 2);
      },
      { borderWidth: 3, shadowDepth: 0.5 },
      () => {
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(-30, -50, 60, 24);
      }
    );
    ctx.restore();
  } else if (id === 'bau') {
    drawCutoutShape(ctx, () => roundRectPath(ctx, -40, -8, 80, 42, 6), cutOpts, () => {
      ctx.fillStyle = '#92400E';
      ctx.fillRect(-44, -12, 88, 50);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(-44, 4, 88, 8);
      ctx.fillRect(-9, -4, 18, 22);
    });
    if (open > 0.1) {
      ctx.save();
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(0, -10, 22 * open, Math.PI, 0);
      ctx.fill();
      ctx.restore();
    }
    ctx.save();
    ctx.translate(-38, -8);
    ctx.rotate(-open * 1.15);
    ctx.translate(38, 8);
    drawCutoutShape(ctx, () => roundRectPath(ctx, -42, -26, 84, 22, 9), cutOpts, () => {
      ctx.fillStyle = '#B45309';
      ctx.fillRect(-46, -30, 92, 30);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(-46, -16, 92, 6);
    });
    ctx.restore();
  } else if (id === 'foguete') {
    const flameLen = 22 + Math.sin(time * 16) * 5;
    drawCutoutShape(ctx, () => { ctx.moveTo(-11, 26); ctx.quadraticCurveTo(0, 26 + flameLen, 11, 26); ctx.closePath(); }, { borderWidth: 3, shadowDepth: 0.4 }, () => {
      ctx.fillStyle = '#F97316'; ctx.fillRect(-15, 22, 30, 35);
    });
    for (const s of [-1, 1]) {
      drawCutoutShape(ctx, () => { ctx.moveTo(s * 16, 6); ctx.lineTo(s * 34, 26); ctx.lineTo(s * 16, 26); ctx.closePath(); }, cutOpts, () => {
        ctx.fillStyle = '#EF4444'; ctx.fillRect(-40, 0, 80, 34);
      });
    }
    drawCutoutShape(ctx, () => { ctx.moveTo(0, -52); ctx.quadraticCurveTo(24, -20, 18, 26); ctx.lineTo(-18, 26); ctx.quadraticCurveTo(-24, -20, 0, -52); ctx.closePath(); }, cutOpts, () => {
      ctx.fillStyle = '#F8FAFC'; ctx.fillRect(-26, -56, 52, 86);
      ctx.fillStyle = '#EF4444'; ctx.fillRect(-26, -56, 52, 24);
      ctx.fillStyle = '#0EA5E9'; ctx.beginPath(); ctx.arc(0, -10, 11, 0, Math.PI * 2); ctx.fill();
    });
  } else if (id === 'coroa') {
    drawCutoutShape(ctx, () => { ctx.moveTo(-36, 20); ctx.lineTo(-42, -22); ctx.lineTo(-18, -4); ctx.lineTo(0, -34); ctx.lineTo(18, -4); ctx.lineTo(42, -22); ctx.lineTo(36, 20); ctx.closePath(); }, cutOpts, () => {
      ctx.fillStyle = '#FACC15'; ctx.fillRect(-48, -40, 96, 66);
      ['#EF4444', '#14B8A6', '#3B82F6'].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(-20 + i * 20, 0, 5.5, 0, Math.PI * 2); ctx.fill(); });
    });
  } else if (id === 'livro' || id === 'livro_gigante') {
    const s = id === 'livro_gigante' ? 1.25 : 1;
    ctx.save(); ctx.scale(s, s);
    drawCutoutShape(ctx, () => roundRectPath(ctx, -44, -26, 88, 56, 7), cutOpts, () => {
      ctx.fillStyle = '#0D9488'; ctx.fillRect(-48, -30, 96, 64);
      ctx.fillStyle = '#FFFDF7';
      roundRectPath(ctx, -38, -21, 36, 44, 3);
      roundRectPath(ctx, 2, -21, 36, 44, 3);
      ctx.fill();
      ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 2;
      for (let y = -10; y <= 14; y += 8) {
        ctx.beginPath(); ctx.moveTo(-31, y); ctx.lineTo(-9, y); ctx.moveTo(9, y); ctx.lineTo(31, y); ctx.stroke();
      }
      if (open > 0.2) {
        ctx.fillStyle = '#FACC15';
        ctx.beginPath(); starPath(ctx, 0, -28 - open * 16, 12, 5, 5, time); ctx.fill();
      }
    });
    ctx.restore();
  } else if (id === 'maca') {
    drawCutoutShape(ctx, () => { ctx.moveTo(0, -24); ctx.bezierCurveTo(22, -38, 40, -12, 32, 14); ctx.bezierCurveTo(24, 36, 6, 36, 0, 28); ctx.bezierCurveTo(-6, 36, -24, 36, -32, 14); ctx.bezierCurveTo(-40, -12, -22, -38, 0, -24); ctx.closePath(); }, cutOpts, () => {
      ctx.fillStyle = prop.tintColor || '#EF4444'; ctx.fillRect(-42, -40, 84, 80);
    });
    drawCutoutShape(ctx, () => ctx.ellipse(11, -34, 12, 6, -0.5, 0, Math.PI * 2), { borderWidth: 3, shadowDepth: 0.4 }, () => {
      ctx.fillStyle = '#22C55E'; ctx.fillRect(-5, -45, 32, 24);
    });
  } else if (id === 'raio') {
    drawCutoutShape(ctx, () => starPath(ctx, 0, 0, 46, 24, 8, time * 0.4), cutOpts, () => {
      ctx.fillStyle = '#FACC15'; ctx.fillRect(-52, -52, 104, 104);
      ctx.fillStyle = '#EF4444'; ctx.beginPath(); starPath(ctx, 0, 0, 26, 13, 8, time * 0.4 + 0.2); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.font = '700 18px "Fredoka", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('POP!', 0, 1);
    });
  } else if (id === 'guardachuva') {
    ctx.strokeStyle = '#78350F'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(0, 32); ctx.arc(-9, 32, 9, 0, Math.PI); ctx.stroke();
    drawCutoutShape(ctx, () => ctx.arc(0, -4, 42, Math.PI, 0), cutOpts, () => {
      ['#F43F5E', '#FFFBEB', '#38BDF8', '#FFFBEB'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(-46 + i * 24, -50, 24, 52); });
    });
  } else if (id === 'varinha') {
    ctx.save(); ctx.rotate(-0.55);
    drawCutoutShape(ctx, () => roundRectPath(ctx, -4, -10, 8, 56, 3), { borderWidth: 3, shadowDepth: 0.5 }, () => {
      ctx.fillStyle = '#1E1B2E'; ctx.fillRect(-6, -12, 12, 60);
    });
    drawCutoutShape(ctx, () => starPath(ctx, 0, -18, 18, 8, 5, time), cutOpts, () => {
      ctx.fillStyle = '#FACC15'; ctx.fillRect(-22, -40, 44, 44);
    });
    ctx.restore();
  } else if (id === 'espada') {
    ctx.save(); ctx.rotate(-0.45);
    drawCutoutShape(ctx, () => { ctx.moveTo(0, -46); ctx.lineTo(9, 10); ctx.lineTo(-9, 10); ctx.closePath(); }, cutOpts, () => {
      ctx.fillStyle = '#CBD5E1'; ctx.fillRect(-14, -52, 28, 66);
    });
    drawCutoutShape(ctx, () => roundRectPath(ctx, -20, 8, 40, 9, 4), { borderWidth: 3, shadowDepth: 0.5 }, () => {
      ctx.fillStyle = '#FACC15'; ctx.fillRect(-24, 4, 48, 16);
    });
    drawCutoutShape(ctx, () => roundRectPath(ctx, -5, 16, 10, 22, 3), { borderWidth: 3, shadowDepth: 0.5 }, () => {
      ctx.fillStyle = '#78350F'; ctx.fillRect(-8, 14, 16, 26);
    });
    ctx.restore();
  } else if (id === 'mapa') {
    const w = 44 + 48 * Math.max(0.45, open);
    drawCutoutShape(ctx, () => roundRectPath(ctx, -w / 2, -28, w, 56, 5), cutOpts, () => {
      ctx.fillStyle = '#FEF3C7'; ctx.fillRect(-w, -32, w * 2, 64);
      ctx.strokeStyle = '#92400E'; ctx.lineWidth = 2.6; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(-w * 0.35, 12); ctx.quadraticCurveTo(0, -14, w * 0.25, 0); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = '#DC2626'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(w * 0.18, -8); ctx.lineTo(w * 0.32, 8); ctx.moveTo(w * 0.32, -8); ctx.lineTo(w * 0.18, 8); ctx.stroke();
    });
  } else if (id === 'microfone') {
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, 48); ctx.moveTo(-18, 48); ctx.lineTo(18, 48); ctx.stroke();
    drawCutoutShape(ctx, () => ctx.ellipse(0, -24, 14, 18, 0, 0, Math.PI * 2), cutOpts, () => {
      ctx.fillStyle = '#94A3B8'; ctx.fillRect(-18, -46, 36, 44);
      ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.6;
      for (let y = -36; y <= -12; y += 6) { ctx.beginPath(); ctx.moveTo(-14, y); ctx.lineTo(14, y); ctx.stroke(); }
    });
  } else if (id === 'telefone') {
    ctx.strokeStyle = '#FFFDF7'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-36, 0); ctx.quadraticCurveTo(0, 26 + Math.sin(time * 4) * 6, 36, 0); ctx.stroke();
    for (const sx of [-42, 42]) {
      drawCutoutShape(ctx, () => roundRectPath(ctx, sx - 12, -16, 24, 32, 5), cutOpts, () => {
        ctx.fillStyle = '#0EA5E9'; ctx.fillRect(sx - 16, -20, 32, 40);
      });
    }
  } else if (id === 'binoculo') {
    drawCutoutShape(ctx, () => {
      roundRectPath(ctx, -28, -14, 24, 28, 7);
      roundRectPath(ctx, 4, -14, 24, 28, 7);
    }, cutOpts, () => {
      ctx.fillStyle = '#334155'; ctx.fillRect(-32, -20, 64, 40);
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath(); ctx.arc(-16, 0, 7, 0, Math.PI * 2); ctx.arc(16, 0, 7, 0, Math.PI * 2); ctx.fill();
    });
  } else if (id === 'lanterna') {
    // Warm glow cone
    ctx.save();
    const g = ctx.createRadialGradient(0, -4, 4, 0, -4, 65);
    g.addColorStop(0, 'rgba(253, 224, 71, 0.65)');
    g.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, -4, 65, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    drawCutoutShape(ctx, () => roundRectPath(ctx, -18, -24, 36, 48, 8), cutOpts, () => {
      ctx.fillStyle = '#475569'; ctx.fillRect(-22, -28, 44, 56);
      ctx.fillStyle = '#FACC15'; ctx.fillRect(-13, -16, 26, 28);
    });
  } else if (id === 'porta') {
    drawCutoutShape(ctx, () => { ctx.moveTo(-36, 56); ctx.lineTo(-36, -32); ctx.arc(0, -32, 36, Math.PI, 0); ctx.lineTo(36, 56); ctx.closePath(); }, cutOpts, () => {
      ctx.fillStyle = open > 0.2 ? '#38BDF8' : '#92400E';
      ctx.fillRect(-42, -74, 84, 136);
      if (open <= 0.2) {
        ctx.fillStyle = '#FACC15'; ctx.beginPath(); ctx.arc(20, 8, 5, 0, Math.PI * 2); ctx.fill();
      }
    });
  } else if (id === 'janela') {
    drawCutoutShape(ctx, () => roundRectPath(ctx, -40, -36, 80, 72, 6), cutOpts, () => {
      ctx.fillStyle = '#38BDF8'; ctx.fillRect(-44, -40, 88, 80);
      ctx.strokeStyle = '#FFFDF7'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(0, -36); ctx.lineTo(0, 36); ctx.moveTo(-40, 0); ctx.lineTo(40, 0); ctx.stroke();
    });
  } else if (id === 'ponte') {
    drawCutoutShape(ctx, () => { ctx.moveTo(-66, 16); ctx.quadraticCurveTo(0, -24, 66, 16); ctx.lineTo(66, 30); ctx.quadraticCurveTo(0, -4, -66, 30); ctx.closePath(); }, cutOpts, () => {
      ctx.fillStyle = '#B45309'; ctx.fillRect(-72, -32, 144, 68);
    });
  } else if (id === 'escada') {
    ctx.save();
    ctx.strokeStyle = '#A16207'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-18, -56); ctx.lineTo(-18, 56); ctx.moveTo(18, -56); ctx.lineTo(18, 56); ctx.stroke();
    for (let y = -40; y <= 40; y += 20) {
      ctx.beginPath(); ctx.moveTo(-18, y); ctx.lineTo(18, y); ctx.stroke();
    }
    ctx.restore();
  } else if (id === 'gangorra') {
    // Fulcrum triangle drawn upright beneath
    drawCutoutShape(ctx, () => roundRectPath(ctx, -78, -8, 156, 16, 6), cutOpts, () => {
      ctx.fillStyle = '#F97316'; ctx.fillRect(-84, -14, 168, 28);
      ctx.fillStyle = '#FACC15'; ctx.fillRect(-84, -4, 168, 6);
    });
    drawCutoutShape(ctx, () => { ctx.moveTo(-16, 26); ctx.lineTo(0, 2); ctx.lineTo(16, 26); ctx.closePath(); }, { borderWidth: 3.5, shadowDepth: 0.6 }, () => {
      ctx.fillStyle = '#0D9488'; ctx.fillRect(-20, 0, 40, 32);
    });
  } else if (id === 'balanco') {
    ctx.strokeStyle = '#D9B98C'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-24, -48); ctx.lineTo(-24, 24); ctx.moveTo(24, -48); ctx.lineTo(24, 24); ctx.stroke();
    drawCutoutShape(ctx, () => roundRectPath(ctx, -32, 20, 64, 14, 5), cutOpts, () => {
      ctx.fillStyle = '#EA580C'; ctx.fillRect(-36, 16, 72, 22);
    });
  } else if (id === 'cerca') {
    drawCutoutShape(ctx, () => {
      for (let i = -2; i <= 2; i++) roundRectPath(ctx, i * 24 - 6, -24, 12, 54, 3);
      roundRectPath(ctx, -60, -10, 120, 10, 2);
      roundRectPath(ctx, -60, 10, 120, 10, 2);
    }, cutOpts, () => {
      ctx.fillStyle = '#D97706'; ctx.fillRect(-66, -30, 132, 66);
    });
  } else if (id === 'placa') {
    drawCutoutShape(ctx, () => roundRectPath(ctx, -6, 0, 12, 50, 3), { borderWidth: 3.5, shadowDepth: 0.6 }, () => {
      ctx.fillStyle = '#78350F'; ctx.fillRect(-10, -4, 20, 58);
    });
    drawCutoutShape(ctx, () => { ctx.moveTo(-54, -28); ctx.lineTo(42, -28); ctx.lineTo(62, -6); ctx.lineTo(42, 16); ctx.lineTo(-54, 16); ctx.closePath(); }, cutOpts, () => {
      ctx.fillStyle = '#D97706'; ctx.fillRect(-60, -34, 130, 56);
      ctx.fillStyle = '#FFFDF7';
      ctx.font = '700 17px "Fredoka", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(prop.textLabel || 'Teatro →', -2, -5);
    });
  } else if (id === 'tapete') {
    drawCutoutShape(ctx, () => roundRectPath(ctx, -64, -14, 128, 28, 10), cutOpts, () => {
      ctx.fillStyle = '#E11D48'; ctx.fillRect(-70, -18, 140, 36);
      ctx.fillStyle = '#FACC15'; ctx.fillRect(-52, -7, 104, 14);
    });
  } else if (id === 'trono') {
    drawCutoutShape(ctx, () => {
      roundRectPath(ctx, -34, -58, 68, 92, 10);
      roundRectPath(ctx, -42, 8, 84, 34, 7);
    }, cutOpts, () => {
      ctx.fillStyle = '#F59E0B'; ctx.fillRect(-48, -64, 96, 114);
      ctx.fillStyle = '#E11D48'; ctx.fillRect(-24, -46, 48, 70);
    });
  } else if (id === 'caldeirao') {
    drawCutoutShape(ctx, () => {
      ctx.arc(0, 6, 36, 0, Math.PI * 2);
      roundRectPath(ctx, -38, -26, 76, 16, 6);
    }, cutOpts, () => {
      ctx.fillStyle = '#1E1B2E'; ctx.fillRect(-44, -32, 88, 78);
      ctx.fillStyle = '#A855F7'; ctx.beginPath(); ctx.ellipse(0, -24, 28, 8, 0, 0, Math.PI * 2); ctx.fill();
    });
  }
}
