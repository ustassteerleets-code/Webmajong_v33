// === ЧАСТЬ 1: НАЧАЛО ===
window.WEB_MINIGAMES.push({
  title: "Грибное королевство",
  triggerAfterLevel: 6,
  launch(sound, onDone) {
    const W = 860, H = 460, TILE = 36, ROWS = 12, COLS = 95, BONUS_SEC = 15;
    let closed = false, rafId = null, coins = 0, camX = 0, lastTs = performance.now();

    const finish = (won) => {
      if (closed) return;
      closed = true;
      cancelAnimationFrame(rafId);
      MG_UI.close(true);
      onDone(won, won ? BONUS_SEC : 0);
    };

    const stage = MG_UI.open("Грибное королевство", () => finish(false));
    MG_UI.onCleanup(() => {
      closed = true;
      cancelAnimationFrame(rafId);
    });

    const wrap = document.createElement("div");
    wrap.style.cssText = "position:relative;width:860px;height:460px;user-select:none;";
    stage.appendChild(wrap);

    const canvas = document.createElement("canvas");
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.cssText = `width:${W}px;height:${H}px;display:block;border-radius:8px;background:#5c94fc;cursor:pointer;`;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    wrap.appendChild(canvas);

    // 0=пусто, 1=земля, 2=кирпич, 3=блок ?, 4=пустой блок, 5=труба
    const map = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
    const enemies = [], items = [], particles = [];

    for (let c = 0; c < COLS; c++) map[ROWS - 1][c] = map[ROWS - 2][c] = 1;
    let nextPitAllowed = 15;
    for (let c = 15; c < COLS - 16; c++) {
      if (c >= nextPitAllowed && Math.random() < 0.14) {
        map[ROWS - 1][c] = map[ROWS - 2][c] = 0;
        map[ROWS - 1][c + 1] = map[ROWS - 2][c + 1] = 0;
        nextPitAllowed = c + 12;
      }
    }
// === ЧАСТЬ 1: КОНЕЦ ===
// === ЧАСТЬ 2: НАЧАЛО ===
    let pipeCooldown = 0;
    for (let x = 11; x < COLS - 16;) {
      const solid4 = map[ROWS - 2][x] === 1 && map[ROWS - 2][x + 1] === 1 && map[ROWS - 2][x + 2] === 1 && map[ROWS - 2][x + 3] === 1;
      if (!solid4) { x++; continue; }

      const roll = Math.random();
      if (pipeCooldown <= 0 && roll < 0.35) {
        const pipeH = 1 + Math.floor(Math.random() * 2);
        for (let h = 0; h < pipeH; h++) map[ROWS - 3 - h][x + 1] = map[ROWS - 3 - h][x + 2] = 5;
        if (Math.random() < 0.7) enemies.push({ x: (x + 4) * TILE, y: (ROWS - 3) * TILE, w: 30, h: 30, vx: -65, vy: 0, alive: true, squash: 0 });
        pipeCooldown = 2;
        x += 6;
      } else if (roll < 0.78) {
        const len = 3 + Math.floor(Math.random() * 2);
        for (let k = 0; k < len; k++) {
          map[ROWS - 5][x + k] = (k === 1 || Math.random() < 0.4) ? 3 : 2;
        }
        if (Math.random() < 0.8) enemies.push({ x: (x + len + 1) * TILE, y: (ROWS - 3) * TILE, w: 30, h: 30, vx: -65, vy: 0, alive: true, squash: 0 });
        pipeCooldown--;
        x += len + 4;
      } else {
        map[ROWS - 4][x + 1] = 3;
        enemies.push({ x: (x + 3) * TILE, y: (ROWS - 3) * TILE, w: 30, h: 30, vx: -70, vy: 0, alive: true, squash: 0 });
        pipeCooldown--;
        x += 5;
      }
    }
    const flagCol = COLS - 6;
    map[ROWS - 3][flagCol] = 1;
    const flagX = flagCol * TILE + TILE / 2;

    const player = { x: 70, y: (ROWS - 4) * TILE, w: 26, h: 32, vx: 0, vy: 0, onGround: false, big: false, invuln: 0, facing: 1 };
    let mouseScreenX = null;

    canvas.addEventListener("pointermove", (e) => {
      const rect = canvas.getBoundingClientRect();
      mouseScreenX = (e.clientX - rect.left) * (W / rect.width);
    });
    canvas.addEventListener("pointerleave", () => { mouseScreenX = null; });
    canvas.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || closed) return;
      const rect = canvas.getBoundingClientRect();
      mouseScreenX = (e.clientX - rect.left) * (W / rect.width);
      if (player.onGround) {
        player.vy = -535;
        player.onGround = false;
        sound.playSfx("jump");
      }
    });

    const isSolid = (r, c) => (c < 0 || c >= COLS) ? true : (r >= 0 && r < ROWS && map[r][c] !== 0);

    const hitBlock = (r, c) => {
      if (map[r][c] === 2) {
        map[r][c] = 0;
        sound.playSfx("arkanoid_brick");
        for (let i = 0; i < 6; i++) particles.push({ x: c * TILE + 18, y: r * TILE + 18, vx: (Math.random() - 0.5) * 220, vy: -140 - Math.random() * 140, color: "#c84c0c", life: 0.6 });
      } else if (map[r][c] === 3) {
        map[r][c] = 4;
        if (!player.big && Math.random() < 0.65) {
          sound.playSfx("level_up");
          items.push({ x: c * TILE + 3, y: (r - 1) * TILE, w: 28, h: 28, vx: 75, vy: -80 });
        } else {
          coins++;
          sound.playSfx("line_win");
          particles.push({ x: c * TILE + 18, y: (r - 1) * TILE, vx: 0, vy: -150, color: "#ffd54f", life: 0.5 });
        }
      } else sound.playSfx("arkanoid_wall");
    };
