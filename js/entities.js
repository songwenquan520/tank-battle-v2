/* ═══════════════════════════════════════════
   entities.js — 游戏实体类
   Tank / Enemy / Bullet / Particle / PowerUp
   ═══════════════════════════════════════════ */

const DIR = { UP:0, RIGHT:1, DOWN:2, LEFT:3 };
const DX  = [0, 1, 0, -1];
const DY  = [-1, 0, 1, 0];

/* ── Tank 基类 ───────────────────────────── */

class Tank {
  /** @param {number} x 格子坐标X
   *  @param {number} y 格子坐标Y
   *  @param {number} dir 朝向 DIR.UP..
   *  @param {string} color 颜色
   *  @param {number} speed 移动速度(像素/帧)
   *  @param {boolean} isPlayer */
  constructor(x, y, dir, color, speed, isPlayer=false) {
    this.x = x;
    this.y = y;
    this.dir = dir;
    this.color = color;
    this.speed = speed;
    this.isPlayer = isPlayer;
    this.alive = true;
    this.hp = 1;
    this.w = 1.6;          // 碰撞体积宽度(格子单位)
    this.h = 1.6;
    this.shootCooldown = 0;
    this.shootDelay = isPlayer ? 18 : 50;
    this.birthTimer = isPlayer ? 30 : 25; // 出生保护
    this.scoreValue = 100;
  }

  /** 像素中心 */
  getCenterX(cellSize) { return this.x * cellSize; }
  getCenterY(cellSize) { return this.y * cellSize; }

  /** 像素坐标(从格子坐标转) */
  getPx(cellSize) { return this.x * cellSize; }
  getPy(cellSize) { return this.y * cellSize; }

  /** 减小冷却 */
  tickCooldown() {
    if (this.shootCooldown > 0) this.shootCooldown--;
    if (this.birthTimer  > 0)   this.birthTimer--;
  }

  /** 是否处于出生保护期 */
  isSpawning() { return this.birthTimer > 0; }
}

/* ── Player 玩家 ────────────────────────── */

class Player extends Tank {
  constructor(x, y) {
    super(x, y, DIR.UP, '#ffcc00', 2.5, true);
    this.hp = 1;
    this.powered = false;
    this.powerTimer = 0;
    this.shieldTimer = 0;
    this.shootDelay = 18;
  }

  tickPowerUp() {
    if (this.powered) {
      this.powerTimer--;
      if (this.powerTimer <= 0) this.powered = false;
    }
    if (this.shieldTimer > 0) this.shieldTimer--;
  }
}

/* ── Enemy 敌方坦克 ─────────────────────── */

class Enemy extends Tank {
  constructor(x, y, type) {
    super(x, y, DIR.DOWN, type.color, type.speed);
    this.hp = type.hp;
    this.scoreValue = type.score;
    this.moveDir = DIR.DOWN;
    this.changeDirTimer = 0;
    this.shootDelay = type.shootDelay || 50;
  }

  /** AI 移动决策 */
  aiUpdate(map, cellSize, allTanks) {
    this.tickCooldown();
    if (this.isSpawning()) return;

    this.changeDirTimer--;
    const moveAmount = this.speed * 0.06;
    let dx = 0, dy = 0;

    // 是否碰到障碍
    if (this.changeDirTimer <= 0 ||
        Collision.tankVsMap(this, DX[this.moveDir]*moveAmount*cellSize, DY[this.moveDir]*moveAmount*cellSize, map, cellSize)) {
      this.moveDir = Math.floor(Math.random() * 4);
      this.changeDirTimer = 20 + Math.floor(Math.random() * 30);
    } else {
      dx = DX[this.moveDir] * moveAmount;
      dy = DY[this.moveDir] * moveAmount;
    }

    // 尝试移动
    if (!Collision.tankVsMap(this, dx * cellSize, dy * cellSize, map, cellSize) &&
        !Collision.tankVsTanks(this, allTanks, dx * cellSize, dy * cellSize, cellSize)) {
      this.x += dx;
      this.y += dy;
      this.dir = this.moveDir;
    }

    // 随机射击
    if (this.shootCooldown <= 0 && Math.random() < 0.025) {
      this.shootCooldown = this.shootDelay;
      return { shoot: true, dir: this.dir, x: this.getPx(cellSize), y: this.getPy(cellSize) };
    }
    return null;
  }
}

/* ── Bullet 子弹 ────────────────────────── */

class Bullet {
  constructor(x, y, dir, isPlayerBullet, speed=7) {
    this.x = x;
    this.y = y;
    this.dir = dir;
    this.isPlayerBullet = isPlayerBullet;
    this.speed = speed;
    this.alive = true;
    this.radius = 3;
  }

  move() {
    this.x += DX[this.dir] * this.speed;
    this.y += DY[this.dir] * this.speed;
  }
}

/* ── Particle 粒子 ──────────────────────── */

class Particle {
  constructor(x, y, color) {
    this.x = x;
    this.y = y;
    this.color = color;
    this.vx = (Math.random() - .5) * 2.5;
    this.vy = (Math.random() - .5) * 2.5;
    this.r = 1.5 + Math.random() * 3;
    this.life = 12 + Math.floor(Math.random() * 12);
    this.maxLife = this.life;
    this.alive = true;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.life--;
    if (this.life <= 0) this.alive = false;
  }
}

/* ── PowerUp 道具 ───────────────────────── */

const POWERUP_TYPES = {
  star:  { label:'⭐火力增强', color:'#ffdd00', effect:'power' },
  shield:{ label:'🛡️防护盾',   color:'#44ddff', effect:'shield' },
  life:  { label:'💚+1生命',   color:'#44ff44', effect:'life' },
};

class PowerUp {
  constructor(cx, cy, type) {
    this.cx = cx;
    this.cy = cy;
    this.type = type;
    this.alive = true;
    this.timer = 360; // 6秒后消失
    this.flash = false;
  }

  update() {
    this.timer--;
    if (this.timer <= 0) this.alive = false;
    this.flash = this.timer < 90 && Math.floor(this.timer / 6) % 2 === 0;
  }
}
