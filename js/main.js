/* ═══════════════════════════════════════════
   main.js — 游戏主逻辑
   游戏状态 / 输入 / 循环 / 关卡管理
   ═══════════════════════════════════════════ */

const CELL = 24;
const W = MAP_COLS * CELL;  // 624
const H = MAP_ROWS * CELL;  // 624

/* ── DOM 引用 ── */
const canvas   = document.getElementById('game-canvas');
const overlay  = document.getElementById('overlay');
const overlayContent = document.getElementById('overlay-content');
const wrapper  = document.getElementById('game-wrapper');
const hudScore = document.getElementById('hud-score');
const hudLevel = document.getElementById('hud-level');
const hudLives = document.getElementById('hud-lives');
const hudBase  = document.getElementById('hud-base');
const hudRemain= document.getElementById('hud-remain');

canvas.width  = W;
canvas.height = H;

/* ── 游戏状态 ── */
const STATE = {
  score: 0,
  level: 1,
  lives: 3,
  running: false,
  paused: false,
  over: false,
  levelClear: false,
  baseIntact: true,
  enemyTotal: 0,
  enemyAlive: 0,
  enemySpawned: 0,
  spawnTimer: 0,
  spawnInterval: 100,
  maxOnField: 4,
};

let map, player, enemies, bullets, particles, powerUps;
let rafId = null;

/* ── 输入 ── */
const keys = {};
window.addEventListener('keydown', e => {
  keys[e.key] = true;
  if (e.key === 'p' || e.key === 'P') {
    if (STATE.running && !STATE.over) {
      STATE.paused = !STATE.paused;
      showOverlay(STATE.paused ? 'paused' : null);
    }
  }
  e.preventDefault();
});
window.addEventListener('keyup', e => { keys[e.key] = false; e.preventDefault(); });

/* ── 初始化 ── */
function init() {
  map = new GameMap();
  enemies = [];
  bullets = [];
  particles = [];
  powerUps = [];
  STATE.score = 0; STATE.level = 1; STATE.lives = 3;
  STATE.over = false; STATE.baseIntact = true;
  Renderer.init(canvas, CELL, W, H);
  updateHUD();
}

/* ── 重置（重新开始） ── */
function reset() {
  map = new GameMap();
  enemies = [];
  bullets = [];
  particles = [];
  powerUps = [];
  STATE.score = 0; STATE.level = 1; STATE.lives = 3;
  STATE.over = false; STATE.baseIntact = true;
  updateHUD();
}

/* ── 开始关卡 ── */
function startLevel() {
  STATE.levelClear = false;
  STATE.baseIntact = true;
  STATE.enemyTotal = 4 + STATE.level * 2;
  STATE.enemySpawned = 0;
  STATE.enemyAlive = 0;
  STATE.spawnTimer = 0;
  STATE.spawnInterval = Math.max(40, 120 - STATE.level * 8);
  STATE.maxOnField = Math.min(6, 3 + Math.floor(STATE.level / 2));

  map.load(STATE.level - 1);
  enemies = [];
  bullets = [];
  particles = [];
  powerUps = [];

  player = new Player(12, 23);
  updateHUD();
}

/* ── 主循环 ── */
function gameLoop() {
  if (!STATE.running || STATE.over) {
    rafId = requestAnimationFrame(gameLoop);
    return;
  }
  if (STATE.paused) {
    Renderer.clear();
    Renderer.drawMap(map);
    Renderer.drawTank(player);
    for (const e of enemies) Renderer.drawTank(e);
    Renderer.drawBullets(bullets);
    Renderer.drawParticles(particles);
    Renderer.drawPowerUps(powerUps);
    rafId = requestAnimationFrame(gameLoop);
    return;
  }

  // 过关等待
  if (STATE.levelClear) {
    Renderer.clear();
    Renderer.drawMap(map);
    Renderer.drawTank(player);
    for (const e of enemies) Renderer.drawTank(e);
    Renderer.drawBullets(bullets);
    Renderer.drawParticles(particles);
    Renderer.drawLevelClear();
    rafId = requestAnimationFrame(gameLoop);
    return;
  }

  try {
    updatePlayer();
    updateEnemies();
    updateBullets();
    updatePowerUps();
    updateParticles();
    spawnEnemy();
    Renderer.animFrame++;

    // 渲染
    Renderer.clear();
    Renderer.drawMap(map);
    for (const e of enemies) Renderer.drawTank(e);
    Renderer.drawTank(player);
    Renderer.drawBullets(bullets);
    Renderer.drawParticles(particles);
    Renderer.drawPowerUps(powerUps);
  } catch(e) {
    console.error('Game loop error:', e);
    STATE.running = false;
    STATE.over = true;
    return;
  }

  rafId = requestAnimationFrame(gameLoop);
}

