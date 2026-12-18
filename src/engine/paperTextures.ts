let cachedPaperPattern: CanvasPattern | null = null;
let cachedPaperCanvas: HTMLCanvasElement | null = null;

export function getPaperGrainCanvas(): HTMLCanvasElement {
  if (cachedPaperCanvas) return cachedPaperCanvas;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 128, 128);
    // Subtle paper fiber speckles for tactile craft feel
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 650; i++) {
      const x = rand() * 128;
      const y = rand() * 128;
      const r = 0.4 + rand() * 1.1;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(60,40,20,0.045)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 0.8;
    for (let i = 0; i < 24; i++) {
      const x = rand() * 128;
      const y = rand() * 128;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rand() - 0.5) * 14, y + (rand() - 0.5) * 14);
      ctx.stroke();
    }
  }
  cachedPaperCanvas = c;
  return c;
}

export function getPaperPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
  if (!cachedPaperPattern) {
    cachedPaperPattern = ctx.createPattern(getPaperGrainCanvas(), 'repeat');
  }
  return cachedPaperPattern;
}

/**
 * Draws a crisp paper-cutout shape:
 * 1) Drop shadow onto layer beneath
 * 2) Thick cream/white die-cut paper margin
 * 3) Clipped inner artwork callback
 * 4) Subtle paper fiber overlay + clean ink edge
 */
export function drawCutoutShape(
  ctx: CanvasRenderingContext2D,
  buildPath: () => void,
  options: {
    borderWidth?: number;
    borderColor?: string;
    shadowDepth?: number;
    shadowColor?: string;
    inkOutline?: string;
  },
  paintInside: () => void
) {
  const borderWidth = options.borderWidth ?? 7;
  const borderColor = options.borderColor ?? '#FFFDF7';
  const shadowDepth = options.shadowDepth ?? 1;
  const shadowColor = options.shadowColor ?? 'rgba(24, 16, 42, 0.20)';

  ctx.save();
  // Drop shadow layer
  if (shadowDepth > 0.05) {
    ctx.save();
    ctx.translate(3 * shadowDepth, 5 * shadowDepth);
    ctx.beginPath();
    buildPath();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.fillStyle = shadowColor;
    ctx.fill();
    if (borderWidth > 0) {
      ctx.lineWidth = borderWidth;
      ctx.strokeStyle = shadowColor;
      ctx.stroke();
    }
    ctx.restore();
  }

  // White/cream paper cutout margin
  if (borderWidth > 0) {
    ctx.save();
    ctx.beginPath();
    buildPath();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.lineWidth = borderWidth;
    ctx.strokeStyle = borderColor;
    ctx.stroke();
    ctx.restore();
  }

  // Clipped inner illustration
  ctx.save();
  ctx.beginPath();
  buildPath();
  ctx.clip();
  paintInside();

  const pat = getPaperPattern(ctx);
  if (pat) {
    ctx.fillStyle = pat;
    ctx.fillRect(-500, -500, 1000, 1000);
  }
  ctx.restore();

  // Crisp subtle paper edge line
  ctx.save();
  ctx.beginPath();
  buildPath();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = options.inkOutline ?? 'rgba(30, 20, 45, 0.16)';
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

/**
 * Draws a shiny brass split-pin fastener (bailarina de latão) at joint pivots
 */
export function drawBrassBrad(ctx: CanvasRenderingContext2D, x: number, y: number, r = 4.6) {
  ctx.save();
  ctx.translate(x, y);

  // Tiny shadow under pin
  ctx.fillStyle = 'rgba(20, 12, 30, 0.25)';
  ctx.beginPath();
  ctx.arc(1.2, 1.8, r, 0, Math.PI * 2);
  ctx.fill();

  const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r);
  grad.addColorStop(0, '#FFF5C0');
  grad.addColorStop(0.55, '#FFC857');
  grad.addColorStop(1, '#B47614');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#8C5809';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Split-pin center slot
  ctx.strokeStyle = 'rgba(110, 68, 8, 0.55)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-r * 0.45, -r * 0.2);
  ctx.lineTo(r * 0.45, r * 0.2);
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws twisted craft twine / rope from anchor top to attachment point
 */
export function drawCraftRope(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  thickness = 1,
  sag = 0,
  color = '#EAD8BE'
) {
  ctx.save();
  const midX = (x1 + x2) * 0.5 + sag;
  const midY = (y1 + y2) * 0.5;

  // Rope shadow
  ctx.strokeStyle = 'rgba(20, 14, 34, 0.16)';
  ctx.lineWidth = 2.6 * thickness;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1 + 2, y1 + 2);
  ctx.quadraticCurveTo(midX + 2, midY + 2, x2 + 2, y2 + 2);
  ctx.stroke();

  // Main twine
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2 * thickness;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(midX, midY, x2, y2);
  ctx.stroke();

  // Twine weave highlight
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.setLineDash([4 * thickness, 4 * thickness]);
  ctx.lineWidth = 1.1 * thickness;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(midX, midY, x2, y2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Small knot at attachment point
  ctx.fillStyle = '#D9B98C';
  ctx.strokeStyle = '#9E7B4F';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(x2, y2, 3.2 * Math.max(0.75, thickness * 0.8), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}
