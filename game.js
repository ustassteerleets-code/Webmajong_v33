const CONFIG = {
  ROWS: 10,
  COLS: 16,
  TILE_W: 54,
  TILE_H: 68,
  GAP: 4,
  MARGIN: 52,
  MAX_LEVELS: 20,
  MAX_MANUAL_SHUFFLES: 5,
  BASE_TYPES_COUNT: 12,
  //Сколько в тумане видно фишек
  FOG_MAX_OPEN: 15,
  IMAGES_DIR: "tiles/",
  SOUNDS_DIR: "sounds/",
  MUSIC_DIR: "sounds/music/",
  MUSIC_BY_STYLE: {
    0: ["bgm_1.mp3"],
    1: ["bgm_1.mp3", "bgm_2.mp3"],
    2: ["bgm_2.mp3"],
    3: ["bgm_3.mp3"],
    4: ["bgm_4.mp3"],
	5: ["bgm_5.mp3", "bgm_5_1.mp3"] 
  },
  TILE_TYPES: [
    ["tile_1.png",  "🀄", "#B71C1C", "#FFEBEE"],
    ["tile_2.png",  "🦀", "#C62828", "#FFEBEE"],
    ["tile_3.png",  "🌸", "#AD1457", "#FCE4EC"],
    ["tile_4.png",  "🐢", "#00695C", "#E0F2F1"],
    ["tile_5.png",  "🦩", "#AD1457", "#FCE4EC"],
    ["tile_6.png",  "🔥", "#E65100", "#FFF3E0"],
    ["tile_7.png",  "🐙", "#6A1B9A", "#F3E5F5"],
    ["tile_8.png", "➕", "#4527A0", "#EDE7F6"],
	["tile_9.png",  "🍀", "#33691E", "#DCEDC8"],
    ["tile_10.png", "🐝", "#F57F17", "#FFFDE7"],
    ["tile_11.png", "🌙", "#283593", "#E8EAF6"],
    ["tile_12.png", "☀️", "#EF6C00", "#FFF8E1"],
    ["tile_13.png", "❄️", "#0277BD", "#E1F5FE"],
    ["tile_14.png", "🦢", "#00695C", "#E0F2F1"],
    ["tile_15.png", "🔔", "#6D4C41", "#EFEBE9"],
    ["tile_16.png", "🍄", "#BF360C", "#FBE9E7"],
    ["tile_17.png", "🦋", "#00838F", "#E0F7FA"],
    ["tile_18.png", "🍎", "#D50000", "#FFEBEE"],
    ["tile_19.png", "🍁", "#D84315", "#FBE9E7"],
    ["tile_20.png", "🔮", "#6A1B9A", "#F3E5F5"],
    ["tile_21.png", "🦉", "#4E342E", "#EFEBE9"],
    ["tile_22.png", "🎵", "#4527A0", "#EDE7F6"],
    ["tile_23.png", "⚓", "#1565C0", "#E3F2FD"],
	["tile_24.png", "!", "#1565C0", "#E3F2FD"]
    
  ]
};

class WebSoundManager {
  constructor() {
    this.sfxEnabled = true;
    this.musicEnabled = true;
    //Здесь прописываются звуки в загрузку
	this.sfxMap = {
      click: "click_tap.wav",
      click_0: "click_tap.wav",
      click_1: "click_stile1.wav",
      click_2: "click_stile2.wav",
      click_3: "click_stile3.wav",
      match_0: "click_match1.wav",
      match_1: "click_match1.wav",
      match_2: "click_match2.wav",
      match_3: "click_match3.wav",
	  click_4: "click_stile4.wav",
      match_4: "click_match4.wav",
	  match_5: "click_match5.wav",
	  click_5: "click_stile5.wav",
      error: "click_error.wav",
      level_up: "level_up.wav",
	  line_win: "line_win.wav",
	  click_fruit: "click_fruit.wav",
      timeout: "timeout.wav",
	  jump: "jump.wav",
      babble1: "babble1.wav",
      babble2: "babble2.wav",
	  arkanoid_click: "arkanoid_click.wav",
      arkanoid_brick: "arkanoid_brick.wav",
	  arkanoid_wall: "arkanoid_wall.wav"
    };

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.audioCtx = AudioCtx ? new AudioCtx() : null;
    this.buffers = {};
    this.html5Pool = {};
    this.poolIdx = {};

    this.bgmAudio = new Audio();
    this.bgmAudio.volume = 0.45;
    this.lastTrackIdx = -1;
	this.currentStyle = 1;
    this.bgmAudio.addEventListener("ended", () => this.playNextTrack());
    this._preloadSfx();
  }

  _preloadSfx() {
    Object.entries(this.sfxMap).forEach(([name, file]) => {
      const url = CONFIG.SOUNDS_DIR + file;
      const a1 = new Audio(url);
      const a2 = new Audio(url);
      a1.preload = "auto";
      a2.preload = "auto";
      this.html5Pool[name] = [a1, a2];
      this.poolIdx[name] = 0;

      if (this.audioCtx && location.protocol !== "file:") {
        fetch(url)
          .then(res => res.ok ? res.arrayBuffer() : Promise.reject())
          .then(buf => this.audioCtx.decodeAudioData(buf))
          .then(decoded => { this.buffers[name] = decoded; })
          .catch(() => {});
      }
    });
  }

  playSfx(name) {
    if (!this.sfxEnabled || !this.sfxMap[name]) return;
    if (this.audioCtx && this.buffers[name]) {
      try {
        if (this.audioCtx.state === "suspended") this.audioCtx.resume();
        const src = this.audioCtx.createBufferSource();
        const gain = this.audioCtx.createGain();
        src.buffer = this.buffers[name];
        gain.gain.value = 0.8;
        src.connect(gain);
        gain.connect(this.audioCtx.destination);
        src.start(0);
        return;
      } catch (e) {}
    }
    try {
      const pool = this.html5Pool[name];
      if (!pool) return;
      const idx = this.poolIdx[name];
      this.poolIdx[name] = (idx + 1) % pool.length;
      const snd = pool[idx];
      snd.pause();
      snd.currentTime = 0;
      snd.volume = 0.8;
      snd.play().catch(() => {
        if (name.startsWith("click_")) this.playSfx("click");
      });
    } catch (e) {}
  }

  startMusic() {
    if (!this.musicEnabled) return;
    if (this.audioCtx && this.audioCtx.state === "suspended") {
      this.audioCtx.resume().catch(() => {});
    }
    if (!this.bgmAudio.paused) return;
    if (!this.bgmAudio.src) this.playNextTrack();
    else this.bgmAudio.play().catch(() => {});
  }

  setStyle(style) {
    if (this.currentStyle === style) return;
    this.currentStyle = style;
    if (this.musicEnabled && !this.bgmAudio.paused) {
      this.playNextTrack();
    }
  }

  playNextTrack() {
    const tracks = (CONFIG.MUSIC_BY_STYLE && CONFIG.MUSIC_BY_STYLE[this.currentStyle]) || [];
    if (!this.musicEnabled || tracks.length === 0) return;
    let idx = Math.floor(Math.random() * tracks.length);
    if (tracks.length > 1 && idx === this.lastTrackIdx) {
      idx = (idx + 1) % tracks.length;
    }
    this.lastTrackIdx = idx;
    this.bgmAudio.src = CONFIG.MUSIC_DIR + tracks[idx];
    this.bgmAudio.play().catch(() => {});
  }


  stopMusic() { this.bgmAudio.pause(); }
  toggleSfx() { this.sfxEnabled = !this.sfxEnabled; return this.sfxEnabled; }
  toggleMusic() {
    this.musicEnabled = !this.musicEnabled;
    if (this.musicEnabled) this.startMusic();
    else this.stopMusic();
    return this.musicEnabled;
  }
}

class AssetLoader {
  constructor() {
    this.images = {};
    this.tileCache = {};
    this.atlas2Loaded = false;
    this.atlas2Loading = false;
	this.atlas3Loaded = false;
    this.atlas3Loading = false;
	this.atlas4Loaded = false;
    this.atlas4Loading = false;
	this.atlas5Loaded = false;
	this.atlas5Loading = false;
  }

