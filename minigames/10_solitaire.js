window.WEB_MINIGAMES.push({
  title: "Танчики",
  triggerAfterLevel: 18,
  launch(sound, onDone) {
    const CELL = 44, COLS = 21, ROWS = 15;
    const CW = COLS * CELL, CH = ROWS * CELL;
    const TANK_SIZE = 38, BULLET_SPEED = 320, PLAYER_SPEED = 195, ENEMY_SPEED = 125;
    const BONUS_PER_KILL = 6;
    const EMPTY = 0, BRICK = 1, STEEL = 2, BASE = 3;

    const DIRS = {
      UP:    { dx: 0,  dy: -1, angle: 0 },
      RIGHT: { dx: 1,  dy: 0,  angle: Math.PI / 2 },
      DOWN:  { dx: 0,  dy: 1,  angle: Math.PI },
      LEFT:  { dx: -1, dy: 0,  angle: -Math.PI / 2 }
    };

    let closed = false, gameOver = false, rafId = null, timer = null, lastTs = 0;
    let kills = 0, baseAlive = true;
    const baseCell = [ROWS - 1, Math.floor(COLS / 2)];
    const grid = Array.from({ length: ROWS }, () => Array(COLS).fill(EMPTY));

    const finish = (won, bonus) => {
      if (closed) return;
      closed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timer);
      MG_UI.close(true);
      onDone(won, bonus);
    };

    const stage = MG_UI.open("Танчики — Защита штаба", () => finish(false, 0));
    MG_UI.onCleanup(() => { closed = true; cancelAnimationFrame(rafId); clearTimeout(timer); });

    const canvas = document.createElement("canvas");
    canvas.width = CW;
    canvas.height = CH;
    canvas.style.background = "#141a1f";
    canvas.style.border = "2px solid #37474f";
    canvas.style.borderRadius = "6px";
    canvas.style.cursor = "pointer";
    stage.appendChild(canvas);
    const ctx = canvas.getContext("2d");

    // Офлайн-холст для статичных стен (перерисовывается только при разрушении кирпича)
    const staticCanvas = document.createElement("canvas");
    staticCanvas.width = CW;
    staticCanvas.height = CH;
    const sCtx = staticCanvas.getContext("2d");

    const cellCenter = (r, c) => [c * CELL + CELL / 2, r * CELL + CELL / 2];

    const makeTank = (r, c, dir, color = "#e53935") => {
      const [cx, cy] = cellCenter(r, c);
      return { r, c, x: cx, y: cy, tx: cx, ty: cy, moving: false, dir, color, cooldown: 0 };
    };

    // Генерация карты и штаба
    const [br, bc] = baseCell;
    grid[br][bc] = BASE;
    const shield = [[br, bc - 1], [br - 1, bc - 1], [br - 1, bc], [br - 1, bc + 1], [br, bc + 1]];
    shield.forEach(([sr, sc]) => { if (sr >= 0 && sc >= 0 && sc < COLS) grid[sr][sc] = BRICK; });

    const spawnCols = new Array(1, 5, 10, 15, 19);
    const safeSet = new Set(shield.map(p => p.join(",")));
    safeSet.add(baseCell.join(","));
    safeSet.add(`${ROWS - 1},${bc - 2}`);
    safeSet.add(`${ROWS - 2},${bc - 2}`);
    spawnCols.forEach(c => { safeSet.add(`0,${c}`); safeSet.add(`1,${c}`); });

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (safeSet.has(`${r},${c}`)) continue;
        const roll = Math.random();
        if (roll < 0.18) grid[r][c] = BRICK;
        else if (roll < 0.23 && r >= 2) grid[r][c] = STEEL;
      }
    }

    const rebuildStaticLayer = () => {
      sCtx.clearRect(0, 0, CW, CH);
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const cell = grid[r][c];
          if (cell === EMPTY) continue;
          const x = c * CELL, y = r * CELL;
          if (cell === BRICK) {
            const img = MG_UI.getImage("tank_brick.png");
            if (img) sCtx.drawImage(img, x, y, CELL, CELL);
            else {
              sCtx.fillStyle = "#bf360c";
              sCtx.strokeStyle = "#ff8a65";
              sCtx.lineWidth = 1.5;
              sCtx.fillRect(x + 1, y + 1, CELL - 2, CELL - 2);
              sCtx.strokeRect(x + 1, y + 1, CELL - 2, CELL - 2);
            }
          } else if (cell === STEEL) {
            const img = MG_UI.getImage("tank_steel.png");
            if (img) sCtx.drawImage(img, x, y, CELL, CELL);
            else {
              sCtx.fillStyle = "#78909c";
              sCtx.strokeStyle = "#eceff1";
              sCtx.lineWidth = 2;
              sCtx.fillRect(x + 1, y + 1, CELL - 2, CELL - 2);
              sCtx.strokeRect(x + 1, y + 1, CELL - 2, CELL - 2);
            }
          } else if (cell === BASE) {
            const img = MG_UI.getImage(baseAlive ? "tank_base.png" : "tank_base_dead.png");
            if (img) sCtx.drawImage(img, x, y, CELL, CELL);
            else {
              sCtx.fillStyle = baseAlive ? "#1565c0" : "#424242";
              sCtx.strokeStyle = "#ffd54f";
              sCtx.lineWidth = 2;
              sCtx.fillRect(x + 2, y + 2, CELL - 4, CELL - 4);
              sCtx.strokeRect(x + 2, y + 2, CELL - 4, CELL - 4);
              sCtx.font = "22px 'Segoe UI Emoji', Arial";
              sCtx.textAlign = "center";
              sCtx.textBaseline = "middle";
              sCtx.fillText(baseAlive ? "🦅" : "💥", x + CELL / 2, y + CELL / 2);
            }
          }
        }
      }
    };

    const player = { ...makeTank(ROWS - 1, bc - 2, "UP", "#43a047"), alive: true, path: [] };
    let targetCell = null;

    const enemyCount = 2 + Math.floor(Math.random() * 4);
    const colors = ["#e53935", "#8e24aa", "#fb8c00", "#00acc1", "#d81b60"];
    const enemies = [...spawnCols].sort(() => Math.random() - 0.5).slice(0, enemyCount).map((col, i) => {
      const t = makeTank(0, col, "DOWN", colors[i % colors.length]);
      t.cooldown = performance.now() + 400 + Math.random() * 800;
      return t;
    });

    let bullets = [];
    let explosions = [];

    MG_UI.setStatus(`🎯 Врагов: ${enemies.length}/${enemyCount} | 🦅 Штаб цел | ⏳ Бонус: +0 с`);
    MG_UI.setHint("Защитите штаб! Клик/тап по своему танку — ВЫСТРЕЛ | По клетке поля — ЕХАТЬ ТУДА");

    const findPath = (start, goal) => {
      if (start[0] === goal[0] && start[1] === goal[1]) return [];
      const q = [start];
      const came = new Map([[start.join(","), null]]);
      while (q.length > 0) {
        const cur = q.shift();
        if (cur[0] === goal[0] && cur[1] === goal[1]) break;
        for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
          const nr = cur[0] + dr, nc = cur[1] + dc;
          const key = `${nr},${nc}`;
          if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && !came.has(key) && grid[nr][nc] === EMPTY) {
            came.set(key, cur);
            q.push([nr, nc]);
          }
        }
      }
      if (!came.has(goal.join(","))) return [];
      const res = [];
      let curr = goal;
      while (curr[0] !== start[0] || curr[1] !== start[1]) {
        res.push(curr);
        curr = came.get(curr.join(","));
      }
      return res.reverse();
    };
    const isOccupied = (r, c, ignore) => {
      if (player !== ignore && player.alive && player.r === r && player.c === c) return true;
      return enemies.some(e => e !== ignore && e.r === r && e.c === c);
    };

    const startStep = (tank, nr, nc) => {
      if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) return false;
      if (grid[nr][nc] !== EMPTY || isOccupied(nr, nc, tank)) return false;
      const dr = nr - tank.r, dc = nc - tank.c;
      if (dr === -1) tank.dir = "UP";
      else if (dr === 1) tank.dir = "DOWN";
      else if (dc === -1) tank.dir = "LEFT";
      else if (dc === 1) tank.dir = "RIGHT";
      tank.r = nr; tank.c = nc;
      [tank.tx, tank.ty] = cellCenter(nr, nc);
      tank.moving = true;
      return true;
    };

    const advanceTank = (tank, speedPx) => {
      if (!tank.moving) return;
      const dx = tank.tx - tank.x, dy = tank.ty - tank.y;
      const dist = Math.abs(dx) + Math.abs(dy);
      if (dist <= speedPx) {
        tank.x = tank.tx; tank.y = tank.ty; tank.moving = false;
      } else {
        if (dx !== 0) tank.x += dx > 0 ? speedPx : -speedPx;
        if (dy !== 0) tank.y += dy > 0 ? speedPx : -speedPx;
      }
    };

    const fireBullet = (tank, isPlayer, now) => {
      if (now < tank.cooldown) return;
      tank.cooldown = now + (isPlayer ? 380 : (700 + Math.random() * 700));
      const d = DIRS[tank.dir];
      bullets.push({
        x: tank.x + d.dx * (TANK_SIZE / 2 + 4),
        y: tank.y + d.dy * (TANK_SIZE / 2 + 4),
        dx: d.dx * BULLET_SPEED,
        dy: d.dy * BULLET_SPEED,
        isPlayer
      });
      if (isPlayer) sound.playSfx("click");
    };

    const enemyAimDir = (enemy) => {
      const targets = [];
      if (player.alive) targets.push([player.r, player.c]);
      if (baseAlive) targets.push(baseCell);
      for (const [tr, tc] of targets) {
        if (enemy.r === tr) {
          const step = tc > enemy.c ? 1 : -1;
          let blocked = false;
          for (let c = enemy.c + step; c !== tc; c += step) if (grid[enemy.r][c] === STEEL) blocked = true;
          if (!blocked) return tc > enemy.c ? "RIGHT" : "LEFT";
        } else if (enemy.c === tc) {
          const step = tr > enemy.r ? 1 : -1;
          let blocked = false;
          for (let r = enemy.r + step; r !== tr; r += step) if (grid[r][enemy.c] === STEEL) blocked = true;
          if (!blocked) return tr > enemy.r ? "DOWN" : "UP";
        }
      }
      return null;
    };

    const drawTank = (tank, isPlayer) => {
      const img = MG_UI.getImage(isPlayer ? "tank_player.png" : "tank_enemy.png");
      const d = DIRS[tank.dir];
      if (img) {
        ctx.save();
        ctx.translate(tank.x, tank.y);
        ctx.rotate(d.angle);
        ctx.drawImage(img, -TANK_SIZE / 2, -TANK_SIZE / 2, TANK_SIZE, TANK_SIZE);
        ctx.restore();
      } else {
        const h = TANK_SIZE / 2 - 3;
        ctx.fillStyle = tank.color;
        ctx.strokeStyle = isPlayer ? "#c8e6c9" : "#ffcdd2";
        ctx.lineWidth = 2;
        ctx.fillRect(tank.x - h, tank.y - h, h * 2, h * 2);
        ctx.strokeRect(tank.x - h, tank.y - h, h * 2, h * 2);
        ctx.strokeStyle = "#eceff1";
        ctx.lineWidth = 5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(tank.x, tank.y);
        ctx.lineTo(tank.x + d.dx * 21, tank.y + d.dy * 21);
        ctx.stroke();
      }
    };

    const drawScene = () => {
      ctx.clearRect(0, 0, CW, CH);
      ctx.drawImage(staticCanvas, 0, 0);

      if (targetCell && player.alive) {
        const [tr, tc] = targetCell;
        ctx.strokeStyle = "#00e676";
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(tc * CELL + 4, tr * CELL + 4, CELL - 8, CELL - 8);
        ctx.setLineDash([]);
      }

      if (player.alive) drawTank(player, true);
      enemies.forEach(e => drawTank(e, false));

      bullets.forEach(b => {
        ctx.fillStyle = b.isPlayer ? "#ffeb3b" : "#ff5252";
        ctx.beginPath();
        ctx.arc(b.x, b.y, 4, 0, Math.PI * 2);
        ctx.fill();
      });

      explosions.forEach(exp => {
        ctx.fillStyle = "#ff9800";
        ctx.strokeStyle = "#fff59d";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(exp.x, exp.y, exp.ttl * 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    };

    const loop = (now) => {
      if (closed || gameOver) return;
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      if (player.alive) {
        if (!player.moving && player.path.length > 0) {
          const [nr, nc] = player.path[0];
          if (startStep(player, nr, nc)) player.path.shift();
          else player.path = [];
        }
        advanceTank(player, PLAYER_SPEED * dt);
        if (!player.moving && player.path.length === 0) targetCell = null;
      }

      const opposite = { UP: "DOWN", DOWN: "UP", LEFT: "RIGHT", RIGHT: "LEFT" };
      enemies.forEach(enemy => {
        const aim = enemyAimDir(enemy);
        if (aim) {
          if (!enemy.moving) enemy.dir = aim;
          if (enemy.dir === aim) fireBullet(enemy, false, now);
        }
        if (!enemy.moving) {
          const opp = opposite[enemy.dir];
          const sides = Object.keys(DIRS).filter(d => d !== enemy.dir && d !== opp).sort(() => Math.random() - 0.5);
          const choices = Math.random() < 0.75 ? [enemy.dir, ...sides, opp] : [...sides, enemy.dir, opp];
          let moved = false;
          for (const d of choices) {
            if (startStep(enemy, enemy.r + DIRS[d].dy, enemy.c + DIRS[d].dx)) { moved = true; break; }
          }
          if (!moved || Math.random() < 0.25) {
            for (const d of [enemy.dir, ...sides, opp]) {
              const nr = enemy.r + DIRS[d].dy, nc = enemy.c + DIRS[d].dx;
              if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && (grid[nr][nc] === BRICK || grid[nr][nc] === BASE)) {
                if (!moved) enemy.dir = d;
                if (enemy.dir === d) fireBullet(enemy, false, now);
                break;
              }
            }
          }
        }
        advanceTank(enemy, ENEMY_SPEED * dt);
        if (Math.random() < 0.008) fireBullet(enemy, false, now);
      });

      const nextBullets = [];
      const half = TANK_SIZE / 2;
      for (const b of bullets) {
        b.x += b.dx * dt;
        b.y += b.dy * dt;
        if (b.x < 0 || b.y < 0 || b.x > CW || b.y > CH) continue;

        const col = Math.floor(b.x / CELL), row = Math.floor(b.y / CELL);
        if (row >= 0 && row < ROWS && col >= 0 && col < COLS) {
          const cell = grid[row][col];
          if (cell === BRICK) {
            grid[row][col] = EMPTY;
            rebuildStaticLayer();
            explosions.push({ x: col * CELL + CELL / 2, y: row * CELL + CELL / 2, ttl: 6 });
            continue;
          } else if (cell === STEEL) {
            explosions.push({ x: b.x, y: b.y, ttl: 4 });
            continue;
          } else if (cell === BASE) {
            baseAlive = false;
            sound.playSfx("error");
            rebuildStaticLayer();
            explosions.push({ x: col * CELL + CELL / 2, y: row * CELL + CELL / 2, ttl: 14 });
            continue;
          }
        }

        let hit = false;
        if (b.isPlayer) {
          const idx = enemies.findIndex(e => Math.abs(b.x - e.x) <= half && Math.abs(b.y - e.y) <= half);
          if (idx !== -1) {
            const dead = enemies.splice(idx, 1)[0];
            kills++;
            sound.playSfx("match");
            explosions.push({ x: dead.x, y: dead.y, ttl: 10 });
            hit = true;
          }
        } else if (player.alive && Math.abs(b.x - player.x) <= half && Math.abs(b.y - player.y) <= half) {
          player.alive = false;
          sound.playSfx("error");
          explosions.push({ x: player.x, y: player.y, ttl: 12 });
          hit = true;
        }
        if (!hit) nextBullets.push(b);
      }
      bullets = nextBullets;

      explosions.forEach(e => e.ttl--);
      explosions = explosions.filter(e => e.ttl > 0);

      const bonusNow = kills * BONUS_PER_KILL;
      MG_UI.setStatus(`🎯 Врагов: ${enemies.length}/${enemyCount} | ${baseAlive ? "🦅 Штаб цел" : "💥 Штаб разрушен"} | ⏳ Бонус: +${bonusNow} с`);

      if (!baseAlive || !player.alive) {
        gameOver = true;
        drawScene();
        MG_UI.setHint(`${!baseAlive ? "Штаб уничтожен!" : "Ваш танк подбит!"} Бонус не начислен.`, "#ff5252");
        timer = setTimeout(() => finish(false, 0), 1800);
        return;
      }
      if (enemies.length === 0) {
        gameOver = true;
        drawScene();
        sound.playSfx("level_up");
        MG_UI.setHint(`Победа! Штаб спасён, врагов: ${kills}. Награда: +${bonusNow} сек!`, "#00e676");
        timer = setTimeout(() => finish(true, bonusNow), 1800);
        return;
      }

      drawScene();
      rafId = requestAnimationFrame(loop);
    };

    canvas.addEventListener("pointerdown", (e) => {
      if (closed || gameOver || !player.alive) return;
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (CW / rect.width);
      const my = (e.clientY - rect.top) * (CH / rect.height);

      const half = TANK_SIZE / 2 + 14;
      if (Math.abs(mx - player.x) <= half && Math.abs(my - player.y) <= half) {
        fireBullet(player, true, performance.now());
        return;
      }
      const c = Math.max(0, Math.min(COLS - 1, Math.floor(mx / CELL)));
      const r = Math.max(0, Math.min(ROWS - 1, Math.floor(my / CELL)));
      if (grid[r][c] === EMPTY) {
        targetCell = [r, c];
        player.path = findPath([player.r, player.c], [r, c]);
        sound.playSfx("click");
      }
    });

    MG_UI.preload(["tank_player.png", "tank_enemy.png", "tank_brick.png", "tank_steel.png", "tank_base.png", "tank_base_dead.png"], () => {
      rebuildStaticLayer();
      lastTs = performance.now();
      drawScene();
      rafId = requestAnimationFrame(loop);
    });
}
});
