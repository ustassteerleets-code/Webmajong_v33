window.WEB_MINIGAMES.push({
  title: "Весёлая ферма",
  triggerAfterLevel: 12,
  launch(sound, onDone) {
    const CW = 880, CH = 520;
    const FIELD = { x: 120, y: 112, w: 640, h: 325 };

    // Справочник всех товаров (сырьё, переработка и медведи)
    const ITEMS = {
      egg:    { name: "Яйцо",       price: 10,   size: 1, img: "farm_egg.png",    emoji: "🥚" },
      powder: { name: "Порошок",    price: 20,   size: 1, img: "farm_powder.png", emoji: "🥡" },
      cake:   { name: "Кекс",       price: 80,   size: 2, img: "farm_cake.png",   emoji: "🧁" },
      wool:   { name: "Шерсть",     price: 100,  size: 2, img: "farm_wool.png",   emoji: "🧶" },
      yarn:   { name: "Пряжа",      price: 200,  size: 2, img: "farm_yarn.png",   emoji: "🧵" },
      fabric: { name: "Ткань",      price: 800,  size: 3, img: "farm_fabric.png", emoji: "🧣" },
      milk:   { name: "Молоко",     price: 1000, size: 3, img: "farm_milk.png",   emoji: "🥛" },
      butter: { name: "Масло",      price: 2000, size: 3, img: "farm_butter.png", emoji: "🧈" },
      cheese: { name: "Сыр",        price: 8000, size: 4, img: "farm_cheese.png", emoji: "🧀" },
      bear:   { name: "Медведь",    price: 100,  size: 4, img: "farm_bear_cage.png", emoji: "🐻" }
    };

    // Животные
    const ANIMAL_CFG = {
      duck:  { name: "Утка",   cost: 100,   drop: "egg",  interval: 7.5, speed: 46, r: 18, img: "farm_duck.png",  emoji: "🦆" },
      sheep: { name: "Овца",   cost: 1000,  drop: "wool", interval: 9.5, speed: 38, r: 22, img: "farm_sheep.png", emoji: "🐑" },
      cow:   { name: "Корова", cost: 10000, drop: "milk", interval: 12,  speed: 32, r: 26, img: "farm_cow.png",   emoji: "🐄" }
    };

    // 6 цехов переработки (по 2 на каждую ветку)
    const FACTORIES_CFG = [
      { id: "dryer",  name: "Сушильня",   buildCost: 150,   inItem: "egg",    outItem: "powder", time: 4.5, x: 52,  y: 155, dropX: 145, dropY: 165, img: "farm_dryer.png",  emoji: "🏭" },
      { id: "bakery", name: "Пекарня",    buildCost: 350,   inItem: "powder", outItem: "cake",   time: 5.5, x: 52,  y: 265, dropX: 145, dropY: 265, img: "farm_bakery.png", emoji: "🏪" },
      { id: "spin",   name: "Прядильня",  buildCost: 1200,  inItem: "wool",   outItem: "yarn",   time: 5.0, x: 52,  y: 375, dropX: 145, dropY: 375, img: "farm_spin.png",   emoji: "🧶" },
      { id: "loom",   name: "Ткацкая",    buildCost: 2500,  inItem: "yarn",   outItem: "fabric", time: 6.0, x: 828, y: 155, dropX: 735, dropY: 165, img: "farm_loom.png",   emoji: "🏛️" },
      { id: "churn",  name: "Маслобойня", buildCost: 9000,  inItem: "milk",   outItem: "butter", time: 5.5, x: 828, y: 265, dropX: 735, dropY: 265, img: "farm_churn.png",  emoji: "🧈" },
      { id: "cheese", name: "Сыроварня",  buildCost: 18000, inItem: "butter", outItem: "cheese", time: 6.5, x: 828, y: 375, dropX: 735, dropY: 375, img: "farm_cheese_f.png", emoji: "🧀" }
    ];

    // Уровни фермы (игрок может проходить их по очереди, зарабатывая бонусы)
    const FARM_LEVELS = [
      { title: "Уровень 1: Птичий двор", startMoney: 260, startDucks: 2, bearInterval: 22, bonusSec: 12,
        goals: { egg: 6, powder: 2, money: 300 } },
      { title: "Уровень 2: Сладкая выпечка", startMoney: 450, startDucks: 2, bearInterval: 18, bonusSec: 16,
        goals: { cake: 3, money: 800 } },
      { title: "Уровень 3: Шерстяное дело", startMoney: 1300, startDucks: 1, bearInterval: 16, bonusSec: 22,
        goals: { yarn: 3, fabric: 1, money: 2500 } },
      { title: "Уровень 4: Молочный магнат", startMoney: 11000, startDucks: 0, bearInterval: 15, bonusSec: 30,
        goals: { butter: 2, cheese: 1, money: 18000 } }
    ];

    let lvlIdx = 0;
    let totalEarnedBonusSec = 0;
    let money = 260;
    let water = 5, maxWater = 5;
    const WELL = { x: 480, y: 54, r: 38, animTimer: 0 };

    // Склад и грузовик
    let warehouseCap = 12;
    let warehouseLvl = 1;
    let storage = []; // массив ключей товаров, например ["egg", "egg", "cake"]
    const WAREHOUSE_POS = { x: 85, y: 474, w: 130, h: 42 };

    let truckCap = 8;
    let truckLvl = 1;
    let truckState = "idle"; // "idle" | "away"
    let truckTimer = 0;
	let truckTotalTime = 1;
    let truckCargoValue = 0;
    const TRUCK_POS = { x: 255, y: 472, w: 110, h: 42 };

    // Сущности на поле
    let grasses = [];
    let animals = [];
    let drops = [];
    let bears = [];
    let pets = []; // { type: "cat" | "dog", x, y, vx, vy }
    let factories = [];
    let producedTotal = {};
    let bearSpawnTimer = 18;
    let levelWon = false;
    let closed = false, rafId = null, lastTs = 0;

    // Загрузка кастомных картинок (если есть в папке tiles/)
    const imgs = {};
    const loadImg = (fn) => {
      if (!fn || imgs[fn] !== undefined) return;
      imgs[fn] = null;
      const im = new Image();
      im.src = "tiles/" + fn;
      im.onload = () => { imgs[fn] = im; };
    };
    ["farm_bg.png", "farm_well_atlas.png", "farm_grass.png", "farm_warehouse.png", "farm_truck.png", "farm_bear.png", "farm_cat.png", "farm_dog.png"]
      .forEach(loadImg);
    Object.values(ITEMS).forEach(it => loadImg(it.img));
    Object.values(ANIMAL_CFG).forEach(a => loadImg(a.img));
    FACTORIES_CFG.forEach(f => loadImg(f.img));
    const usedSpace = () => storage.reduce((sum, k) => sum + (ITEMS[k] ? ITEMS[k].size : 1), 0);

    const addToStorage = (key) => {
      const sz = ITEMS[key].size;
      if (usedSpace() + sz > warehouseCap) {
        MG_UI.setHint("Склад переполнен! Отправьте грузовик в город или улучшите склад.", "#ff5252");
        return false;
      }
      storage.push(key);
      producedTotal[key] = (producedTotal[key] || 0) + 1;
      sound.playSfx("match_1");
      checkGoals();
      return true;
    };

    const spawnAnimal = (type) => {
      const cfg = ANIMAL_CFG[type];
      animals.push({
        type,
        x: FIELD.x + 60 + Math.random() * (FIELD.w - 120),
        y: FIELD.y + 50 + Math.random() * (FIELD.h - 100),
        vx: (Math.random() - 0.5) * cfg.speed,
        vy: (Math.random() - 0.5) * cfg.speed,
        hunger: 0.45,
        dropTimer: cfg.interval * (0.6 + Math.random() * 0.4),
        dir: 1
      });
    };

    const initLevel = (idx) => {
      lvlIdx = idx % FARM_LEVELS.length;
      const lvl = FARM_LEVELS[lvlIdx];
      money = lvl.startMoney;
      water = maxWater;
      storage = [];
      grasses = [];
      animals = [];
      drops = [];
      bears = [];
      pets = [];
      producedTotal = {};
      truckState = "idle";
      truckTimer = 0;
      truckCargoValue = 0;
      bearSpawnTimer = lvl.bearInterval;
      levelWon = false;

      factories = FACTORIES_CFG.map(f => ({
        ...f,
        built: false,
        level: 1,
        working: false,
        progress: 0,
        batchCount: 0
      }));

      for (let i = 0; i < lvl.startDucks; i++) spawnAnimal("duck");
      MG_UI.setHint(`${lvl.title}: поливайте траву, собирайте товары и отправляйте грузовик!`, "#80deea");
    };

    const finishGame = () => {
      if (closed) return;
      closed = true;
      cancelAnimationFrame(rafId);
      MG_UI.close(true);
      onDone(totalEarnedBonusSec > 0, totalEarnedBonusSec);
    };

    const stage = MG_UI.open("Весёлая ферма — Развивайте хозяйство!", () => finishGame());
    MG_UI.onCleanup(() => { closed = true; cancelAnimationFrame(rafId); });

    const canvas = document.createElement("canvas");
    canvas.width = CW;
    canvas.height = CH;
    canvas.style.cssText = "background:#2e4a22;border:2px solid #4e342e;border-radius:6px;cursor:pointer;touch-action:none;";
    stage.appendChild(canvas);
    const ctx = canvas.getContext("2d");

    const checkGoals = () => {
      if (levelWon) return;
      const lvl = FARM_LEVELS[lvlIdx];
      const g = lvl.goals;
      for (const [key, req] of Object.entries(g)) {
        if (key === "money") {
          if (money < req) return;
        } else {
          if ((producedTotal[key] || 0) < req) return;
        }
      }
      levelWon = true;
      totalEarnedBonusSec += lvl.bonusSec;
      sound.playSfx("level_up");
      showLevelWinModal(lvl);
    };

    const spawnBear = () => {
      bears.push({
        x: FIELD.x + 50 + Math.random() * (FIELD.w - 100),
        y: FIELD.y - 20,
        targetY: FIELD.y + 40 + Math.random() * (FIELD.h - 90),
        vx: (Math.random() - 0.5) * 44,
        vy: 30,
        falling: true,
        clicks: 0,
        maxClicks: 4,
        caged: false,
        cageTimer: 7.0
      });
      sound.playSfx("error");
      MG_UI.setHint("🐻 Медведь на поле! Кликайте по нему 4 раза, чтобы посадить в клетку!", "#ff8a80");
    };

    const updateSimulation = (dt) => {
      if (levelWon || activeDialog) return;
	  if (WELL.animTimer > 0) WELL.animTimer = Math.max(0, WELL.animTimer - dt);


      // Грузовик в пути
      if (truckState === "away") {
        truckTimer -= dt;
        if (truckTimer <= 0) {
          truckState = "idle";
          money += truckCargoValue;
          sound.playSfx("level_up");
          MG_UI.setHint(`🚚 Грузовик вернулся! Выручка: +$${truckCargoValue}`, "#00e676");
          truckCargoValue = 0;
          checkGoals();
        }
      }

      // Появление медведей
      bearSpawnTimer -= dt;
      if (bearSpawnTimer <= 0) {
        bearSpawnTimer = FARM_LEVELS[lvlIdx].bearInterval;
        if (bears.length < 2) spawnBear();
      }

      // Выпавшие предметы (исчезают через 18 секунд, если не подобрать)
      for (let i = drops.length - 1; i >= 0; i--) {
        drops[i].life -= dt;
        if (drops[i].life <= 0) drops.splice(i, 1);
      }

      // Цеха переработки
      factories.forEach(f => {
        if (f.built && f.working) {
          f.progress += dt;
          if (f.progress >= f.time) {
            f.working = false;
            f.progress = 0;
            for (let k = 0; k < f.batchCount; k++) {
              drops.push({
                type: f.outItem,
                x: f.dropX + (Math.random() - 0.5) * 26,
                y: f.dropY + (Math.random() - 0.5) * 26,
                life: 20
              });
            }
            sound.playSfx("click");
          }
        }
      });

      // Животные: поиск травы, питание и производство сырья
      animals.forEach(a => {
        const cfg = ANIMAL_CFG[a.type];
        a.hunger += dt * 0.08;
        a.dropTimer -= dt;

        // Ищем ближайшую траву, если голоден
        let targetGrass = null;
        if (a.hunger > 0.35 && grasses.length > 0) {
          let bestD = 9999;
          grasses.forEach(g => {
            if (g.amount > 0) {
              const d = Math.hypot(g.x - a.x, g.y - a.y);
              if (d < bestD) { bestD = d; targetGrass = g; }
            }
          });
        }

        if (targetGrass) {
          const dx = targetGrass.x - a.x, dy = targetGrass.y - a.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist < 14) {
            targetGrass.amount -= 1;
            a.hunger = Math.max(0, a.hunger - 0.55);
            if (targetGrass.amount <= 0) {
              grasses = grasses.filter(g => g.amount > 0);
            }
          } else {
            a.vx = (dx / dist) * cfg.speed;
            a.vy = (dy / dist) * cfg.speed;
          }
        } else if (Math.random() < dt * 0.8) {
          const ang = Math.random() * Math.PI * 2;
          a.vx = Math.cos(ang) * cfg.speed * 0.7;
          a.vy = Math.sin(ang) * cfg.speed * 0.7;
        }

        a.x += a.vx * dt;
        a.y += a.vy * dt;
        if (a.vx !== 0) a.dir = a.vx > 0 ? 1 : -1;

        if (a.x < FIELD.x + 25) { a.x = FIELD.x + 25; a.vx = Math.abs(a.vx); }
        if (a.x > FIELD.x + FIELD.w - 25) { a.x = FIELD.x + FIELD.w - 25; a.vx = -Math.abs(a.vx); }
        if (a.y < FIELD.y + 25) { a.y = FIELD.y + 25; a.vy = Math.abs(a.vy); }
        if (a.y > FIELD.y + FIELD.h - 25) { a.y = FIELD.y + FIELD.h - 25; a.vy = -Math.abs(a.vy); }

        // Сброс сырья (если животное не голодает)
        if (a.dropTimer <= 0 && a.hunger < 0.85) {
          a.dropTimer = cfg.interval;
          drops.push({ type: cfg.drop, x: a.x, y: a.y + 12, life: 18 });
        }
      });

      // Медведи: падение, выталкивание зверей/товаров, побег из клетки
      for (let i = bears.length - 1; i >= 0; i--) {
        const b = bears[i];
        if (b.falling) {
          b.y += 220 * dt;
          if (b.y >= b.targetY) { b.y = b.targetY; b.falling = false; }
          continue;
        }
        if (b.caged) {
          b.cageTimer -= dt;
          if (b.cageTimer <= 0) {
            bears.splice(i, 1); // Медведь сломал клетку и убежал
            MG_UI.setHint("🐻 Медведь вырвался из клетки и убежал!", "#ff8a80");
          }
          continue;
        }

        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.x < FIELD.x + 25) { b.x = FIELD.x + 25; b.vx = Math.abs(b.vx); }
        if (b.x > FIELD.x + FIELD.w - 25) { b.x = FIELD.x + FIELD.w - 25; b.vx = -Math.abs(b.vx); }
        if (b.y < FIELD.y + 25) { b.y = FIELD.y + 25; b.vy = Math.abs(b.vy); }
        if (b.y > FIELD.y + FIELD.h - 25) { b.y = FIELD.y + FIELD.h - 25; b.vy = -Math.abs(b.vy); }

        // Выталкивает животных и товары при касании
        animals = animals.filter(a => Math.hypot(a.x - b.x, a.y - b.y) > 32);
        drops = drops.filter(d => Math.hypot(d.x - b.x, d.y - b.y) > 28);
      }

      // Питомцы: кот (собирает товары) и собака (сдерживает медведей)
      pets.forEach(p => {
        if (p.type === "cat" && drops.length > 0 && usedSpace() < warehouseCap) {
          const target = drops[0];
          const dx = target.x - p.x, dy = target.y - p.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist < 14) {
            if (addToStorage(target.type)) drops.shift();
          } else {
            p.x += (dx / dist) * 75 * dt;
            p.y += (dy / dist) * 75 * dt;
          }
        } else if (p.type === "dog") {
          const activeBear = bears.find(b => !b.caged && !b.falling);
          if (activeBear) {
            const dx = activeBear.x - p.x, dy = activeBear.y - p.y;
            const dist = Math.hypot(dx, dy) || 1;
            if (dist < 26) {
              // Собака лает и удерживает медведя на месте
              activeBear.vx = (activeBear.x - p.x) * 0.5;
              activeBear.vy = (activeBear.y - p.y) * 0.5;
            } else {
              p.x += (dx / dist) * 95 * dt;
              p.y += (dy / dist) * 95 * dt;
            }
          }
        }
      });
    };

    // Всплывающие окна (Грузовик и Победа на уровне)
    let activeDialog = null;
    const closeDialog = () => { if (activeDialog) { activeDialog.remove(); activeDialog = null; } };

    const openTruckModal = () => {
      if (activeDialog || truckState === "away") return;
      if (storage.length === 0) {
        MG_UI.setHint("На складе пусто — нечего грузить в грузовик!", "#ffd54f");
        return;
      }
      const counts = {};
      storage.forEach(k => { counts[k] = (counts[k] || 0) + 1; });

      activeDialog = document.createElement("div");
      activeDialog.style.cssText = "position:absolute;inset:0;background:rgba(10,16,22,0.8);display:flex;align-items:center;justify-content:center;z-index:20;";
      let rowsHtml = "";
      Object.entries(counts).forEach(([k, cnt]) => {
        const it = ITEMS[k];
        rowsHtml += `<div style="display:flex;justify-content:space-between;align-items:center;margin:6px 0;padding:6px 10px;background:#263238;border-radius:6px;color:#fff;">
          <span>${it.emoji} ${it.name} ($${it.price}) — на складе: <b>${cnt}</b></span>
          <button data-sell="${k}" style="padding:4px 10px;background:#0288d1;color:#fff;border:none;border-radius:5px;cursor:pointer;font-weight:bold;">+1 в кузов</button>
        </div>`;
      });

      const cargo = [];
      const usedCargoSize = () => cargo.reduce((s, k) => s + ITEMS[k].size, 0);

      activeDialog.innerHTML = `
        <div style="background:#1c2833;border:2px solid #ffb300;border-radius:12px;padding:18px 24px;width:390px;font-family:Arial,sans-serif;color:#fff;">
          <h3 style="margin:0 0 8px;color:#ffd54f;">🚚 Погрузка грузовика (Мест: <span id="tr-cap">0/${truckCap}</span>)</h3>
          <div id="tr-list" style="max-height:210px;overflow-y:auto;">${rowsHtml}</div>
          <p id="tr-sum" style="margin:10px 0;font-size:16px;color:#00e676;">Выручка за рейс: <b>$0</b></p>
          <div style="display:flex;gap:10px;justify-content:flex-end;">
            <button id="tr-cancel" style="padding:8px 14px;background:#546e7a;color:#fff;border:none;border-radius:6px;cursor:pointer;">Отмена</button>
            <button id="tr-go" style="padding:8px 18px;background:#2e7d32;color:#fff;border:none;border-radius:6px;cursor:pointer;font-weight:bold;">Отправить в город</button>
          </div>
        </div>
      `;
      stage.style.position = "relative";
      stage.appendChild(activeDialog);

      const updateTruckUI = () => {
        const val = cargo.reduce((s, k) => s + ITEMS[k].price, 0);
        activeDialog.querySelector("#tr-cap").textContent = `${usedCargoSize()}/${truckCap}`;
        activeDialog.querySelector("#tr-sum").innerHTML = `Выручка за рейс: <b>$${val}</b>`;
      };

      activeDialog.querySelectorAll("[data-sell]").forEach(btn => {
        btn.onclick = () => {
          const k = btn.getAttribute("data-sell");
          const inStorage = storage.filter(x => x === k).length;
          const inCargo = cargo.filter(x => x === k).length;
          if (inCargo < inStorage && usedCargoSize() + ITEMS[k].size <= truckCap) {
            cargo.push(k);
            sound.playSfx("click");
            updateTruckUI();
          }
        };
      });

      activeDialog.querySelector("#tr-cancel").onclick = () => { sound.playSfx("click"); closeDialog(); };
      activeDialog.querySelector("#tr-go").onclick = () => {
        if (cargo.length === 0) return;
        cargo.forEach(k => {
          const idx = storage.indexOf(k);
          if (idx !== -1) storage.splice(idx, 1);
        });
        truckCargoValue = cargo.reduce((s, k) => s + ITEMS[k].price, 0);
        truckState = "away";
        //Время еззды грузовика
		truckTimer = Math.max(7.0, (9.5 - truckLvl * 1.2) * 2);
		truckTotalTime = truckTimer;
        sound.playSfx("click");
        closeDialog();
        MG_UI.setHint(`🚚 Грузовик уехал в город! Вернётся через ${truckTimer.toFixed(0)} с.`, "#80deea");
      };
    };

    const showLevelWinModal = (lvl) => {
      closeDialog();
      activeDialog = document.createElement("div");
      activeDialog.style.cssText = "position:absolute;inset:0;background:rgba(10,16,22,0.85);display:flex;align-items:center;justify-content:center;z-index:25;";
      activeDialog.innerHTML = `
        <div style="background:#1c2833;border:2px solid #00e676;border-radius:12px;padding:22px 28px;text-align:center;max-width:360px;font-family:Arial,sans-serif;color:#fff;">
          <h2 style="margin:0 0 10px;color:#00e676;">🏆 ${lvl.title} пройден!</h2>
          <p style="margin:0 0 18px;font-size:16px;line-height:1.5;">
            Награда за этап: <b style="color:#ffd54f;">+${lvl.bonusSec} сек</b><br>
            Всего накоплено: <b style="color:#00e676;">+${totalEarnedBonusSec} сек</b>
          </p>
          <div style="display:flex;gap:10px;justify-content:center;">
            <button id="fm-next" style="padding:10px 16px;background:#0288d1;color:#fff;border:none;border-radius:8px;cursor:pointer;font-weight:bold;">Следующий уровень ➡</button>
            <button id="fm-exit" style="padding:10px 18px;background:#2e7d32;color:#fff;border:none;border-radius:8px;cursor:pointer;font-weight:bold;">Забрать и выйти</button>
          </div>
        </div>
      `;
      stage.style.position = "relative";
      stage.appendChild(activeDialog);
      activeDialog.querySelector("#fm-next").onclick = () => { sound.playSfx("click"); closeDialog(); initLevel(lvlIdx + 1); };
      activeDialog.querySelector("#fm-exit").onclick = () => { sound.playSfx("click"); closeDialog(); finishGame(); };
    };
    // Панель кнопок сверху (покупка животных, питомцев и апгрейды зданий)
    const SHOP_BTNS = [
      { id: "duck",  label: "🦆 Утка",    cost: () => 100,   x: 12,  y: 12, w: 92, h: 36 },
      { id: "sheep", label: "🐑 Овца",    cost: () => 1000,  x: 110, y: 12, w: 96, h: 36 },
      { id: "cow",   label: "🐄 Корова",  cost: () => 10000, x: 212, y: 12, w: 106, h: 36 },
      { id: "cat",   label: "🐈 Кот",     cost: () => 2500,  x: 12,  y: 54, w: 92, h: 34 },
      { id: "dog",   label: "🐕 Собака",  cost: () => 2600,  x: 110, y: 54, w: 102, h: 34 },
      { id: "wh_up", label: "📦 Склад+",  cost: () => warehouseLvl * 200, x: 560, y: 12, w: 105, h: 36 },
      { id: "tr_up", label: "🚚 Авто+",   cost: () => truckLvl * 250,     x: 672, y: 12, w: 102, h: 36 },
      { id: "wl_up", label: "💧 Колодец+",cost: () => maxWater * 40,      x: 560, y: 54, w: 115, h: 34 }
    ];

    canvas.addEventListener("pointerdown", (e) => {
      if (closed || levelWon || activeDialog) return;
      const rect = canvas.getBoundingClientRect();
      const mx = (e.clientX - rect.left) * (CW / rect.width);
      const my = (e.clientY - rect.top) * (CH / rect.height);

      // 1. Клик по кнопкам магазина и улучшений
      for (const b of SHOP_BTNS) {
        if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) {
          const price = b.cost();
          if (money < price) {
            sound.playSfx("error");
            MG_UI.setHint(`Не хватает монет! Нужно $${price}`, "#ff5252");
            return;
          }
          money -= price;
          sound.playSfx("click");
          if (b.id === "duck" || b.id === "sheep" || b.id === "cow") spawnAnimal(b.id);
          else if (b.id === "cat" || b.id === "dog") {
            pets.push({ type: b.id, x: FIELD.x + FIELD.w / 2, y: FIELD.y + FIELD.h / 2 });
          } else if (b.id === "wh_up") { warehouseLvl++; warehouseCap += 6; }
          else if (b.id === "tr_up") { truckLvl++; truckCap += 4; }
          else if (b.id === "wl_up") { maxWater += 3; water = maxWater; }
          checkGoals();
          return;
        }
      }

      // 2. Клик по колодцу (пополнение воды за $19)
      if (Math.hypot(mx - WELL.x, my - WELL.y) <= WELL.r + 8) {
        if (water >= maxWater) return;
        if (money < 19) {
          sound.playSfx("error");
          MG_UI.setHint("Нужно $19, чтобы набрать воды из колодца!", "#ff5252");
          return;
        }
        money -= 19;
        water = maxWater;
		WELL.animTimer = 0.72;
        sound.playSfx("click");
        return;
      }

      // 3. Клик по складу или грузовику на дороге (открывает окно с паузой)
      if (my >= 445 && my <= 512 && mx >= 15 && mx <= 850) {
        openTruckModal();
        return;
      }


      // 4. Клик по цехам переработки (постройка или запуск партии)
      for (const f of factories) {
        if (mx >= f.x - 36 && mx <= f.x + 36 && my >= f.y - 36 && my <= f.y + 36) {
          if (!f.built) {
            if (money < f.buildCost) {
              sound.playSfx("error");
              MG_UI.setHint(`Для постройки «${f.name}» нужно $${f.buildCost}`, "#ff5252");
              return;
            }
            money -= f.buildCost;
            f.built = true;
            sound.playSfx("level_up");
            MG_UI.setHint(`Цех «${f.name}» построен! Кликните ещё раз, чтобы запустить переработку.`, "#00e676");
            return;
          }
          if (f.working) return;
          const avail = storage.filter(k => k === f.inItem).length;
          if (avail === 0) {
            sound.playSfx("error");
            MG_UI.setHint(`На складе нет сырья: ${ITEMS[f.inItem].name}`, "#ffd54f");
            return;
          }
          const take = Math.min(avail, f.level);
          for (let k = 0; k < take; k++) {
            storage.splice(storage.indexOf(f.inItem), 1);
          }
          f.batchCount = take;
          f.working = true;
          f.progress = 0;
          sound.playSfx("click");
          return;
        }
      }

      // 5. Клик по медведям (поимка в клетку или отправка на склад)
      for (let i = bears.length - 1; i >= 0; i--) {
        const b = bears[i];
        if (!b.falling && Math.hypot(mx - b.x, my - b.y) <= 32) {
          if (!b.caged) {
            b.clicks += 1;
            sound.playSfx("click");
            if (b.clicks >= b.maxClicks) {
              b.caged = true;
              MG_UI.setHint("🐻 Медведь в клетке! Нажмите на него ещё раз, чтобы убрать на склад.", "#00e676");
            }
          } else if (addToStorage("bear")) {
            bears.splice(i, 1);
          }
          return;
        }
      }

      // 6. Клик по выпавшим товарам на земле (сбор на склад)
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        if (Math.hypot(mx - d.x, my - d.y) <= 24) {
          if (addToStorage(d.type)) drops.splice(i, 1);
          return;
        }
      }

      // 7. Клик по полю (посадка травы)
      if (mx >= FIELD.x + 15 && mx <= FIELD.x + FIELD.w - 15 && my >= FIELD.y + 15 && my <= FIELD.y + FIELD.h - 15) {
        if (water <= 0) {
          sound.playSfx("error");
          MG_UI.setHint("Вода закончилась! Нажмите на колодец сверху ($19).", "#ff8a80");
          return;
        }
        water -= 1;
        grasses.push({ x: mx, y: my, amount: 3 });
        sound.playSfx("click");
      }
    });
    const drawSpriteOrEmoji = (imgKey, emoji, x, y, size) => {
      const im = imgs[imgKey];
      if (im) {
        ctx.drawImage(im, x - size / 2, y - size / 2, size, size);
      } else {
        ctx.font = `${Math.round(size * 0.85)}px 'Segoe UI Emoji', Arial`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(emoji, x, y + 2);
      }
    };

    const drawScene = () => {
      if (imgs["farm_bg.png"]) {
        ctx.drawImage(imgs["farm_bg.png"], 0, 0, CW, CH);
      } else {
        ctx.fillStyle = "#33691e";
        ctx.fillRect(0, 0, CW, CH);
        ctx.fillStyle = "#558b2f";
        ctx.fillRect(FIELD.x, FIELD.y, FIELD.w, FIELD.h);
        ctx.strokeStyle = "#8bc34a";
        ctx.lineWidth = 2;
        ctx.strokeRect(FIELD.x, FIELD.y, FIELD.w, FIELD.h);
      }

      // Кнопки магазина сверху
      SHOP_BTNS.forEach(b => {
        const price = b.cost();
        ctx.fillStyle = money >= price ? "#1b5e20" : "#37474f";
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeStyle = money >= price ? "#81c784" : "#607d8b";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(b.x, b.y, b.w, b.h);
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 11px Arial";
        ctx.textAlign = "center";
        ctx.fillText(b.label, b.x + b.w / 2, b.y + 14);
        ctx.fillStyle = "#ffd54f";
        ctx.fillText(`$${price}`, b.x + b.w / 2, b.y + 28);
      });

     
      // Колодец с покадровой анимацией (атлас 6 кадров в ряд)
      const wellAtlas = imgs["farm_well_atlas.png"];
      if (wellAtlas) {
        const frames = 6;
        let frameIdx = 0;
          if (WELL.animTimer > 0) {
          const p = 1 - (WELL.animTimer / 0.85); // 0..1
          const wave = p < 0.5 ? (p * 2) : (2 - p * 2); // Плавно идёт 0 -> 1 -> 0
          frameIdx = Math.min(frames - 1, Math.floor(wave * frames));
        }
        const fw = wellAtlas.width / frames;
        const fh = wellAtlas.height;
        const drawH = 68;
        const drawW = Math.round(drawH * (fw / fh));
        ctx.drawImage(
          wellAtlas,
          frameIdx * fw, 0, fw, fh,
          WELL.x - drawW / 2, WELL.y - drawH / 2 - 4, drawW, drawH
        );
      } else {
        drawSpriteOrEmoji("farm_well.png", "🪣", WELL.x, WELL.y - 4, 48);
      }

      ctx.fillStyle = "#e1f5fe";
      ctx.font = "bold 12px Arial";
      ctx.textAlign = "center";
      ctx.fillText(`Вода: ${water}/${maxWater} ($19)`, WELL.x, WELL.y + 36);

      // Трава на поле
      grasses.forEach(g => {
        drawSpriteOrEmoji("farm_grass.png", "🌿", g.x, g.y, 18 + g.amount * 5);
      });

      // Цеха переработки слева и справа
      factories.forEach(f => {
        ctx.fillStyle = f.built ? "#3e2723" : "rgba(38, 50, 56, 0.8)";
        ctx.fillRect(f.x - 36, f.y - 34, 72, 68);
        ctx.strokeStyle = f.working ? "#00e676" : (f.built ? "#ffb300" : "#78909c");
        ctx.lineWidth = 2;
        ctx.strokeRect(f.x - 36, f.y - 34, 72, 68);
        drawSpriteOrEmoji(f.img, f.emoji, f.x, f.y - 8, 34);
        ctx.fillStyle = "#fff";
        ctx.font = "bold 10px Arial";
        ctx.textAlign = "center";
        ctx.fillText(f.name, f.x, f.y + 17);
        ctx.fillStyle = "#ffd54f";
        ctx.fillText(f.built ? `${ITEMS[f.inItem].emoji}→${ITEMS[f.outItem].emoji}` : `$${f.buildCost}`, f.x, f.y + 29);

        if (f.working) {
          const pct = Math.min(1, f.progress / f.time);
          ctx.fillStyle = "#000";
          ctx.fillRect(f.x - 30, f.y - 30, 60, 6);
          ctx.fillStyle = "#00e676";
          ctx.fillRect(f.x - 30, f.y - 30, 60 * pct, 6);
        }
      });

      // Животные, питомцы и товары
      animals.forEach(a => drawSpriteOrEmoji(ANIMAL_CFG[a.type].img, ANIMAL_CFG[a.type].emoji, a.x, a.y, ANIMAL_CFG[a.type].r * 2));
      pets.forEach(p => drawSpriteOrEmoji(p.type === "cat" ? "farm_cat.png" : "farm_dog.png", p.type === "cat" ? "🐈" : "🐕", p.x, p.y, 32));
      drops.forEach(d => drawSpriteOrEmoji(ITEMS[d.type].img, ITEMS[d.type].emoji, d.x, d.y, 26));

      // Медведи и прогресс клетки
      bears.forEach(b => {
        drawSpriteOrEmoji("farm_bear.png", "🐻", b.x, b.y, 44);
        if (b.caged) {
          ctx.strokeStyle = "#ffd54f";
          ctx.lineWidth = 3;
          ctx.strokeRect(b.x - 22, b.y - 22, 44, 44);
        } else if (b.clicks > 0) {
          ctx.fillStyle = "#ff5252";
          ctx.fillRect(b.x - 20, b.y - 28, 40 * (b.clicks / b.maxClicks), 5);
        }
      });

      // Склад слева внизу
      ctx.fillStyle = "#263238";
      ctx.fillRect(WAREHOUSE_POS.x - 65, WAREHOUSE_POS.y - 20, 130, 40);
      ctx.strokeStyle = "#4fc3f7";
      ctx.lineWidth = 2;
      ctx.strokeRect(WAREHOUSE_POS.x - 65, WAREHOUSE_POS.y - 20, 130, 40);
      ctx.fillStyle = "#fff";
      ctx.font = "bold 12px Arial";
      ctx.textAlign = "center";
      ctx.fillText(`📦 Склад: ${usedSpace()}/${warehouseCap}`, WAREHOUSE_POS.x, WAREHOUSE_POS.y + 4);

      // Длинная дорога от Склада (слева) до Города (справа)
      const roadStartX = 185; // Выезд от склада (слева)
      const roadEndX = 815;   // Город (справа)
      const roadY = 474;

      ctx.fillStyle = "#37474f";
      ctx.fillRect(roadStartX - 20, roadY - 14, (roadEndX - roadStartX) + 40, 28);
      ctx.strokeStyle = "#ffb300";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([10, 7]);
      ctx.beginPath();
      ctx.moveTo(roadStartX, roadY);
      ctx.lineTo(roadEndX, roadY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Значки Фермы и Города по краям дороги
      ctx.font = "bold 11px Arial";
      ctx.fillStyle = "#cfd8dc";
      ctx.textAlign = "center";
      ctx.fillText("🏡 Ферма", roadStartX, roadY - 19);
      ctx.fillText("🏙️ Город", roadEndX, roadY - 19);

      // Позиция грузовика: в первой половине едет вправо (в город), во второй — влево (обратно)
      let curTruckX = roadStartX;
      let goingRight = true;
      if (truckState === "away") {
        const p = Math.max(0, Math.min(1, 1 - (truckTimer / truckTotalTime)));
        if (p < 0.5) {
          goingRight = true;
          curTruckX = roadStartX + (roadEndX - roadStartX) * (p * 2);
        } else {
          goingRight = false;
          curTruckX = roadEndX + (roadStartX - roadEndX) * ((p - 0.5) * 2);
        }
      }

      // Рисуем грузовик (эмодзи 🚚 смотрит влево, поэтому при движении вправо отзеркаливаем)
      ctx.save();
      ctx.translate(curTruckX, roadY);
      if (goingRight) ctx.scale(-1, 1);
      drawSpriteOrEmoji("farm_truck.png", "🚚", 0, -2, 36);
      ctx.restore();

      // Подпись под дорогой
      ctx.fillStyle = truckState === "away" ? "#00e676" : "#ffd54f";
      ctx.font = "bold 11px Arial";
      ctx.fillText(
        truckState === "away"
          ? (goingRight ? `Везёт товар в город... (${Math.ceil(truckTimer)}с)` : `Возвращается с выручкой $${truckCargoValue}! (${Math.ceil(truckTimer)}с)`)
          : `Нажмите на склад или грузовик, чтобы погрузить товар (мест: ${truckCap})`,
        (roadStartX + roadEndX) / 2,
        roadY + 26
      );


      // Строка статуса и целей уровня наверху
      const lvl = FARM_LEVELS[lvlIdx];
      const goalParts = Object.entries(lvl.goals).map(([k, req]) => {
        if (k === "money") return `💰$${money}/${req}`;
        return `${ITEMS[k].emoji}${producedTotal[k] || 0}/${req}`;
      });
      MG_UI.setStatus(`Деньги: $${money} | Цели: ${goalParts.join("  ")} | Бонус: +${totalEarnedBonusSec} с`, "#ffd54f");
    };

    const loop = (now) => {
      if (closed) return;
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      updateSimulation(dt);
      drawScene();
      rafId = requestAnimationFrame(loop);
    };

    initLevel(0);
    lastTs = performance.now();
    rafId = requestAnimationFrame(loop);
  }
});
