// Ember Clash — everything the player sees: the fighters, the HUD, the
// particles, the banners, and the title and end screens. Fighters are
// drawn as vector figures so the two read apart at a glance: Kestrel is
// tall and lean in crimson with a trailing headband; Boulder is broad in
// slate blue with a stone-grey belt and heavy fists.
import { VIEW_W, VIEW_H, FLOOR_Y, ROUND_TIME } from './config.js';
import { drawStage } from './stage.js';
import { clamp } from './random.js';

function limb(ctx, x0, y0, x1, y1, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
}

function drawFighter(ctx, f, t) {
  const d = f.facing; // 1 faces right, -1 faces left
  const x = f.x, y = f.y;
  const h = f.height;
  const bob = f.state === 'idle' ? Math.sin(t * 0.12 + f.side * 2) * 2 : 0;
  const flash = f.flash > 0;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(d, 1);

  // Shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 4, f.width * 0.62, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  const skin = flash ? '#ffffff' : f.skin;
  const cloth = flash ? '#ffffff' : f.color;
  const dark = flash ? '#dddddd' : f.dark;
  const trim = flash ? '#ffffff' : f.trim;
  const pants = flash ? '#eeeeee' : f.pants;

  const hipY = -h * 0.52;
  const shoulderY = -h * 0.86;
  const headY = -h * 0.94;
  const headR = f.key === 'boulder' ? 18 : 16;

  // Down: lying flat on the floor — nothing standing is drawn at all.
  if (f.state === 'down') {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 4, h * 0.55, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = flash ? '#ffffff' : f.color;
    ctx.beginPath(); ctx.ellipse(0, -10, h * 0.5, 13, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = flash ? '#ffffff' : f.skin;
    ctx.beginPath(); ctx.arc(-h * 0.52, -10, headR, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }

  // Legs: stance depends on state.
  const crouch = f.state === 'block' ? 10 : 0;
  const legSpread = f.state === 'walk' ? Math.sin(t * 0.3 + f.side) * 8 : 10;
  limb(ctx, 0, hipY + crouch * 0.4, -12 - legSpread * 0.4, -crouch * 0.4, 11, pants);
  limb(ctx, 0, hipY + crouch * 0.4, 12 + legSpread * 0.4, -crouch * 0.4, 11, pants);
  // Boots.
  ctx.fillStyle = dark;
  ctx.beginPath(); ctx.ellipse(-13 - legSpread * 0.4, -2, 10, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(13 + legSpread * 0.4, -2, 10, 5, 0, 0, Math.PI * 2); ctx.fill();

  // Torso.
  ctx.fillStyle = cloth;
  ctx.beginPath();
  const topW = f.key === 'boulder' ? 30 : 21;
  const botW = f.key === 'boulder' ? 26 : 18;
  ctx.moveTo(-topW, shoulderY);
  ctx.lineTo(topW, shoulderY);
  ctx.lineTo(botW, hipY);
  ctx.lineTo(-botW, hipY);
  ctx.closePath(); ctx.fill();
  // Belt / trim.
  ctx.fillStyle = trim;
  ctx.fillRect(-botW, hipY - 7, botW * 2, 6);
  if (f.key === 'boulder') {
    ctx.fillStyle = dark;
    ctx.fillRect(-8, hipY - 7, 16, 6); // belt buckle
  }

  // Head.
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(4, headY, headR, 0, Math.PI * 2); ctx.fill();
  // Headband (Kestrel) / hair (Boulder).
  if (f.key === 'kestrel') {
    ctx.fillStyle = trim;
    ctx.fillRect(4 - headR, headY - 6, headR * 2, 5);
    const wave = Math.sin(t * 0.25) * 4;
    ctx.strokeStyle = trim;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(4 - headR, headY - 4);
    ctx.quadraticCurveTo(-headR - 12, headY + 2 + wave, -headR - 22, headY + 8 + wave);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#1d2733';
    ctx.beginPath(); ctx.arc(4, headY - 4, headR - 2, Math.PI, 0); ctx.fill();
  }
  // Eye.
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath(); ctx.arc(10, headY - 1, 2.2, 0, Math.PI * 2); ctx.fill();

  // Arms: pose by state.
  const frontArm = { sx: 8, sy: shoulderY + 6 };
  const backArm = { sx: -8, sy: shoulderY + 8 };
  if (f.state === 'block') {
    // Guard: both forearms crossed in front.
    limb(ctx, frontArm.sx, frontArm.sy, 22, shoulderY + 26, 9, skin);
    limb(ctx, backArm.sx, backArm.sy, 18, shoulderY + 14, 9, skin);
    ctx.fillStyle = cloth;
    ctx.beginPath(); ctx.arc(23, shoulderY + 27, 6, 0, Math.PI * 2); ctx.fill();
  } else if (f.state === 'attack' && f.attack) {
    const move = f.def.moves[f.attack.kind];
    const ext = f.attack.phase === 'active' ? 1 : f.attack.phase === 'startup' ? 0.35 : 0.55;
    const reach = move.range * 0.72 * ext;
    const armY = f.attack.kind === 'heavy' ? shoulderY + 26 : shoulderY + 10;
    const handX = 10 + reach;
    // Back arm tucked.
    limb(ctx, backArm.sx, backArm.sy, -2, shoulderY + 26, 9, skin);
    // Striking arm.
    limb(ctx, frontArm.sx, frontArm.sy, handX - 8, armY, 10, skin);
    ctx.fillStyle = flash ? '#ffffff' : '#f5e6d0';
    ctx.beginPath(); ctx.arc(handX, armY, f.attack.kind === 'heavy' ? 11 : 8, 0, Math.PI * 2); ctx.fill();
    // Heavy: a boot instead of a fist (kick).
    if (f.attack.kind === 'heavy') {
      limb(ctx, 0, hipY, handX - 4, -6, 12, pants);
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.ellipse(handX, -6, 11, 6, 0, 0, Math.PI * 2); ctx.fill();
    }
  } else if (f.state === 'hitstun') {
    // Recoil: arms flung back, head back.
    limb(ctx, frontArm.sx, frontArm.sy, -16, shoulderY - 6, 9, skin);
    limb(ctx, backArm.sx, backArm.sy, -20, shoulderY + 16, 9, skin);
  } else {
    // Guard stance: front fist up, back fist low.
    const sway = Math.sin(t * 0.12 + f.side * 2) * 2;
    limb(ctx, frontArm.sx, frontArm.sy, 20, shoulderY + 16 + sway, 9, skin);
    limb(ctx, backArm.sx, backArm.sy, 14, shoulderY + 34, 9, skin);
    ctx.fillStyle = '#f5e6d0';
    ctx.beginPath(); ctx.arc(21, shoulderY + 17 + sway, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(15, shoulderY + 35, 7, 0, Math.PI * 2); ctx.fill();
  }

  // Meter-full glow.
  if (f.meter >= 100 && f.state !== 'down') {
    ctx.strokeStyle = `rgba(255, 210, 80, ${0.5 + 0.4 * Math.sin(t * 0.2)})`;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, -h * 0.55, h * 0.62, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

function bar(ctx, x, y, w, h, frac, color, ghost, flip) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  ctx.fillStyle = '#3a0d0d';
  ctx.fillRect(x, y, w, h);
  const fw = w * clamp(frac, 0, 1);
  const gw = w * clamp(ghost, 0, 1);
  ctx.fillStyle = 'rgba(255, 220, 120, 0.85)';
  if (flip) ctx.fillRect(x + w - gw, y, gw, h); else ctx.fillRect(x, y, gw, h);
  ctx.fillStyle = color;
  if (flip) ctx.fillRect(x + w - fw, y, fw, h); else ctx.fillRect(x, y, fw, h);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
}

function drawHud(ctx, match, t) {
  const { a, b } = match;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  // Names.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(a.name.toUpperCase(), 40, 48);
  ctx.textAlign = 'right';
  ctx.fillText(b.name.toUpperCase(), VIEW_W - 40, 48);
  ctx.textAlign = 'left';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.fillText(a.title, 40, 70);
  ctx.textAlign = 'right';
  ctx.fillText(b.title, VIEW_W - 40, 70);
  ctx.textAlign = 'left';

  // Health bars (P1 drains right-to-left visually from the right edge).
  const bw = 480, bh = 24;
  bar(ctx, 40, 78, bw, bh, a.health / a.def.health, '#ffcf3d', a.health / a.def.health, false);
  bar(ctx, VIEW_W - 40 - bw, 78, bw, bh, b.health / b.def.health, '#ffcf3d', b.health / b.def.health, true);

  // Round pips.
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < a.roundsWon ? '#ffd23d' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(52 + i * 26, 122, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < b.roundsWon ? '#ffd23d' : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(VIEW_W - 52 - i * 26, 122, 8, 0, Math.PI * 2); ctx.fill();
  }

  // Timer.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.beginPath(); ctx.arc(VIEW_W / 2, 96, 34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffd23d';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(VIEW_W / 2, 96, 34, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(match.timer))), VIEW_W / 2, 106);
  ctx.textAlign = 'left';

  // Meter bars.
  const mw = 300, mh = 12;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.fillRect(37, VIEW_H - 34, mw + 6, mh + 6);
  ctx.fillRect(VIEW_W - 43 - mw, VIEW_H - 34, mw + 6, mh + 6);
  const gradA = ctx.createLinearGradient(40, 0, 40 + mw, 0);
  gradA.addColorStop(0, '#ff7a2d'); gradA.addColorStop(1, '#ffd23d');
  ctx.fillStyle = gradA;
  ctx.fillRect(40, VIEW_H - 31, mw * (a.meter / 100), mh);
  const gradB = ctx.createLinearGradient(VIEW_W - 40 - mw, 0, VIEW_W - 40, 0);
  gradB.addColorStop(0, '#ffd23d'); gradB.addColorStop(1, '#ff7a2d');
  ctx.fillStyle = gradB;
  ctx.fillRect(VIEW_W - 40 - mw * (b.meter / 100), VIEW_H - 31, mw * (b.meter / 100), mh);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('METER — full: SPECIAL (H)', 40, VIEW_H - 42);
  ctx.textAlign = 'right';
  ctx.fillText('METER — full: SPECIAL (/)', VIEW_W - 40, VIEW_H - 42);
  ctx.textAlign = 'left';
}

function drawParticles(ctx, match) {
  for (const p of match.particles) {
    const alpha = clamp(p.life / p.max, 0, 1);
    if (p.kind === 'spark') {
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 2;
      const s = p.size * 2;
      ctx.beginPath();
      ctx.moveTo(p.x - s, p.y); ctx.lineTo(p.x + s, p.y);
      ctx.moveTo(p.x, p.y - s); ctx.lineTo(p.x, p.y + s);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = alpha * 0.8;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const t of match.texts) {
    ctx.globalAlpha = clamp(t.life / 40, 0, 1);
    ctx.fillStyle = t.color;
    ctx.fillText(t.str, t.x, t.y);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

function drawProjectiles(ctx, match) {
  for (const p of match.projectiles) {
    if (p.kind === 'bolt') {
      const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 26);
      g.addColorStop(0, '#fff3c0');
      g.addColorStop(0.5, '#ff9a3d');
      g.addColorStop(1, 'rgba(255, 90, 30, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x, p.y, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff3c0';
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 16, 7, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(201, 168, 106, 0.9)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 34, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8a6f3d';
      ctx.beginPath();
      ctx.ellipse(p.x - 12, p.y - 4, 10, 6, 0, 0, Math.PI * 2);
      ctx.ellipse(p.x + 10, p.y + 2, 8, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function banner(ctx, text, sub, color) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(0, 240, VIEW_W, 150);
  ctx.fillStyle = color;
  ctx.font = 'bold 92px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 18;
  ctx.fillText(text, VIEW_W / 2, 330);
  ctx.shadowBlur = 0;
  if (sub) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '28px system-ui, sans-serif';
    ctx.fillText(sub, VIEW_W / 2, 372);
  }
  ctx.restore();
}

export function drawTitle(ctx, input, t) {
  drawStage(ctx, t);
  ctx.save();
  ctx.fillStyle = 'rgba(10, 8, 24, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23d';
  ctx.font = 'bold 96px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(255, 120, 40, 0.8)';
  ctx.shadowBlur = 30;
  ctx.fillText('EMBER CLASH', VIEW_W / 2, 210);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = '28px system-ui, sans-serif';
  ctx.fillText('Two warriors. One arena. Best of three rounds.', VIEW_W / 2, 258);
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.fillText('KESTREL the Swift Falcon  vs  BOULDER the Stone Bear', VIEW_W / 2, 310);

  // Start button.
  const bx = VIEW_W / 2 - 150, by = 360, bw = 300, bh = 64;
  const hover = input.mouse.x >= bx && input.mouse.x <= bx + bw && input.mouse.y >= by && input.mouse.y <= by + bh;
  ctx.fillStyle = hover ? '#ff8a3d' : '#e8442e';
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = '#ffd23d';
  ctx.lineWidth = 3;
  ctx.strokeRect(bx, by, bw, bh);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('START MATCH', VIEW_W / 2, by + 43);

  ctx.font = '19px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.fillText('P1 — A/D move · W jump · S block · F punch · G kick · H special', VIEW_W / 2, 478);
  ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ block · , punch · . kick · / special', VIEW_W / 2, 508);
  ctx.fillText('Block by holding S / ↓ or holding away. Fill your meter to unleash a special.', VIEW_W / 2, 538);
  ctx.fillText('First to win 2 rounds takes the match. Press Enter to start.', VIEW_W / 2, 576);
  ctx.restore();
}

export function drawMatch(ctx, match, t) {
  const shakeX = match.shake ? (Math.random() - 0.5) * match.shake * 2 : 0;
  const shakeY = match.shake ? (Math.random() - 0.5) * match.shake * 2 : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);
  drawStage(ctx, t);
  drawProjectiles(ctx, match);
  // Far fighter first so the near one overlaps.
  const first = match.a.x < match.b.x ? match.b : match.a;
  const second = first === match.a ? match.b : match.a;
  drawFighter(ctx, first, t);
  drawFighter(ctx, second, t);
  drawParticles(ctx, match);
  ctx.restore();

  drawHud(ctx, match, t);

  if (match.phase === 'intro') {
    banner(ctx, match.announce, match.round === 1 ? 'First to 2 rounds wins' : '', '#ffd23d');
  } else if (match.phase === 'fight' && match.phaseT < 45) {
    banner(ctx, 'FIGHT!', '', '#ff5a3d');
  } else if (match.phase === 'roundEnd') {
    const winner = match.a.roundsWon > match.b.roundsWon ? match.a : match.b;
    const loser = winner === match.a ? match.b : match.a;
    if (match.announce === 'K.O.!') {
      banner(ctx, 'K.O.!', `${winner.name} takes round ${match.round}`, '#ff5a3d');
    } else if (match.announce === 'TIME!') {
      banner(ctx, 'TIME!', `${winner.name} takes round ${match.round} on health`, '#ffd23d');
    } else {
      banner(ctx, 'DRAW', 'No one takes the round', '#ffffff');
    }
    void loser;
  } else if (match.phase === 'matchEnd' && match.winner) {
    banner(ctx, `${match.winner.name.toUpperCase()} WINS!`, 'Press Enter or click for a rematch', '#ffd23d');
  }
}

export function drawEndHint(ctx, match) {
  void match;
  void ctx;
}
