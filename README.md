# 🎮 坦克大战 — Cyber Battle

HTML5 Canvas 坦克大战游戏，赛博朋克风格，纯 JavaScript 实现。

## 📁 项目结构

```
tank-battle-v2/
├── index.html          # 入口页面
├── css/
│   └── style.css       # 赛博朋克主题样式
├── js/
│   ├── main.js         # 主逻辑 (游戏状态/循环/输入)
│   ├── entities.js     # 实体类 (Tank/Enemy/Bullet/Particle/PowerUp)
│   ├── map.js          # 地图定义 & 关卡数据
│   ├── collision.js    # 碰撞检测工具
│   ├── render.js       # Canvas 渲染
│   └── audio.js        # Web Audio API 合成音效
└── assets/             # 预留资源目录
```

## 🕹️ 操作

| 按键 | 功能 |
|------|------|
| ⬆⬇⬅➡ / WASD | 移动 |
| 空格 / J | 射击 |
| P | 暂停/继续 |

## 🎯 玩法

- 消灭所有敌方坦克过关
- 保护底部中央的基地（鹰标），被毁则游戏结束
- 3条命，吃 ❤️ 道具可增加
- 吃 ⭐ 火力增强（双发）
- 吃 🛡️ 防护盾

## 🧱 地图元素

- 🧱 砖墙 — 可被子弹摧毁
- 🔩 钢墙 — 不可摧毁
- 🌊 水域 — 坦克无法通过
- 🌳 树丛 — 坦克可通过，遮挡视线

## 🚀 运行

```bash
# 直接用浏览器打开
open index.html

# 或用任意静态服务器
python3 -m http.server 8000
# 访问 http://localhost:8000
```

## 🔧 扩展建议

1. **新关卡** — 在 `map.js` 的 `LEVELS` 数组中添加新的 26×26 地图
2. **新敌人类** — 继承 `Enemy` 类，重写 `aiUpdate` 实现不同行为
3. **多玩家** — 新增第二个 `Player` 实例，绑定不同按键
4. **关卡编辑器** — 添加可视化地图编辑功能
5. **排行榜** — 使用 `localStorage` 保存高分
6. **移动端** — 添加虚拟摇杆和触屏射击按钮