/* ── 玩家更新 ── */
function updatePlayer() {
  if (!player || !player.alive) return;
  player.tickCooldown();
  player.tickPowerUp();
  if (player.isSpawning()) return;

  let moving = false, newDir = player.dir;
  if (keys['ArrowUp']    || keys['w']||keys['W']) { newDir = DIR.UP;    moving = true; }
  if (keys['ArrowDown']  || keys['s']||keys['S']) { newDir = DIR.DOWN;  moving = true; }
  if (keys['ArrowLeft']  || keys['a']||keys['A']) { newDir = DIR.LEFT;  moving = true; }
  if (keys['ArrowRight'] || keys['d']||keys['D']) { newDir = DIR.RIGHT; moving = true; }

  if (moving) {
    player.dir = newDir;
    const amt = player.speed * 0.06;
    let dx = DX[player.dir] * amt, dy = DY[player.dir] * amt;
    if (!Collision.tankVsMap(player, dx*CELL, dy*CELL, map, CELL) &&
        !Collision.tankVsTanks(player, enemies, dx*CELL, dy*CELL, CELL)) {
      player.x += dx;
      player.y += dy;
    }
  }

  // 射击
  const shootKey = keys[' '] || keys['Space'] || keys['j'] || keys['J'];
  if (shootKey && player.shootCooldown <= 0) {
    shoot(player);
    if (player.powered) {
      // 双发
      setTimeout(() => {
        if (player && player.alive) shoot(player);
      }, 80);
    }
  }
}

/* ── 生成子弹 ── */
function shoot(tank) {
  const cx = tank.getCenterX(CELL), cy = tank.getCenterY(CELL);
  const off = CELL * .9;
  let bx = cx, by = cy;
  if (tank.dir === DIR.UP)    by = cy - off;
  if (tank.dir === DIR.DOWN)  by = cy + off;
  if (tank.dir === DIR.LEFT)  bx = cx - off;
  if (tank.dir === DIR.RIGHT) bx = cx + off;
  bullets.push(new Bullet(bx, by, tank.dir, tank.isPlayer));
  Audio.shoot();
  tank.shootCooldown = tank.shootDelay;
}

/* ── 敌方 AI ── */
function updateEnemies() {
  const allTanks = [player, ...enemies];
  for (const e of enemies) {
    if (!e.alive) continue;
    const result = e.aiUpdate(map, CELL, allTanks);
    if (result && result.shoot) {
      const cx = e.getCenterX(CELL), cy = e.getCenterY(CELL);
      const off = CELL * .9;
      let bx = cx, by = cy;
      if (result.dir === DIR.UP)    by = cy - off;
      if (result.dir === DIR.DOWN)  by = cy + off;
      if (result.dir === DIR.LEFT)  bx = cx - off;
      if (result.dir === DIR.RIGHT) bx = cx + off;
      bullets.push(new Bullet(bx, by, result.dir, false, 4));
      Audio.shoot();
      e.shootCooldown = e.shootDelay;
    }
  }
}

/* ── 生成敌人 ── */
function spawnEnemy() {
  if (STATE.enemySpawned >= STATE.enemyTotal) return;
  if (enemies.filter(e => e.alive).length >= STATE.maxOnField) return;

  STATE.spawnTimer--;
  if (STATE.spawnTimer > 0) return;
  STATE.spawnTimer = STATE.spawnInterval;

  const types = [
    { color:'#8899aa', speed:1.2, hp:1, score:100, shootDelay:55 },
    { color:'#ff3355', speed:1.8, hp:1, score:200, shootDelay:45 },
    { color:'#33ff77', speed:1.0, hp:2, score:300, shootDelay:60 },
    { color:'#ff8800', speed:1.4, hp:3, score:400, shootDelay:50 },
  ];
  const type = types[Math.min(Math.floor(STATE.level/2 + Math.random()*3), types.length-1)];
  const spawnX = [4, 12, 20][Math.floor(Math.random()*3)];

  const testTank = new Tank(spawnX, 0, DIR.DOWN, '', 0);
  testTank.w = 1.6; testTank.h = 1.6;
  const blocked = [...enemies, player].some(t =>
    t.alive && !t.isSpawning() && Collision.tankOverlap(testTank, t, CELL)
  );
  if (blocked) { STATE.spawnTimer = 15; return; }

  const e = new Enemy(spawnX, 0, type);
  enemies.push(e);
  STATE.enemySpawned++;
  STATE.enemyAlive++;
  updateHUD();
}

