(function () {
  window.WEB_MINIGAMES = window.WEB_MINIGAMES || [];

  const ROWS = 11;
  const TILE = 34;

  function getColsForStage(stage) {
    if (stage === 1) return 13;
    if (stage === 2) return 17;
    if (stage === 3) return 23;
    return 31; // Оригинальная ширина поля NES
  }

  function createLevel(stage) {
    const cols = getColsForStage(stage);
    const map = Array.from({ length: ROWS }, () => Array(cols).fill(0));
    const hidden = Array.from({ length: ROWS }, () => Array(cols).fill(null));
    const bricks = [];

    const brickChance = Math.min(0.62, 0.44 + stage * 0.018);

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < cols; c++) {
        if (r === 0 || r === ROWS - 1 || c === 0 || c === cols - 1) {
          map[r][c] = 1;
        } else if (r % 2 === 0 && c % 2 === 0) {
          map[r][c] = 1;
        } else {
          const isSafe = (r === 1 && c === 1) || (r === 1 && c === 2) || (r === 2 && c === 1);
          if (!isSafe && Math.random() < brickChance) {
            map[r][c] = 2;
            bricks.push({ r, c });
          }
        }
      }
    }

    for (let i = bricks.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = bricks[i];
      bricks[i] = bricks[j];
      bricks[j] = tmp;
    }

    // Дверь прячем преимущественно во второй половине карты
    let doorIdx = bricks.findIndex(b => b.c >= Math.floor(cols * 0.45));
    if (doorIdx === -1) doorIdx = 0;

    let doorPos = { r: 1, c: 3 };
    if (bricks.length > 0) {
      doorPos = bricks[doorIdx];
      hidden[doorPos.r][doorPos.c] = "door";
      bricks.splice(doorIdx, 1);
    }

    const powerups = Array.of("bomb", "fire", "speed", "fire", "bomb", "speed");
    const pupCount = Math.min(bricks.length, 3 + Math.floor(stage / 2));
    for (let i = 0; i < pupCount; i++) {
      const b = bricks[i];
      hidden[b.r][b.c] = powerups[i % powerups.length];
    }

    const freeCells = [];
    for (let r = 1; r < ROWS - 1; r++) {
      for (let c = 1; c < cols - 1; c++) {
        if (map[r][c] === 0 && (r + c > 6)) {
          freeCells.push({ r, c });
        }
      }
    }
    for (let i = freeCells.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = freeCells[i];
      freeCells[i] = freeCells[j];
      freeCells[j] = tmp;
    }

    const enemyCount = Math.min(freeCells.length, 3 + stage);
    const enemies = [];
    const dirs = Array.of(
      { dx: 1, dy: 0 },
      { dx: -1, dy: 0 },
      { dx: 0, dy: 1 },
      { dx: 0, dy: -1 }
    );

    const speedMult = 1 + (stage - 1) * 0.045;

    for (let i = 0; i < enemyCount; i++) {
      const cell = freeCells[i];
      let kind = "ballom";
      if (stage >= 6 && i % 4 === 0) kind = "minvo";
      else if (stage >= 3 && i % 3 === 0) kind = "ghost";
      else if (stage >= 2 && i % 2 === 1) kind = "onil";

      const baseSpd = kind === "ballom" ? 56 : (kind === "onil" ? 76 : (kind === "ghost" ? 68 : 96));
      const d = dirs[Math.floor(Math.random() * dirs.length)];
      enemies.push({
        x: (cell.c + 0.5) * TILE,
        y: (cell.r + 0.5) * TILE,
        dx: d.dx,
        dy: d.dy,
        kind,
        speed: baseSpd * speedMult,
        alive: true,
        deathTimer: 0,
        anim: Math.random() * 6
      });
    }

    return {
      cols,
      map,
      hidden,
      revealed: Array.from({ length: ROWS }, () => Array(cols).fill(null)),
      doorPos,
      enemies
    };
  }
  function launchBomberman(sound, onFinish) {
    const modal = document.getElementById("minigame-modal");
    const box = document.getElementById("minigame-container") || modal;
    if (!modal || !box) return;

    const wasMusicPlaying = sound && sound.bgmAudio && !sound.bgmAudio.paused;
    if (wasMusicPlaying) sound.bgmAudio.pause();

    const bgm = new Audio("sounds/music/James Bond.mp3");
    bgm.loop = true;
    bgm.volume = 0.4;
    if (!sound || sound.musicEnabled) bgm.play().catch(() => {});

    const stopMusic = () => {
      bgm.pause();
      bgm.currentTime = 0;
      if (wasMusicPlaying && sound && sound.musicEnabled) sound.bgmAudio.play().catch(() => {});
    };

    let stage = 1;
    const totalStages = 10;
    let earnedBonus = 0;
    let level = createLevel(stage);
    let finished = false;
    let won = false;
    let camX = 0;

    const player = {
      x: 1.5 * TILE,
      y: 1.5 * TILE,
      speed: 108,
      maxBombs: 1,
      range: 1,
      alive: true,
      deathTimer: 0,
      dir: "down",
      walkAnim: 0
    };

    let bombs = [];
    let explosions = [];
    let brickBreaks = [];
    let sparks = [];
    const keys = {};

    box.innerHTML = `
      <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;width:100%;height:100%;background:#05070a;border-radius:12px;padding:10px;box-sizing:border-box;font-family:monospace;color:#fff;user-select:none;">
        <div style="display:flex;justify-content:space-between;align-items:center;width:680px;max-width:100%;margin-bottom:6px;">
          <span style="color:#ffd54f;font-weight:bold;font-size:15px;">💣 BOMBERMAN (NES)</span>
          <span id="bm-hud" style="color:#00e676;font-weight:bold;font-size:14px;">Этап: 1/10 | Враги: 4 | Бонус: +0с</span>
          <button id="bm-exit" style="padding:5px 12px;background:#c62828;color:#fff;border:none;border-radius:5px;cursor:pointer;font-weight:bold;">✕ Выход</button>
        </div>
        <canvas id="bm-canvas" width="680" height="440" style="background:#1b5e20;border:2px solid #78909c;border-radius:8px;max-width:100%;"></canvas>
        <div style="margin-top:6px;font-size:12px;color:#b0bec5;text-align:center;">
          Стрелки / WASD — движение | Пробел — бомба | 1-й этап: +10с, далее +30с за каждый этап
        </div>
      </div>
    `;

    modal.classList.remove("hidden");
    if (window.app && window.app._fitViewport) window.app._fitViewport();

    const canvas = box.querySelector("#bm-canvas");
    const ctx = canvas.getContext("2d");
    const tilesetImg = new Image();
    tilesetImg.src = "tiles/bomberman.png";
    const hudEl = box.querySelector("#bm-hud");

    const fieldH = ROWS * TILE;
    const oy = Math.floor((canvas.height - fieldH) / 2) + 8;

    const getViewOffsetX = () => {
      const fieldW = level.cols * TILE;
      if (fieldW <= canvas.width - 24) {
        return Math.floor((canvas.width - fieldW) / 2);
      }
      return 12 - Math.round(camX);
    };

    const updateCamera = () => {
      const fieldW = level.cols * TILE;
      const viewW = canvas.width - 24;
      if (fieldW <= viewW) {
        camX = 0;
        return;
      }
      const targetX = player.x - viewW / 2;
      const maxCam = fieldW - viewW;
      camX = Math.max(0, Math.min(maxCam, targetX));
    };

    const isSolidForPlayer = (r, c, ignoreBomb) => {
      if (r < 0 || r >= ROWS || c < 0 || c >= level.cols) return true;
      if (level.map[r][c] !== 0) return true;
      for (const b of bombs) {
        if (b === ignoreBomb) continue;
        if (b.r === r && b.c === c && !b.passable) return true;
      }
      return false;
    };

    const placeBomb = () => {
      if (finished || !player.alive) return;
      if (bombs.length >= player.maxBombs) return;
      const c = Math.floor(player.x / TILE);
      const r = Math.floor(player.y / TILE);
      if (level.map[r][c] !== 0) return;
      if (bombs.some(b => b.r === r && b.c === c)) return;

      bombs.push({
        r, c,
        timer: 2.3,
        range: player.range,
        passable: true,
        pulse: 0
      });
      if (sound) sound.playSfx("click");
    };

    const detonateBomb = (bomb) => {
      const idx = bombs.indexOf(bomb);
      if (idx === -1) return;
      bombs.splice(idx, 1);
      if (sound) sound.playSfx("timeout");

      const cells = Array.of({ r: bomb.r, c: bomb.c, kind: "center", dir: "center" });
      const dirs = Array.of(
        { dr: -1, dc: 0, dir: "up" },
        { dr: 1, dc: 0, dir: "down" },
        { dr: 0, dc: -1, dir: "left" },
        { dr: 0, dc: 1, dir: "right" }
      );

      for (const d of dirs) {
        for (let step = 1; step <= bomb.range; step++) {
          const nr = bomb.r + d.dr * step;
          const nc = bomb.c + d.dc * step;
          if (nr < 0 || nr >= ROWS || nc < 0 || nc >= level.cols) break;
          if (level.map[nr][nc] === 1) break;

          const otherBomb = bombs.find(ob => ob.r === nr && ob.c === nc);
          if (otherBomb) detonateBomb(otherBomb);

          if (level.map[nr][nc] === 2) {
            level.map[nr][nc] = 0;
            brickBreaks.push({ r: nr, c: nc, timer: 0.35 });
            if (level.hidden[nr][nc]) {
              level.revealed[nr][nc] = level.hidden[nr][nc];
              level.hidden[nr][nc] = null;
            }
            break;
          }

          if (level.revealed[nr][nc] === "door" && level.enemies.length < 16) {
            level.enemies.push({
              x: (nc + 0.5) * TILE,
              y: (nr + 0.5) * TILE,
              dx: 1, dy: 0,
              kind: "onil",
              speed: 82 + stage * 2,
              alive: true,
              deathTimer: 0,
              anim: 0
            });
          } else if (level.revealed[nr][nc] && level.revealed[nr][nc] !== "door") {
            level.revealed[nr][nc] = null;
          }

          cells.push({
            r: nr,
            c: nc,
            kind: step === bomb.range ? "end" : "mid",
            dir: d.dir
          });
        }
      }

      explosions.push({ cells, timer: 0.45, maxTimer: 0.45 });
    };
    const movePlayer = (dt) => {
      if (!player.alive) {
        player.deathTimer -= dt;
        if (player.deathTimer <= 0) endGame(false);
        return;
      }

      let mx = 0, my = 0;
      if (keys["ArrowLeft"] || keys["KeyA"]) { mx = -1; player.dir = "left"; }
      else if (keys["ArrowRight"] || keys["KeyD"]) { mx = 1; player.dir = "right"; }
      else if (keys["ArrowUp"] || keys["KeyW"]) { my = -1; player.dir = "up"; }
      else if (keys["ArrowDown"] || keys["KeyS"]) { my = 1; player.dir = "down"; }

      const pr = Math.floor(player.y / TILE);
      const pc = Math.floor(player.x / TILE);
      bombs.forEach(b => {
        if (b.passable && (b.r !== pr || b.c !== pc)) {
          b.passable = false;
        }
      });

      if (mx !== 0 || my !== 0) {
        player.walkAnim += dt * 10;
        const step = player.speed * dt;
        const centerX = (pc + 0.5) * TILE;
        const centerY = (pr + 0.5) * TILE;

        if (mx !== 0) {
          const diffY = centerY - player.y;
          if (Math.abs(diffY) > 1) {
            player.y += Math.sign(diffY) * Math.min(step, Math.abs(diffY));
          } else {
            player.y = centerY;
          }

          const nextC = pc + mx;
          const limitX = isSolidForPlayer(pr, nextC) ? centerX : (nextC + 0.5) * TILE;
          if (mx > 0) player.x = Math.min(limitX, player.x + step);
          else player.x = Math.max(limitX, player.x - step);
        } else if (my !== 0) {
          const diffX = centerX - player.x;
          if (Math.abs(diffX) > 1) {
            player.x += Math.sign(diffX) * Math.min(step, Math.abs(diffX));
          } else {
            player.x = centerX;
          }

          const nextR = pr + my;
          const limitY = isSolidForPlayer(nextR, pc) ? centerY : (nextR + 0.5) * TILE;
          if (my > 0) player.y = Math.min(limitY, player.y + step);
          else player.y = Math.max(limitY, player.y - step);
        }
      }

      updateCamera();

      const curR = Math.floor(player.y / TILE);
      const curC = Math.floor(player.x / TILE);
      const item = level.revealed[curR][curC];
      if (item) {
        if (item === "bomb") {
          player.maxBombs = Math.min(5, player.maxBombs + 1);
          level.revealed[curR][curC] = null;
          if (sound) sound.playSfx("level_win");
        } else if (item === "fire") {
          player.range = Math.min(6, player.range + 1);
          level.revealed[curR][curC] = null;
          if (sound) sound.playSfx("level_win");
        } else if (item === "speed") {
          player.speed = Math.min(180, player.speed + 20);
          level.revealed[curR][curC] = null;
          if (sound) sound.playSfx("level_win");
        } else if (item === "door") {
          const aliveEnemies = level.enemies.filter(e => e.alive).length;
          if (aliveEnemies === 0) {
            if (sound) sound.playSfx("level_win");
            earnedBonus = 10 + (stage - 1) * 30;
            if (stage >= totalStages) {
              endGame(true);
            } else {
              stage++;
              level = createLevel(stage);
              bombs = [];
              explosions = [];
              sparks = [];
              player.x = 1.5 * TILE;
              player.y = 1.5 * TILE;
              camX = 0;
              updateHud();
            }
          }
        }
      }
    };

    const updateEnemies = (dt) => {
      const dirs = Array.of(
        { dx: 1, dy: 0 },
        { dx: -1, dy: 0 },
        { dx: 0, dy: 1 },
        { dx: 0, dy: -1 }
      );

      for (let i = level.enemies.length - 1; i >= 0; i--) {
        const e = level.enemies[i];
        if (!e.alive) {
          e.deathTimer -= dt;
          if (e.deathTimer <= 0) level.enemies.splice(i, 1);
          continue;
        }

        e.anim += dt * 7;
        const step = e.speed * dt;
        const nextX = e.x + e.dx * step;
        const nextY = e.y + e.dy * step;

        const r = Math.floor(e.y / TILE);
        const c = Math.floor(e.x / TILE);
        const centerX = (c + 0.5) * TILE;
        const centerY = (r + 0.5) * TILE;

        const canPass = (tr, tc) => {
          if (tr <= 0 || tr >= ROWS - 1 || tc <= 0 || tc >= level.cols - 1) return false;
          if (level.map[tr][tc] === 1) return false;
          if (level.map[tr][tc] === 2 && e.kind !== "ghost") return false;
          if (bombs.some(b => b.r === tr && b.c === tc)) return false;
          return true;
        };

        const nearCenter = Math.hypot(e.x - centerX, e.y - centerY) < 2.2;
        const turnChance = e.kind === "minvo" ? 0.14 : (e.kind === "onil" ? 0.09 : 0.03);

        if (nearCenter && Math.random() < turnChance) {
          const valid = dirs.filter(d => canPass(r + d.dy, c + d.dx));
          if (valid.length > 0) {
            // Умные враги (onil / minvo) чаще выбирают направление к игроку
            let pick = valid[Math.floor(Math.random() * valid.length)];
            if ((e.kind === "onil" || e.kind === "minvo") && player.alive && Math.random() < 0.65) {
              valid.sort((a, b) => {
                const da = Math.hypot((e.x + a.dx * TILE) - player.x, (e.y + a.dy * TILE) - player.y);
                const db = Math.hypot((e.x + b.dx * TILE) - player.x, (e.y + b.dy * TILE) - player.y);
                return da - db;
              });
              pick = valid[0];
            }
            e.x = centerX;
            e.y = centerY;
            e.dx = pick.dx;
            e.dy = pick.dy;
          }
        }

        const aheadR = Math.floor((nextY + e.dy * TILE * 0.42) / TILE);
        const aheadC = Math.floor((nextX + e.dx * TILE * 0.42) / TILE);

        if (canPass(aheadR, aheadC)) {
          e.x = nextX;
          e.y = nextY;
        } else {
          e.x = centerX;
          e.y = centerY;
          const valid = dirs.filter(d => canPass(r + d.dy, c + d.dx));
          if (valid.length > 0) {
            const pick = valid[Math.floor(Math.random() * valid.length)];
            e.dx = pick.dx;
            e.dy = pick.dy;
          } else {
            e.dx = -e.dx;
            e.dy = -e.dy;
          }
        }

        if (player.alive && Math.hypot(e.x - player.x, e.y - player.y) < TILE * 0.62) {
          player.alive = false;
          player.deathTimer = 1.1;
          if (sound) sound.playSfx("timeout");
        }
      }
    };
    const spawnExplosionParticles = (r, c, color) => {
      const cx = (c + 0.5) * TILE;
      const cy = (r + 0.5) * TILE;
      for (let i = 0; i < 6; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 25 + Math.random() * 65;
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.35 + Math.random() * 0.25,
          maxLife: 0.6,
          color
        });
      }
    };

    const update = (dt) => {
      if (finished) return;

      movePlayer(dt);
      updateEnemies(dt);

      for (let i = bombs.length - 1; i >= 0; i--) {
        const b = bombs[i];
        b.timer -= dt;
        b.pulse += dt * 9;
        if (b.timer <= 0) detonateBomb(b);
      }

      for (let i = explosions.length - 1; i >= 0; i--) {
        const ex = explosions[i];
        if (!ex.spawnedParticles) {
          ex.spawnedParticles = true;
          for (const cell of ex.cells) {
            spawnExplosionParticles(cell.r, cell.c, "#ffab00");
          }
        }
        ex.timer -= dt;

        for (const cell of ex.cells) {
          const cx = (cell.c + 0.5) * TILE;
          const cy = (cell.r + 0.5) * TILE;

          if (player.alive && Math.hypot(player.x - cx, player.y - cy) < TILE * 0.58) {
            player.alive = false;
            player.deathTimer = 1.1;
            if (sound) sound.playSfx("timeout");
          }

          for (const e of level.enemies) {
            if (e.alive && Math.hypot(e.x - cx, e.y - cy) < TILE * 0.62) {
              e.alive = false;
              e.deathTimer = 0.75;
              spawnExplosionParticles(Math.floor(e.y / TILE), Math.floor(e.x / TILE), "#ffffff");
              if (sound) sound.playSfx("click");
            }
          }
        }

        if (ex.timer <= 0) explosions.splice(i, 1);
      }

      for (let i = brickBreaks.length - 1; i >= 0; i--) {
        if (!brickBreaks[i].sparked) {
          brickBreaks[i].sparked = true;
          spawnExplosionParticles(brickBreaks[i].r, brickBreaks[i].c, "#d84315");
        }
        brickBreaks[i].timer -= dt;
        if (brickBreaks[i].timer <= 0) brickBreaks.splice(i, 1);
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.life -= dt;
        if (s.life <= 0) sparks.splice(i, 1);
      }
    };

    const drawShadow = (cx, cy, rx, ry) => {
      ctx.fillStyle = "rgba(0, 0, 0, 0.32)";
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    };

    const draw = () => {
      const ox = getViewOffsetX();
      const fieldW = level.cols * TILE;

      const bgGrad = ctx.createRadialGradient(canvas.width / 2, canvas.height / 2, 80, canvas.width / 2, canvas.height / 2, 420);
      bgGrad.addColorStop(0, "#16202a");
      bgGrad.addColorStop(1, "#070a0e");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.save();
      ctx.beginPath();
      ctx.rect(8, oy - 6, canvas.width - 16, fieldH + 12);
      ctx.clip();

      ctx.fillStyle = "#37474f";
      ctx.fillRect(ox - 5, oy - 5, fieldW + 10, fieldH + 10);

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < level.cols; c++) {
          const x = ox + c * TILE;
          const y = oy + r * TILE;
          if (x + TILE < 0 || x > canvas.width) continue;
          ctx.fillStyle = (r + c) % 2 === 0 ? "#2e7d32" : "#358839";
          ctx.fillRect(x, y, TILE, TILE);
        }
      }

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < level.cols; c++) {
          if (level.map[r][c] !== 0) {
            const x = ox + c * TILE;
            if (x + TILE < 0 || x > canvas.width) continue;
            ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
            ctx.fillRect(x + 3, oy + r * TILE + 4, TILE, TILE);
          }
        }
      }

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < level.cols; c++) {
          const x = ox + c * TILE;
          const y = oy + r * TILE;
          if (x + TILE < 0 || x > canvas.width) continue;
          const t = level.map[r][c];

          if (t === 1) {
            if (tilesetImg.complete && tilesetImg.naturalWidth > 0) {
              ctx.drawImage(tilesetImg, 0, 0, 128, 128, x, y, TILE, TILE);
            } else {
              ctx.fillStyle = "#78909c";
              ctx.fillRect(x, y, TILE, TILE);
            }
          } else if (t === 2) {
            if (tilesetImg.complete && tilesetImg.naturalWidth > 0) {
              ctx.drawImage(tilesetImg, 128, 0, 128, 128, x + 1, y + 1, TILE - 2, TILE - 2);
            } else {
              ctx.fillStyle = "#b7410e";
              ctx.fillRect(x + 1, y + 1, TILE - 2, TILE - 2);
            }
          } else {
            const rev = level.revealed[r][c];
            if (rev === "door") {
              const open = level.enemies.filter(e => e.alive).length === 0;
              ctx.fillStyle = "#3e2723";
              ctx.fillRect(x + 3, y + 2, TILE - 6, TILE - 3);

              const dGrad = ctx.createLinearGradient(x, y, x + TILE, y + TILE);
              dGrad.addColorStop(0, open ? "#00e676" : "#795548");
              dGrad.addColorStop(1, open ? "#008e46" : "#4e342e");
              ctx.fillStyle = dGrad;
              ctx.fillRect(x + 5, y + 4, TILE - 10, TILE - 6);

              ctx.strokeStyle = open ? "#b9f6ca" : "#ffd54f";
              ctx.lineWidth = 1.5;
              ctx.strokeRect(x + 5, y + 4, TILE - 10, TILE - 6);

              ctx.fillStyle = "#ffd54f";
              ctx.beginPath();
              ctx.arc(x + TILE - 9, y + TILE / 2 + 1, 2.5, 0, Math.PI * 2);
              ctx.fill();
            } else if (rev) {
              const pGrad = ctx.createLinearGradient(x + 3, y + 3, x + TILE - 3, y + TILE - 3);
              pGrad.addColorStop(0, rev === "bomb" ? "#1e88e5" : (rev === "fire" ? "#f4511e" : "#8e24aa"));
              pGrad.addColorStop(1, rev === "bomb" ? "#0d47a1" : (rev === "fire" ? "#bf360c" : "#4a148c"));
              ctx.fillStyle = pGrad;
              ctx.beginPath();
              ctx.roundRect(x + 3, y + 3, TILE - 6, TILE - 6, 6);
              ctx.fill();

              ctx.strokeStyle = "#ffd54f";
              ctx.lineWidth = 2;
              ctx.stroke();

              ctx.fillStyle = "#ffffff";
              ctx.font = "bold 14px monospace";
              ctx.textAlign = "center";
              const icon = rev === "bomb" ? "💣" : (rev === "fire" ? "🔥" : "⚡");
              ctx.fillText(icon, x + TILE / 2, y + TILE / 2 + 5);
            }
          }
        }
      }

      for (const bb of brickBreaks) {
        const x = ox + bb.c * TILE;
        const y = oy + bb.r * TILE;
        const p = 1 - bb.timer / 0.35;
        ctx.fillStyle = `rgba(255, 138, 101, ${1 - p})`;
        const off = p * 8;
        ctx.fillRect(x + 4 - off, y + 4 - off, 10, 10);
        ctx.fillRect(x + TILE - 14 + off, y + 4 - off, 10, 10);
        ctx.fillRect(x + 4 - off, y + TILE - 14 + off, 10, 10);
        ctx.fillRect(x + TILE - 14 + off, y + TILE - 14 + off, 10, 10);
      }

      for (const b of bombs) {
        const cx = ox + (b.c + 0.5) * TILE;
        const cy = oy + (b.r + 0.5) * TILE;
        const scale = 1 + Math.sin(b.pulse) * 0.08;
        const rad = TILE * 0.35 * scale;

        drawShadow(cx, cy + TILE * 0.32, rad * 0.9, 4);

        const bombGrad = ctx.createRadialGradient(cx - 4, cy - 3, 2, cx, cy + 1, rad);
        bombGrad.addColorStop(0, b.timer < 0.65 ? "#ff5252" : "#546e7a");
        bombGrad.addColorStop(0.5, b.timer < 0.65 ? "#b71c1c" : "#1c242b");
        bombGrad.addColorStop(1, "#050709");
        ctx.fillStyle = bombGrad;
        ctx.beginPath();
        ctx.arc(cx, cy + 1, rad, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#90a4ae";
        ctx.fillRect(cx - 3, cy - rad - 2, 6, 4);

        ctx.strokeStyle = "#d7ccc8";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy - rad - 2);
        ctx.quadraticCurveTo(cx + 6, cy - rad - 7, cx + 9, cy - rad - 4);
        ctx.stroke();

        ctx.fillStyle = Math.sin(b.pulse * 3) > 0 ? "#ffea00" : "#ff3d00";
        ctx.beginPath();
        ctx.arc(cx + 9, cy - rad - 4, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Непрерывный луч взрыва
      for (const ex of explosions) {
        const progress = 1 - ex.timer / (ex.maxTimer || 0.45);
        const thicknessScale = Math.sin(Math.min(1, progress) * Math.PI);
        const outerW = TILE * (0.35 + 0.48 * thicknessScale);
        const midW = outerW * 0.65;
        const coreW = outerW * 0.32;

        const layers = Array.of(
          { width: outerW, color: "#ff5722" },
          { width: midW, color: "#ffca28" },
          { width: coreW, color: "#ffffff" }
        );

        for (const layer of layers) {
          ctx.strokeStyle = layer.color;
          ctx.fillStyle = layer.color;
          ctx.lineWidth = layer.width;
          ctx.lineCap = "round";

          for (const cell of ex.cells) {
            const x = ox + cell.c * TILE;
            const y = oy + cell.r * TILE;
            const cx = x + TILE / 2;
            const cy = y + TILE / 2;

            if (cell.kind === "center") {
              ctx.beginPath();
              ctx.arc(cx, cy, layer.width * 0.58, 0, Math.PI * 2);
              ctx.fill();
            } else {
              ctx.beginPath();
              if (cell.dir === "left") {
                ctx.moveTo(x + TILE, cy);
                ctx.lineTo(cell.kind === "end" ? cx - TILE * 0.15 : x, cy);
              } else if (cell.dir === "right") {
                ctx.moveTo(x, cy);
                ctx.lineTo(cell.kind === "end" ? cx + TILE * 0.15 : x + TILE, cy);
              } else if (cell.dir === "up") {
                ctx.moveTo(cx, y + TILE);
                ctx.lineTo(cx, cell.kind === "end" ? cy - TILE * 0.15 : y);
              } else if (cell.dir === "down") {
                ctx.moveTo(cx, y);
                ctx.lineTo(cx, cell.kind === "end" ? cy + TILE * 0.15 : y + TILE);
              }
              ctx.stroke();
            }
          }
        }
      }

      // Враги
      for (const e of level.enemies) {
        const ex = ox + e.x;
        const isDying = !e.alive;
        const bob = isDying ? 0 : Math.sin(e.anim) * 2.2;
        const ey = oy + e.y + bob;

        if (isDying && e.deathTimer < 0.18) {
          const p = e.deathTimer / 0.18;
          ctx.fillStyle = `rgba(255, 255, 255, ${p})`;
          ctx.beginPath();
          ctx.arc(ex, ey, TILE * 0.42 * (1.4 - p * 0.4), 0, Math.PI * 2);
          ctx.fill();
          continue;
        }

        drawShadow(ex, oy + e.y + TILE * 0.34, TILE * 0.3, 4);

        const eGrad = ctx.createRadialGradient(ex - 4, ey - 5, 2, ex, ey, TILE * 0.38);
        if (isDying && Math.floor(e.deathTimer * 20) % 2 === 0) {
          eGrad.addColorStop(0, "#ffffff");
          eGrad.addColorStop(1, "#ffccbc");
        } else if (e.kind === "ballom") {
          eGrad.addColorStop(0, "#ffab91");
          eGrad.addColorStop(0.6, "#ff5722");
          eGrad.addColorStop(1, "#bf360c");
        } else if (e.kind === "onil") {
          eGrad.addColorStop(0, "#81d4fa");
          eGrad.addColorStop(0.6, "#0288d1");
          eGrad.addColorStop(1, "#01579b");
        } else if (e.kind === "minvo") {
          eGrad.addColorStop(0, "#ce93d8");
          eGrad.addColorStop(0.6, "#6a1b9a");
          eGrad.addColorStop(1, "#311b92");
        } else {
          eGrad.addColorStop(0, "#f8bbd0");
          eGrad.addColorStop(0.6, "#d81b60");
          eGrad.addColorStop(1, "#880e4f");
        }

        ctx.fillStyle = eGrad;
        ctx.beginPath();
        ctx.arc(ex, ey, TILE * 0.37, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(0,0,0,0.45)";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        if (e.kind === "onil") {
          ctx.fillStyle = "#4fc3f7";
          ctx.beginPath();
          ctx.moveTo(ex - 4, ey - TILE * 0.35);
          ctx.lineTo(ex, ey - TILE * 0.52);
          ctx.lineTo(ex + 4, ey - TILE * 0.35);
          ctx.fill();
        } else if (e.kind === "minvo") {
          ctx.fillStyle = "#ff5252";
          ctx.beginPath();
          ctx.moveTo(ex - 8, ey - 8);
          ctx.lineTo(ex - 5, ey - 16);
          ctx.lineTo(ex - 2, ey - 10);
          ctx.moveTo(ex + 8, ey - 8);
          ctx.lineTo(ex + 5, ey - 16);
          ctx.lineTo(ex + 2, ey - 10);
          ctx.fill();
        }

        if (isDying) {
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.arc(ex - 5, ey - 4, 3.8, 0, Math.PI * 2);
          ctx.arc(ex + 5, ey - 4, 3.8, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = "#000000";
          ctx.beginPath();
          ctx.arc(ex - 5, ey - 4, 1.3, 0, Math.PI * 2);
          ctx.arc(ex + 5, ey - 4, 1.3, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = "#210606";
          ctx.beginPath();
          ctx.ellipse(ex, ey + 4.5, 4.5, 5.2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 1;
          ctx.stroke();
        } else {
          ctx.fillStyle = "#ffffff";
          ctx.beginPath();
          ctx.ellipse(ex - 4.5, ey - 2, 2.8, 4, 0, 0, Math.PI * 2);
          ctx.ellipse(ex + 4.5, ey - 2, 2.8, 4, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = "#111111";
          ctx.beginPath();
          ctx.arc(ex - 4.5 + e.dx * 1.2, ey - 2 + e.dy * 1.2, 1.5, 0, Math.PI * 2);
          ctx.arc(ex + 4.5 + e.dx * 1.2, ey - 2 + e.dy * 1.2, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Игрок
      const px = ox + player.x;
      const py = oy + player.y;
      if (player.alive) {
        const isMoving = keys["ArrowLeft"] || keys["KeyA"] || keys["ArrowRight"] || keys["KeyD"] || keys["ArrowUp"] || keys["KeyW"] || keys["ArrowDown"] || keys["KeyS"];
        const walkOff = isMoving ? Math.sin(player.walkAnim) * 3 : 0;

        drawShadow(px, py + 12, 10, 4);

        ctx.fillStyle = "#f50057";
        ctx.beginPath();
        ctx.ellipse(px - 5, py + 10 + walkOff * 0.5, 4.5, 3, 0, 0, Math.PI * 2);
        ctx.ellipse(px + 5, py + 10 - walkOff * 0.5, 4.5, 3, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#1976d2";
        ctx.beginPath();
        ctx.roundRect(px - 8, py - 2, 16, 11, 4);
        ctx.fill();
        ctx.fillStyle = "#263238";
        ctx.fillRect(px - 8, py + 4, 16, 2.5);
        ctx.fillStyle = "#ffd54f";
        ctx.fillRect(px - 2, py + 3.5, 4, 3.5);

        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(px - 10, py + 3 - walkOff * 0.6, 3.5, 0, Math.PI * 2);
        ctx.arc(px + 10, py + 3 + walkOff * 0.6, 3.5, 0, Math.PI * 2);
        ctx.fill();

        const headGrad = ctx.createRadialGradient(px - 3, py - 10, 2, px, py - 8, 10);
        headGrad.addColorStop(0, "#ffffff");
        headGrad.addColorStop(1, "#cfd8dc");
        ctx.fillStyle = headGrad;
        ctx.beginPath();
        ctx.arc(px, py - 8, 9.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#ff4081";
        ctx.beginPath();
        ctx.arc(px, py - 18, 3.5, 0, Math.PI * 2);
        ctx.fill();

        if (player.dir !== "up") {
          const faceShiftX = player.dir === "left" ? -2.5 : (player.dir === "right" ? 2.5 : 0);
          ctx.fillStyle = "#ffccbc";
          ctx.beginPath();
          ctx.roundRect(px - 6.5 + faceShiftX, py - 11.5, 13, 7.5, 3);
          ctx.fill();

          ctx.fillStyle = "#111111";
          ctx.fillRect(px - 4 + faceShiftX, py - 10, 2, 4.5);
          ctx.fillRect(px + 2 + faceShiftX, py - 10, 2, 4.5);
        }
      } else {
        ctx.fillStyle = "#ff5252";
        ctx.beginPath();
        ctx.arc(px, py, 14 * Math.max(0, player.deathTimer), 0, Math.PI * 2);
        ctx.fill();
      }

      for (const s of sparks) {
        ctx.fillStyle = s.color;
        ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
        ctx.fillRect(ox + s.x - 1.5, s.y - 1.5, 3, 3);
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      // Статы вверху канваса
      ctx.fillStyle = "rgba(15, 22, 30, 0.88)";
      ctx.beginPath();
      ctx.roundRect(12, 4, 290, 22, 6);
      ctx.fill();
      ctx.fillStyle = "#eceff1";
      ctx.font = "bold 11px monospace";
      ctx.textAlign = "left";
      ctx.fillText(`💣 Бомбы: ${player.maxBombs}  🔥 Огонь: ${player.range}  ⚡ Скор: ${Math.round((player.speed / 108) * 100)}%`, 20, 19);

      // Указатель на дверь
      const aliveCount = level.enemies.filter(e => e.alive).length;
      if (aliveCount === 0 && level.revealed[level.doorPos.r][level.doorPos.c] === "door") {
        const doorScreenX = ox + (level.doorPos.c + 0.5) * TILE;
        ctx.fillStyle = "#00e676";
        ctx.font = "bold 12px monospace";
        ctx.textAlign = "right";
        const arrow = doorScreenX < 20 ? "⬅ ВЫХОД СЛЕВА" : (doorScreenX > canvas.width - 20 ? "ВЫХОД СПРАВА ➡" : "🚪 ВЫХОД ОТКРЫТ!");
        ctx.fillText(arrow, canvas.width - 16, 19);
      }

      if (finished) {
        ctx.fillStyle = "rgba(0, 0, 0, 0.82)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.textAlign = "center";
        ctx.font = "bold 26px monospace";
        const isSuccess = won || earnedBonus > 0;
        ctx.fillStyle = isSuccess ? "#00e676" : "#ff5252";
        ctx.fillText(won ? "ВСЕ 10 ЭТАПОВ ПРОЙДЕНЫ!" : (earnedBonus > 0 ? "ИГРА ОКОНЧЕНА!" : "ВЫ ПОГИБЛИ!"), canvas.width / 2, canvas.height / 2 - 12);
        ctx.font = "bold 16px monospace";
        ctx.fillStyle = "#ffd54f";
        ctx.fillText(earnedBonus > 0 ? `Награда: +${earnedBonus} сек к уровням!` : "Пройдите хотя бы 1 этап для награды", canvas.width / 2, canvas.height / 2 + 24);
      }
    };

    const updateHud = () => {
      const aliveCount = level.enemies.filter(e => e.alive).length;
      hudEl.textContent = `Этап: ${stage}/${totalStages} | Враги: ${aliveCount} | Бонус: +${earnedBonus}с`;
    };

    const endGame = (isWin) => {
      if (finished) return;
      finished = true;
      won = isWin;
      cancelAnimationFrame(rafId);
      if (sound) sound.playSfx(isWin ? "level_win" : "timeout");
      draw();
      setTimeout(() => closeGame(isWin), 2200);
    };

    const closeGame = (isWin) => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      stopMusic();
      modal.classList.add("hidden");
      box.innerHTML = "";
      if (window.app && window.app._fitViewport) window.app._fitViewport();
      if (onFinish) onFinish(isWin || earnedBonus > 0, earnedBonus);
    };

    const onKeyDown = (e) => {
      keys[e.code] = true;
      if (e.code === "Space") {
        e.preventDefault();
        placeBomb();
      }
    };
    const onKeyUp = (e) => { keys[e.code] = false; };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    box.querySelector("#bm-exit").onclick = () => { if (sound) sound.playSfx("click"); closeGame(false); };

    let lastTime = performance.now();
    let rafId;
    const loop = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      update(dt);
      updateHud();
      draw();
      if (!finished) rafId = requestAnimationFrame(loop);
    };

    updateHud();
    rafId = requestAnimationFrame(loop);
  }

  window.WEB_MINIGAMES.push({
    id: "nes_bomberman",
    title: "Bomberman (NES)",
    triggerAfterLevel: 8,
    launch: launchBomberman
  });
})();