// === ЧАСТЬ 2: КОНЕЦ ===
// === ЧАСТЬ 3: НАЧАЛО ===
    const moveEnt = (ent, dt, isPlayer) => {
      ent.x += ent.vx * dt;
      let lC = Math.floor(ent.x / TILE), rC = Math.floor((ent.x + ent.w - 0.1) / TILE);
      let tR = Math.floor(ent.y / TILE), bR = Math.floor((ent.y + ent.h - 0.1) / TILE);
      for (let r = tR; r <= bR; r++) {
        if (ent.vx > 0 && isSolid(r, rC)) { ent.x = rC * TILE - ent.w; ent.vx = isPlayer ? 0 : -ent.vx; }
        else if (ent.vx < 0 && isSolid(r, lC)) { ent.x = (lC + 1) * TILE; ent.vx = isPlayer ? 0 : -ent.vx; }
      }
      ent.y += ent.vy * dt;
      ent.onGround = false;
      lC = Math.floor((ent.x + 2) / TILE); rC = Math.floor((ent.x + ent.w - 2.1) / TILE);
      tR = Math.floor(ent.y / TILE); bR = Math.floor((ent.y + ent.h - 0.1) / TILE);
      for (let c = lC; c <= rC; c++) {
        if (ent.vy > 0 && isSolid(bR, c)) { ent.y = bR * TILE - ent.h; ent.vy = 0; ent.onGround = true; break; }
        else if (ent.vy < 0 && isSolid(tR, c)) { ent.y = (tR + 1) * TILE; ent.vy = 0; if (isPlayer) hitBlock(tR, c); break; }
      }
    };

    const showBanner = (won, title, text) => {
      closed = true;
      const ov = document.createElement("div");
      ov.style.cssText = "position:absolute;inset:0;background:rgba(10,16,22,0.82);display:flex;align-items:center;justify-content:center;border-radius:8px;";
      ov.innerHTML = `<div style="background:#1c2833;border:2px solid ${won ? "#00e676" : "#ff5252"};border-radius:12px;padding:18px 24px;text-align:center;color:#fff;font-family:Arial,sans-serif;">
        <h3 style="margin:0 0 8px;color:${won ? "#00e676" : "#ff5252"};">${title}</h3>
        <p style="margin:0 0 14px;font-size:14px;">${text}</p>
        <button id="mk-ok" style="padding:8px 24px;font-weight:bold;border:none;border-radius:8px;cursor:pointer;background:#2e7d32;color:#fff;">ОК</button>
      </div>`;
      wrap.appendChild(ov);
      ov.querySelector("#mk-ok").onclick = () => { sound.playSfx("click"); MG_UI.close(true); onDone(won, won ? BONUS_SEC : 0); };
    };

    const loop = (now) => {
      if (closed) return;
      const dt = Math.min(0.04, (now - lastTs) / 1000);
      lastTs = now;

      if (mouseScreenX !== null) {
        const playerCenterScreenX = (player.x + player.w / 2) - camX;
        const diffX = mouseScreenX - playerCenterScreenX;
        if (Math.abs(diffX) > 14) {
          const ratio = Math.min(1, (Math.abs(diffX) - 14) / 90);
          player.vx = Math.sign(diffX) * (90 + ratio * 155);
          player.facing = Math.sign(diffX);
        } else {
          player.vx *= 0.72;
          if (Math.abs(player.vx) < 5) player.vx = 0;
        }
      } else {
        player.vx *= 0.78;
      }

      player.vy += 1280 * dt;
      if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
      moveEnt(player, dt, true);

      if (player.y > H + 40) { sound.playSfx("timeout"); showBanner(false, "💥 Упали в пропасть!", "Попробуйте в следующий раз."); return; }
      if (player.x + player.w >= flagX) { sound.playSfx("level_win"); showBanner(true, "🏁 Уровень пройден!", `Монет: ${coins} | Бонус: +${BONUS_SEC} сек!`); return; }
// === ЧАСТЬ 3: КОНЕЦ ===
// === ЧАСТЬ 4: НАЧАЛО ===
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i]; it.vy += 1100 * dt; moveEnt(it, dt, false);
        if (it.y > H + 50) { items.splice(i, 1); continue; }
        if (player.x < it.x + it.w && player.x + player.w > it.x && player.y < it.y + it.h && player.y + player.h > it.y) {
          items.splice(i, 1); sound.playSfx("level_up");
                    if (!player.big) { player.big = true; player.y -= 20; player.h = 52; player.w = 30; } else coins += 3;
        }
      }

      for (let i = enemies.length - 1; i >= 0; i--) {
        const en = enemies[i];
        if (!en.alive) { if ((en.squash -= dt) <= 0) enemies.splice(i, 1); continue; }
        en.vy += 1200 * dt; moveEnt(en, dt, false);
        if (en.y > H + 50) { enemies.splice(i, 1); continue; }
        if (player.x < en.x + en.w && player.x + player.w > en.x && player.y < en.y + en.h && player.y + player.h > en.y) {
          if (player.vy > 0 && player.y + player.h - player.vy * dt <= en.y + 12) {
            en.alive = false; en.squash = 0.25; player.vy = -340; coins++; sound.playSfx("arkanoid_click");
          } else if (player.invuln <= 0) {
            if (player.big) { player.big = false; player.h = 32; player.w = 26; player.invuln = 1.4; sound.playSfx("error"); }
            else { sound.playSfx("timeout"); showBanner(false, "💥 Столкновение с врагом!", "Прыгайте на врагов сверху!"); return; }
          }
        }
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 700 * dt;
        if ((p.life -= dt) <= 0) particles.splice(i, 1);
      }

      camX = Math.max(0, Math.min(COLS * TILE - W, player.x - W * 0.35));
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#5c94fc"; ctx.fillRect(0, 0, W, H);

      const sC = Math.max(0, Math.floor(camX / TILE)), eC = Math.min(COLS - 1, Math.ceil((camX + W) / TILE));
      for (let r = 0; r < ROWS; r++) {
        for (let c = sC; c <= eC; c++) {
          const cell = map[r][c]; if (!cell) continue;
          const sx = Math.round(c * TILE - camX), sy = r * TILE;
          ctx.fillStyle = cell === 1 ? "#c84c0c" : cell === 2 ? "#b84000" : cell === 3 ? "#f8b800" : cell === 4 ? "#8d6e63" : "#00a800";
          ctx.fillRect(sx, sy, TILE, TILE);
          if (cell === 1 && r === ROWS - 2) { ctx.fillStyle = "#00a800"; ctx.fillRect(sx, sy, TILE, 7); }
          if (cell === 3) { ctx.fillStyle = "#fff"; ctx.font = "bold 22px Arial"; ctx.textAlign = "center"; ctx.fillText("?", sx + 18, sy + 26); }
          ctx.strokeStyle = "#000"; ctx.strokeRect(sx + 0.5, sy + 0.5, TILE - 1, TILE - 1);
        }
      }