/* ── 子弹处理 ── */
function updateBullets() {
  for (const b of bullets) {
    if (!b.alive) continue;
    b.move();

    // 出界
    if (b.x < 0 || b.x > W || b.y < 0 || b.y > H) { b.alive = false; continue; }

    // 碰地图
    const hit = Collision.bulletVsMap(b, map, CELL);
    if (hit === 'brick') {
      b.alive = false;
      const cx = Math.floor(b.x/CELL), cy = Math.floor(b.y/CELL);
      map.setCell(cx, cy, 0);
      spawnParticles(cx*CELL+CELL/2, cy*CELL+CELL/2, '#cc5500', 4);
      Audio.hit();
    } else if (hit === 'steel') {
      b.alive = false;
      Audio.hit();
    } else if (hit === 'base') {
      b.alive = false;
      destroyBase();
      return; // 游戏结束
    }

    // 碰坦克
    if (!b.alive) continue;
    const targets = b.isPlayerBullet ? enemies : [player];
    for (const t of targets) {
      if (!t.alive || t.isSpawning()) continue;
      if (Collision.bulletVsTank(b, t, CELL)) {
        b.alive = false;
        t.hp--;
        if (t.hp <= 0) {
          t.alive = false;
          if (!t.isPlayer) {
            spawnParticles(t.getCenterX(CELL), t.getCenterY(CELL), t.color, 14);
            STATE.score += t.scoreValue;
            STATE.enemyAlive--;
            updateHUD();
            maybeDropPowerUp(t.x, t.y);
            Audio.explode();

            // 胜利检查
            if (STATE.enemyAlive <= 0 && STATE.enemySpawned >= STATE.enemyTotal) {
              STATE.levelClear = true;
              Audio.levelClear();
              setTimeout(() => {
                if (STATE.running && STATE.levelClear) {
                  STATE.level++;
                  startLevel();
                  updateHUD();
                }
              }, 1500);
            }
          } else {
            killPlayer();
          }
        } else {
          Audio.hit();
        }
        break;
      }
    }
  }
  bullets = bullets.filter(b => b.alive);
}

/* ── 玩家死亡 ── */
function killPlayer() {
  if (!player.alive) return;
  spawnParticles(player.getCenterX(CELL), player.getCenterY(CELL), '#ffcc00', 16);
  Audio.playerDie();
  player.alive = false;
  STATE.lives--;
  updateHUD();
  shakeScreen();

  if (STATE.lives <= 0) {
    STATE.over = true;
    STATE.running = false;
    setTimeout(() => showOverlay('gameover'), 600);
  } else {
    setTimeout(() => {
      if (!STATE.running) return;
      // 清除出生点敌人
      for (const e of enemies) {
        if (!e.alive) continue;
        const dx = Math.abs(e.x - 12), dy = Math.abs(e.y - 23);
        if (dx < 3 && dy < 3) e.alive = false;
      }
      player = new Player(12, 23);
    }, 600);
  }
}

/* ── 基地被毁 ── */
function destroyBase() {
  STATE.baseIntact = false;
  STATE.over = true;
  STATE.running = false;
  map.destroyBaseGfx();
  shakeScreen();
  // 爆炸粒子
  for (let cy=24;cy<=25;cy++) for (let cx=11;cx<=14;cx++)
    spawnParticles(cx*CELL+CELL/2, cy*CELL+CELL/2, '#ff0000', 10);
  Audio.baseDestroy();
  updateHUD();
  setTimeout(() => showOverlay('baseDestroyed'), 800);
}

