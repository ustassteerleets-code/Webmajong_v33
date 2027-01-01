(function () {
  window.WEB_MINIGAMES = window.WEB_MINIGAMES || [];

  const COLORS = [
    { fill: "#29b6f6", hi: "#81d4fa", sh: "#0277bd" },
    { fill: "#0047cc", hi: "#3377ff", sh: "#00297a" },
    { fill: "#d8d8d8", hi: "#ffffff", sh: "#9e9e9e" },
    { fill: "#585858", hi: "#828282", sh: "#333333" }
  ];

  const PATTERNS = [
    [[0, 1, 2, 3], [0, 1, 2, 3], [0, 1, 2, 3], [0, 1, 2, 3]],
    [[0, 0, 0, 0], [1, 1, 1, 1], [2, 2, 2, 2], [3, 3, 3, 3]],
    [[1, 1, 1, 1], [1, 2, 2, 1], [1, 2, 2, 1], [1, 1, 1, 1]],
    [[0, 0, 1, 1], [0, 0, 1, 1], [2, 2, 3, 3], [2, 2, 3, 3]],
    [[0, 1, 2, 3], [1, 2, 3, 0], [2, 3, 0, 1], [3, 0, 1, 2]]
  ];

  function launchBondPuzzle(sound, onFinish) {
    const modal = document.getElementById("minigame-modal");
    const box = document.getElementById("minigame-container") || modal;
    if (!modal || !box) return;

    const wasMusicPlaying = sound && sound.bgmAudio && !sound.bgmAudio.paused;
    if (wasMusicPlaying) sound.bgmAudio.pause();

    const bondMusic = new Audio("sounds/music/James Bond.mp3");
    bondMusic.loop = true;
    bondMusic.volume = 0.5;
    if (!sound || sound.musicEnabled) {
      bondMusic.play().catch(() => {
        bondMusic.src = "sounds/James Bond.mp3";
        bondMusic.play().catch(() => {});
      });
    }

    const stopBondMusic = () => {
      bondMusic.pause();
      bondMusic.currentTime = 0;
      if (wasMusicPlaying && sound && sound.musicEnabled) {
        sound.bgmAudio.play().catch(() => {});
      }
    };

    const target = PATTERNS[Math.floor(Math.random() * PATTERNS.length)].map(r => [...r]);
    const grid = target.map(r => [...r]);

    const shiftRow = (g, r, dir) => {
      if (dir > 0) g[r].unshift(g[r].pop());
      else g[r].push(g[r].shift());
    };
    const shiftCol = (g, c, dir) => {
      if (dir > 0) {
        const last = g[3][c];
        for (let r = 3; r > 0; r--) g[r][c] = g[r - 1][c];
        g[0][c] = last;
      } else {
        const first = g[0][c];
        for (let r = 0; r < 3; r++) g[r][c] = g[r + 1][c];
        g[3][c] = first;
      }
    };

    const isSolved = () => {
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          if (grid[r][c] !== target[r][c]) return false;
        }
      }
      return true;
    };

    do {
      for (let i = 0; i < 16; i++) {
        const idx = Math.floor(Math.random() * 4);
        const dir = Math.random() < 0.5 ? 1 : -1;
        if (Math.random() < 0.5) shiftRow(grid, idx, dir);
        else shiftCol(grid, idx, dir);
      }
    } while (isSolved());

    let timeLeft = 190, moves = 0, finished = false, won = false;
    let cursorIdx = 0, hoverLamp = null;
    box.innerHTML = `
      <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;width:100%;height:100%;background:#05070a;border-radius:12px;padding:10px;box-sizing:border-box;font-family:monospace;color:#fff;user-select:none;">
        <div style="display:flex;justify-content:space-between;align-items:center;width:680px;max-width:100%;margin-bottom:6px;">
          <span style="color:#ffd54f;font-weight:bold;font-size:15px;">🕵️ ДЕАКТИВАЦИЯ РАКЕТЫ</span>
          <span id="jb-timer" style="color:#00e676;font-weight:bold;font-size:16px;">⏱ 01:30 | Ходы: 0</span>
          <button id="jb-exit" style="padding:5px 12px;background:#c62828;color:#fff;border:none;border-radius:5px;cursor:pointer;font-weight:bold;">✕ Выход</button>
        </div>
        <canvas id="jb-canvas" width="680" height="440" style="background:#000;border:2px solid #8d6e63;border-radius:8px;cursor:pointer;max-width:100%;"></canvas>
        <div style="margin-top:6px;font-size:12px;color:#b0bec5;text-align:center;">
          Кликайте по лампам вокруг поля (или стрелки + Пробел/Shift), чтобы сдвигать ряды как на образце справа
        </div>
      </div>
    `;

    modal.classList.remove("hidden");
    if (window.app && window.app._fitViewport) window.app._fitViewport();

    const canvas = box.querySelector("#jb-canvas");
    const ctx = canvas.getContext("2d");
    const timerEl = box.querySelector("#jb-timer");

    const cellSize = 68, gap = 4, gridW = cellSize * 4 + gap * 3, gx = 125, gy = 80;
    const lamps = [];
    for (let c = 0; c < 4; c++) lamps.push({ id: c, side: "top", idx: c, x: gx + c * (cellSize + gap) + cellSize / 2, y: gy - 22 });
    for (let r = 0; r < 4; r++) lamps.push({ id: 4 + r, side: "right", idx: r, x: gx + gridW + 22, y: gy + r * (cellSize + gap) + cellSize / 2 });
    for (let c = 0; c < 4; c++) lamps.push({ id: 8 + c, side: "bottom", idx: c, x: gx + c * (cellSize + gap) + cellSize / 2, y: gy + gridW + 22 });
    for (let r = 0; r < 4; r++) lamps.push({ id: 12 + r, side: "left", idx: r, x: gx - 22, y: gy + r * (cellSize + gap) + cellSize / 2 });

    const drawWire = (x1, y1, x2, y2) => {
      ctx.strokeStyle = "#9e865c";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.bezierCurveTo(x1 - 18, (y1 + y2) / 2, x2 + 18, (y1 + y2) / 2, x2, y2);
      ctx.stroke();
    };

    const drawLamp = (lamp, isActive) => {
      ctx.save();
      ctx.translate(lamp.x, lamp.y);
      if (lamp.side === "right") ctx.rotate(Math.PI / 2);
      else if (lamp.side === "bottom") ctx.rotate(Math.PI);
      else if (lamp.side === "left") ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = "#c2b280";
      ctx.fillRect(-14, 4, 28, 8);
      ctx.strokeStyle = "#3e2723";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-14, 4, 28, 8);
      ctx.beginPath();
      ctx.arc(0, 4, 13, Math.PI, 0);
      ctx.closePath();
      ctx.fillStyle = isActive ? "#ff9800" : "#262018";
      ctx.fill();
      ctx.strokeStyle = isActive ? "#ffe082" : "#8d6e63";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = isActive ? "#fff8e1" : "#9e9e9e";
      ctx.beginPath();
      ctx.arc(-5, -3, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const draw = () => {
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      drawWire(gx - 35, gy + 34, gx - 35, gy + 106);
      drawWire(gx - 35, gy + 178, gx - 35, gy + 250);
      drawWire(gx + gridW + 35, gy + 34, gx + gridW + 35, gy + 106);
      drawWire(gx + gridW + 35, gy + 178, gx + gridW + 35, gy + 250);

      ctx.fillStyle = "#1a1a1a";
      ctx.fillRect(gx - 4, gy - 4, gridW + 8, gridW + 8);
      ctx.strokeStyle = "#757575";
      ctx.lineWidth = 2;
      ctx.strokeRect(gx - 4, gy - 4, gridW + 8, gridW + 8);

      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const col = COLORS[grid[r][c]];
          const x = gx + c * (cellSize + gap), y = gy + r * (cellSize + gap);
          ctx.fillStyle = col.fill;
          ctx.fillRect(x, y, cellSize, cellSize);
          ctx.fillStyle = col.hi;
          ctx.fillRect(x, y, cellSize, 3);
          ctx.fillRect(x, y, 3, cellSize);
          ctx.fillStyle = col.sh;
          ctx.fillRect(x, y + cellSize - 3, cellSize, 3);
          ctx.fillRect(x + cellSize - 3, y, 3, cellSize);
        }
      }
      lamps.forEach(l => drawLamp(l, (hoverLamp && hoverLamp.id === l.id) || cursorIdx === l.id));
      const sx = 505, sy = 95, sCell = 22, sGap = 2, sW = sCell * 4 + sGap * 3;
      ctx.strokeStyle = "#9e865c";
      ctx.lineWidth = 3;
      ctx.strokeRect(sx - 8, sy - 8, sW + 16, sW + 16);
      ctx.fillStyle = "#111";
      ctx.fillRect(sx - 4, sy - 4, sW + 8, sW + 8);
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          ctx.fillStyle = COLORS[target[r][c]].fill;
          ctx.fillRect(sx + c * (sCell + sGap), sy + r * (sCell + sGap), sCell, sCell);
        }
      }
      drawWire(sx + sW / 2, sy + sW + 10, sx + sW / 2, sy + sW + 42);

      const rx = 505, ry = 235, rw = sW, rh = 135, rcx = rx + rw / 2;
      ctx.fillStyle = finished ? (won ? "#1b5e20" : "#b71c1c") : "#8c6d3f";
      ctx.fillRect(rx - 6, ry - 6, rw + 12, rh + 12);
      ctx.strokeStyle = "#d7ccc8";
      ctx.lineWidth = 3;
      ctx.strokeRect(rx - 8, ry - 8, rw + 16, rh + 16);

      ctx.save();
      ctx.strokeStyle = "#111";
      ctx.fillStyle = finished && won ? "#69f0ae" : "#6d522b";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(rcx, ry + 14);
      ctx.quadraticCurveTo(rcx + 22, ry + 45, rcx + 20, ry + 108);
      ctx.lineTo(rcx - 20, ry + 108);
      ctx.quadraticCurveTo(rcx - 22, ry + 45, rcx, ry + 14);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(rcx - 20, ry + 82); ctx.lineTo(rcx - 34, ry + 114); ctx.lineTo(rcx - 18, ry + 108);
      ctx.moveTo(rcx + 20, ry + 82); ctx.lineTo(rcx + 34, ry + 114); ctx.lineTo(rcx + 18, ry + 108);
      ctx.stroke();
      ctx.fillStyle = "#111";
      ctx.fillRect(rcx - 16, ry + 54, 8, 8); ctx.fillRect(rcx, ry + 54, 8, 8);
      ctx.fillRect(rcx - 8, ry + 62, 8, 8);  ctx.fillRect(rcx + 8, ry + 62, 8, 8);
      ctx.strokeRect(rcx - 11, ry + 108, 22, 8);
      ctx.restore();

      if (finished) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.72)";
        ctx.fillRect(gx - 4, gy - 4, gridW + 8, gridW + 8);
        ctx.textAlign = "center";
        ctx.font = "bold 24px monospace";
        ctx.fillStyle = won ? "#00e676" : "#ff5252";
        ctx.fillText(won ? "РАКЕТА ОБЕЗВРЕЖЕНА!" : "ВРЕМЯ ВЫШЛО!", gx + gridW / 2, gy + gridW / 2 - 10);
        ctx.font = "bold 16px monospace";
        ctx.fillStyle = "#ffd54f";
        ctx.fillText(won ? "Бонус: +25 сек к уровням!" : "Попробуйте ещё раз", gx + gridW / 2, gy + gridW / 2 + 24);
      }
    };

    const updateTimerText = () => {
      const m = String(Math.floor(timeLeft / 60)).padStart(2, "0");
      const s = String(timeLeft % 60).padStart(2, "0");
      timerEl.textContent = `⏱ ${m}:${s} | Ходы: ${moves}`;
      timerEl.style.color = timeLeft <= 15 ? "#ff5252" : "#00e676";
    };

    const triggerLamp = (lamp, reverse = false) => {
      if (finished) return;
      cursorIdx = lamp.id;
      const mult = reverse ? -1 : 1;
      if (lamp.side === "top") shiftCol(grid, lamp.idx, -1 * mult);
      else if (lamp.side === "bottom") shiftCol(grid, lamp.idx, 1 * mult);
      else if (lamp.side === "left") shiftRow(grid, lamp.idx, -1 * mult);
      else if (lamp.side === "right") shiftRow(grid, lamp.idx, 1 * mult);
      moves++;
      if (sound) sound.playSfx("click");
      updateTimerText();
      draw();
      if (isSolved()) endGame(true);
    };

    const endGame = (isWin) => {
      if (finished) return;
      finished = true; won = isWin;
      clearInterval(timerInt);
      if (sound) sound.playSfx(isWin ? "level_win" : "timeout");
      draw();
      setTimeout(() => closeGame(isWin), 2200);
    };

    const closeGame = (isWin) => {
      clearInterval(timerInt);
      window.removeEventListener("keydown", onKeyDown);
      stopBondMusic();
      modal.classList.add("hidden");
      box.innerHTML = "";
      if (window.app && window.app._fitViewport) window.app._fitViewport();
      if (onFinish) onFinish(isWin, isWin ? 45 : 0);
    };

    const getCanvasPos = (e) => {
      const rect = canvas.getBoundingClientRect();
      const cx = e.touches && e.touches[0] ? e.touches[0].clientX : e.clientX;
      const cy = e.touches && e.touches[0] ? e.touches[0].clientY : e.clientY;
      return { x: (cx - rect.left) * (canvas.width / rect.width), y: (cy - rect.top) * (canvas.height / rect.height) };
    };
    const findLampAt = (x, y) => lamps.find(l => Math.hypot(x - l.x, y - l.y) <= 22) || null;

    canvas.addEventListener("pointermove", (e) => {
      if (finished) return;
      const { x, y } = getCanvasPos(e);
      const found = findLampAt(x, y);
      if (found !== hoverLamp) { hoverLamp = found; if (found) cursorIdx = found.id; draw(); }
    });
    canvas.addEventListener("pointerdown", (e) => {
      if (finished) return;
      const { x, y } = getCanvasPos(e);
      const found = findLampAt(x, y);
      if (found) triggerLamp(found, e.button === 2);
    });

    const onKeyDown = (e) => {
      if (finished) return;
      if (["ArrowRight", "ArrowDown", "KeyD", "KeyS"].includes(e.code)) { e.preventDefault(); cursorIdx = (cursorIdx + 1) % 16; draw(); }
      else if (["ArrowLeft", "ArrowUp", "KeyA", "KeyW"].includes(e.code)) { e.preventDefault(); cursorIdx = (cursorIdx + 15) % 16; draw(); }
      else if (["Space", "Enter"].includes(e.code)) { e.preventDefault(); triggerLamp(lamps[cursorIdx], e.shiftKey); }
    };
    window.addEventListener("keydown", onKeyDown);
    box.querySelector("#jb-exit").onclick = () => { if (sound) sound.playSfx("click"); closeGame(false); };

    const timerInt = setInterval(() => {
      if (finished) return;
      if (--timeLeft <= 0) endGame(false);
      updateTimerText();
    }, 1000);

    updateTimerText();
    draw();
  }

  window.WEB_MINIGAMES.push({
    id: "james_bond_rocket",
    title: "Джеймс Бонд: Ракета",
    triggerAfterLevel: 4,
    launch: launchBondPuzzle
  });
})();
