/* ═══════════════════════════════════════════
   render.js — Canvas 渲染
   ═══════════════════════════════════════════ */

const Renderer = {

  /** 初始化渲染上下文 */
  init(canvas, CELL, W, H) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.CELL = CELL;
    this.W = W;
    this.H = H;
    this.animFrame = 0;
  },

  clear() {
    this.ctx.fillStyle = '#080c14';
    this.ctx.fillRect(0, 0, this.W, this.H);
  },

  /** ── 绘制地图 ── */
  drawMap(map) {
    const ctx = this.ctx, C = this.CELL;
    for (let cy = 0; cy < MAP_ROWS; cy++) {
      for (let cx = 0; cx < MAP_COLS; cx++) {
        const cell = map.getCell(cx, cy);
        if (cell === 0) continue;
        const x = cx * C, y = cy * C;

        if (cell === 1) this._drawBrick(x, y, C);
        else if (cell === 2) this._drawSteel(x, y, C);
        else if (cell === 3) this._drawWater(x, y, C);
        else if (cell === 4) this._drawTree(x, y, C);
        else if (cell === 5) this._drawBase(x, y, C, map.isBaseIntact());
      }
    }
  },

  _drawBrick(x, y, C) {
    const ctx = this.ctx;
    ctx.fillStyle = '#2a1a0a';
    ctx.fillRect(x, y, C, C);
    ctx.fillStyle = '#cc5500';
    ctx.fillRect(x+1, y+1, C/2-2, C/2-2);
    ctx.fillRect(x+C/2+1, y+C/2+1, C/2-2, C/2-2);
    ctx.fillStyle = '#ff7700';
    ctx.fillRect(x+C/2+1, y+1, C/2-2, C/2-2);
    ctx.fillRect(x+1, y+C/2+1, C/2-2, C/2-2);
    ctx.strokeStyle = 'rgba(255,68,0,.5)'; ctx.lineWidth = .5;
    ctx.strokeRect(x+.5, y+.5, C-1, C-1);
  },

  _drawSteel(x, y, C) {
    const ctx = this.ctx;
    ctx.fillStyle = '#2a3040'; ctx.fillRect(x, y, C, C);
    ctx.fillStyle = '#4a6080'; ctx.fillRect(x+2, y+2, C-4, C-4);
    ctx.fillStyle = '#6088aa'; ctx.fillRect(x+4, y+4, C-8, C-8);
    ctx.strokeStyle = 'rgba(136,187,221,.4)'; ctx.lineWidth = .5;
    ctx.strokeRect(x+.5, y+.5, C-1, C-1);
  },

  _drawWater(x, y, C) {
    const ctx = this.ctx;
    ctx.fillStyle = '#0a1a3a'; ctx.fillRect(x, y, C, C);
    const off = this.animFrame % 20;
    ctx.fillStyle = '#00aaff';
    ctx.globalAlpha = .6;
    for (let wx = 0; wx < C; wx += 6) {
      ctx.fillRect(x+wx, y+((wx+off)%3)*2, 5, 3);
      ctx.fillRect(x+wx, y+C/2+((wx+off+5)%3)*2, 5, 3);
    }
    ctx.globalAlpha = 1;
  },

  _drawTree(x, y, C) {
    const ctx = this.ctx;
    ctx.fillStyle = '#0a1a0a'; ctx.fillRect(x, y, C, C);
    ctx.fillStyle = '#00aa44'; ctx.globalAlpha = .4;
    ctx.beginPath(); ctx.arc(x+C/2, y+C/2, C/2-1, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#00ff66';
    ctx.beginPath(); ctx.arc(x+C/3, y+C/3, C/3, 0, Math.PI*2); ctx.fill();
    ctx.beginPath(); ctx.arc(x+C*2/3, y+C*2/3, C/3, 0, Math.PI*2); ctx.fill();
    ctx.globalAlpha = 1;
  },

  _drawBase(x, y, C, intact) {
    const ctx = this.ctx;
    ctx.fillStyle = '#1a1a2e'; ctx.fillRect(x, y, C, C);
    ctx.fillStyle = intact ? '#ff3344' : '#333';
    ctx.beginPath();
    ctx.moveTo(x+C*.5, y+C*.1);
    ctx.lineTo(x+C*.8, y+C*.5);
    ctx.lineTo(x+C*.65, y+C*.5);
    ctx.lineTo(x+C*.5, y+C*.85);
    ctx.lineTo(x+C*.35, y+C*.5);
    ctx.lineTo(x+C*.2, y+C*.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = intact ? '#ff6688' : '#555'; ctx.lineWidth = 1;
    ctx.stroke();
    if (intact) {
      ctx.fillStyle = 'rgba(255,50,70,.12)';
      ctx.fillRect(x, y, C, C);
    }
  },

  /** ── 绘制坦克 ── */
  drawTank(tank) {
    if (!tank.alive) return;
    if (tank.isSpawning() && tank.birthTimer % 6 < 3) return; // 闪烁

    const ctx = this.ctx, C = this.CELL;
    const cx = tank.getCenterX(C), cy = tank.getCenterY(C);
    const hw = tank.w * C / 2, hh = tank.h * C / 2;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tank.dir * Math.PI / 2);

    // 履带
    ctx.fillStyle = '#151525';
    ctx.fillRect(-hw, -hh, hw*.35, hh*2);
    ctx.fillRect(hw*.65, -hh, hw*.35, hh*2);
    ctx.fillStyle = '#252545';
    for (let i = -hh+3; i < hh; i += 6) {
      ctx.fillRect(-hw, i, hw*.35, 2);
      ctx.fillRect(hw*.65, i, hw*.35, 2);
    }
    // 车身
    ctx.fillStyle = tank.color;
    ctx.fillRect(-hw*.55, -hh*.7, hw*1.1, hh*1.4);
    // 边框
    ctx.strokeStyle = tank.isPlayer ? 'rgba(255,221,68,.6)' : 'rgba(255,255,255,.25)';
    ctx.lineWidth = 1;
    ctx.strokeRect(-hw*.55, -hh*.7, hw*1.1, hh*1.4);

    // 炮塔
    ctx.fillStyle = tank.isPlayer ? '#ffe066' : shadeColor(tank.color, -20);
    ctx.beginPath(); ctx.arc(0,0, hh*.5, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = tank.isPlayer ? '#ffdd00' : 'rgba(255,255,255,.3)';
    ctx.lineWidth = 1.2; ctx.stroke();

    // 炮管
    ctx.fillStyle = tank.isPlayer ? '#cc9900' : '#3a3a55';
    ctx.fillRect(-3, -hh*1.3, 6, hh*.8);
    ctx.strokeStyle = tank.isPlayer ? '#ffdd00' : '#555';
    ctx.lineWidth = .5;
    ctx.strokeRect(-3, -hh*1.3, 6, hh*.8);

    // 防护盾效果
    if (tank.isPlayer && tank.shieldTimer > 0) {
      ctx.strokeStyle = 'rgba(68,221,255,.6)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0,0, hh*1.3, 0, Math.PI*2); ctx.stroke();
      ctx.lineWidth = 4;
      ctx.globalAlpha = .15;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  },

  /** ── 绘制子弹 ── */
  drawBullets(bullets) {
    const ctx = this.ctx;
    for (const b of bullets) {
      if (!b.alive) continue;
      // 光晕
      const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.radius*3);
      if (b.isPlayerBullet) {
        g.addColorStop(0, 'rgba(255,255,100,.8)');
        g.addColorStop(.3, 'rgba(255,200,50,.4)');
        g.addColorStop(1, 'rgba(255,100,0,0)');
      } else {
        g.addColorStop(0, 'rgba(255,80,80,.8)');
        g.addColorStop(.3, 'rgba(255,40,40,.4)');
        g.addColorStop(1, 'rgba(255,0,0,0)');
      }
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.radius*3, 0, Math.PI*2); ctx.fill();
      // 内核
      ctx.fillStyle = b.isPlayerBullet ? '#fff' : '#faa';
      ctx.beginPath(); ctx.arc(b.x, b.y, b.radius, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = b.isPlayerBullet ? '#ff0' : '#f44';
      ctx.beginPath(); ctx.arc(b.x, b.y, b.radius*.5, 0, Math.PI*2); ctx.fill();
    }
  },

  /** ── 绘制粒子 ── */
  drawParticles(particles) {
    const ctx = this.ctx;
    for (const p of particles) {
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r*2);
      g.addColorStop(0, p.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = p.life / p.maxLife;
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r*2, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r*.3, 0, Math.PI*2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  },

  /** ── 绘制道具 ── */
  drawPowerUps(powerUps) {
    const ctx = this.ctx, C = this.CELL;
    for (const p of powerUps) {
      if (!p.alive || p.flash) continue;
      const x = p.cx * C + C/2, y = p.cy * C + C/2;
      const info = POWERUP_TYPES[p.type];
      ctx.fillStyle = info.color;
      ctx.beginPath(); ctx.arc(x, y, C*.4, 0, Math.PI*2); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1;
      ctx.stroke();
      ctx.font = `${C*.4}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fff';
      ctx.fillText(p.type==='star'?'⭐':p.type==='shield'?'🛡️':'💚', x, y);
    }
  },

  /** ── 绘制过关提示 ── */
  drawLevelClear() {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(0,0,0,.6)';
    ctx.fillRect(0, 0, this.W, this.H);
    ctx.font = `bold ${this.CELL*1.2}px Orbitron, monospace`;
    ctx.fillStyle = '#00ff64';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,255,100,.5)';
    ctx.shadowBlur = 20;
    ctx.fillText('🎉 关卡通过!', this.W/2, this.H/2);
    ctx.shadowBlur = 0;
  },
};

/** 颜色加深 */
function shadeColor(hex, pct) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + pct));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + pct));
  const b = Math.max(0, Math.min(255, (n & 0xff) + pct));
  return '#' + ((r<<16)|(g<<8)|b).toString(16).padStart(6,'0');
}