/* ── 道具 ── */
function maybeDropPowerUp(x, y) {
  if (Math.random() > .15) return;
  const types = ['star','star','shield','life'];
  const type = types[Math.floor(Math.random() * types.length)];
  powerUps.push(new PowerUp(Math.round(x), Math.round(y), type));
}

function updatePowerUps() {
  for (const p of powerUps) {
    if (!p.alive) continue;
    p.update();
    // 碰撞检测
    if (player && player.alive) {
      const px = player.x, py = player.y;
      if (Math.abs(px - p.cx) < 1.2 && Math.abs(py - p.cy) < 1.2) {
        applyPowerUp(p);
        p.alive = false;
      }
    }
  }
  powerUps = powerUps.filter(p => p.alive);
}

function applyPowerUp(p) {
  Audio.powerUp();
  if (p.type === 'life') {
    STATE.lives = Math.min(STATE.lives + 1, 5);
    updateHUD();
  } else if (p.type === 'star') {
    player.powered = true;
    player.powerTimer = 600; // 10秒
  } else if (p.type === 'shield') {
    player.shieldTimer = 480; // 8秒
  }
}

/* ── 粒子 ── */
function spawnParticles(x, y, color, count) {
  for (let i = 0; i < count; i++) particles.push(new Particle(x, y, color));
}

function updateParticles() {
  for (const p of particles) p.update();
  particles = particles.filter(p => p.alive);
}

/* ── 屏幕震动 ── */
function shakeScreen() {
  wrapper.classList.remove('shake');
  void wrapper.offsetWidth;
  wrapper.classList.add('shake');
}

/* ── HUD ── */
function updateHUD() {
  hudScore.textContent = STATE.score;
  hudLevel.textContent = STATE.level;
  hudLives.textContent = STATE.lives;
  hudRemain.textContent = STATE.enemyTotal - STATE.enemySpawned + STATE.enemyAlive;
  if (STATE.baseIntact) {
    hudBase.innerHTML = '🏠 基地 <b>完好</b>';
  } else {
    hudBase.innerHTML = '🏠 基地 <b style="color:#666">已毁</b>';
  }
}

/* ── Overlay ── */
function showOverlay(type) {
  if (!type) { overlay.classList.add('hidden'); return; }
  overlay.classList.remove('hidden');

  let html = '';
  if (type === 'start') {
    html = `
      <h1>🎮 坦克大战</h1>
      <p>⬆⬇⬅➡ / WASD 移动</p>
      <p>空格 / J 射击</p>
      <p>P 暂停</p>
      <p style="margin-top:10px">保护基地！消灭敌人！</p>
      <button id="btn-start">开始游戏</button>`;
  } else if (type === 'paused') {
    html = `
      <h2>⏸️ 暂停中</h2>
      <p>按 P 继续</p>`;
  } else if (type === 'gameover') {
    html = `
      <h2>GAME OVER</h2>
      <p class="score-big">最终得分: ${STATE.score}</p>
      <p>到达关卡: ${STATE.level}</p>
      <button id="btn-restart">重新开始</button>`;
  } else if (type === 'baseDestroyed') {
    html = `
      <h2 style="color:#ff3344">💥 基地被毁!</h2>
      <p class="score-big">最终得分: ${STATE.score}</p>
      <p>到达关卡: ${STATE.level}</p>
      <button id="btn-restart">重新开始</button>`;
  }

  overlayContent.innerHTML = html;

  // 绑定按钮
  const btnStart = document.getElementById('btn-start');
  const btnRestart = document.getElementById('btn-restart');
  if (btnStart) btnStart.onclick = () => {
    try {
      console.log('start clicked');
      overlay.classList.add('hidden');
      startLevel();
      STATE.running = true;
      STATE.over = false;
      updateHUD();
      if (rafId) cancelAnimationFrame(rafId);
      console.log('calling gameLoop');
      gameLoop();
      console.log('gameLoop returned');
    } catch(e) {
      console.error('start error:', e);
      alert('Error: ' + e.message);
    }
  };
  if (btnRestart) btnRestart.onclick = () => {
    overlay.classList.add('hidden');
    reset();
    startLevel();
    STATE.running = true;
    STATE.over = false;
    updateHUD();
    if (rafId) cancelAnimationFrame(rafId);
    gameLoop();
  };
}

/* ── 启动 ── */
init();
showOverlay('start');
