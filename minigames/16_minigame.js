window.WEB_MINIGAMES.push({
  title: "Тетрис (100 очков)",
  triggerAfterLevel: 14,
  launch(sound, onDone) {
    const COLS = 10, ROWS = 20, CELL = 28;
    const CW = COLS * CELL, CH = ROWS * CELL;
    const TARGET_SCORE = 100;
    const BONUS_SEC = 20;
    const LINE_POINTS = new Array(0, 1, 3, 3, 4); // 1->1, 2->3, 3->3, 4->4

    const SHAPES = new Array(
      { color: "#00e5ff", m: new Array(new Array(1, 1, 1, 1)) },
      { color: "#ffd54f", m: new Array(new Array(1, 1), new Array(1, 1)) },
      { color: "#ba68c8", m: new Array(new Array(0, 1, 0), new Array(1, 1, 1)) },
      { color: "#00e676", m: new Array(new Array(0, 1, 1), new Array(1, 1, 0)) },
      { color: "#ff5252", m: new Array(new Array(1, 1, 0), new Array(0, 1, 1)) },
      { color: "#448aff", m: new Array(new Array(1, 0, 0), new Array(1, 1, 1)) },
      { color: "#ff9100", m: new Array(new Array(0, 0, 1), new Array(1, 1, 1)) }
    );

    const grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    let score = 0;
    let cur = null;
    let nextIdx = Math.floor(Math.random() * SHAPES.length);
    let closed = false, gameOver = false;
    let dropTimer = null, endTimer = null;

    // Состояние перетаскивания мышью / тачем
    let isPointerDown = false;
    let wasDragged = false;
    let downPxX = 0, downPxY = 0;
    let grabOffsetCol = 1;

    const finish = (won) => {
      if (closed) return;
      closed = true;
      clearInterval(dropTimer);
      clearTimeout(endTimer);
      MG_UI.close(true);
      onDone(won, won ? BONUS_SEC : 0);
    };

    const stage = MG_UI.open("Тетрис — Наберите 100 очков", () => finish(false));
    MG_UI.onCleanup(() => { closed = true; clearInterval(dropTimer); clearTimeout(endTimer); });
    MG_UI.setStatus(`Очки: 0/${TARGET_SCORE} | Награда: +${BONUS_SEC} с`, "#ffd54f");
    MG_UI.setHint("Клик — поворот | Зажать и повести — выбор места (пауза падения), отпустить — сброс вниз!", "#80deea");

    const wrap = document.createElement("div");
    wrap.style.cssText = "display:flex;gap:16px;align-items:flex-start;";
    stage.appendChild(wrap);

    const canvas = document.createElement("canvas");
    canvas.width = CW;
    canvas.height = CH;
    canvas.style.cssText = "background:#141a1f;border:2px solid #37474f;border-radius:6px;cursor:grab;";
    wrap.appendChild(canvas);
    const ctx = canvas.getContext("2d");

    const sideBox = document.createElement("div");
    sideBox.style.cssText = "width:130px;background:#141a1f;border:2px solid #37474f;border-radius:6px;padding:10px;text-align:center;";
    sideBox.innerHTML = '<div style="font-size:13px;font-weight:bold;color:#b0bec5;margin-bottom:8px;">Следующая:</div>';
    const nextCanvas = document.createElement("canvas");
    nextCanvas.width = 104;
    nextCanvas.height = 84;
    sideBox.appendChild(nextCanvas);
    const nCtx = nextCanvas.getContext("2d");
    wrap.appendChild(sideBox);

    const collides = (mat, px, py) => {
      for (let r = 0; r < mat.length; r++) {
        for (let c = 0; c < mat[r].length; c++) {
          if (!mat[r][c]) continue;
          const nx = px + c, ny = py + r;
          if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
          if (ny >= 0 && grid[ny][nx] !== null) return true;
        }
      }
      return false;
    };

    const rotateMatrix = (mat) => {
      const H = mat.length, W = mat[0].length;
      const res = Array.from({ length: W }, () => Array(H).fill(0));
      for (let r = 0; r < H; r++) {
        for (let c = 0; c < W; c++) res[c][H - 1 - r] = mat[r][c];
      }
      return res;
    };

    const drawNextPreview = () => {
      nCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
      const sh = SHAPES[nextIdx];
      const bs = 22;
      const ox = Math.floor((nextCanvas.width - sh.m[0].length * bs) / 2);
      const oy = Math.floor((nextCanvas.height - sh.m.length * bs) / 2);
      nCtx.fillStyle = sh.color;
      nCtx.strokeStyle = "#141a1f";
      nCtx.lineWidth = 2;
      for (let r = 0; r < sh.m.length; r++) {
        for (let c = 0; c < sh.m[r].length; c++) {
          if (!sh.m[r][c]) continue;
          nCtx.fillRect(ox + c * bs, oy + r * bs, bs, bs);
          nCtx.strokeRect(ox + c * bs, oy + r * bs, bs, bs);
        }
      }
    };

    const getGhostY = () => {
      let gy = cur.y;
      while (!collides(cur.m, cur.x, gy + 1)) gy++;
      return gy;
    };
    const drawBoard = () => {
      ctx.clearRect(0, 0, CW, CH);

      // Сетка стакана
      ctx.strokeStyle = "#1f2933";
      ctx.lineWidth = 1;
      for (let c = 1; c < COLS; c++) {
        ctx.beginPath(); ctx.moveTo(c * CELL, 0); ctx.lineTo(c * CELL, CH); ctx.stroke();
      }
      for (let r = 1; r < ROWS; r++) {
        ctx.beginPath(); ctx.moveTo(0, r * CELL); ctx.lineTo(CW, r * CELL); ctx.stroke();
      }

      // Упавшие блоки
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (!grid[r][c]) continue;
          ctx.fillStyle = grid[r][c];
          ctx.strokeStyle = "#141a1f";
          ctx.lineWidth = 2;
          ctx.fillRect(c * CELL, r * CELL, CELL, CELL);
          ctx.strokeRect(c * CELL, r * CELL, CELL, CELL);
        }
      }

      if (!cur || gameOver) return;

      // Полупрозрачная тень приземления на дне
      const gy = getGhostY();
      ctx.save();
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = cur.color;
      for (let r = 0; r < cur.m.length; r++) {
        for (let c = 0; c < cur.m[r].length; c++) {
          if (!cur.m[r][c] || gy + r < 0) continue;
          ctx.fillRect((cur.x + c) * CELL + 1, (gy + r) * CELL + 1, CELL - 2, CELL - 2);
        }
      }
      ctx.restore();

      // Текущая падающая (или удерживаемая) фигура
      ctx.fillStyle = cur.color;
      ctx.strokeStyle = isPointerDown ? "#ffffff" : "#141a1f";
      ctx.lineWidth = 2;
      for (let r = 0; r < cur.m.length; r++) {
        for (let c = 0; c < cur.m[r].length; c++) {
          if (!cur.m[r][c] || cur.y + r < 0) continue;
          ctx.fillRect((cur.x + c) * CELL, (cur.y + r) * CELL, CELL, CELL);
          ctx.strokeRect((cur.x + c) * CELL, (cur.y + r) * CELL, CELL, CELL);
        }
      }
    };

    const spawnPiece = () => {
      const sh = SHAPES[nextIdx];
      nextIdx = Math.floor(Math.random() * SHAPES.length);
      drawNextPreview();
      const mat = sh.m.map(row => [...row]);
      cur = {
        m: mat,
        color: sh.color,
        x: Math.floor((COLS - mat[0].length) / 2),
        y: 0
      };
      isPointerDown = false;
      wasDragged = false;
      if (collides(cur.m, cur.x, cur.y)) {
        gameOver = true;
        clearInterval(dropTimer);
        sound.playSfx("error");
        drawBoard();
        MG_UI.setHint(`Стакан переполнен! Набрано ${score}/${TARGET_SCORE} очков. Бонус не начислен.`, "#ff5252");
        endTimer = setTimeout(() => finish(false), 1800);
      }
    };

    const lockAndClear = () => {
      for (let r = 0; r < cur.m.length; r++) {
        for (let c = 0; c < cur.m[r].length; c++) {
          if (!cur.m[r][c]) continue;
          const gy = cur.y + r, gx = cur.x + c;
          if (gy >= 0 && gy < ROWS && gx >= 0 && gx < COLS) grid[gy][gx] = cur.color;
        }
      }

      let cleared = 0;
      for (let r = ROWS - 1; r >= 0; r--) {
        if (grid[r].every(cell => cell !== null)) {
          grid.splice(r, 1);
          grid.unshift(Array(COLS).fill(null));
          cleared++;
          r++;
        }
      }

      if (cleared > 0) {
        sound.playSfx("match");
        score += LINE_POINTS[Math.min(4, cleared)];
        MG_UI.setStatus(`Очки: ${score}/${TARGET_SCORE} | Награда: +${BONUS_SEC} с`, score >= TARGET_SCORE ? "#00e676" : "#ffd54f");
        if (score >= TARGET_SCORE) {
          gameOver = true;
          clearInterval(dropTimer);
          sound.playSfx("level_up");
          drawBoard();
          MG_UI.setHint(`Победа! Набрано ${score} очков! Награда: +${BONUS_SEC} сек!`, "#00e676");
          endTimer = setTimeout(() => finish(true), 1700);
          return;
        }
      } else {
        sound.playSfx("click");
      }

      spawnPiece();
      drawBoard();
    };

    const getCanvasCol = (clientX) => {
      const rect = canvas.getBoundingClientRect();
      const mx = (clientX - rect.left) * (CW / rect.width);
      return Math.floor(mx / CELL);
    };

    canvas.addEventListener("pointerdown", (e) => {
      if (closed || gameOver || !cur) return;
      isPointerDown = true;
      wasDragged = false;
      downPxX = e.clientX;
      downPxY = e.clientY;
      canvas.style.cursor = "grabbing";
      const clickCol = getCanvasCol(e.clientX);
      grabOffsetCol = Math.max(0, Math.min(cur.m[0].length - 1, clickCol - cur.x));
      drawBoard();
    });

    window.addEventListener("pointermove", (e) => {
      if (!isPointerDown || closed || gameOver || !cur) return;
      if (Math.hypot(e.clientX - downPxX, e.clientY - downPxY) > 10) wasDragged = true;
      if (!wasDragged) return;

      const targetX = getCanvasCol(e.clientX) - grabOffsetCol;
      while (cur.x < targetX && !collides(cur.m, cur.x + 1, cur.y)) cur.x++;
      while (cur.x > targetX && !collides(cur.m, cur.x - 1, cur.y)) cur.x--;
      drawBoard();
    });

    const onPointerRelease = () => {
      if (!isPointerDown || closed || gameOver || !cur) return;
      isPointerDown = false;
      canvas.style.cursor = "grab";

      if (!wasDragged) {
        // Короткий клик — поворот фигуры на 90° (с лёгким сдвигом от стены при необходимости)
        const rotated = rotateMatrix(cur.m);
        for (const shift of new Array(0, -1, 1, -2, 2)) {
          if (!collides(rotated, cur.x + shift, cur.y)) {
            cur.m = rotated;
            cur.x += shift;
            sound.playSfx("click");
            break;
          }
        }
        drawBoard();
      } else {
        // Отпустили после перетаскивания — мгновенный сброс на дно
        cur.y = getGhostY();
        lockAndClear();
      }
    };

    window.addEventListener("pointerup", onPointerRelease);
    MG_UI.onCleanup(() => {
      closed = true;
      clearInterval(dropTimer);
      clearTimeout(endTimer);
      window.removeEventListener("pointerup", onPointerRelease);
    });

    spawnPiece();
    drawBoard();
    dropTimer = setInterval(() => {
      if (closed || gameOver || isPointerDown || !cur) return;
      if (!collides(cur.m, cur.x, cur.y + 1)) {
        cur.y++;
        drawBoard();
      } else {
        lockAndClear();
      }
    }, 520);
  }
});
