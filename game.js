/* 贪吃蛇 · 原生 JS 核心玩法逻辑（无第三方库、无网络请求） */
(function () {
  'use strict';

  // ---------- 常量 ----------
  var GRID = 20;          // 20 × 20 网格
  var CELL = 20;          // 每格 20px（画布 400 × 400）
  var SIZE = GRID * CELL;
  var BASE_TICK = 150;    // 初始 tick 间隔（ms）
  var MIN_TICK = 70;      // 最快 tick 间隔（ms）
  var TICK_STEP = 5;      // 每吃一个食物提速 5ms
  var SWIPE_THRESHOLD = 24; // 滑动切换方向阈值（px）
  var BEST_KEY = 'snake_best_score';

  // ---------- DOM 契约 ----------
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var scoreEl = document.getElementById('score');
  var bestEl = document.getElementById('best-score');
  var overlay = document.getElementById('overlay');
  var overlayTitle = document.getElementById('overlay-title');
  var overlayText = document.getElementById('overlay-text');
  var startBtn = document.getElementById('start-btn');
  var pauseBtn = document.getElementById('pause-btn');
  var restartBtn = document.getElementById('restart-btn');
  var dirButtons = document.querySelectorAll('[data-dir]');

  // ---------- 状态 ----------
  var state = 'idle';     // idle | running | paused | over
  var snake = [];         // 蛇身数组，snake[0] 为蛇头
  var dir = { x: 1, y: 0 };
  var queue = [];         // 方向输入队列，最多缓存 2 个
  var food = { x: 0, y: 0 };
  var score = 0;
  var eaten = 0;
  var tickMs = BASE_TICK;
  var acc = 0;
  var lastTime = 0;
  var rafId = null;
  var best = loadBest();

  // ---------- localStorage ----------
  function loadBest() {
    try {
      var v = parseInt(window.localStorage.getItem(BEST_KEY), 10);
      return isNaN(v) || v < 0 ? 0 : v;
    } catch (e) {
      return 0;
    }
  }

  function saveBest(v) {
    try {
      window.localStorage.setItem(BEST_KEY, String(v));
    } catch (e) {
      /* 隐私模式等不可写时忽略 */
    }
  }

  // ---------- 工具 ----------
  function samePos(a, b) {
    return a.x === b.x && a.y === b.y;
  }

  function isOpposite(a, b) {
    return a.x + b.x === 0 && a.y + b.y === 0;
  }

  function randomEmptyCell() {
    var occupied = {};
    for (var i = 0; i < snake.length; i++) {
      occupied[snake[i].x + ',' + snake[i].y] = true;
    }
    var free = [];
    for (var y = 0; y < GRID; y++) {
      for (var x = 0; x < GRID; x++) {
        if (!occupied[x + ',' + y]) free.push({ x: x, y: y });
      }
    }
    if (free.length === 0) return null; // 棋盘已满
    return free[Math.floor(Math.random() * free.length)];
  }

  // ---------- UI 更新 ----------
  function updateScoreUI() {
    if (scoreEl) scoreEl.textContent = String(score);
    if (bestEl) bestEl.textContent = String(best);
  }

  function showOverlay(title, text) {
    if (!overlay) return;
    overlay.classList.remove('hidden');
    if (overlayTitle) overlayTitle.textContent = title;
    if (overlayText) overlayText.textContent = text;
  }

  function hideOverlay() {
    if (overlay) overlay.classList.add('hidden');
  }

  function refreshOverlay() {
    if (state === 'idle') {
      showOverlay('贪吃蛇', '按开始或方向键开始 · 当前最高分 ' + best);
    } else if (state === 'paused') {
      showOverlay('已暂停', '按空格或开始继续 · 得分 ' + score);
    } else if (state === 'over') {
      showOverlay('游戏结束', '得分 ' + score + ' · 最高分 ' + best);
    } else {
      hideOverlay();
    }
  }

  // ---------- 重置 ----------
  function resetGame() {
    snake = [
      { x: 9, y: 10 },
      { x: 8, y: 10 },
      { x: 7, y: 10 }
    ];
    dir = { x: 1, y: 0 };
    queue = [];
    score = 0;
    eaten = 0;
    tickMs = BASE_TICK;
    acc = 0;
    lastTime = 0;
    food = randomEmptyCell() || { x: 14, y: 10 };
    updateScoreUI();
  }

  // ---------- 绘制 ----------
  function roundRectPath(x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, w, h, rr);
      return;
    }
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function draw() {
    // 背景
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, SIZE, SIZE);

    // 细网格
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 1;
    for (var g = 1; g < GRID; g++) {
      var p = g * CELL + 0.5;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, SIZE);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(SIZE, p);
      ctx.stroke();
    }

    // 食物（圆角圆形 + 高光）
    if (food) {
      var fx = food.x * CELL + CELL / 2;
      var fy = food.y * CELL + CELL / 2;
      var pulse = 0.5 + 0.5 * Math.sin(Date.now() / 260);
      ctx.save();
      ctx.shadowColor = 'rgba(248, 113, 113, 0.7)';
      ctx.shadowBlur = 8 + pulse * 6;
      ctx.fillStyle = '#f87171';
      ctx.beginPath();
      ctx.arc(fx, fy, CELL * 0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.beginPath();
      ctx.arc(fx - CELL * 0.1, fy - CELL * 0.12, CELL * 0.09, 0, Math.PI * 2);
      ctx.fill();
    }

    // 蛇身（圆角方块，从头到尾渐变）
    for (var i = snake.length - 1; i >= 0; i--) {
      var seg = snake[i];
      var t = snake.length > 1 ? i / (snake.length - 1) : 0;
      var pad = i === 0 ? 1.5 : 2.5;
      var x = seg.x * CELL + pad;
      var y = seg.y * CELL + pad;
      var s = CELL - pad * 2;
      if (i === 0) {
        ctx.fillStyle = '#4ade80';
      } else {
        // 从 #22c55e 渐变到 #15803d
        var r = Math.round(34 - 13 * t);
        var gg = Math.round(197 - 69 * t);
        var b = Math.round(94 - 33 * t);
        ctx.fillStyle = 'rgb(' + r + ',' + gg + ',' + b + ')';
      }
      roundRectPath(x, y, s, s, i === 0 ? 6 : 5);
      ctx.fill();
    }

    // 蛇眼
    if (snake.length > 0) {
      var head = snake[0];
      var cx = head.x * CELL + CELL / 2;
      var cy = head.y * CELL + CELL / 2;
      var ox = dir.x * 3.5;
      var oy = dir.y * 3.5;
      var px = dir.y !== 0 ? 4 : 0;
      var py = dir.x !== 0 ? 4 : 0;
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(cx + ox + px, cy + oy + py, 2, 0, Math.PI * 2);
      ctx.arc(cx + ox - px, cy + oy - py, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---------- 主循环 ----------
  function loop(now) {
    rafId = window.requestAnimationFrame(loop);
    if (state !== 'running') {
      lastTime = now;
      draw();
      return;
    }
    if (!lastTime) lastTime = now;
    var dt = now - lastTime;
    lastTime = now;
    if (dt > 250) dt = 250; // 防后台切换回来后一次性追帧
    acc += dt;
    while (acc >= tickMs && state === 'running') {
      acc -= tickMs;
      step();
    }
    draw();
  }

  function startLoop() {
    if (rafId !== null) return; // 不重复启动 rAF，避免循环泄漏
    lastTime = 0;
    rafId = window.requestAnimationFrame(loop);
  }

  // ---------- 单步逻辑 ----------
  function pushDirection(nd) {
    if (state !== 'running' && state !== 'idle' && state !== 'paused') return;
    // 与队列末尾（或当前方向）比较，避免同帧连续输入导致 180° 反向自杀
    var ref = queue.length ? queue[queue.length - 1] : dir;
    if (nd.x === ref.x && nd.y === ref.y) return;
    if (isOpposite(nd, ref)) return;
    if (queue.length >= 2) return;
    queue.push({ x: nd.x, y: nd.y });
  }

  function step() {
    if (queue.length) {
      dir = queue.shift();
    }
    var head = snake[0];
    var next = { x: head.x + dir.x, y: head.y + dir.y };

    // 撞墙
    if (next.x < 0 || next.x >= GRID || next.y < 0 || next.y >= GRID) {
      endGame();
      return;
    }

    var willEat = food && samePos(next, food);
    // 撞自己（如果不吃食物，蛇尾会同步移走，不算碰撞）
    var limit = willEat ? snake.length : snake.length - 1;
    for (var i = 0; i < limit; i++) {
      if (snake[i].x === next.x && snake[i].y === next.y) {
        endGame();
        return;
      }
    }

    snake.unshift(next);
    if (willEat) {
      score += 10;
      eaten += 1;
      tickMs = Math.max(MIN_TICK, BASE_TICK - eaten * TICK_STEP);
      if (score > best) {
        best = score;
        saveBest(best);
      }
      updateScoreUI();
      var nextFood = randomEmptyCell();
      if (nextFood) {
        food = nextFood;
      } else {
        // 蛇占满整个棋盘：胜利，按结束处理
        endGame(true);
        return;
      }
    } else {
      snake.pop();
    }
  }

  function endGame(win) {
    state = 'over';
    if (score > best) {
      best = score;
      saveBest(best);
    }
    updateScoreUI();
    if (win) {
      showOverlay('游戏结束', '恭喜填满棋盘！得分 ' + score + ' · 最高分 ' + best);
    } else {
      refreshOverlay();
    }
    draw();
  }

  // ---------- 状态切换 ----------
  function startGame() {
    if (state === 'running') return;
    if (state === 'idle' || state === 'over') {
      if (state === 'over') resetGame();
      state = 'running';
      acc = 0;
      lastTime = 0;
      hideOverlay();
      startLoop();
    } else if (state === 'paused') {
      state = 'running';
      lastTime = 0;
      hideOverlay();
      startLoop();
    }
  }

  function togglePause() {
    if (state === 'running') {
      state = 'paused';
      refreshOverlay();
      draw();
    } else if (state === 'paused') {
      state = 'running';
      lastTime = 0;
      hideOverlay();
      startLoop();
    }
  }

  function restartGame() {
    resetGame();
    state = 'running';
    acc = 0;
    lastTime = 0;
    hideOverlay();
    startLoop();
    draw();
  }

  // ---------- 输入：键盘 ----------
  var KEY_DIRS = {
    ArrowUp: { x: 0, y: -1 },
    ArrowDown: { x: 0, y: 1 },
    ArrowLeft: { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 },
    w: { x: 0, y: -1 },
    s: { x: 0, y: 1 },
    a: { x: -1, y: 0 },
    d: { x: 1, y: 0 },
    W: { x: 0, y: -1 },
    S: { x: 0, y: 1 },
    A: { x: -1, y: 0 },
    D: { x: 1, y: 0 }
  };

  function onKeyDown(e) {
    var key = e.key;
    if (key === ' ' || key === 'Spacebar' || e.code === 'Space') {
      e.preventDefault();
      if (state === 'idle' || state === 'over') {
        startGame();
      } else {
        togglePause();
      }
      return;
    }
    var nd = KEY_DIRS[key];
    if (nd) {
      if (key.indexOf('Arrow') === 0) e.preventDefault();
      if (state === 'idle') {
        // 方向键直接开始：初始朝右，若按左键则不反向而直接开始
        startGame();
      }
      if (state === 'paused') return; // 暂停时不响应方向输入，保持暂停
      if (state === 'running') pushDirection(nd);
    }
  }

  // ---------- 输入：按钮 ----------
  if (startBtn) {
    startBtn.addEventListener('click', function () {
      startGame();
    });
  }
  if (pauseBtn) {
    pauseBtn.addEventListener('click', function () {
      togglePause();
    });
  }
  if (restartBtn) {
    restartBtn.addEventListener('click', function () {
      restartGame();
    });
  }
  for (var d = 0; d < dirButtons.length; d++) {
    (function (btn) {
      btn.addEventListener('click', function () {
        var name = btn.getAttribute('data-dir');
        var map = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
        var nd = map[name];
        if (!nd) return;
        if (state === 'idle') {
          startGame();
        } else if (state === 'over') {
          resetGame();
          startGame();
        } else if (state === 'paused') {
          return;
        }
        pushDirection(nd);
      });
    })(dirButtons[d]);
  }

  // ---------- 输入：滑动（canvas 上阈值 24px） ----------
  var touchStart = null;

  function onPointerDown(x, y) {
    touchStart = { x: x, y: y };
  }

  function onPointerMove(x, y) {
    if (!touchStart) return;
    var dx = x - touchStart.x;
    var dy = y - touchStart.y;
    if (Math.abs(dx) < SWIPE_THRESHOLD && Math.abs(dy) < SWIPE_THRESHOLD) return;
    var nd;
    if (Math.abs(dx) > Math.abs(dy)) {
      nd = { x: dx > 0 ? 1 : -1, y: 0 };
    } else {
      nd = { x: 0, y: dy > 0 ? 1 : -1 };
    }
    if (state === 'idle') {
      startGame();
    } else if (state === 'over') {
      resetGame();
      startGame();
    } else if (state === 'paused') {
      return;
    }
    pushDirection(nd);
    // 重置起点，支持连续滑动转向
    touchStart = { x: x, y: y };
  }

  function onPointerUp() {
    touchStart = null;
  }

  canvas.addEventListener('touchstart', function (e) {
    if (e.touches && e.touches.length) {
      onPointerDown(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, { passive: true });

  canvas.addEventListener('touchmove', function (e) {
    if (e.touches && e.touches.length) {
      e.preventDefault(); // 防止滑动时页面滚动
      onPointerMove(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, { passive: false });

  canvas.addEventListener('touchend', onPointerUp);
  canvas.addEventListener('touchcancel', onPointerUp);

  // 鼠标拖拽也支持（桌面端体验）
  canvas.addEventListener('mousedown', function (e) {
    onPointerDown(e.clientX, e.clientY);
  });
  window.addEventListener('mousemove', function (e) {
    if (touchStart) onPointerMove(e.clientX, e.clientY);
  });
  window.addEventListener('mouseup', onPointerUp);

  // ---------- 启动 ----------
  window.addEventListener('keydown', onKeyDown);

  resetGame();
  state = 'idle';
  refreshOverlay();
  updateScoreUI();
  draw();
  startLoop(); // 单一 rAF 循环常驻，不创建 setInterval，不会泄漏
})();