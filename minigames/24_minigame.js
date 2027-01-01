window.WEB_MINIGAMES.push({
  title: "Фруктовая банка",
  triggerAfterLevel: 10,
  launch(sound, onDone) {
 const CW = 860, CH = 530;
 const DPR = 2.0;
 const BOX_W = 310, BOX_H = 455;
 const BOX_X = Math.floor((CW - BOX_W) / 2);
 const BOX_Y = 58;
 const DANGER_Y = BOX_Y + 46;


    // 9 уровней слияния (от самого мелкого к гигантскому).
    // Если положить в tiles/ файл из поля img — возьмётся он, иначе вырежется из atlas_1.png
    const BALL_TYPES = [
      { r: 16, img: "merge_1.png", atlasIdx: 0,  color: "#ef5350", emoji: "🀄" },
      { r: 21, img: "merge_2.png", atlasIdx: 1,  color: "#ec407a", emoji: "🦀" },
      { r: 27, img: "merge_3.png", atlasIdx: 2,  color: "#ab47bc", emoji: "🌸" },
      { r: 33, img: "merge_4.png", atlasIdx: 3,  color: "#26a69a", emoji: "🐢" },
      { r: 40, img: "merge_5.png", atlasIdx: 5,  color: "#ffa726", emoji: "🔥" },
      { r: 48, img: "merge_6.png", atlasIdx: 6,  color: "#7e57c2", emoji: "🐙" },
      { r: 57, img: "merge_7.png", atlasIdx: 8,  color: "#66bb6a", emoji: "🍀" },
      { r: 67, img: "merge_8.png", atlasIdx: 11, color: "#ffee58", emoji: "☀️" },
      { r: 78, img: "merge_9.png", atlasIdx: 19, color: "#29b6f6", emoji: "🔮" }
    ];

    let score = 0;
    let balls = [];
	let shards = [];
	let mergeWaves = [];
    let currentLevel = Math.floor(Math.random() * 3);
    let nextLevel = Math.floor(Math.random() * 3);
    let aimX = BOX_X + BOX_W / 2;
    let canDrop = true;
    let dropCooldown = 0;
    let dangerTimer = 0;
	let shakesLeft = 5;
    let shakeVisual = 0;
	let hourglassCharges = 0;
    let nextHourglassScore = 150;
    let flipVisual = 0;     // Анимация переворота банки на 180 градусов
    let flipSafeTimer = 0;  // Защита от ложного проигрыша во время падения шаров после кувырка
	let gameMode = "jar"; // "jar" (банка) | "orbit" (гравитация в центре)
    let ballSkin = "default";
	let jarBgStyle = 1; // 1 = merge_bg.png, 2 = merge_bg2.png
	let allowSpin = true;
	const CORE_X = 315;
    const CORE_Y = Math.floor(CH / 2);
    const CORE_R = 20;
    const ORBIT_LIMIT_R = 245;
    const AIM_RING_R = 266;
    let aimAngle = -Math.PI / 2;
    let gameOver = false;
    let closed = false, rafId = null, endTimer = null, lastTs = 0;

    // Награда: за каждые 10 очков +2 секунды
    const calcBonusSec = () => Math.floor(score / 10) * 2;

    const finish = () => {
      if (closed) return;
      closed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(endTimer);
      MG_UI.close(true);
      onDone(score >= 10, calcBonusSec());
    };
    let endOverlay = null;

    const restartGame = () => {
      if (endOverlay) { endOverlay.remove(); endOverlay = null; }
      score = 0;
      balls = [];
	  shards = [];
	  mergeWaves = [];
      currentLevel = Math.floor(Math.random() * 3);
      nextLevel = Math.floor(Math.random() * 3);
      aimX = BOX_X + BOX_W / 2;
      canDrop = true;
      dropCooldown = 0;
      dangerTimer = 0;
	  shakesLeft = 5;
      shakeVisual = 0;
      shakeBtn.textContent = `🫨 Встряхнуть (${shakesLeft})`;
      shakeBtn.style.background = "#ff8f00";
      shakeBtn.style.cursor = "pointer";
      shakeBtn.disabled = false;
      gameOver = false;
      updateStatus();
      MG_UI.setHint("Двигайте курсор и кликайте, чтобы сбросить шар в стакан", "#80deea");
	  hourglassCharges = 0;
      nextHourglassScore = 150;
      flipVisual = 0;
      try { if (updateHourglassBtn) updateHourglassBtn(); } catch (e) {}
    };

    const showEndDialog = async (bonus) => {
      if (endOverlay) return;
      const won = bonus > 0;
      const savedName = getPlayerName();
      const jarImg = `<img src="tiles/jar_icon.png" style="width:16px;height:16px;vertical-align:-3px;margin-right:2px;">`;
      const modeTitle = gameMode === "jar" ? `<img src="tiles/jar.png" style="width:15px;height:15px;vertical-align:-2px;"> Банка` : "🪐 Орбита";


      endOverlay = document.createElement("div");
      endOverlay.style.cssText = "position:absolute;inset:0;background:rgba(10,16,22,0.86);display:flex;align-items:center;justify-content:center;z-index:20;border-radius:6px;";
      endOverlay.innerHTML = `
        <div style="background:#1c2833;border:2px solid ${won ? "#00e676" : "#ff5252"};border-radius:12px;padding:18px 24px;text-align:center;width:370px;box-shadow:0 10px 30px rgba(0,0,0,0.65);font-family:Arial,sans-serif;">
          <h2 style="margin:0 0 6px;color:${won ? "#00e676" : "#ff5252"};font-size:20px;">
            ${won ? "🎉 Отличный результат!" : "💥 Игра окончена!"}
          </h2>
          <p style="margin:0 0 10px;color:#eceff1;font-size:15px;">
            Счёт (${modeTitle}): <b style="color:#ffd54f;">${score}</b> | Бонус: <b style="color:#00e676;">+${bonus} с</b>
          </p>

          ${score > 0 ? `
          <div style="display:flex;gap:6px;justify-content:center;margin-bottom:10px;">
            <input id="mg-player-name" type="text" maxlength="16" placeholder="Ваше имя..." value="${savedName}"
              style="padding:7px 10px;border-radius:6px;border:1px solid #607d8b;background:#263238;color:#fff;font-size:14px;width:165px;">
            <button id="mg-save-score" style="padding:7px 12px;font-size:13px;font-weight:bold;border:none;border-radius:6px;cursor:pointer;background:#ffb300;color:#111;">💾 Записать</button>
          </div>` : ""}

          <div style="text-align:left;background:#131c24;border-radius:8px;padding:8px 10px;margin-bottom:12px;">
            <div style="font-size:12px;color:#ffd54f;font-weight:bold;margin-bottom:4px;">🏆 Лучшие в режиме «${modeTitle}»:</div>
            <div id="mg-end-lb" style="max-height:145px;overflow-y:auto;font-size:13px;color:#90a4ae;">Загрузка...</div>
          </div>

          <div style="display:flex;gap:10px;justify-content:center;">
            <button id="mg-merge-retry" style="padding:9px 16px;font-size:14px;font-weight:bold;border:none;border-radius:8px;cursor:pointer;background:#0288d1;color:#fff;">🔄 Ещё раз</button>
            <button id="mg-merge-ok" style="padding:9px 22px;font-size:14px;font-weight:bold;border:none;border-radius:8px;cursor:pointer;background:#2e7d32;color:#fff;">ОК</button>
          </div>
        </div>
      `;
      stage.style.position = "relative";
      stage.appendChild(endOverlay);

      const lbContainer = endOverlay.querySelector("#mg-end-lb");
      const refreshLb = async () => {
        const list = await fetchLeaderboard(gameMode);
        if (lbContainer) lbContainer.innerHTML = renderLeaderboardRows(list);
      };

      // Если имя уже было введено раньше — сразу отправляем результат автоматически
      if (score > 0 && savedName) {
        await submitLeaderboardScore(gameMode, savedName, score);
      }
      refreshLb();

      const saveBtn = endOverlay.querySelector("#mg-save-score");
      const nameInput = endOverlay.querySelector("#mg-player-name");
      if (saveBtn && nameInput) {
        saveBtn.onclick = async () => {
          const val = nameInput.value.trim();
          if (!val) { nameInput.focus(); return; }
          sound.playSfx("click_fruit");
          saveBtn.textContent = "⏳...";
          await submitLeaderboardScore(gameMode, val, score);
          saveBtn.textContent = "✅ Сохранено";
          refreshLb();
        };
      }

      endOverlay.querySelector("#mg-merge-retry").onclick = () => {
        sound.playSfx("click_fruit");
        restartGame();
      };
      endOverlay.querySelector("#mg-merge-ok").onclick = () => {
        sound.playSfx("click_fruit");
        finish();
      };
    };



    const stage = MG_UI.open("Слияние фишек — Соединяйте одинаковые шары!", () => finish());
    MG_UI.onCleanup(() => { closed = true; cancelAnimationFrame(rafId); clearTimeout(endTimer); });
    MG_UI.setStatus("Слияний: 0 | Награда: +0 с (нужно 10 слияний = +2 с)", "#ffd54f");
    MG_UI.setHint("Двигайте курсор и кликайте, чтобы сбросить шар в стакан", "#80deea");

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(CW * DPR);
    canvas.height = Math.round(CH * DPR);
    canvas.style.cssText = `width:${CW}px;height:${CH}px;background:#162029;border:2px solid #37474f;border-radius:6px;cursor:pointer;touch-action:none;`;
    stage.appendChild(canvas);
	const boardWrap = document.createElement("div");
    boardWrap.style.cssText = "position:relative;display:inline-block;";
    stage.removeChild(canvas);
    boardWrap.appendChild(canvas);
    stage.appendChild(boardWrap);

    const modeBtn = document.createElement("button");
    modeBtn.style.cssText = `position:absolute;left:${BOX_X + BOX_W + 92}px;top:${BOX_Y + 260}px;padding:10px 14px;font-size:14px;font-weight:bold;border:none;border-radius:8px;cursor:pointer;background:#7b1fa2;color:#fff;box-shadow:0 3px 8px rgba(0,0,0,0.45);z-index:5;`;
    modeBtn.textContent = "🪐 Режим: Орбита";
    boardWrap.appendChild(modeBtn);
	const spinBtn = document.createElement("button");
    spinBtn.title = "Включить / выключить вращение шаров";
    spinBtn.style.cssText = `position:absolute;left:${BOX_X + BOX_W + 165}px;top:${BOX_Y + 155}px;width:38px;height:38px;padding:0;font-size:16px;font-weight:bold;border:none;border-radius:8px;cursor:pointer;background:#00897b;color:#fff;box-shadow:0 3px 8px rgba(0,0,0,0.45);z-index:5;display:flex;align-items:center;justify-content:center;`;
    spinBtn.textContent = "🔄";
    boardWrap.appendChild(spinBtn);

    spinBtn.onclick = () => {
      if (closed) return;
      sound.playSfx("click");
      allowSpin = !allowSpin;
      spinBtn.style.background = allowSpin ? "#00897b" : "#455a64";
      spinBtn.textContent = allowSpin ? "🔄" : "🚫";
      if (!allowSpin) {
        balls.forEach(b => {
          b.vAngle = 0;
          b.angle = 0;
        });
      }
    };
	const shakeBtn = document.createElement("button");
    shakeBtn.style.cssText = `position:absolute;left:${BOX_X + BOX_W + 92}px;top:${BOX_Y + 308}px;padding:10px 14px;font-size:14px;font-weight:bold;border:none;border-radius:8px;cursor:pointer;background:#ff8f00;color:#fff;box-shadow:0 3px 8px rgba(0,0,0,0.45);z-index:5;`;
    shakeBtn.textContent = `🫨 Встряхнуть (${shakesLeft})`;
    boardWrap.appendChild(shakeBtn);
	
    // ---> НАЧАЛО ВСТАВКИ
    const skinBtn = document.createElement("button");
    skinBtn.title = "Сменить стиль шаров";
    skinBtn.style.cssText = `position:absolute;left:${BOX_X + BOX_W + 165}px;top:${BOX_Y + 210}px;width:38px;height:38px;padding:0;font-size:16px;font-weight:bold;border:none;border-radius:8px;cursor:pointer;background:#5c6bc0;color:#fff;box-shadow:0 3px 8px rgba(0,0,0,0.45);z-index:5;display:flex;align-items:center;justify-content:center;`;
    skinBtn.textContent = "👕";
    boardWrap.appendChild(skinBtn);

    skinBtn.onclick = () => {
      if (closed) return;
      sound.playSfx("click");
      if (ballSkin === "default") {
        ballSkin = "cloth";
        skinBtn.style.background = "#ec407a";
        skinBtn.textContent = "👕";
      } else if (ballSkin === "cloth") {
        ballSkin = "eat";
        skinBtn.style.background = "#ff8f00";
        skinBtn.textContent = "🍔";
      } else {
        ballSkin = "default";
        skinBtn.style.background = "#5c6bc0";
        skinBtn.textContent = "👕";
      }
    };

    const bgBtn = document.createElement("button");
    bgBtn.title = "Сменить фон банки";
    bgBtn.style.cssText = `position:absolute;left:${BOX_X + BOX_W + 210}px;top:${BOX_Y + 210}px;width:38px;height:38px;padding:0;font-size:16px;font-weight:bold;border:none;border-radius:8px;cursor:pointer;background:#00838f;color:#fff;box-shadow:0 3px 8px rgba(0,0,0,0.45);z-index:5;display:flex;align-items:center;justify-content:center;`;
    bgBtn.textContent = "🖼️";
    boardWrap.appendChild(bgBtn);

    bgBtn.onclick = () => {
      if (closed) return;
      sound.playSfx("click");
      jarBgStyle = (jarBgStyle === 1) ? 2 : 1;
      bgBtn.style.background = (jarBgStyle === 2) ? "#ff7043" : "#00838f";
    };



    shakeBtn.onclick = () => {
      if (closed || gameOver || shakesLeft <= 0 || balls.length === 0) return;
      shakesLeft -= 1;
      shakeVisual = 0.35;
      shakeBtn.textContent = `🫨 Встряхнуть (${shakesLeft})`;
      if (shakesLeft <= 0) {
        shakeBtn.style.background = "#455a64";
        shakeBtn.style.cursor = "default";
        shakeBtn.disabled = true;
      }

      sound.playSfx("error");
      balls.forEach(b => {
        if (gameMode === "jar") {
          b.vy -= 190 + Math.random() * 140;
          b.vx += (Math.random() - 0.5) * 260;
        } else {
          // В режиме «Орбита» толкаем планеты от ядра и закручиваем по кругу
          const dx = b.x - CORE_X;
          const dy = b.y - CORE_Y;
          const dist = Math.hypot(dx, dy) || 1;
          const rx = dx / dist, ry = dy / dist;
          const tx = -ry, ty = rx;
          b.vx += rx * (140 + Math.random() * 80) + tx * 160;
          b.vy += ry * (140 + Math.random() * 80) + ty * 160;
        }
        b.vAngle += (Math.random() - 0.5) * 5;
      });
    };
	
	// === ОБЛАЧНАЯ ТАБЛИЦА РЕКОРДОВ (FIREBASE) ===
    const FB_DB_URL = "https://" + "majongbestlist-default-rtdb.europe-west1.firebasedatabase.app/merge_records";

    const getPlayerId = () => {
      let id = localStorage.getItem("mg_merge_uid");
      if (!id) {
        id = "u_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
        localStorage.setItem("mg_merge_uid", id);
      }
      return id;
    };

    const getPlayerName = () => localStorage.getItem("mg_merge_uname") || "";
    const setPlayerName = (name) => localStorage.setItem("mg_merge_uname", name.trim().slice(0, 16));

    const fetchLeaderboard = async (mode) => {
      try {
        const res = await fetch(`${FB_DB_URL}/${mode}.json`);
        if (!res.ok) throw new Error();
        const data = await res.json();
        const list = data ? Object.values(data) : [];
        localStorage.setItem(`mg_merge_cache_${mode}`, JSON.stringify(list));
        return list.sort((a, b) => b.score - a.score).slice(0, 10);
      } catch (e) {
        const cached = JSON.parse(localStorage.getItem(`mg_merge_cache_${mode}`) || "[]");
        return cached.sort((a, b) => b.score - a.score).slice(0, 10);
      }
    };

    const submitLeaderboardScore = async (mode, name, newScore) => {
      if (newScore <= 0) return;
      const uid = getPlayerId();
      const cleanName = name.trim().slice(0, 16) || "Игрок";
      setPlayerName(cleanName);

      // Локальный кэш
      const cacheKey = `mg_merge_cache_${mode}`;
      const cached = JSON.parse(localStorage.getItem(cacheKey) || "[]");
      const existLocal = cached.find(x => x.uid === uid);
      if (!existLocal || newScore > existLocal.score) {
        const filtered = cached.filter(x => x.uid !== uid);
        filtered.push({ uid, name: cleanName, score: newScore, date: new Date().toLocaleDateString("ru-RU") });
        localStorage.setItem(cacheKey, JSON.stringify(filtered));
      }

      // Отправка в Firebase (обновляем только если новый счёт выше прошлого рекорда этого ПК, либо обновилось имя)
      try {
        const checkRes = await fetch(`${FB_DB_URL}/${mode}/${uid}.json`);
        const prev = checkRes.ok ? await checkRes.json() : null;
        const bestScore = prev ? Math.max(prev.score || 0, newScore) : newScore;
        await fetch(`${FB_DB_URL}/${mode}/${uid}.json`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            uid,
            name: cleanName,
            score: bestScore,
            date: new Date().toLocaleDateString("ru-RU")
          })
        });
      } catch (e) {}
    };

    const renderLeaderboardRows = (list) => {
      if (!list || list.length === 0) {
        return `<div style="color:#90a4ae;padding:12px 0;font-size:14px;">Пока нет рекордов. Будьте первым!</div>`;
      }
      const myUid = getPlayerId();

      const podiumHtml = `<div class="jar-podium">` + [0, 1, 2].map(idx => {
        const item = list[idx];
        const place = idx + 1;
        if (!item) {
          return `<div class="jar-label jar-pos-${place}" style="opacity:0.45;">
            <span class="jar-label-name">—</span>
          </div>`;
        }
        const isMe = item.uid === myUid ? "is-me" : "";
        return `<div class="jar-label jar-pos-${place} ${isMe}" title="${item.name} — ${item.score}">
          <span class="jar-label-name">${item.name}</span>
          <span class="jar-label-score">${item.score}</span>
        </div>`;
      }).join("") + `</div>`;

      const restHtml = list.slice(3).map((item, i) => {
        const place = i + 4;
        const isMe = item.uid === myUid;
        return `<div style="display:flex;justify-content:space-between;align-items:center;padding:5px 8px;margin:3px 0;border-radius:5px;background:${isMe ? "rgba(0,230,118,0.16)" : "rgba(255,255,255,0.05)"};color:${isMe ? "#00e676" : "#eceff1"};font-size:13px;">
          <span><b>${place}.</b> ${item.name}</span>
          <span><b>${item.score}</b> <small style="color:#90a4ae;">(${item.date || ""})</small></span>
        </div>`;
      }).join("");

      return podiumHtml + restHtml;
    };



    const openLeaderboardModal = async () => {
      if (endOverlay) return;
      const modeTitle = gameMode === "jar" ? `<img src="tiles/jar.png" style="width:15px;height:15px;vertical-align:-2px;"> Банка` : "🪐 Орбита";
      endOverlay = document.createElement("div");
      endOverlay.style.cssText = "position:absolute;inset:0;background:rgba(10,16,22,0.85);display:flex;align-items:center;justify-content:center;z-index:25;border-radius:6px;";
          endOverlay.innerHTML = `
        <div style="background:#1c2833;border:2px solid #ffd54f;border-radius:12px;padding:16px 20px;text-align:center;width:430px;font-family:Arial,sans-serif;color:#fff;">
          <h3 style="margin:0 0 10px;color:#ffd54f;">🏆 Топ-10 игроков (${modeTitle})</h3>
          <div id="lb-rows" style="max-height:310px;overflow-y:auto;margin-bottom:12px;">Загрузка рекордов...</div>
          <button id="lb-close" style="padding:8px 24px;font-size:14px;font-weight:bold;border:none;border-radius:8px;cursor:pointer;background:#0288d1;color:#fff;">Закрыть</button>
        </div>
      `;
      stage.style.position = "relative";
      stage.appendChild(endOverlay);
      endOverlay.querySelector("#lb-close").onclick = () => {
        sound.playSfx("click");
        endOverlay.remove();
        endOverlay = null;
      };
      const list = await fetchLeaderboard(gameMode);
      if (endOverlay && endOverlay.querySelector("#lb-rows")) {
        endOverlay.querySelector("#lb-rows").innerHTML = renderLeaderboardRows(list);
      }
    };

    // Кнопка "🏆 Рекорды" на правой панели под кнопкой "Встряхнуть"
    const lbBtn = document.createElement("button");
    lbBtn.style.cssText = `position:absolute;left:695px;top:${BOX_Y + 402}px;padding:9px 14px;font-size:14px;font-weight:bold;border:none;border-radius:8px;cursor:pointer;background:#37474f;color:#ffd54f;border:1px solid #ffd54f;box-shadow:0 3px 8px rgba(0,0,0,0.45);z-index:5;`;
    lbBtn.textContent = "🏆 Рекорды";
    boardWrap.appendChild(lbBtn);
    lbBtn.onclick = () => { sound.playSfx("click"); openLeaderboardModal(); };


    const hourglassBtn = document.createElement("button");
    hourglassBtn.style.cssText = `position:absolute;left:695px;top:${BOX_Y + 356}px;padding:9px 12px;font-size:13px;font-weight:bold;border:none;border-radius:8px;cursor:default;background:#455a64;color:#cfd8dc;box-shadow:0 3px 8px rgba(0,0,0,0.45);z-index:5;`;
    hourglassBtn.textContent = `⏳ Часы (0/150)`;
    boardWrap.appendChild(hourglassBtn);

    const updateHourglassBtn = () => {
      if (hourglassCharges > 0) {
        hourglassBtn.textContent = `⏳ Перевернуть (${hourglassCharges})`;
        hourglassBtn.style.background = "#00897b";
        hourglassBtn.style.color = "#ffffff";
        hourglassBtn.style.cursor = "pointer";
        hourglassBtn.disabled = false;
      } else {
        const rem = Math.max(0, nextHourglassScore - score);
        hourglassBtn.textContent = `⏳ Ещё ${rem} очк.`;
        hourglassBtn.style.background = "#455a64";
        hourglassBtn.style.color = "#b0bec5";
        hourglassBtn.style.cursor = "default";
        hourglassBtn.disabled = true;
      }
    };

    hourglassBtn.onclick = () => {
      if (closed || gameOver || hourglassCharges <= 0 || balls.length === 0) return;
      hourglassCharges -= 1;
      updateHourglassBtn();
      sound.playSfx("level_up");
      flipSafeTimer = 2.0; // Даём 2 секунды на утряску шаров после переворота

      if (gameMode === "jar") {
        flipVisual = 0.45; // Запускаем визуальный поворот на 180 градусов
        const centerX = BOX_X + BOX_W / 2;
        const centerY = BOX_Y + BOX_H / 2;
        balls.forEach(b => {
          // Зеркально переворачиваем координаты всех шаров внутри банки
          b.x = centerX - (b.x - centerX);
          b.y = centerY - (b.y - centerY);
          b.vx = -b.vx * 0.5;
          b.vy = 120; // Подталкиваем вниз после кувырка
          b.angle += Math.PI;
          b.bornAt = performance.now();
        });
        MG_UI.setHint("⏳ Банка перевёрнута вверх ногами!", "#00e676");
      } else {
        // В режиме «Орбита» — инверсия: отбрасываем шары к внешнему кольцу и схлопываем обратно
        shakeVisual = 0.4;
        balls.forEach(b => {
          const dx = b.x - CORE_X;
          const dy = b.y - CORE_Y;
          const dist = Math.hypot(dx, dy) || 1;
          const rx = dx / dist, ry = dy / dist;
          const targetR = ORBIT_LIMIT_R - b.r - 12;
          b.x = CORE_X + rx * Math.max(CORE_R + b.r + 10, targetR);
          b.y = CORE_Y + ry * Math.max(CORE_R + b.r + 10, targetR);
          b.vx = -rx * 220;
          b.vy = -ry * 220;
          b.bornAt = performance.now();
        });
        MG_UI.setHint("⏳ Орбитальная инверсия! Планеты меняются местами!", "#00e676");
      }
    };

    modeBtn.onclick = () => {
      if (closed) return;
      sound.playSfx("click");
      gameMode = (gameMode === "jar") ? "orbit" : "jar";
      modeBtn.innerHTML = (gameMode === "jar")
  ? "🪐 Режим: Орбита"
  : `<img src="tiles/jar.png" style="width:16px;height:16px;vertical-align:-3px;margin-right:4px;">Режим: Банка`;
      modeBtn.style.background = (gameMode === "jar") ? "#7b1fa2" : "#0288d1";
      restartGame();
    };

    const ctx = canvas.getContext("2d");
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    // Готовим круглые спрайты из кастомных PNG или из atlas_1.png
    const sprites = new Array(BALL_TYPES.length).fill(null);
	const orbitSprites = new Array(BALL_TYPES.length).fill(null);
    const clothSprites = new Array(BALL_TYPES.length).fill(null);
	const eatSprites = new Array(BALL_TYPES.length).fill(null);
	const buildSprite = (idx, sourceImg, sx, sy, sw, sh) => {
      const c = document.createElement("canvas");
      c.width = Math.round(sw);
      c.height = Math.round(sh);
      const cctx = c.getContext("2d");
      cctx.drawImage(sourceImg, sx, sy, sw, sh, 0, 0, c.width, c.height);
      sprites[idx] = c;
    };

    const bgImg = new Image();
    let bgLoaded = false;
    bgImg.src = "tiles/merge_bg.png";
    bgImg.onload = () => { bgLoaded = true; };
    const bgImg2 = new Image();
    let bg2Loaded = false;
    bgImg2.src = "tiles/merge_bg2.png";
    bgImg2.onload = () => { bg2Loaded = true; };
	const orbitBgImg = new Image();
    let orbitBgLoaded = false;
    orbitBgImg.src = "tiles/merge_orbit_bg.png";
    orbitBgImg.onload = () => { orbitBgLoaded = true; };
	const atlasImg = new Image();
    atlasImg.src = "tiles/merge_atlas.png";
    atlasImg.onload = () => {
      const cols = 3, rows = 3;
      const cw = atlasImg.width / cols, ch = atlasImg.height / rows;
      BALL_TYPES.forEach((b, idx) => {
        if (!sprites[idx]) {
          const col = idx % cols, row = Math.floor(idx / cols);
          buildSprite(idx, atlasImg, col * cw, row * ch, cw, ch);
        }
      });
    };
	const orbitAtlasImg = new Image();
    orbitAtlasImg.src = "tiles/merge_atlas_lune.png";
    orbitAtlasImg.onload = () => {
      const cols = 3, rows = 3;
      const cw = orbitAtlasImg.width / cols, ch = orbitAtlasImg.height / rows;
      BALL_TYPES.forEach((b, idx) => {
        const col = idx % cols, row = Math.floor(idx / cols);
        const c = document.createElement("canvas");
        c.width = Math.round(cw);
        c.height = Math.round(ch);
        c.getContext("2d").drawImage(orbitAtlasImg, col * cw, row * ch, cw, ch, 0, 0, c.width, c.height);
        orbitSprites[idx] = c;
      });
    };
	

    // ---> НАЧАЛО ВСТАВКИ
    const clothAtlasImg = new Image();
    clothAtlasImg.src = "tiles/merge_atlas_cloth.png";
    clothAtlasImg.onload = () => {
      const cols = 3, rows = 3;
      const cw = clothAtlasImg.width / cols, ch = clothAtlasImg.height / rows;
      BALL_TYPES.forEach((b, idx) => {
        const col = idx % cols, row = Math.floor(idx / cols);
        const c = document.createElement("canvas");
        c.width = Math.round(cw);
        c.height = Math.round(ch);
        c.getContext("2d").drawImage(clothAtlasImg, col * cw, row * ch, cw, ch, 0, 0, c.width, c.height);
        clothSprites[idx] = c;
      });
    };
    
	// Стили шаров
	const eatAtlasImg = new Image();
    eatAtlasImg.src = "tiles/merge_atlas_eat.png";
    eatAtlasImg.onload = () => {
      const cols = 3, rows = 3;
      const cw = eatAtlasImg.width / cols, ch = eatAtlasImg.height / rows;
      BALL_TYPES.forEach((b, idx) => {
        const col = idx % cols, row = Math.floor(idx / cols);
        const c = document.createElement("canvas");
        c.width = Math.round(cw);
        c.height = Math.round(ch);
        c.getContext("2d").drawImage(eatAtlasImg, col * cw, row * ch, cw, ch, 0, 0, c.width, c.height);
        eatSprites[idx] = c;
      });
    };

    BALL_TYPES.forEach((b, idx) => {
      const custom = new Image();
      custom.src = "tiles/" + b.img;
      custom.onload = () => buildSprite(idx, custom, 0, 0, custom.width, custom.height);
    });
    const updateStatus = () => {
      while (score >= nextHourglassScore) {
        hourglassCharges += 1;
        nextHourglassScore += 150;
        sound.playSfx("level_up");
        MG_UI.setHint("⏳ Открыты «Песочные часы»! Нажмите кнопку справа, чтобы перевернуть поле!", "#ffd54f");
      }
      if (typeof updateHourglassBtn === "function") updateHourglassBtn();
      const bonus = calcBonusSec();
      MG_UI.setStatus(`Слияний: ${score} | Награда: +${bonus} с`, "#ffd54f");
    };


    const clampAim = (clientX, clientY) => {
      const rect = canvas.getBoundingClientRect();
      const mx = (clientX - rect.left) * (CW / rect.width);
      const my = (clientY - rect.top) * (CH / rect.height);
      if (gameMode === "jar") {
        const r = BALL_TYPES[currentLevel].r;
        aimX = Math.max(BOX_X + r + 4, Math.min(BOX_X + BOX_W - r - 4, mx));
      } else {
        aimAngle = Math.atan2(my - CORE_Y, mx - CORE_X);
      }
    };

    const spawnBallShatter = (x, y, lvl, angle) => {
      if (shards.length > 30) return;
        const spr = (ballSkin === "eat" && eatSprites[lvl])
        ? eatSprites[lvl]
        : ((ballSkin === "cloth" && clothSprites[lvl])
          ? clothSprites[lvl]
          : ((gameMode === "orbit" && orbitSprites[lvl]) ? orbitSprites[lvl] : sprites[lvl]));
      const info = BALL_TYPES[lvl];
      const r = info.r;
      const cols = 4, rows = 4;
      const sw = (r * 2) / cols, sh = (r * 2) / rows;

      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          const lx = -r + (col + 0.5) * sw;
          const ly = -r + (row + 0.5) * sh;
          if (lx * lx + ly * ly > r * r * 1.05) continue;

          const cos = Math.cos(angle), sin = Math.sin(angle);
          const wx = x + lx * cos - ly * sin;
          const wy = y + lx * sin + ly * cos;

          shards.push({
            x: wx,
            y: wy,
            w: sw,
            h: sh,
            sx: spr ? col * (spr.width / cols) : 0,
            sy: spr ? row * (spr.height / rows) : 0,
            sWidth: spr ? spr.width / cols : 0,
            sHeight: spr ? spr.height / rows : 0,
            img: spr,
            color: info.color,
            vx: lx * 4.5 + (Math.random() - 0.5) * 90,
            vy: ly * 4.5 - 90 - Math.random() * 90,
            angle,
            vAngle: (Math.random() - 0.5) * 10,
            life: 1.0,
            decay: 0.75 + Math.random() * 0.25
          });
        }
      }
    };

    const dropBall = () => {
      if (closed || gameOver || !canDrop) return;
      const r = BALL_TYPES[currentLevel].r;

      if (gameMode === "jar") {
        const safeX = Math.max(BOX_X + r + 4, Math.min(BOX_X + BOX_W - r - 4, aimX));
        balls.push({
          x: safeX,
          y: BOX_Y - 12,
          vx: (Math.random() - 0.5) * 8,
          vy: 60,
          angle: 0,
          vAngle: (Math.random() - 0.5) * 1.5,
          level: currentLevel,
          r,
          bornAt: performance.now()
        });
      } else {
        // Выстрел с орбиты к центру ядра
        const sx = CORE_X + Math.cos(aimAngle) * AIM_RING_R;
        const sy = CORE_Y + Math.sin(aimAngle) * AIM_RING_R;
        const launchSpeed = 340;
        balls.push({
          x: sx,
          y: sy,
          vx: -Math.cos(aimAngle) * launchSpeed,
          vy: -Math.sin(aimAngle) * launchSpeed,
          angle: 0,
          vAngle: (Math.random() - 0.5) * 2,
          level: currentLevel,
          r,
          bornAt: performance.now()
        });
      }

      sound.playSfx("click_fruit");
      canDrop = false;
      dropCooldown = 0.42;
      currentLevel = nextLevel;
      nextLevel = Math.floor(Math.random() * 4);
    };

    canvas.addEventListener("pointermove", (e) => clampAim(e.clientX, e.clientY));
    canvas.addEventListener("pointerdown", (e) => {
      clampAim(e.clientX, e.clientY);
      dropBall();
    });


    
    const stepPhysics = (dt, now) => {
      const subSteps = 2;
      const subDt = dt / subSteps;
      const gravity = 820;

      for (let step = 0; step < subSteps; step++) {
        for (let i = 0; i < balls.length; i++) {
          const b = balls[i];
          if (!Number.isFinite(b.x) || !Number.isFinite(b.y) || !Number.isFinite(b.vx) || !Number.isFinite(b.vy)) {
            b.x = BOX_X + BOX_W / 2;
            b.y = BOX_Y + 40;
            b.vx = 0;
            b.vy = 0;
          }
          b.vx = Math.max(-900, Math.min(900, b.vx));
          b.vy = Math.max(-900, Math.min(900, b.vy));

          if (gameMode === "jar") {
            b.vy += gravity * subDt;
            b.x += b.vx * subDt;
            b.y += b.vy * subDt;
          } else {
            const dx = CORE_X - b.x;
            const dy = CORE_Y - b.y;
            const dist = Math.hypot(dx, dy) || 1;
            const rx = -dx / dist;
            const ry = -dy / dist;
            const tx = -ry;
            const ty = rx;

                        if (b.level === 0) {
              // 1-й уровень: не магнитится к центру, держится на внешней орбите и летает быстрее всех
              const outerOrbitR = ORBIT_LIMIT_R - b.r - 28;
              const radialDiff = outerOrbitR - dist;
              b.vx += rx * radialDiff * 5.0 * subDt;
              b.vy += ry * radialDiff * 5.0 * subDt;
            } else {
              // 2-й уровень магнитится слабее и держится на средней дистанции, старшие — ближе к ядру
              const pull = b.level === 1 ? 190 : (280 + b.level * 95);
              b.vx -= rx * pull * subDt;
              b.vy -= ry * pull * subDt;

              const minOrbitDist = b.level === 1
                ? (CORE_R + b.r + 78)
                : (CORE_R + b.r + Math.max(0, (5 - b.level) * 14));

              if (dist < minOrbitDist) {
                b.x = CORE_X + rx * minOrbitDist;
                b.y = CORE_Y + ry * minOrbitDist;
                const vn = b.vx * rx + b.vy * ry;
                if (vn < 0) {
                  b.vx -= 1.15 * vn * rx;
                  b.vy -= 1.15 * vn * ry;
                }
              }
            }

            // Скорость по орбите: 1-й уровень быстрый (145), остальные плавно замедляются
            const targetOrbitSpeed = b.level === 0 ? 145 : Math.max(8, 95 - b.level * 10);
            const curTangent = b.vx * tx + b.vy * ty;
            const diffTangent = targetOrbitSpeed - curTangent;
            b.vx += tx * diffTangent * 2.5 * subDt;
            b.vy += ty * diffTangent * 2.5 * subDt;

            // Гасим лишние радиальные колебания
            const curRadial = b.vx * rx + b.vy * ry;
            b.vx -= rx * curRadial * (b.level === 0 ? 1.8 : 0.6) * subDt;
            b.vy -= ry * curRadial * (b.level === 0 ? 1.8 : 0.6) * subDt;

            b.x += b.vx * subDt;
            b.y += b.vy * subDt;

            if (allowSpin) {
              const targetSpin = Math.max(0.15, 2.2 - b.level * 0.26);
              b.vAngle += (targetSpin - b.vAngle) * 3.0 * subDt;
            } else {
              b.vAngle = 0;
            }
          } // <-- закрывает else
          // <--- КОНЕЦ ВСТАВКИ
           

          if (allowSpin) {
            const maxSpin = gameMode === "orbit" ? Math.max(0.2, 2.4 - b.level * 0.27) : 6;
            if (gameMode === "jar") b.vAngle *= 0.96;
            b.vAngle = Math.max(-maxSpin, Math.min(maxSpin, b.vAngle));
            b.angle += b.vAngle * subDt;
          } else {
            b.vAngle = 0;
            b.angle = 0;
          }

          if (gameMode === "jar") {
            if (b.x - b.r < BOX_X) {
              if (Math.abs(b.vx) > 90) { b.squash = Math.min(0.24, Math.abs(b.vx) / 1400); b.squashAng = 0; }
              b.x = BOX_X + b.r; b.vx = -b.vx * 0.35; b.vAngle = -b.vy / b.r;
            }
            if (b.x + b.r > BOX_X + BOX_W) {
              if (Math.abs(b.vx) > 90) { b.squash = Math.min(0.24, Math.abs(b.vx) / 1400); b.squashAng = 0; }
              b.x = BOX_X + BOX_W - b.r; b.vx = -b.vx * 0.35; b.vAngle = b.vy / b.r;
            }
            if (b.y + b.r > BOX_Y + BOX_H) {
              if (b.vy > 110) { b.squash = Math.min(0.28, b.vy / 1300); b.squashAng = Math.PI / 2; }
              b.y = BOX_Y + BOX_H - b.r;
              b.vy = -b.vy * 0.25;
              b.vx *= 0.88;
              b.vAngle = b.vx / b.r;
            }
          }
        }

        // Самые большие планеты (уровни 7, 8, 9) слегка притягивают к себе окружающие шары в Орбите
        if (gameMode === "orbit") {
          for (let i = 0; i < balls.length; i++) {
            const giant = balls[i];
            if (giant.level < 6) continue;
            const attractRadius = giant.r + 125;
            const strength = (giant.level - 5) * 95;

            for (let j = 0; j < balls.length; j++) {
              if (i === j) continue;
              const other = balls[j];
              if (other.level >= giant.level) continue;
              const gdx = giant.x - other.x;
              const gdy = giant.y - other.y;
              const gdist = Math.hypot(gdx, gdy) || 1;
              if (gdist < attractRadius) {
                const factor = (1 - gdist / attractRadius) * strength * subDt;
                other.vx += (gdx / gdist) * factor;
                other.vy += (gdy / gdist) * factor;
              }
            }
          }
        }

        // Столкновения и слияния одинаковых шаров
        let safetyCounter = 0;
        for (let i = 0; i < balls.length; i++) {
          if (++safetyCounter > 600) break;
          for (let j = i + 1; j < balls.length; j++) {
            if (++safetyCounter > 600) break;
            const a = balls[i], b = balls[j];
            if (!a || !b) continue;
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const minDist = a.r + b.r;
            const distSq = dx * dx + dy * dy;

            if (distSq < minDist * minDist) {
              if (a.level === b.level && a.level === BALL_TYPES.length - 1) {
                const nx = (a.x + b.x) / 2;
                const ny = (a.y + b.y) / 2;
                if (typeof spawnBallShatter === "function") {
                  spawnBallShatter(a.x, a.y, a.level, a.angle);
                  spawnBallShatter(b.x, b.y, b.level, b.angle);
                }
                balls.splice(j, 1);
                balls.splice(i, 1);

                balls.forEach(other => {
                  const odx = other.x - nx, ody = other.y - ny;
                  const odist = Math.hypot(odx, ody) || 1;
                  if (odist < 180) {
                    const push = (180 - odist) * 1.4;
                    other.vx += (odx / odist) * push;
                    other.vy += (ody / odist) * push - 60;
                  }
                });

                score += 5;
                sound.playSfx("level_up");
                updateStatus();
                i--;
                break;
              }

              if (a.level === b.level && a.level < BALL_TYPES.length - 1) {
                const newLvl = a.level + 1;
                const nx = (a.x + b.x) / 2;
                const ny = (a.y + b.y) / 2;
                const newR = BALL_TYPES[newLvl].r;
                balls.splice(j, 1);
                balls.splice(i, 1);
                balls.push({
                  x: nx,
                  y: ny,
                  vx: 0,
                  vy: gameMode === "jar" ? -60 : 0,
                  angle: 0,
                  vAngle: 0,
                  level: newLvl,
                  r: newR,
                  bornAt: now,
                  popTimer: 0.28
                });
                if (mergeWaves.length < 10) {
                  mergeWaves.push({
                    x: nx,
                    y: ny,
                    r: newR * 0.5,
                    maxR: newR * 1.9,
                    color: BALL_TYPES[newLvl].color,
                    life: 1.0
                  });
                }
                score += 1;
                sound.playSfx("match_1");
                updateStatus();
                i--;
                break;
              }

              const dist = Math.sqrt(distSq) || 0.01;
              const overlap = (minDist - dist) * 0.5;
              const nx = dx / dist, ny = dy / dist;
              a.x -= nx * overlap;
              a.y -= ny * overlap;
              b.x += nx * overlap;
              b.y += ny * overlap;

              const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
              const velAlongNormal = rvx * nx + rvy * ny;
              if (velAlongNormal < 0) {
                if (velAlongNormal < -110) {
                  const hitAng = Math.atan2(ny, nx);
                  const power = Math.min(0.12, Math.abs(velAlongNormal) / 2500);
                  a.squash = Math.max(a.squash || 0, power);
                  a.squashAng = hitAng;
                  b.squash = Math.max(b.squash || 0, power);
                  b.squashAng = hitAng;
                }
                const imp = -1.18 * velAlongNormal * 0.5;
                a.vx -= imp * nx;
                a.vy -= imp * ny;
                b.vx += imp * nx;
                b.vy += imp * ny;
                const tangentVel = -rvx * ny + rvy * nx;
                if (Math.abs(tangentVel) > 15) {
                  const heavyA = 1 + a.level * 0.8;
                  const heavyB = 1 + b.level * 0.8;
                  a.vAngle += (tangentVel * 0.12) / (a.r * heavyA);
                  b.vAngle -= (tangentVel * 0.12) / (b.r * heavyB);
                }
              }
            }
          }
        }
      }
    };

    const drawBall = (x, y, lvl, angle = 0, scale = 1, squash = 0, squashAng = 0) => {
            const spr = (ballSkin === "eat" && eatSprites[lvl])
        ? eatSprites[lvl]
        : ((ballSkin === "cloth" && clothSprites[lvl])
          ? clothSprites[lvl]
          : ((gameMode === "orbit" && orbitSprites[lvl]) ? orbitSprites[lvl] : sprites[lvl]));
      const info = BALL_TYPES[lvl];
      ctx.save();
      ctx.translate(x, y);
      if (scale !== 1) ctx.scale(scale, scale);
	  if (squash > 0.005) {
        ctx.rotate(squashAng);
        ctx.scale(1 - squash, 1 + squash * 0.9);
        ctx.rotate(-squashAng);
      }
      if (angle !== 0) ctx.rotate(angle);

      if (spr) {
        ctx.drawImage(spr, -info.r, -info.r, info.r * 2, info.r * 2);
      } else {
        ctx.fillStyle = info.color;
        ctx.beginPath();
        ctx.arc(0, 0, info.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.font = `${Math.round(info.r * 1.1)}px 'Segoe UI Emoji', Arial`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(info.emoji, 0, 1);
      }
      ctx.restore();
    };


    const drawScene = () => {
	  ctx.save();
      if (shakeVisual > 0) {
        ctx.translate((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 10);
      }
      if (flipVisual > 0 && gameMode === "jar") {
        const cx = BOX_X + BOX_W / 2;
        const cy = BOX_Y + BOX_H / 2;
        const p = flipVisual / 0.45; // от 1 до 0
        ctx.translate(cx, cy);
        ctx.rotate(p * Math.PI);
        ctx.translate(-cx, -cy);
      }

	  if (gameMode === "orbit") {
        if (orbitBgLoaded) {
          ctx.drawImage(orbitBgImg, 0, 0, CW, CH);
        } else {
          ctx.fillStyle = "#0d1224";
          ctx.fillRect(0, 0, CW, CH);
        }
            } else if (jarBgStyle === 2 && bg2Loaded) {
        ctx.drawImage(bgImg2, 0, 0, CW, CH);
      } else if (bgLoaded) {
        ctx.drawImage(bgImg, 0, 0, CW, CH);
      } else {
        ctx.fillStyle = "#162029";
        ctx.fillRect(0, 0, CW, CH);
      }
      
      if (gameMode === "jar") {
        // Красная линия переполнения в банке
        ctx.strokeStyle = dangerTimer > 0 ? "#ff5252" : "rgba(255, 82, 82, 0.45)";
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.moveTo(BOX_X, DANGER_Y);
        ctx.lineTo(BOX_X + BOX_W, DANGER_Y);
        ctx.stroke();
        ctx.setLineDash([]);

        if (!gameOver && canDrop) {
          const curR = BALL_TYPES[currentLevel].r;
          const dropX = Math.max(BOX_X + curR + 4, Math.min(BOX_X + BOX_W - curR - 4, aimX));
          ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(dropX, BOX_Y - 12);
          ctx.lineTo(dropX, BOX_Y + BOX_H);
          ctx.stroke();
          drawBall(dropX, BOX_Y - 14, currentLevel);
        }
      } else {
        // Красный круг границы орбиты
        ctx.strokeStyle = dangerTimer > 0 ? "#ff5252" : "rgba(255, 82, 82, 0.45)";
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(CORE_X, CORE_Y, ORBIT_LIMIT_R, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Гравитационное ядро в центре
        ctx.fillStyle = "#ffd54f";
        ctx.beginPath();
        ctx.arc(CORE_X, CORE_Y, CORE_R, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ff8f00";
        ctx.lineWidth = 3;
        ctx.stroke();

        // Прицельный фрукт на внешней орбите и луч к центру
        if (!gameOver && canDrop) {
          const sx = CORE_X + Math.cos(aimAngle) * AIM_RING_R;
          const sy = CORE_Y + Math.sin(aimAngle) * AIM_RING_R;
          ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(CORE_X, CORE_Y);
          ctx.stroke();
          drawBall(sx, sy, currentLevel);
        }
      }

      // Все шары в стакане (с эффектом пружинистого «расхлопывания» при рождении)
      balls.forEach(b => {
        let sc = 1;
        if (b.popTimer && b.popTimer > 0) {
          const p = 1 - (b.popTimer / 0.28); // от 0 до 1
          // Сначала сжат (0.65), на пике раздувается (1.18), затем плавно встаёт в 1.0
          sc = p < 0.45
            ? (0.65 + (p / 0.45) * 0.53)
            : (1.18 - ((p - 0.45) / 0.55) * 0.18);
        }
        drawBall(b.x, b.y, b.level, b.angle, sc, b.squash || 0, b.squashAng || 0);
      });

      // Световые кольца-волны при слиянии
      mergeWaves.forEach(w => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, w.life * 0.65);
        ctx.strokeStyle = w.color;
        ctx.lineWidth = 3 * w.life;
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });
      // Разлетающиеся осколки взорвавшихся гигантов
      shards.forEach(s => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, s.life);
        ctx.translate(s.x, s.y);
        ctx.rotate(s.angle);
        if (s.img) {
          ctx.drawImage(s.img, s.sx, s.sy, s.sWidth, s.sHeight, -s.w / 2, -s.h / 2, s.w, s.h);
        } else {
          ctx.fillStyle = s.color;
          ctx.fillRect(-s.w / 2, -s.h / 2, s.w, s.h);
        }
        ctx.restore();
      });

      // Панель справа: следующий шар и шкала награды
      const panelX = BOX_X + BOX_W + 36;
      ctx.fillStyle = "#90a4ae";
      ctx.font = "bold 16px Arial";
      ctx.textAlign = "left";
      ctx.fillText("Следующий:", panelX, BOX_Y + 35);
      drawBall(panelX + 48, BOX_Y + 95, nextLevel);

      ctx.fillStyle = "#ffd54f";
      ctx.fillText(`Очки: ${score}`, panelX, BOX_Y + 185);
      ctx.fillStyle = "#00e676";
      ctx.fillText(`Бонус: +${calcBonusSec()} с`, panelX, BOX_Y + 215);
      ctx.fillStyle = "#78909c";
      ctx.font = "13px Arial";
      ctx.fillText("10 очков = +2 сек", panelX, BOX_Y + 240);
	  ctx.restore();
    };

    const loop = (now) => {
      if (closed) return;
      const dt = Math.min(0.04, (now - lastTs) / 1000);
      lastTs = now;

      if (!gameOver) {
		if (shakeVisual > 0) shakeVisual = Math.max(0, shakeVisual - dt);
		if (flipVisual > 0) flipVisual = Math.max(0, flipVisual - dt);
        if (flipSafeTimer > 0) flipSafeTimer = Math.max(0, flipSafeTimer - dt);
        if (!canDrop) {
          dropCooldown -= dt;
          if (dropCooldown <= 0) canDrop = true;
        }
        stepPhysics(dt, now);

        // Проверка переполнения стакана (если шар лежит выше красной линии дольше 1.5 сек)
        const overflowing = balls.some(b => {
          if (flipSafeTimer > 0) return false;
          if (now - b.bornAt <= 1100) return false;
          if (gameMode === "jar") return (b.y - b.r < DANGER_Y);
          return (Math.hypot(b.x - CORE_X, b.y - CORE_Y) - b.r > ORBIT_LIMIT_R);
        });

        if (overflowing) {
          dangerTimer += dt;
          if (dangerTimer >= 1.5) {
            gameOver = true;
            const bonus = calcBonusSec();
            sound.playSfx(bonus > 0 ? "level_win" : "timeout");
            MG_UI.setHint(`Стакан заполнен! Итог: ${score} слияний -> награда +${bonus} сек!`, bonus > 0 ? "#00e676" : "#ff5252");
            showEndDialog(bonus);
          }
        } else {
          dangerTimer = 0;
        }
      }
      balls.forEach(b => {
        if (b.popTimer && b.popTimer > 0) b.popTimer = Math.max(0, b.popTimer - dt);
		if (b.squash && b.squash > 0) {
          b.squash *= Math.pow(0.015, dt);
          if (b.squash < 0.004) b.squash = 0;
        }
      });

      for (let i = mergeWaves.length - 1; i >= 0; i--) {
        const w = mergeWaves[i];
        w.r += (w.maxR - w.r) * 10 * dt;
        w.life -= 3.2 * dt;
        if (w.life <= 0) mergeWaves.splice(i, 1);
      }

      for (let i = shards.length - 1; i >= 0; i--) {
        const s = shards[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 680 * dt;
        s.angle += s.vAngle * dt;
        s.life -= s.decay * dt;
        if (s.life <= 0 || s.y > CH + 40) shards.splice(i, 1);
      }


	  drawScene();
      rafId = requestAnimationFrame(loop);
    };

    lastTs = performance.now();
    rafId = requestAnimationFrame(loop);
  }
});
