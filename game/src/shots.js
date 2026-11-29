// Ember Clash — screenshot scenes. `?shot=<name>&seed=<n>` stages one fixed
// moment so the screenshots are reproducible: the title, a mid-fight
// exchange, a special clash, and the knockout. Each scene sets the match
// state directly, then the normal renderer draws it.
import { mulberry32 } from './random.js';

export function applyShot(match, name, seed) {
  const rng = mulberry32(seed || 1);
  match.rng = rng;
  const { a, b } = match;
  if (name === 'fight') {
    // Mid-fight: Kestrel's punch landing as Boulder guards, healths apart.
    match.startMatch();
    match.phase = 'fight';
    match.phaseT = 120;
    match.timer = 42;
    a.reset(530); b.reset(660);
    a.health = 78; b.health = 64;
    a.meter = 62; b.meter = 88;
    a.startAttack('light');
    a.attack.phase = 'active'; a.attack.t = 1;
    b.state = 'block'; b.blocking = true;
    match.spawnSparks(640, 470, 12, '#ffd23d', 4);
    match.addText(640, 430, '6', '#ffffff');
  } else if (name === 'clash') {
    // Both specials in the air at once, centre stage.
    match.startMatch();
    match.phase = 'fight';
    match.phaseT = 200;
    match.timer = 31;
    a.reset(440); b.reset(840);
    a.health = 55; b.health = 49;
    a.meter = 0; b.meter = 0;
    match.spawnSpecial(a);
    match.spawnSpecial(b);
    match.projectiles[0].x = 590;
    match.projectiles[1].x = 690;
    match.spawnSparks(640, 500, 18, '#ff9a3d', 5);
  } else if (name === 'ko') {
    // The knockout: Boulder down, Kestrel standing over him.
    match.startMatch();
    match.phase = 'roundEnd';
    match.phaseT = 40;
    match.round = 2;
    a.reset(600); b.reset(790);
    a.health = 34; b.health = 0;
    a.roundsWon = 1; b.roundsWon = 0;
    a.state = 'win';
    b.state = 'down';
    match.announce = 'K.O.!';
    match.shake = 0;
    match.spawnSparks(790, 550, 20, '#ff5a3d', 5);
  }
  // 'start' needs no match state: the title screen draws itself.
}