// === ЧАСТЬ 4: КОНЕЦ ===
// === ЧАСТЬ 5: НАЧАЛО ===
      const fx = Math.round(flagX - camX);
      ctx.fillStyle = "#eceff1"; ctx.fillRect(fx - 3, (ROWS - 8) * TILE, 6, 5 * TILE);
      ctx.fillStyle = "#00e676"; ctx.beginPath(); ctx.moveTo(fx + 3, (ROWS - 8) * TILE); ctx.lineTo(fx + 42, (ROWS - 7.3) * TILE); ctx.lineTo(fx + 3, (ROWS - 6.6) * TILE); ctx.fill();

      items.forEach(it => {
        const ix = Math.round(it.x - camX);
        ctx.fillStyle = "#ff1744"; ctx.beginPath(); ctx.arc(ix + 14, it.y + 12, 14, Math.PI, 0); ctx.fill();
        ctx.fillStyle = "#ffe0b2"; ctx.fillRect(ix + 6, it.y + 12, 16, 14);
      });

      enemies.forEach(en => {
        const ex = Math.round(en.x - camX);
        if (!en.alive) { ctx.fillStyle = "#6d4c41"; ctx.fillRect(ex, en.y + en.h - 10, en.w, 10); return; }
        ctx.fillStyle = "#8d4925"; ctx.beginPath(); ctx.arc(ex + 15, en.y + 14, 15, Math.PI, 0); ctx.fill();
        ctx.fillStyle = "#ffe0b2"; ctx.fillRect(ex + 6, en.y + 14, 18, 12);
      });

      if (!(player.invuln > 0 && Math.floor(now / 80) % 2 === 0)) {
        const px = Math.round(player.x - camX);
        ctx.fillStyle = "#e53935"; ctx.fillRect(px, player.y, player.w, player.h);
        ctx.fillStyle = "#1e88e5"; ctx.fillRect(px + 2, player.y + player.h * 0.48, player.w - 4, player.h * 0.52);
        ctx.fillStyle = "#ffcc80"; ctx.fillRect(px + (player.facing > 0 ? 10 : 2), player.y + 6, 14, 12);
      }

      particles.forEach(p => { ctx.fillStyle = p.color; ctx.fillRect(Math.round(p.x - camX - 4), Math.round(p.y - 4), 8, 8); });
      MG_UI.setStatus(`🪙 Монеты: ${coins} | ${player.big ? "🍄 Большой" : "Обычный"}`, "#ffd54f");
      MG_UI.setHint("Движение мышью — бег в сторону курсора | ЛКМ — прыжок");
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
  }
});
// === ЧАСТЬ 5: КОНЕЦ ===