  _sliceAtlas(atlasImg, suffix, dpr, onDone) {
    const cols = 6;
    const cellW = atlasImg.width / cols;
    const cellH = atlasImg.height / 4;

    CONFIG.TILE_TYPES.forEach((t, i) => {
      const fn = suffix ? t[0].replace(".png", `${suffix}.png`) : t[0];
      const col = i % cols;
      const row = Math.floor(i / cols);

      const c = document.createElement("canvas");
      c.width = Math.round(CONFIG.TILE_W * dpr);
      c.height = Math.round(CONFIG.TILE_H * dpr);
      const cctx = c.getContext("2d");
      cctx.imageSmoothingEnabled = true;
      cctx.imageSmoothingQuality = "high";
      cctx.drawImage(
        atlasImg,
        col * cellW, row * cellH, cellW, cellH,
        0, 0, c.width, c.height
      );
      this.tileCache[fn] = c;
    });
    if (onDone) onDone();
  }

  loadAtlas2(dpr, onReady) {
    if (this.atlas2Loaded) {
      if (onReady) onReady();
      return;
    }
    if (this.atlas2Loading) return;
    this.atlas2Loading = true;

    const img = new Image();
    img.src = CONFIG.IMAGES_DIR + "atlas_2.png";
    img.onload = () => {
      this._sliceAtlas(img, "_1", dpr, () => {
        this.atlas2Loaded = true;
        this.atlas2Loading = false;
        if (onReady) onReady();
      });
    };
    img.onerror = () => { this.atlas2Loading = false; };
  }

  preloadAll(dpr, onReady) {
    const files = ["Back.png", "Back_notimer.png", "tile_back.png", "timer_bg.png", "timer_fill.png"];
    let left = files.length + 1; // +1 это atlas_1.png
    const done = () => { if (--left <= 0 && onReady) onReady(); };

    files.forEach(fn => {
      const img = new Image();
      img.src = CONFIG.IMAGES_DIR + fn;
      img.onload = () => { this.images[fn] = img; done(); };
      img.onerror = () => { this.images[fn] = null; done(); };
    });

    const atlas1 = new Image();
    atlas1.src = CONFIG.IMAGES_DIR + "atlas_1.png";
    atlas1.onload = () => {
      this._sliceAtlas(atlas1, "", dpr, done);
    };
    atlas1.onerror = done;
  }
  loadAtlas3(dpr, onReady) {
    if (this.atlas3Loaded) {
      if (onReady) onReady();
      return;
    }
    if (this.atlas3Loading) return;
    this.atlas3Loading = true;

    const img = new Image();
    img.src = CONFIG.IMAGES_DIR + "atlas_3.png";
    img.onload = () => {
      this._sliceAtlas(img, "_2", dpr, () => {
        this.atlas3Loaded = true;
        this.atlas3Loading = false;
        if (onReady) onReady();
      });
    };
    img.onerror = () => { this.atlas3Loading = false; };
  }

  loadAtlas4(dpr, onReady) {
    if (this.atlas4Loaded) {
      if (onReady) onReady();
      return;
    }
    if (this.atlas4Loading) return;
    this.atlas4Loading = true;

    const img = new Image();
    img.src = CONFIG.IMAGES_DIR + "atlas_4.png";
    img.onload = () => {
      this._sliceAtlas(img, "_3", dpr, () => {
        this.atlas4Loaded = true;
        this.atlas4Loading = false;
        if (onReady) onReady();
      });
    };
    img.onerror = () => { this.atlas4Loading = false; };
  }

    loadAtlas5(dpr, onReady) {
    if (this.atlas5Loaded) {
      if (onReady) onReady();
      return;
    }
    if (this.atlas5Loading) return;
    this.atlas5Loading = true;

    const img = new Image();
    img.src = CONFIG.IMAGES_DIR + "atlas_5.png";
    img.onload = () => {
      this._sliceAtlas(img, "_4", dpr, () => {
        this.atlas5Loaded = true;
        this.atlas5Loading = false;
        if (onReady) onReady();
      });
    };
    img.onerror = () => { this.atlas5Loading = false; };
  }

  get(filename) { return this.images[filename] || null; }
  getTile(filename) { return this.tileCache[filename] || this.images[filename] || null; }
}


function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

class ConnectBoard {
  constructor(rows, cols) {
    this.rows = rows;
    this.cols = cols;
    this.layersCount = 1;
    this.numTypes = CONFIG.BASE_TYPES_COUNT;
    this.grids = [];
  }

  generate(layersCount, numTypes) {
    this.layersCount = layersCount;
    this.numTypes = Math.min(numTypes, CONFIG.TILE_TYPES.length);
    const totalPerLayer = this.rows * this.cols;

    const allIndices = Array.from({ length: CONFIG.TILE_TYPES.length }, (_, i) => i);
    const chosenTypes = shuffleArray(allIndices).slice(0, this.numTypes);

    this.grids = [];
    for (let layer = 0; layer < this.layersCount; layer++) {
      const grid = Array.from({ length: this.rows + 2 }, () => Array(this.cols + 2).fill(null));
      const offset = layer * 3;
      const pairs = [];
      for (let i = 0; i < totalPerLayer / 2; i++) {
        pairs.push(chosenTypes[(i + offset) % this.numTypes]);
      }
      const tiles = shuffleArray(pairs.concat(pairs));

      let idx = 0;
      for (let r = 1; r <= this.rows; r++) {
        for (let c = 1; c <= this.cols; c++) {
          grid[r][c] = tiles[idx++];
        }
      }
      this.grids.push(grid);
    }

    if (!this.findAnyMove()) {
      this.shuffleRemaining();
    }
  }

  isTileAccessible(layer, r, c) {
    if (this.grids[layer][r][c] === null) return false;
    for (let upper = layer + 1; upper < this.layersCount; upper++) {
      if (this.grids[upper][r][c] !== null) return false;
    }
    return true;
  }

  isLineClear(layer, r1, c1, r2, c2) {
    const grid = this.grids[layer];
    if (r1 === r2) {
      const step = c2 > c1 ? 1 : -1;
      for (let c = c1 + step; c !== c2; c += step) {
        if (grid[r1][c] !== null) return false;
      }
      return true;
    }
    if (c1 === c2) {
      const step = r2 > r1 ? 1 : -1;
      for (let r = r1 + step; r !== r2; r += step) {
        if (grid[r][c1] !== null) return false;
      }
      return true;
    }
    return false;
  }

  findPath(pos1, pos2) {
    const [l1, r1, c1] = pos1;
    const [l2, r2, c2] = pos2;
    if (l1 !== l2 || (r1 === r2 && c1 === c2)) return null;
    if (!this.isTileAccessible(l1, r1, c1) || !this.isTileAccessible(l2, r2, c2)) return null;

    const grid = this.grids[l1];
    if (grid[r1][c1] === null || grid[r1][c1] !== grid[r2][c2]) return null;

    // 0 углов
    if ((r1 === r2 || c1 === c2) && this.isLineClear(l1, r1, c1, r2, c2)) {
      return [[r1, c1], [r2, c2]];
    }

    // 1 угол
    for (const [cr, cc] of [[r1, c2], [r2, c1]]) {
      if (grid[cr][cc] === null &&
          this.isLineClear(l1, r1, c1, cr, cc) &&
          this.isLineClear(l1, cr, cc, r2, c2)) {
        return [[r1, c1], [cr, cc], [r2, c2]];
      }
    }

    // 2 угла (горизонтальный мост)
    for (let r = 0; r <= this.rows + 1; r++) {
      if (r === r1 || r === r2) continue;
      if (grid[r][c1] === null && grid[r][c2] === null &&
          this.isLineClear(l1, r1, c1, r, c1) &&
          this.isLineClear(l1, r, c1, r, c2) &&
          this.isLineClear(l1, r, c2, r2, c2)) {
        return [[r1, c1], [r, c1], [r, c2], [r2, c2]];
      }
    }

    // 2 угла (вертикальный мост)
    for (let c = 0; c <= this.cols + 1; c++) {
      if (c === c1 || c === c2) continue;
      if (grid[r1][c] === null && grid[r2][c] === null &&
          this.isLineClear(l1, r1, c1, r1, c) &&
          this.isLineClear(l1, r1, c, r2, c) &&
          this.isLineClear(l1, r2, c, r2, c2)) {
        return [[r1, c1], [r1, c], [r2, c], [r2, c2]];
      }
    }

    return null;
  }

