/* ═══════════════════════════════════════════
   collision.js — 碰撞检测工具函数
   所有坐标计算均使用像素坐标系
   ═══════════════════════════════════════════ */

const Collision = {

  /** AABB 矩形重叠检测 */
  rectOverlap(a, b) {
    return !(a.right < b.left || a.left > b.right ||
             a.bottom < b.top || a.top > b.bottom);
  },

  /** 获取矩形边界 (像素坐标) */
  getBounds(obj, CELL) {
    const w = (obj.w || obj.width) * CELL;
    const h = (obj.h || obj.height) * CELL;
    return {
      left:   obj.x * CELL - w/2,
      top:    obj.y * CELL - h/2,
      right:  obj.x * CELL + w/2,
      bottom: obj.y * CELL + h/2,
    };
  },

  /** 坦克 vs 地图碰撞 (dx/dy 为像素偏移) */
  tankVsMap(tank, dx, dy, map, CELL) {
    const b = this.getBounds(tank, CELL);
    const nl = b.left   + dx,
          nt = b.top    + dy,
          nr = b.right  + dx,
          nb = b.bottom + dy;
    const pts = [
      [nl, nt], [nr, nt], [nl, nb], [nr, nb],
      [(nl+nr)/2, nt], [(nl+nr)/2, nb],
      [nl, (nt+nb)/2], [nr, (nt+nb)/2],
    ];
    for (const [px, py] of pts) {
      const c = map.getCell(Math.floor(px / CELL), Math.floor(py / CELL));
      if (c === 1 || c === 2 || c === 3 || c === 5) return true;
    }
    return false;
  },

  /** 坦克 vs 所有坦克 (dx/dy 为像素偏移) */
  tankVsTanks(tank, tanks, dx, dy, CELL) {
    const b = this.getBounds(tank, CELL);
    const nb = { left:b.left+dx, top:b.top+dy, right:b.right+dx, bottom:b.bottom+dy };
    for (const t of tanks) {
      if (t === tank || !t.alive) continue;
      if (this.rectOverlap(nb, this.getBounds(t, CELL))) return true;
    }
    return false;
  },

  /** 子弹 vs 地图 */
  bulletVsMap(bullet, map, CELL) {
    const cx = Math.floor(bullet.x / CELL);
    const cy = Math.floor(bullet.y / CELL);
    const cell = map.getCell(cx, cy);
    if (cell === 1) return 'brick';
    if (cell === 2) return 'steel';
    if (cell === 5) return 'base';
    return null;
  },

  /** 子弹 vs 坦克 */
  bulletVsTank(bullet, tank, CELL) {
    if (!tank.alive) return false;
    const b = this.getBounds(tank, CELL);
    return bullet.x >= b.left  && bullet.x <= b.right &&
           bullet.y >= b.top   && bullet.y <= b.bottom;
  },

  /** 两个坦克是否重叠 (用于出生点检测) */
  tankOverlap(a, b, CELL) {
    return this.rectOverlap(this.getBounds(a, CELL), this.getBounds(b, CELL));
  },
};
