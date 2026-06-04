/* ═══════════════════════════════════════════
   audio.js — Web Audio API 音效引擎
   无需外部音频文件，纯合成音效
   ═══════════════════════════════════════════ */

const Audio = {
  ctx: null,

  getCtx() {
    if (!this.ctx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      this.ctx = new Ctor();
    }
    return this.ctx;
  },

  /** 播放一个简单音调 */
  play(freq, dur, type='square', vol=0.08, ramp=0) {
    const c = this.getCtx();
    const t = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    if (ramp) g.gain.linearRampToValueAtTime(0, t + dur);
    else       g.gain.setValueAtTime(0, t + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start(t);
    o.stop(t + dur);
  },

  /** 开火 */
  shoot()  { this.play(800, .06, 'square', .07); },

  /** 击中砖墙 */
  hit()    { this.play(200, .08, 'square', .06); },

  /** 爆炸 */
  explode() {
    this.play(80, .18, 'sawtooth', .12, 1);
    this.play(40, .22, 'triangle', .10, 1);
  },

  /** 玩家死亡 */
  playerDie() {
    this.play(400, .10, 'square', .10);
    this.play(300, .12, 'square', .08);
    this.play(200, .15, 'sawtooth', .10);
  },

  /** 吃道具 */
  powerUp() {
    this.play(600, .06, 'square', .08);
    setTimeout(() => this.play(900, .08, 'square', .08), 70);
  },

  /** 过关 */
  levelClear() {
    [400,600,800,1000].forEach((f,i) =>
      setTimeout(() => this.play(f, .10, 'square', .08), i*100)
    );
  },

  /** 基地被毁 */
  baseDestroy() {
    this.play(200, .15, 'sawtooth', .15);
    this.play(100, .25, 'triangle', .15);
    this.play(50,  .35, 'square',   .20, 1);
  },
};