  findAnyMove() {
    for (let layer = 0; layer < this.layersCount; layer++) {
      const byType = new Map();
      for (let r = 1; r <= this.rows; r++) {
        for (let c = 1; c <= this.cols; c++) {
          if (this.isTileAccessible(layer, r, c)) {
            const t = this.grids[layer][r][c];
            if (!byType.has(t)) byType.set(t, []);
            byType.get(t).push([layer, r, c]);
          }
        }
      }
      for (const coords of byType.values()) {
        for (let i = 0; i < coords.length; i++) {
          for (let j = i + 1; j < coords.length; j++) {
            const path = this.findPath(coords[i], coords[j]);
            if (path) return { pos1: coords[i], pos2: coords[j], path };
          }
        }
      }
    }
    return null;
  }

  remainingCount() {
    let count = 0;
    for (let layer = 0; layer < this.layersCount; layer++) {
      for (let r = 1; r <= this.rows; r++) {
        for (let c = 1; c <= this.cols; c++) {
          if (this.grids[layer][r][c] !== null) count++;
        }
      }
    }
    return count;
  }

  shuffleRemaining() {
    if (this.remainingCount() < 2) return;
    const layerItems = [];
    for (let layer = 0; layer < this.layersCount; layer++) {
      const rem = [];
      const coords = [];
      for (let r = 1; r <= this.rows; r++) {
        for (let c = 1; c <= this.cols; c++) {
          if (this.grids[layer][r][c] !== null) {
            rem.push(this.grids[layer][r][c]);
            coords.push([r, c]);
          }
        }
      }
      layerItems.push({ layer, coords, rem });
    }

    for (let attempt = 0; attempt < 250; attempt++) {
      for (const item of layerItems) {
        shuffleArray(item.rem);
        item.coords.forEach(([r, c], idx) => {
          this.grids[item.layer][r][c] = item.rem[idx];
        });
      }
      if (this.findAnyMove()) return;
    }
  }
}

