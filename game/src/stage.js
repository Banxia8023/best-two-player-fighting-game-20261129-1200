// Ember Clash — the arena: a sunset valley with two mountain ridges, a low
// sun, drifting clouds, braziers with live flames, and a wooden floor.
// Drawn fresh every frame from the clock so the flames and clouds move.
import { VIEW_W, VIEW_H, FLOOR_Y } from './config.js';
import { mulberry32 } from './random.js';

const rng = mulberry32(20261129);
const clouds = Array.from({ length: 6 }, (_, i) => ({
  x: rng() * VIEW_W, y: 40 + rng() * 130, w: 120 + rng() * 160, speed: 0.12 + rng() * 0.2, i,
}));
const embers = Array.from({ length: 26 }, () => ({
  x: rng() * VIEW_W, y: FLOOR_Y - rng() * 220, vy: -(0.3 + rng() * 0.7), sway: rng() * Math.PI * 2,
}));

export function drawStage(ctx, t) {
  // Sky: dusk gradient.
  const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  sky.addColorStop(0, '#1c1440');
  sky.addColorStop(0.45, '#7a2d52');
  sky.addColorStop(0.75, '#e8703d');
  sky.addColorStop(1, '#f7b95c');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, FLOOR_Y + 4);

  // Sun.
  const sunX = 640, sunY = 430;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255, 214, 130, 0.95)');
  glow.addColorStop(0.4, 'rgba(255, 160, 80, 0.55)');
  glow.addColorStop(1, 'rgba(255, 140, 60, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = '#ffe6a8';
  ctx.beginPath(); ctx.arc(sunX, sunY, 52, 0, Math.PI * 2); ctx.fill();

  // Clouds.
  ctx.fillStyle = 'rgba(255, 205, 170, 0.35)';
  for (const c of clouds) {
    const x = ((c.x + t * c.speed) % (VIEW_W + 240)) - 120;
    ctx.beginPath();
    ctx.ellipse(x, c.y, c.w / 2, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 40, c.y + 8, c.w / 3, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Far mountains.
  ctx.fillStyle = '#4a2b52';
  ctx.beginPath();
  ctx.moveTo(0, FLOOR_Y);
  const far = [[0, 470], [160, 360], [330, 470], [520, 330], [700, 470], [880, 350], [1060, 470], [1280, 400], [1280, FLOOR_Y]];
  for (const [x, y] of far) ctx.lineTo(x, y);
  ctx.closePath(); ctx.fill();

  // Near mountains.
  ctx.fillStyle = '#33203d';
  ctx.beginPath();
  ctx.moveTo(0, FLOOR_Y);
  const near = [[0, 520], [220, 430], [420, 540], [640, 450], [860, 540], [1080, 440], [1280, 520], [1280, FLOOR_Y]];
  for (const [x, y] of near) ctx.lineTo(x, y);
  ctx.closePath(); ctx.fill();

  // Arena floor: wooden planks.
  const floor = ctx.createLinearGradient(0, FLOOR_Y, 0, VIEW_H);
  floor.addColorStop(0, '#6b4a2f');
  floor.addColorStop(1, '#3d2718');
  ctx.fillStyle = floor;
  ctx.fillRect(0, FLOOR_Y, VIEW_W, VIEW_H - FLOOR_Y);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.lineWidth = 2;
  for (let y = FLOOR_Y + 18; y < VIEW_H; y += 26) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW_W, y); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255, 200, 120, 0.14)';
  ctx.fillRect(0, FLOOR_Y, VIEW_W, 6);

  // Braziers at both ends, flames flickering with the clock.
  drawBrazier(ctx, 84, FLOOR_Y, t);
  drawBrazier(ctx, VIEW_W - 84, FLOOR_Y, t);

  // Rising embers.
  for (const e of embers) {
    const y = FLOOR_Y - ((t * -e.vy * 10 + e.y) % 240);
    const x = e.x + Math.sin(t * 0.05 + e.sway) * 8;
    ctx.fillStyle = 'rgba(255, 170, 80, 0.5)';
    ctx.beginPath(); ctx.arc(x, y, 1.8, 0, Math.PI * 2); ctx.fill();
  }
}

function drawBrazier(ctx, x, floorY, t) {
  // Post and bowl.
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(x - 5, floorY - 66, 10, 66);
  ctx.fillStyle = '#4a3421';
  ctx.beginPath();
  ctx.moveTo(x - 26, floorY - 66); ctx.lineTo(x + 26, floorY - 66);
  ctx.lineTo(x + 16, floorY - 46); ctx.lineTo(x - 16, floorY - 46);
  ctx.closePath(); ctx.fill();
  // Flame: three teardrops that wobble with the clock.
  const flick = Math.sin(t * 0.35 + x) * 3;
  const flame = (w, h, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, floorY - 66);
    ctx.quadraticCurveTo(x - w / 2 + flick, floorY - 66 - h * 0.6, x + flick * 0.4, floorY - 66 - h);
    ctx.quadraticCurveTo(x + w / 2 + flick, floorY - 66 - h * 0.6, x + w / 2, floorY - 66);
    ctx.closePath(); ctx.fill();
  };
  flame(30, 44, 'rgba(255, 110, 30, 0.9)');
  flame(20, 32, 'rgba(255, 180, 60, 0.95)');
  flame(10, 20, 'rgba(255, 230, 150, 0.95)');
  // Light on the floor.
  const g = ctx.createRadialGradient(x, floorY - 30, 4, x, floorY - 30, 90);
  g.addColorStop(0, 'rgba(255, 160, 60, 0.25)');
  g.addColorStop(1, 'rgba(255, 160, 60, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - 95, floorY - 125, 190, 190);
}