class MahjongWebApp {
  constructor() {
    this.sound = new WebSoundManager();
    this.assets = new AssetLoader();
    this.board = new ConnectBoard(CONFIG.ROWS, CONFIG.COLS);

    this.canvas = document.getElementById("game-canvas");
    this.ctx = this.canvas.getContext("2d", { alpha: false });

    this.logicalW = CONFIG.MARGIN * 2 + CONFIG.COLS * (CONFIG.TILE_W + CONFIG.GAP) - CONFIG.GAP + 8;
    this.logicalH = CONFIG.MARGIN * 2 + CONFIG.ROWS * (CONFIG.TILE_H + CONFIG.GAP) - CONFIG.GAP + 8;
        this.dpr = Math.max(window.devicePixelRatio || 1, 2);

    this.canvas.style.width = `${this.logicalW}px`;
    this.canvas.style.height = `${this.logicalH}px`;
    this.canvas.style.touchAction = "none";
    this.canvas.width = Math.round(this.logicalW * this.dpr);
    this.canvas.height = Math.round(this.logicalH * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Верхний прозрачный слой-калька для мгновенной отрисовки рамок и линий без перерисовки фишек
    this.fxCanvas = document.createElement("canvas");
    this.fxCanvas.style.position = "absolute";
    this.fxCanvas.style.pointerEvents = "none";
    this.fxCanvas.style.touchAction = "none";
    this.fxCanvas.style.width = `${this.logicalW}px`;
    this.fxCanvas.style.height = `${this.logicalH}px`;
    this.fxCanvas.width = this.canvas.width;
    this.fxCanvas.height = this.canvas.height;
    this.fxCtx = this.fxCanvas.getContext("2d");
    this.fxCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const holder = this.canvas.parentElement;
    if (getComputedStyle(holder).position === "static") {
      holder.style.position = "relative";
    }
    holder.appendChild(this.fxCanvas);

    this.level = 1;
    this.score = 0;
    this.shufflesLeft = CONFIG.MAX_MANUAL_SHUFFLES;
    this.sessionTimeBonus = 0;
    this.timeLeft = 160;
    this.levelTotalTime = 160;
    this.unlimitedTime = false;
    this.tileStyle = 1;
    this.timerInterval = null;
    this.isPaused = false;
    this.gameOver = false;

    this.isFogLevel = false;
    this.revealedTiles = [];
    this.selected = null;
    this.hintPair = null;
    this.isAnimating = false;
	this.fxEnabled = true;
	this.shards = [];
    this.activeBolt = null;
    this.sandFill = 0;
    this.sandDisplay = 0;
    this.sandMsgTimer = 0;
    this.sandRaf = null;
    this.sandLastTs = 0;
    this.shardsRaf = null;
    this.lastShardTs = 0;

    this._bindEvents();
    this._fitViewport();
    window.addEventListener("resize", () => this._fitViewport());
    window.addEventListener("orientationchange", () => setTimeout(() => this._fitViewport(), 250));

    this.assets.preloadAll(this.dpr, () => {
      this._updateMenuBg();
      this._updateTimerTextures();
    });
  }

  _syncFxPosition() {
    this.fxCanvas.style.left = `${this.canvas.offsetLeft}px`;
    this.fxCanvas.style.top = `${this.canvas.offsetTop}px`;
  }

    _fitViewport() {
    const wrap = document.getElementById("app-wrapper");
    const vw = document.documentElement.clientWidth || window.innerWidth;
    const vh = document.documentElement.clientHeight || window.innerHeight;

    const mgModal = document.getElementById("minigame-modal");
    const isMgOpen = mgModal && !mgModal.classList.contains("hidden");
    const menuScreen = document.getElementById("menu-screen");
    const isMenuOpen = menuScreen && menuScreen.classList.contains("active");

    let targetW = 992;
    let targetH = 838;

    if (isMgOpen) {
      targetW = 920;
      targetH = 575;
    } else if (isMenuOpen && vw < 900) {
      targetW = 460;
      targetH = 680;
    }

    const scaleX = vw / targetW;
    const scaleY = vh / targetH;
    const scale = Math.min(scaleX, scaleY, 1.35);

    if (!isMgOpen && !isMenuOpen) {
      // Для игрового поля маджонга убираем мыльный transform: scale
      // и задаем точные размеры в пикселях, сохраняя сверхчеткий буфер canvas
      wrap.style.transform = "translate(-50%, -50%)";
      wrap.style.width = `${Math.round(992 * scale)}px`;
      wrap.style.height = `${Math.round(838 * scale)}px`;

      const cw = Math.round(this.logicalW * scale);
      const ch = Math.round(this.logicalH * scale);
      this.canvas.style.width = `${cw}px`;
      this.canvas.style.height = `${ch}px`;
      this.fxCanvas.style.width = `${cw}px`;
      this.fxCanvas.style.height = `${ch}px`;
      this._syncFxPosition();
    } else {
      // Для главного меню и мини-игр возвращаем базовый размер контейнера
      wrap.style.width = "992px";
      wrap.style.height = "838px";
      wrap.style.transform = `translate(-50%, -50%) scale(${scale.toFixed(4)})`;
    }
  }

  _bindEvents() {
    document.getElementById("btn-start").onclick = () => {
      this.sound.playSfx("click");
      this.sound.startMusic();
      this._showScreen("game-screen");
      this._syncFxPosition();
      this.score = 0;
      this.shufflesLeft = CONFIG.MAX_MANUAL_SHUFFLES;
      this.startLevel(1);
    };

    document.getElementById("btn-bonus-games").onclick = () => {
      this.sound.playSfx("click");
      this.sound.startMusic();
      this._openBonusListModal();
    };
	const mjLbBtn = document.getElementById("btn-mahjong-lb");
    if (mjLbBtn) {
      mjLbBtn.onclick = () => {
        this.sound.playSfx("click");
        this.openMahjongLeaderboard();
      };
    }


    document.getElementById("btn-toggle-timer").onclick = () => {
      this.sound.playSfx("click");
      this.unlimitedTime = !this.unlimitedTime;
      const btn = document.getElementById("btn-toggle-timer");
      if (this.unlimitedTime) {
        btn.textContent = "♾️ Таймер: ВЫКЛ";
        btn.className = "menu-btn btn-purple";
      } else {
        btn.textContent = "⏱ Таймер: ВКЛ";
        btn.className = "menu-btn btn-cyan";
      }
      this._updateMenuBg();
    };

    document.getElementById("btn-toggle-tiles").onclick = () => {
      this.sound.playSfx("click");
      this.tileStyle = (this.tileStyle + 1) % 6;
      const names = ["Стандартные", "Мультик", "Гранит", "Сталь", "Первобытный", "Винтаж"];
      document.getElementById("btn-toggle-tiles").textContent = "🀄 Фишки: " + names[this.tileStyle];
      this.sound.setStyle(this.tileStyle);
      this._updateMenuBg();
      if (this.tileStyle === 2) {
        this.assets.loadAtlas2(this.dpr, () => this.drawBoard());
      } else if (this.tileStyle === 3) {
        this.assets.loadAtlas3(this.dpr, () => this.drawBoard());
      } else if (this.tileStyle === 4) {
        this.assets.loadAtlas4(this.dpr, () => this.drawBoard());
      } else if (this.tileStyle === 5) {
        this.assets.loadAtlas5(this.dpr, () => this.drawBoard());
      }
    };

    document.getElementById("btn-pause").onclick = () => {
      this.sound.playSfx("click");
      this.isPaused = true;
      document.getElementById("pause-modal").classList.remove("hidden");
    };

    document.getElementById("btn-resume").onclick = () => {
      this.sound.playSfx("click");
      this.isPaused = false;
      document.getElementById("pause-modal").classList.add("hidden");
    };

    document.getElementById("btn-toggle-sfx").onclick = () => {
      const on = this.sound.toggleSfx();
      if (on) this.sound.playSfx("click");
      const btn = document.getElementById("btn-toggle-sfx");
      btn.textContent = on ? "🔊 Выключить звуки" : "🔇 Включить звуки";
      btn.className = on ? "menu-btn btn-blue" : "menu-btn btn-gray";
    };

    document.getElementById("btn-toggle-music").onclick = () => {
      const on = this.sound.toggleMusic();
      this.sound.playSfx("click");
      const btn = document.getElementById("btn-toggle-music");
      btn.textContent = on ? "🎵 Выключить музыку" : "🎵 Включить музыку";
      btn.className = on ? "menu-btn btn-purple" : "menu-btn btn-gray";
    };

    const fxBtn = document.getElementById("btn-toggle-fx");
    if (fxBtn) {
      fxBtn.onclick = () => {
        this.sound.playSfx("click");
        this.fxEnabled = !this.fxEnabled;
        if (!this.fxEnabled) {
          this.shards = [];
          this.drawOverlay();
        }
        fxBtn.textContent = this.fxEnabled ? "✨ Выключить анимацию" : "✨ Включить анимацию";
        fxBtn.className = this.fxEnabled ? "menu-btn btn-cyan" : "menu-btn btn-gray";
      };
    }

	document.getElementById("btn-to-menu").onclick = () => {
      this.sound.playSfx("click");
      document.getElementById("pause-modal").classList.add("hidden");
      this.showMainMenu();
    };

    document.getElementById("btn-close-bonus-list").onclick = () => {
      this.sound.playSfx("click");
      document.getElementById("bonus-list-modal").classList.add("hidden");
    };

    document.getElementById("btn-hint").onclick = () => this.showHint();
    document.getElementById("btn-shuffle").onclick = () => this.manualShuffle();

    // Надёжный обработчик нажатий для планшетов (touch/pointer) и мыши без потерь кликов
    let lastTapTs = 0;
    const handleTap = (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      const now = performance.now();
      if (now - lastTapTs < 35) return;
      lastTapTs = now;
      if (e.cancelable) e.preventDefault();
      this.onCanvasClick(e);
    };
    this.canvas.addEventListener("pointerdown", handleTap, { passive: false });
    this.canvas.addEventListener("touchstart", handleTap, { passive: false });
  }

  _showScreen(screenId) {
    document.querySelectorAll(".screen").forEach(el => el.classList.remove("active"));
    document.getElementById(screenId).classList.add("active");
    this._fitViewport();
  }


  _updateMenuBg() {
    const menu = document.getElementById("menu-screen");
    const bgFile = this.unlimitedTime ? "Back_notimer.png" : "Back.png";
    const img = this.assets.get(bgFile) || this.assets.get("Back.png");
    menu.style.backgroundImage = img ? `url("${CONFIG.IMAGES_DIR}${img.src.split("/").pop()}")` : "none";
  }

  _updateTimerTextures() {
    const wrap = document.getElementById("timer-bar-wrap");
    const fill = document.getElementById("timer-bar-fill");
    if (this.assets.get("timer_bg.png")) {
      wrap.style.backgroundImage = `url("${CONFIG.IMAGES_DIR}timer_bg.png")`;
    }
    if (this.assets.get("timer_fill.png")) {
      fill.style.backgroundImage = `url("${CONFIG.IMAGES_DIR}timer_fill.png")`;
    }
  }

  showMainMenu() {
    clearInterval(this.timerInterval);
    this.timerInterval = null;
    this.isPaused = false;
    document.getElementById("menu-bonus-badge").textContent =
      `⏳ Бонус времени к уровням: +${this.sessionTimeBonus} с`;
    this._showScreen("menu-screen");
  }

  showModal(title, text, onOk) {
    const m = document.createElement("div");
    m.className = "modal";
    m.innerHTML = `<div class="modal-card"><h2>${title}</h2><p style="white-space:pre-line;text-align:center;line-height:1.5;margin:6px 0 12px;">${text}</p><button class="menu-btn btn-green">ОК</button></div>`;
    m.querySelector("button").onclick = () => {
      this.sound.playSfx("click");
      m.remove();
      if (onOk) onOk();
    };
    document.getElementById("app-wrapper").appendChild(m);
  }
  _getLbUrl() {
    return "https://" + "majongbestlist-default-rtdb.europe-west1.firebasedatabase.app/mahjong_records";
  }

  _getPlayerId() {
    let id = localStorage.getItem("mg_merge_uid");
    if (!id) {
      id = "u_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
      localStorage.setItem("mg_merge_uid", id);
    }
    return id;
  }

  async fetchMahjongLeaderboard() {
    const mode = this.unlimitedTime ? "untimed" : "timed";
    try {
      const res = await fetch(`${this._getLbUrl()}/${mode}.json`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      const list = data ? Object.values(data) : [];
      localStorage.setItem(`mg_mahjong_cache_${mode}`, JSON.stringify(list));
      return list.sort((a, b) => b.score - a.score).slice(0, 10);
    } catch (e) {
      const cached = JSON.parse(localStorage.getItem(`mg_mahjong_cache_${mode}`) || "[]");
      return cached.sort((a, b) => b.score - a.score).slice(0, 10);
    }
  }

  async submitMahjongScore(name, newScore, reachedLevel) {
    if (newScore <= 0) return;
    const mode = this.unlimitedTime ? "untimed" : "timed";
    const uid = this._getPlayerId();
    const cleanName = name.trim().slice(0, 16) || "Игрок";
    localStorage.setItem("mg_merge_uname", cleanName);

    try {
      const checkRes = await fetch(`${this._getLbUrl()}/${mode}/${uid}.json`);
      const prev = checkRes.ok ? await checkRes.json() : null;
      const bestScore = prev ? Math.max(prev.score || 0, newScore) : newScore;
      const bestLevel = prev ? Math.max(prev.level || 1, reachedLevel) : reachedLevel;

      await fetch(`${this._getLbUrl()}/${mode}/${uid}.json`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          uid,
          name: cleanName,
          score: bestScore,
          level: bestLevel,
          date: new Date().toLocaleDateString("ru-RU")
        })
      });
    } catch (e) {}
  }

  _renderMahjongLbRows(list) {
    if (!list || list.length === 0) {
      return `<div style="color:#90a4ae;padding:10px 0;font-size:14px;">Пока нет рекордов. Будьте первым!</div>`;
    }
    const myUid = this._getPlayerId();
    return list.map((item, idx) => {
      const medal = idx === 0 ? "🥇" : (idx === 1 ? "🥈" : (idx === 2 ? "🥉" : `${idx + 1}.`));
      const isMe = item.uid === myUid;
      return `<div style="display:flex;justify-content:space-between;padding:5px 8px;margin:3px 0;border-radius:5px;background:${isMe ? "rgba(0,230,118,0.16)" : "rgba(255,255,255,0.05)"};color:${isMe ? "#00e676" : "#eceff1"};font-size:13px;">
        <span><b>${medal}</b> ${item.name} <small style="color:#80deea;">(ур.${item.level || 1})</small></span>
        <span><b>${item.score}</b> <small style="color:#90a4ae;">(${item.date || ""})</small></span>
      </div>`;
    }).join("");
  }

  async openMahjongLeaderboard() {
    const modeTitle = this.unlimitedTime ? "♾️ Без таймера" : "⏱ На время";
    const m = document.createElement("div");
    m.className = "modal";
    m.innerHTML = `<div class="modal-card" style="width:370px;">
      <h2 style="color:#ffd54f;margin-bottom:8px;">🏆 Топ-10 (${modeTitle})</h2>
      <div id="mj-lb-rows" style="width:100%;max-height:240px;overflow-y:auto;margin-bottom:10px;text-align:left;">Загрузка рекордов...</div>
      <button class="menu-btn btn-blue">Закрыть</button>
    </div>`;
    m.querySelector("button").onclick = () => {
      this.sound.playSfx("click");
      m.remove();
    };
    document.getElementById("app-wrapper").appendChild(m);

    const list = await this.fetchMahjongLeaderboard();
    const box = m.querySelector("#mj-lb-rows");
    if (box) box.innerHTML = this._renderMahjongLbRows(list);
  }

  async showEndGameWithLeaderboard(title, text, reachedLevel, onOk) {
    const modeTitle = this.unlimitedTime ? "♾️ Без таймера" : "⏱ На время";
    const savedName = localStorage.getItem("mg_merge_uname") || "";
    const finalScore = this.score;

    const m = document.createElement("div");
    m.className = "modal";
    m.innerHTML = `<div class="modal-card" style="width:380px;">
      <h2>${title}</h2>
      <p style="white-space:pre-line;text-align:center;line-height:1.4;margin:4px 0 8px;">${text}</p>
      ${finalScore > 0 ? `
      <div style="display:flex;gap:6px;justify-content:center;width:100%;margin-bottom:8px;">
        <input id="mj-player-name" type="text" maxlength="16" placeholder="Ваше имя..." value="${savedName}"
          style="padding:7px 10px;border-radius:6px;border:1px solid #607d8b;background:#263238;color:#fff;font-size:14px;width:165px;">
        <button id="mj-save-score" style="padding:7px 12px;font-size:13px;font-weight:bold;border:none;border-radius:6px;cursor:pointer;background:#ffb300;color:#111;">💾 Записать</button>
      </div>` : ""}
      <div style="width:100%;text-align:left;background:#131c24;border-radius:8px;padding:8px 10px;margin-bottom:10px;">
        <div style="font-size:12px;color:#ffd54f;font-weight:bold;margin-bottom:4px;">🏆 Лучшие (${modeTitle}):</div>
        <div id="mj-end-lb" style="max-height:145px;overflow-y:auto;font-size:13px;color:#90a4ae;">Загрузка...</div>
      </div>
      <button id="mj-end-ok" class="menu-btn btn-green">ОК</button>
    </div>`;
    document.getElementById("app-wrapper").appendChild(m);

    const lbBox = m.querySelector("#mj-end-lb");
    const refresh = async () => {
      const list = await this.fetchMahjongLeaderboard();
      if (lbBox) lbBox.innerHTML = this._renderMahjongLbRows(list);
    };

    if (finalScore > 0 && savedName) {
      await this.submitMahjongScore(savedName, finalScore, reachedLevel);
    }
    refresh();

    const saveBtn = m.querySelector("#mj-save-score");
    const nameInp = m.querySelector("#mj-player-name");
    if (saveBtn && nameInp) {
      saveBtn.onclick = async () => {
        const val = nameInp.value.trim();
        if (!val) { nameInp.focus(); return; }
        this.sound.playSfx("click");
        saveBtn.textContent = "⏳...";
        await this.submitMahjongScore(val, finalScore, reachedLevel);
        saveBtn.textContent = "✅ Сохранено";
        refresh();
      };
    }

    m.querySelector("#mj-end-ok").onclick = () => {
      this.sound.playSfx("click");
      m.remove();
      if (onOk) onOk();
    };
  }


  _openBonusListModal() {
    const listBox = document.getElementById("bonus-games-buttons");
    listBox.innerHTML = "";
    const games = window.WEB_MINIGAMES || [];
    games.forEach(mg => {
      const btn = document.createElement("button");
      btn.className = "menu-btn btn-blue";
      btn.textContent = `🎮 ${mg.title}`;
      btn.onclick = () => {
        this.sound.playSfx("click");
        document.getElementById("bonus-list-modal").classList.add("hidden");
        mg.launch(this.sound, (won, bonusSec) => {
          if (won && bonusSec > 0) {
            this.sessionTimeBonus += bonusSec;
            document.getElementById("menu-bonus-badge").textContent =
              `⏳ Бонус времени к уровням: +${this.sessionTimeBonus} с`;
          }
        });
      };
      listBox.appendChild(btn);
    });
    document.getElementById("bonus-list-modal").classList.remove("hidden");
  }

  getLevelParams(level) {
    const numTypes = Math.min(CONFIG.TILE_TYPES.length, CONFIG.BASE_TYPES_COUNT + (level - 1));
    const isFog = (level % 5 === 0);
    const fogBonus = isFog ? 60 : 0;
    if (level <= 10) {
      return { layers: 1, numTypes, timeSec: Math.max(45, 160 - (level - 1) * 11) + fogBonus + this.sessionTimeBonus, isFog };
    }
    return { layers: 2, numTypes, timeSec: Math.max(60, 260 - (level - 11) * 15) + fogBonus + this.sessionTimeBonus, isFog };
  }

  startLevel(level) {
    clearInterval(this.timerInterval);
    this.level = level;
    this.isPaused = false;
    this.gameOver = false;
    this.selected = null;
    this.hintPair = null;
    this.isAnimating = false;
	this.shards = [];
	this.activeBolt = null;
    this.sandFill = 0;
    this.sandDisplay = 0;
    this.sandMsgTimer = 0;
    this.sandLastTs = performance.now();

    const params = this.getLevelParams(level);
    this.isFogLevel = params.isFog;
    this.revealedTiles = [];
    this.timeLeft = params.timeSec;
    this.levelTotalTime = Math.max(1, params.timeSec);

    this.board.generate(params.layers, params.numTypes);
    this._updateShuffleBtn();
    this._syncFxPosition();
	this._fitViewport();
    this.drawBoard();
    this._startTimer();
  }

  _startTimer() {
    clearInterval(this.timerInterval);
    this._updateTimerBar();
    this.timerInterval = setInterval(() => {
      if (this.isPaused || this.gameOver || this.unlimitedTime) return;
      this.timeLeft -= 1;
      this._updateTimerBar();
	  if (this.timeLeft <= 0) {
        this.gameOver = true;
        clearInterval(this.timerInterval);
        this.sound.playSfx("timeout");
        this.showEndGameWithLeaderboard(
       "Время вышло!",
       `Уровень ${this.level} не пройден.\nИтоговый счёт: ${this.score}`,
       this.level,
       () => {
         this.sessionTimeBonus = 0;
         this.showMainMenu();
       }
     );
      }
    }, 1000);
  }

  _updateTimerBar() {
    const fill = document.getElementById("timer-bar-fill");
    const txt = document.getElementById("timer-bar-text");
    if (this.unlimitedTime) {
      fill.style.width = "100%";
      fill.style.backgroundColor = "#00acc1";
      txt.textContent = "∞";
      return;
    }
    const ratio = Math.max(0, Math.min(1, this.timeLeft / this.levelTotalTime));
    fill.style.width = `${(ratio * 100).toFixed(1)}%`;
    fill.style.backgroundColor = this.timeLeft <= 30 ? "#ff5252" : (this.timeLeft <= 60 ? "#ffd740" : "#00e676");
    txt.textContent = "";
  }

  _updateShuffleBtn() {
    const btn = document.getElementById("btn-shuffle");
    btn.textContent = `🔀 Перемешать (${this.shufflesLeft})`;
    btn.disabled = this.shufflesLeft <= 0;
  }

  _samePos(a, b) {
    return a && b && a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
  }

  _hasPos(list, pos) {
    return list.some(p => this._samePos(p, pos));
  }

  _revealInFog(pos) {
    if (!this.isFogLevel || this._hasPos(this.revealedTiles, pos)) return false;
    if (this.revealedTiles.length >= CONFIG.FOG_MAX_OPEN) {
      let candidates = this.revealedTiles.filter(p => !this._samePos(p, this.selected));
      if (candidates.length === 0) candidates = [...this.revealedTiles];
      const drop = candidates[Math.floor(Math.random() * candidates.length)];
      this.revealedTiles = this.revealedTiles.filter(p => !this._samePos(p, drop));
    }
    this.revealedTiles.push(pos);
    return true;
  }

  cellToRect(r, c, layer = 0) {
    const shift = this.board.layersCount > 1 ? -5 * layer : 0;
    const x1 = CONFIG.MARGIN + (c - 1) * (CONFIG.TILE_W + CONFIG.GAP) + shift;
    const y1 = CONFIG.MARGIN + (r - 1) * (CONFIG.TILE_H + CONFIG.GAP) + shift;
    return [x1, y1, x1 + CONFIG.TILE_W, y1 + CONFIG.TILE_H];
  }

  cellToCenter(r, c, layer = 0) {
    const [x1, y1, x2, y2] = this.cellToRect(r, c, layer);
    let cx = Math.floor((x1 + x2) / 2);
    let cy = Math.floor((y1 + y2) / 2);
    if (r === 0) cy = CONFIG.MARGIN - 22;
    else if (r === CONFIG.ROWS + 1) cy = CONFIG.MARGIN + CONFIG.ROWS * (CONFIG.TILE_H + CONFIG.GAP) - CONFIG.GAP + 22;
    if (c === 0) cx = CONFIG.MARGIN - 22;
    else if (c === CONFIG.COLS + 1) cx = CONFIG.MARGIN + CONFIG.COLS * (CONFIG.TILE_W + CONFIG.GAP) - CONFIG.GAP + 22;
    return [cx, cy];
  }

  spawnTileShatter(layer, r, c) {
    const tileId = this.board.grids[layer][r][c];
    if (tileId === null) return;
    if (!this.fxEnabled) return;

    const [x1, y1] = this.cellToRect(r, c, layer);
    const tw = CONFIG.TILE_W;
    const th = CONFIG.TILE_H;
    const [fn, , fgCol, bgCol] = CONFIG.TILE_TYPES[tileId];

    const imgName = this.tileStyle === 1 ? fn : (this.tileStyle === 2 ? fn.replace(".png", "_1.png") : (this.tileStyle === 3 ? fn.replace(".png", "_2.png") : (this.tileStyle === 4 ? fn.replace(".png", "_3.png") : (this.tileStyle === 5 ? fn.replace(".png", "_4.png") : null))));
    const tileImg = imgName ? this.assets.getTile(imgName) : null;

    // Разбиваем фишку на 3 колонки x 4 ряда = 12 осколков
    const cols = 4, rows = 5;
    const sw = tw / cols, sh = th / rows;

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const px = x1 + col * sw;
        const py = y1 + row * sh;
        // Разлет от центра фишки + небольшой подброс вверх
        const dirX = (col - 1.5) * (38 + Math.random() * 50) + (Math.random() * 35 - 17);
        const dirY = -60 - Math.random() * 110 + row * 15;

        this.shards.push({
          x: px + sw / 2,
          y: py + sh / 2,
          w: sw,
          h: sh,
          sx: tileImg ? (col * (tileImg.width / cols)) : 0,
          sy: tileImg ? (row * (tileImg.height / rows)) : 0,
          sWidth: tileImg ? (tileImg.width / cols) : 0,
          sHeight: tileImg ? (tileImg.height / rows) : 0,
          img: tileImg,
          bg: bgCol,
          fg: fgCol,
          vx: dirX,
          vy: dirY,
          angle: 0,
          vAngle: (Math.random() - 0.5) * 9,
          life: 1.0,
          decay: 0.65 + Math.random() * 0.25 // исчезают примерно за 1.2 - 1.5 сек
        });
      }
    }

    if (!this.shardsRaf) {
      this.lastShardTs = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.05, (now - this.lastShardTs) / 1000);
		if (this.isPaused) {
          this.shardsRaf = requestAnimationFrame(tick);
          return;
        }
        this.lastShardTs = now;

        for (let i = this.shards.length - 1; i >= 0; i--) {
          const s = this.shards[i];
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.vy += 680 * dt; // гравитация падения вниз
          s.angle += s.vAngle * dt;
          s.life -= s.decay * dt;
          if (s.life <= 0 || s.y > this.logicalH + 40) {
            this.shards.splice(i, 1);
          }
        }

        this.drawOverlay();
        if (this.shards.length > 0) {
          this.shardsRaf = requestAnimationFrame(tick);
        } else {
          this.shardsRaf = null;
        }
      };
      this.shardsRaf = requestAnimationFrame(tick);
    }
  }

  // Быстрая отрисовка ТОЛЬКО рамок выделения и подсказок на верхнем прозрачном слое
  drawOverlay() {
    const ctx = this.fxCtx;
    ctx.clearRect(0, 0, this.logicalW, this.logicalH);

    if (this.selected) {
      const [layer, r, c] = this.selected;
      const tileId = this.board.grids[layer][r][c];
      if (tileId !== null) {
        const [x1, y1] = this.cellToRect(r, c, layer);
        const tw = CONFIG.TILE_W;
        const th = CONFIG.TILE_H;
        const [fn, symbol, fgCol, bgCol] = CONFIG.TILE_TYPES[tileId];

        // 1. Закрываем исходную фишку тёмной «нишей» вдавливания
        ctx.fillStyle = "#1b2428";
        ctx.fillRect(x1 - 0.5, y1 - 0.5, tw + 1, th + 1);

        // 2. Считаем уменьшенный размер (91%) и сдвиг вниз на 2px (эффект нажатой кнопки)
        const scale = 0.91;
        const nw = tw * scale;
        const nh = th * scale;
        const nx = x1 + (tw - nw) / 2;
        const ny = y1 + (th - nh) / 2 + 2;

        const imgName = this.tileStyle === 1 ? fn : (this.tileStyle === 2 ? fn.replace(".png", "_1.png") : (this.tileStyle === 3 ? fn.replace(".png", "_2.png") : (this.tileStyle === 4 ? fn.replace(".png", "_3.png") : (this.tileStyle === 5 ? fn.replace(".png", "_4.png") : null))));
        const tileImg = imgName ? this.assets.getTile(imgName) : null;

        if (tileImg) {
          ctx.drawImage(tileImg, nx, ny, nw, nh);
        } else {
          ctx.fillStyle = bgCol;
          ctx.strokeStyle = "#78909c";
          ctx.lineWidth = 1.5;
          ctx.fillRect(nx, ny, nw, nh);
          ctx.strokeRect(nx, ny, nw, nh);

          ctx.fillStyle = fgCol;
          ctx.font = `${Math.round(28 * scale)}px 'Segoe UI Emoji', Arial`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(symbol, nx + nw / 2, ny + nh / 2);
        }

        // 3. Лёгкое затемнение и внутренняя тень вдавленной фишки
        ctx.fillStyle = "rgba(0, 0, 0, 0.24)";
        ctx.fillRect(nx, ny, nw, nh);
        ctx.strokeStyle = "rgba(0, 0, 0, 0.55)";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(nx + 0.5, ny + 0.5, nw - 1, nh - 1);

        // Сохраняем бейдж номера слоя на 2-слойных уровнях
        if (this.board.layersCount > 1) {
          ctx.fillStyle = layer === 1 ? "#1565c0" : "#455a64";
          ctx.fillRect(nx + nw - 13, ny + 1, 12, 12);
          ctx.fillStyle = "#ffffff";
          ctx.font = "bold 8px Arial";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(String(layer + 1), nx + nw - 7, ny + 7);
        }
      }
    }


    if (this.hintPair) {
      for (const [layer, r, c] of this.hintPair) {
        const [x1, y1] = this.cellToRect(r, c, layer);
        ctx.fillStyle = "rgba(0, 200, 83, 0.2)";
        ctx.fillRect(x1, y1, CONFIG.TILE_W, CONFIG.TILE_H);
        ctx.strokeStyle = "#00c853";
        ctx.lineWidth = 3.5;
        ctx.strokeRect(x1 + 1.5, y1 + 1.5, CONFIG.TILE_W - 3, CONFIG.TILE_H - 3);
      }
    }
    if (this.shards.length > 0) {
      for (const s of this.shards) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, s.life);
        ctx.translate(s.x, s.y);
        ctx.rotate(s.angle);
        if (s.img) {
          ctx.drawImage(s.img, s.sx, s.sy, s.sWidth, s.sHeight, -s.w / 2, -s.h / 2, s.w, s.h);
        } else {
          ctx.fillStyle = s.bg;
          ctx.strokeStyle = s.fg;
          ctx.lineWidth = 1;
          ctx.fillRect(-s.w / 2, -s.h / 2, s.w, s.h);
          ctx.strokeRect(-s.w / 2, -s.h / 2, s.w, s.h);
        }
        ctx.restore();
      }
    }
    if (this.activeBolt) {
      this.drawLightningPath(this.activeBolt.path, this.activeBolt.layer);
    }
    if (!this.unlimitedTime && (this.sandDisplay > 0 || this.sandMsgTimer > 0)) {
      const [xStart, yStart] = this.cellToRect(1, 1, 0);
      const [, , xe] = this.cellToRect(1, CONFIG.COLS, 0);
      const barW = xe - xStart;
      const barH = 10;
      const barX = xStart;
      const barY = Math.max(8, yStart - 22);

      ctx.fillStyle = "rgba(15, 23, 30, 0.85)";
      ctx.fillRect(barX, barY, barW, barH);
      ctx.strokeStyle = "#ffb300";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(barX, barY, barW, barH);

      if (this.sandDisplay > 0) {
        const fillW = (barW - 2) * (Math.min(100, this.sandDisplay) / 100);
        const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
        grad.addColorStop(0, "#ff8f00");
        grad.addColorStop(1, "#ffee58");
        ctx.fillStyle = grad;
        ctx.fillRect(barX + 1, barY + 1, fillW, barH - 2);
      }

      if (this.sandMsgTimer > 0) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, this.sandMsgTimer * 1.5);
        ctx.fillStyle = "rgba(27, 94, 32, 0.94)";
        ctx.strokeStyle = "#00e676";
        ctx.lineWidth = 2;
        const msgW = 240, msgH = 34;
        const msgX = barX + (barW - msgW) / 2;
        const msgY = barY + 16;
        ctx.fillRect(msgX, msgY, msgW, msgH);
        ctx.strokeRect(msgX, msgY, msgW, msgH);

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 16px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("⏳ +20 СЕКУНД!", msgX + msgW / 2, msgY + msgH / 2 + 1);
        ctx.restore();
      }
    }

  }

  // Полная перерисовка фишек (вызывается только при старте, удалении пары или перемешивании)
  drawBoard() {
    const ctx = this.ctx;
    ctx.fillStyle = "#263238";
    ctx.fillRect(0, 0, this.logicalW, this.logicalH);

    const [xs, ys] = this.cellToRect(1, 1, 0);
    const [, , xe, ye] = this.cellToRect(CONFIG.ROWS, CONFIG.COLS, 0);
    ctx.strokeStyle = "#37474f";
    ctx.lineWidth = 2;
    ctx.strokeRect(xs - 8, ys - 8, (xe - xs) + 16, (ye - ys) + 16);

    const backImg = this.assets.getTile("tile_back.png");

    for (let layer = 0; layer < this.board.layersCount; layer++) {
      for (let r = 1; r <= CONFIG.ROWS; r++) {
        for (let c = 1; c <= CONFIG.COLS; c++) {
          const tileId = this.board.grids[layer][r][c];
          if (tileId === null) continue;

          const [tx, ty] = this.cellToRect(r, c, layer);
          const tw = CONFIG.TILE_W, th = CONFIG.TILE_H;
          const [fn, symbol, fgCol, bgCol] = CONFIG.TILE_TYPES[tileId];
          const pos = [layer, r, c];
          const isHint = this.hintPair && this._hasPos(this.hintPair, pos);
          const isBlocked = !this.board.isTileAccessible(layer, r, c);
          const isFaceDown = this.isFogLevel && !this._hasPos(this.revealedTiles, pos) && !isHint;

          if (isFaceDown) {
            ctx.fillStyle = isBlocked ? "#37474f" : "#1a237e";
            ctx.strokeStyle = isBlocked ? "#546e7a" : "#5c6bc0";
            ctx.lineWidth = 2;
            ctx.fillRect(tx, ty, tw, th);
            ctx.strokeRect(tx, ty, tw, th);
            if (backImg) {
              ctx.drawImage(backImg, tx + 2, ty + 2, tw - 4, th - 4);
            } else {
              ctx.fillStyle = isBlocked ? "#78909c" : "#9fa8da";
              ctx.font = "bold 22px Arial";
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              ctx.fillText("?", tx + tw / 2, ty + th / 2);
            }
          } else {
            const imgName = this.tileStyle === 1 ? fn : (this.tileStyle === 2 ? fn.replace(".png", "_1.png") : (this.tileStyle === 3 ? fn.replace(".png", "_2.png") : (this.tileStyle === 4 ? fn.replace(".png", "_3.png") : (this.tileStyle === 5 ? fn.replace(".png", "_4.png") : null))));
            const tileImg = imgName ? this.assets.getTile(imgName) : null;
            if (tileImg) {
              ctx.drawImage(tileImg, tx, ty, tw, th);
              if (isBlocked) {
                ctx.fillStyle = "rgba(13, 19, 24, 0.45)";
                ctx.fillRect(tx, ty, tw, th);
              }
            } else {
              ctx.fillStyle = isBlocked ? "#b0bec5" : bgCol;
              ctx.strokeStyle = isBlocked ? "#546e7a" : "#78909c";
              ctx.lineWidth = 1.5;
              ctx.fillRect(tx, ty, tw, th);
              ctx.strokeRect(tx, ty, tw, th);

              ctx.fillStyle = fgCol;
              ctx.font = "28px 'Segoe UI Emoji', Arial";
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              ctx.fillText(symbol, tx + tw / 2, ty + th / 2);
            }
          }

          if (this.board.layersCount > 1) {
            ctx.fillStyle = layer === 1 ? "#1565c0" : "#455a64";
            ctx.fillRect(tx + tw - 14, ty + 1, 13, 13);
            ctx.fillStyle = "#ffffff";
            ctx.font = "bold 9px Arial";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(String(layer + 1), tx + tw - 7.5, ty + 7.5);
          }
        }
      }
    }

    const bonusStr = this.sessionTimeBonus > 0 ? ` (+${this.sessionTimeBonus}с)` : "";
    document.getElementById("info-lbl").textContent = `Ур: ${this.level}/${CONFIG.MAX_LEVELS} | Очки: ${this.score}${bonusStr}`;
    const fogEl = document.getElementById("fog-lbl");
    if (this.isFogLevel) {
      fogEl.textContent = `🌫 Туман: ${this.revealedTiles.length}/${CONFIG.FOG_MAX_OPEN}`;
      fogEl.classList.remove("hidden");
    } else {
      fogEl.classList.add("hidden");
    }

    this.drawOverlay();
  }

  onCanvasClick(e) {
    if (this.isAnimating || this.gameOver || this.isPaused) return;
    const rect = this.canvas.getBoundingClientRect();
    const clientX = e.touches && e.touches[0] ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches && e.touches[0] ? e.touches[0].clientY : e.clientY;
    const scaleX = this.logicalW / rect.width;
    const scaleY = this.logicalH / rect.height;
    const mx = (clientX - rect.left) * scaleX;
    const my = (clientY - rect.top) * scaleY;

    let clickedPos = null;
    for (let layer = this.board.layersCount - 1; layer >= 0; layer--) {
      for (let r = 1; r <= CONFIG.ROWS; r++) {
        for (let c = 1; c <= CONFIG.COLS; c++) {
          if (this.board.grids[layer][r][c] !== null) {
            const [x1, y1, x2, y2] = this.cellToRect(r, c, layer);
            if (mx >= x1 && mx <= x2 && my >= y1 && my <= y2) {
              if (this.board.isTileAccessible(layer, r, c)) {
                clickedPos = [layer, r, c];
              }
              break;
            }
          }
        }
        if (clickedPos) break;
      }
      if (clickedPos) break;
    }

    if (!clickedPos) {
      this.selected = null;
      this.drawOverlay();
      return;
    }

    const hadHint = Boolean(this.hintPair);
    this.hintPair = null;
    
	//Звуки клика на фишку
	this.sound.playSfx(`click_${this.tileStyle}`);


    const fogChanged = this.isFogLevel ? this._revealInFog(clickedPos) : false;

    if (!this.selected) {
      this.selected = clickedPos;
      if (fogChanged || hadHint) this.drawBoard();
      else this.drawOverlay();
      return;
    }

    if (this._samePos(this.selected, clickedPos)) {
      this.selected = null;
      if (fogChanged || hadHint) this.drawBoard();
      else this.drawOverlay();
      return;
    }

    const path = this.board.findPath(this.selected, clickedPos);
    if (path) {
      const mSfx = `match_${this.tileStyle}`;
      this.sound.playSfx(mSfx);
      this.animateMatch(this.selected, clickedPos, path, fogChanged);
    } else {
      this.sound.playSfx("error");
      this.selected = clickedPos;
      if (fogChanged || hadHint) this.drawBoard();
      else this.drawOverlay();
    }
  }
  drawLightningPath(path, layer) {
    const ctx = this.fxCtx;
    const pts = path.map(([r, c]) => this.cellToCenter(r, c, layer));
    if (pts.length < 2) return;

    // Если эффекты отключены — рисуем простую плоскую линию
    if (!this.fxEnabled) {
      ctx.save();
      ctx.strokeStyle = layer === 0 ? "#00e676" : "#40c4ff";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      pts.forEach(([px, py], idx) => {
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Генерируем ломаные зигзаги молнии между ключевыми точками пути
    const jagged = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = pts[i];
      const [x2, y2] = pts[i + 1];
      const dist = Math.hypot(x2 - x1, y2 - y1);
      const steps = Math.max(2, Math.floor(dist / 16));
      const nx = -(y2 - y1) / (dist || 1);
      const ny = (x2 - x1) / (dist || 1);

      for (let s = 1; s < steps; s++) {
        const t = s / steps;
        const offset = (Math.random() - 0.5) * 18;
        jagged.push([
          x1 + (x2 - x1) * t + nx * offset,
          y1 + (y2 - y1) * t + ny * offset
        ]);
      }
      jagged.push([x2, y2]);
    }

    const mainColor = layer === 0 ? "#00e5ff" : "#ffea00";
    const glowColor = layer === 0 ? "#00b0ff" : "#ff9100";

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const drawBoltLine = (color, width, alpha = 1) => {
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      jagged.forEach(([px, py], idx) => {
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
    };

    // 1. Внешний ореол (без тормозящего shadowBlur)
    drawBoltLine(glowColor, 11, 0.35);
    // 2. Основной цвет молнии
    drawBoltLine(mainColor, 5, 1);
    // 3. Белая сердцевина
    drawBoltLine("#ffffff", 2, 1);
    ctx.globalAlpha = 1;


    // 3. Вспышки на концах (в центрах обеих соединяемых фишек)
    for (const [ex, ey] of [pts[0], pts[pts.length - 1]]) {
      ctx.fillStyle = mainColor;
      ctx.beginPath();
      ctx.arc(ex, ey, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(ex, ey, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }


  animateMatch(pos1, pos2, path, fogChanged = false) {
    this.isAnimating = true;
    this.activeBolt = { path, layer: pos1[0] };

    if (fogChanged) this.drawBoard();
    else this.drawOverlay();

    let crackleTimer = null;
    if (this.fxEnabled) {
      crackleTimer = setInterval(() => {
        if (!this.isAnimating) {
          clearInterval(crackleTimer);
          return;
        }
        this.drawOverlay();
      }, 55);
    }

    setTimeout(() => {
      if (crackleTimer) clearInterval(crackleTimer);
      this.activeBolt = null;
      this.spawnTileShatter(pos1[0], pos1[1], pos1[2]);
      this.spawnTileShatter(pos2[0], pos2[1], pos2[2]);
      this.board.grids[pos1[0]][pos1[1]][pos1[2]] = null;
      this.board.grids[pos2[0]][pos2[1]][pos2[2]] = null;
      this.revealedTiles = this.revealedTiles.filter(p => !this._samePos(p, pos1) && !this._samePos(p, pos2));
      this.selected = null;
      this.score += 10 * this.level;
	  if (!this.unlimitedTime) {
        this.sandFill = Math.min(100, this.sandFill + 14);
        if (this.sandFill >= 100) {
          this.sandFill = 0;
          this.sandDisplay = 100;
          this.timeLeft = Math.min(this.levelTotalTime, this.timeLeft + 20);
          this.sandMsgTimer = 2.4;
          this.sound.playSfx("line_win");
          this._updateTimerBar();
        }
        if (!this.sandRaf) {
          this.sandLastTs = performance.now();
          const tickSand = (now) => {
            const dt = Math.min(0.05, (now - this.sandLastTs) / 1000);
            this.sandLastTs = now;
            if (!this.isPaused && !this.gameOver && !this.unlimitedTime) {
              if (this.sandFill > 0) this.sandFill = Math.max(0, this.sandFill - 4.5 * dt);
              if (this.sandMsgTimer > 0) this.sandMsgTimer = Math.max(0, this.sandMsgTimer - dt);
              this.sandDisplay += (this.sandFill - this.sandDisplay) * Math.min(1, dt * 14);
              if (this.sandDisplay < 0.1 && this.sandFill === 0) this.sandDisplay = 0;
            }
            this.drawOverlay();
            if (this.sandDisplay > 0 || this.sandFill > 0 || this.sandMsgTimer > 0) {
              this.sandRaf = requestAnimationFrame(tickSand);
            } else {
              this.sandRaf = null;
            }
          };
          this.sandRaf = requestAnimationFrame(tickSand);
        }
      }


      this.isAnimating = false;
      this.drawBoard();

      if (this.board.remainingCount() === 0) {
        clearInterval(this.timerInterval);
        this.sound.playSfx("level_up");
        const bonus = this.unlimitedTime ? 0 : this.timeLeft * 2;
        this.score += bonus;

        if (this.level >= CONFIG.MAX_LEVELS) {
          this.showModal("Победа!", `Вы прошли все ${CONFIG.MAX_LEVELS} уровней!\nФинальный счёт: ${this.score}`, () => this.showMainMenu());
        } else {
          const completedLvl = this.level, nextLvl = completedLvl + 1;
          this.showModal(`Уровень ${completedLvl} пройден!`, `Бонус за время: +${bonus} очков\nОбщий счёт: ${this.score}`, () => {
            const mg = (window.WEB_MINIGAMES || []).find(g => g.triggerAfterLevel === completedLvl);
            if (mg) mg.launch(this.sound, (won, sec) => { if (won && sec > 0) this.sessionTimeBonus += sec; this.startLevel(nextLvl); });
            else this.startLevel(nextLvl);
          });
        }
        return;
      }

      if (!this.board.findAnyMove()) {
        this.showModal("Нет ходов", "Доступных ходов больше нет — перемешиваем!", () => {
          this.board.shuffleRemaining();
          this.revealedTiles = [];
          this.drawBoard();
        });
      }
    }, 220);
  }

  showHint() {
    if (this.isAnimating || this.gameOver || this.isPaused) return;
    this.sound.playSfx("click");
    const move = this.board.findAnyMove();
    if (!move) return;
    if (this.isFogLevel) {
      this._revealInFog(move.pos1);
      this._revealInFog(move.pos2);
    }
    this.hintPair = [move.pos1, move.pos2];
    this.selected = null;
    if (this.isFogLevel) this.drawBoard();
    else this.drawOverlay();

    const layer = move.pos1[0];
    const ctx = this.fxCtx;
    ctx.strokeStyle = "#29b6f6";
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    move.path.forEach(([r, c], idx) => {
      const [px, py] = this.cellToCenter(r, c, layer);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }

  manualShuffle() {
    if (this.isAnimating || this.gameOver || this.isPaused || this.shufflesLeft <= 0) return;
    this.sound.playSfx("click");
    this.shufflesLeft -= 1;
    this._updateShuffleBtn();
    this.selected = null;
    this.hintPair = null;
    this.revealedTiles = [];
    this.board.shuffleRemaining();
    this.drawBoard();
  }
}

window.addEventListener("DOMContentLoaded", () => {
  window.app = new MahjongWebApp();
});
