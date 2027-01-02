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
    ["tile_8.png",  "➕", "#4527A0", "#EDE7F6"],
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
    ["tile_24.png", "!",  "#1565C0", "#E3F2FD"]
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
	  level_win: "win1.wav",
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
    this.atlas2TopLoaded = false;
    this.atlas2TopLoading = false;
    this.atlas2DirtLoaded = false;
    this.atlas2DirtLoading = false;
	this.atlas2AltLoaded = false;
    this.atlas2AltLoading = false;
    this.atlas3Loaded = false;
    this.atlas3Loading = false;
    this.atlas4Loaded = false;
    this.atlas4Loading = false;
    this.atlas5Loaded = false;
    this.atlas5Loading = false;
    this.atlas5TopLoaded = false;
    this.atlas5TopLoading = false;
    this.atlas5DirtLoaded = false;
    this.atlas5DirtLoading = false;
	this.atlas5AltLoaded = false;
    this.atlas5AltLoading = false;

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
    let pending = 0;
    const checkDone = () => {
      if (pending <= 0 && onReady) onReady();
    };

    const loadOne = (file, suffix, flagLoaded, flagLoading) => {
      if (this[flagLoaded] || this[flagLoading]) return;
      this[flagLoading] = true;
      pending++;
      const img = new Image();
      img.src = CONFIG.IMAGES_DIR + file;
      img.onload = () => {
        this._sliceAtlas(img, suffix, dpr, () => {
          this[flagLoaded] = true;
          this[flagLoading] = false;
          pending--;
          checkDone();
        });
      };
      img.onerror = () => {
        this[flagLoading] = false;
        pending--;
        checkDone();
      };
    };

    loadOne("atlas_2.png", "_1", "atlas2Loaded", "atlas2Loading");
    loadOne("atlas_2_2.png", "_1_top", "atlas2TopLoaded", "atlas2TopLoading");
    loadOne("atlas_2_dirt.png", "_1_dirt", "atlas2DirtLoaded", "atlas2DirtLoading");
	loadOne("atlas_type2.png", "_1_alt", "atlas2AltLoaded", "atlas2AltLoading");

    if (pending === 0 && onReady) onReady();
  }

  preloadAll(dpr, onReady) {
    const files = ["Back.png", "Back_notimer.png", "tile_back.png", "timer_bg.png", "timer_fill.png", "steam.png"];
    let left = files.length + 1;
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
    let pending = 0;
    const checkDone = () => {
      if (pending <= 0 && onReady) onReady();
    };

    const loadOne = (file, suffix, flagLoaded, flagLoading) => {
      if (this[flagLoaded] || this[flagLoading]) return;
      this[flagLoading] = true;
      pending++;
      const img = new Image();
      img.src = CONFIG.IMAGES_DIR + file;
      img.onload = () => {
        this._sliceAtlas(img, suffix, dpr, () => {
          this[flagLoaded] = true;
          this[flagLoading] = false;
          pending--;
          checkDone();
        });
      };
      img.onerror = () => {
        this[flagLoading] = false;
        pending--;
        checkDone();
      };
    };

    loadOne("atlas_5.png", "_4", "atlas5Loaded", "atlas5Loading");
    loadOne("atlas_5_2.png", "_4_top", "atlas5TopLoaded", "atlas5TopLoading");
    loadOne("atlas_5_dirt.png", "_4_dirt", "atlas5DirtLoaded", "atlas5DirtLoading");
	loadOne("atlas_5_alt.png", "_4_alt", "atlas5AltLoaded", "atlas5AltLoading");

    if (pending === 0 && onReady) onReady();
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

  generate(layersCount, numTypes, singleMoveOnly = false) {
    this.layersCount = layersCount;
    this.numTypes = Math.min(numTypes, CONFIG.TILE_TYPES.length);

    if (singleMoveOnly && layersCount === 1) {
      this.generateSingleMoveBoard(this.numTypes);
      return;
    }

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
  generateSingleMoveBoard(numTypes) {
    const total = this.rows * this.cols;
    const allIndices = Array.from({ length: CONFIG.TILE_TYPES.length }, (_, i) => i);
    const chosenTypes = shuffleArray(allIndices).slice(0, numTypes);

    const basePairs = [];
    for (let i = 0; i < total / 2; i++) {
      basePairs.push(chosenTypes[i % numTypes]);
    }
    const baseTiles = basePairs.concat(basePairs);

    let bestGrid = null;
    let bestScore = Infinity;

    for (let attempt = 0; attempt < 30; attempt++) {
      const grid = Array.from({ length: this.rows + 2 }, () => Array(this.cols + 2).fill(null));
      const pool = shuffleArray([...baseTiles]);
      this.grids = [grid];

      // Размещаем фишки так, чтобы одинаковые не стояли вплотную друг к другу
      for (let r = 1; r <= this.rows; r++) {
        for (let c = 1; c <= this.cols; c++) {
          let pickedIdx = -1;
          for (let i = 0; i < pool.length; i++) {
            const t = pool[i];
            if (grid[r - 1][c] !== t && grid[r][c - 1] !== t) {
              pickedIdx = i;
              break;
            }
          }
          if (pickedIdx === -1) pickedIdx = 0;
          grid[r][c] = pool[pickedIdx];
          pool.splice(pickedIdx, 1);
        }
      }

      // Оцениваем расклад: идеально, когда на старте 2..5 ходов (есть с чего начать, но быстро упрётся в 1 ход)
      const movesCount = this.countAvailableMoves();
      if (movesCount >= 2 && movesCount <= 5) {
        bestGrid = grid.map(row => [...row]);
        break;
      }

      if (movesCount >= 1) {
        const distFromIdeal = Math.abs(movesCount - 3);
        if (distFromIdeal < bestScore) {
          bestScore = distFromIdeal;
          bestGrid = grid.map(row => [...row]);
        }
      }
    }

    if (bestGrid) {
      this.grids = [bestGrid];
    } else {
      this.shuffleRemaining();
    }
    if (!this.findAnyMove()) {
      this.generateSingleMoveBoard(Math.max(4, Math.floor(numTypes / 2)));
    }
  }
  
  _hasMoveForCell(layer, r, c) {
    const t = this.grids[layer][r][c];
    if (t === null) return false;
    for (let rr = 1; rr <= this.rows; rr++) {
      for (let cc = 1; cc <= this.cols; cc++) {
        if (rr === r && cc === c) continue;
        if (this.grids[layer][rr][cc] === t) {
          if (this.findPath([layer, r, c], [layer, rr, cc])) return true;
        }
      }
    }
    return false;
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

    if ((r1 === r2 || c1 === c2) && this.isLineClear(l1, r1, c1, r2, c2)) {
      return [[r1, c1], [r2, c2]];
    }

    for (const [cr, cc] of [[r1, c2], [r2, c1]]) {
      if (grid[cr][cc] === null &&
          this.isLineClear(l1, r1, c1, cr, cc) &&
          this.isLineClear(l1, cr, cc, r2, c2)) {
        return [[r1, c1], [cr, cc], [r2, c2]];
      }
    }

    for (let r = 0; r <= this.rows + 1; r++) {
      if (r === r1 || r === r2) continue;
      if (grid[r][c1] === null && grid[r][c2] === null &&
          this.isLineClear(l1, r1, c1, r, c1) &&
          this.isLineClear(l1, r, c1, r, c2) &&
          this.isLineClear(l1, r, c2, r2, c2)) {
        return [[r1, c1], [r, c1], [r, c2], [r2, c2]];
      }
    }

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

  findAllMoves() {
    const moves = [];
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
            if (path) {
              moves.push({ pos1: coords[i], pos2: coords[j], path });
              if (moves.length >= 1 && this._stopAtFirstMove) return moves;
            }
          }
        }
      }
    }
    return moves;
  }

  findAnyMove() {
    this._stopAtFirstMove = true;
    const moves = this.findAllMoves();
    this._stopAtFirstMove = false;
    return moves.length > 0 ? moves[0] : null;
  }

  countAvailableMoves() {
    return this.findAllMoves().length;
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
	this.shakingTiles = [];
    this.dustClouds = [];
    this.activeBolt = null;
    this.sandFill = 0;
    this.sandDisplay = 0;
    this.sandMsgTimer = 0;
    this.sandRaf = null;
    this.sandLastTs = 0;
    this.shardsRaf = null;
    this.lastShardTs = 0;

    this._bindEvents();
	this._initTesterPanel();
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
      const names = ["Стандартные", "Мультик", "Гранит", "Малахит", "Первобытный", "Винтаж"];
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
    requestAnimationFrame(() => this._syncFxPosition());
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
  async deleteMahjongScore() {
    const mode = this.unlimitedTime ? "untimed" : "timed";
    const uid = this._getPlayerId();
    try {
      await fetch(`${this._getLbUrl()}/${mode}/${uid}.json`, { method: "DELETE" });
      return true;
    } catch (e) {
      return false;
    }
  }
    _renderMahjongLbRows(list) {
    if (!list || list.length === 0) {
      return `<div style="color:#90a4ae;padding:10px 0;font-size:14px;">Пока нет рекордов. Будьте первым!</div>`;
    }
    const myUid = this._getPlayerId();
    return list.map((item, idx) => {
      const medal = idx < 3
        ? `<span class="lb-medal lb-medal-${idx + 1}"></span>`
        : `<b>${idx + 1}.</b>`;
      const isMe = item.uid === myUid;
      return `<div style="display:flex;justify-content:space-between;align-items:center;padding:5px 8px;margin:3px 0;border-radius:5px;background:${isMe ? "rgba(0,230,118,0.16)" : "rgba(255,255,255,0.05)"};color:${isMe ? "#00e676" : "#eceff1"};font-size:13px;">
        <span>${medal} ${item.name} <small style="color:#80deea;">(ур.${item.level || 1})</small></span>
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
      <div style="display:flex;gap:6px;justify-content:center;width:100%;margin-bottom:8px;flex-wrap:wrap;">
        <input id="mj-player-name" type="text" maxlength="16" placeholder="Ваше имя..." value="${savedName}"
          style="padding:7px 10px;border-radius:6px;border:1px solid #607d8b;background:#263238;color:#fff;font-size:14px;width:165px;">
        <button id="mj-save-score" style="padding:7px 12px;font-size:13px;font-weight:bold;border:none;border-radius:6px;cursor:pointer;background:#ffb300;color:#111;">💾 Записать</button>
        <button id="mj-skip-score" style="padding:7px 12px;font-size:13px;font-weight:bold;border:none;border-radius:6px;cursor:pointer;background:#455a64;color:#fff;">🚫 Не сохранять</button>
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
      const sb = m.querySelector("#mj-save-score");
      if (sb) sb.textContent = "✅ Сохранено";
    }
    refresh();

    const skipBtn = m.querySelector("#mj-skip-score");
    if (skipBtn) {
      skipBtn.onclick = () => {
        this.sound.playSfx("click");
        skipBtn.textContent = "🚫 Не сохранять";
        skipBtn.disabled = true;
        const sb = m.querySelector("#mj-save-score");
        if (sb) { sb.textContent = "💾 Записать"; sb.disabled = true; }
      };
    }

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
    const twoLayerLevels =[11, 15, 20];
    const isTwoLayers = twoLayerLevels.includes(level);

    if (level <= 10) {
      return {
        layers: 1,
        numTypes,
        timeSec: Math.max(45, 160 - (level - 1) * 11) + fogBonus + this.sessionTimeBonus,
        isFog,
        singleMoveOnly: false
      };
    }

    if (isTwoLayers) {
      return {
        layers: 2,
        numTypes,
        timeSec: Math.max(270, 440 - (level - 11) * 15) + fogBonus + this.sessionTimeBonus,
        isFog,
        singleMoveOnly: false
      };
    }

    return {
      layers: 1,
      numTypes,
      timeSec: Math.max(60, 150 - (level - 11) * 9) + fogBonus + this.sessionTimeBonus,
      isFog,
      singleMoveOnly: true
    };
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
    this.board.generate(params.layers, params.numTypes, params.singleMoveOnly);
    this.shufflesLeft = CONFIG.MAX_MANUAL_SHUFFLES; 
        // После 11 уровня на однослойных полях случайно выбираем ОДИН стиль атласа на весь уровень:
    // "normal" (обычный), "top" (_2) или "dirt" (_dirt)
    // На уровнях 1–10 для стиля "Гранит" (2) — случайно normal или alt (atlas_type2.png)
    if (params.layers === 1 && level > 11) {
      const modes = ["normal", "top", "dirt"];
      this.singleLayerAtlasMode = modes[Math.floor(Math.random() * modes.length)];
    } else if (level <= 10) {
      this.singleLayerAtlasMode = Math.random() < 0.5 ? "normal" : "alt";
    } else {
      this.singleLayerAtlasMode = "normal";
    }
    this._updateShuffleBtn();
    this._updateHud();
    this._syncFxPosition();
    this._fitViewport();
    this.drawBoard();
    this._startTimer();
  }
    _updateHud() {
	const infoEl = document.getElementById("info-lbl");
    const fogEl = document.getElementById("fog-lbl"); 	
    if (infoEl) infoEl.textContent = `Ур: ${this.level}/${CONFIG.MAX_LEVELS} | Очки: ${this.score}`;
    if (fogEl) {
      fogEl.classList.toggle("hidden", !this.isFogLevel);
      fogEl.textContent = `🌫 Туман: ${this.revealedTiles.length}/${CONFIG.FOG_MAX_OPEN}`;
    }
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
    const shift = this.board.layersCount > 1 ? -3 * layer : 0;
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

    const suffixMap = { 1: "", 2: "_1", 3: "_2", 4: "_3", 5: "_4" };
    let suffix = suffixMap[this.tileStyle] || "";
    if (this.board.layersCount > 1) {
      if (this.tileStyle === 2) suffix = layer === 0 && this.assets.atlas2DirtLoaded ? "_1_dirt" : (layer > 0 && this.assets.atlas2TopLoaded ? "_1_top" : "_1");
      else if (this.tileStyle === 5) suffix = layer === 0 && this.assets.atlas5DirtLoaded ? "_4_dirt" : (layer > 0 && this.assets.atlas5TopLoaded ? "_4_top" : "_4");
        } else if (this.level > 11) {
      if (this.tileStyle === 2) suffix = this.singleLayerAtlasMode === "top" ? "_1_top" : (this.singleLayerAtlasMode === "dirt" ? "_1_dirt" : "_1");
      else if (this.tileStyle === 5) suffix = this.singleLayerAtlasMode === "top" ? "_4_top" : (this.singleLayerAtlasMode === "dirt" ? "_4_dirt" : "_4");
    } else if (this.tileStyle === 2 && this.singleLayerAtlasMode === "alt" && this.assets.atlas2AltLoaded) {
      suffix = "_1_alt";
    }

    const imgName = this.tileStyle > 0 ? fn.replace(".png", `${suffix}.png`) : null;
    const tileImg = imgName ? this.assets.getTile(imgName) : null;

    // Специальный эффект для Винтажа (5): пшик пара + вылет шестерёнок steam.png
    if (this.tileStyle === 5) {
      const cx = x1 + tw / 2;
      const cy = y1 + th / 2;
      const gearImg = this.assets.get("steam.png");

            // 1. Пар из щелей по периметру фишки (14 струек)
      const perim = 14;
      for (let i = 0; i < perim; i++) {
        if (this.dustClouds.length > 60) break;
        let px, py, vx, vy;
        if (i < 5) {
          // верхняя грань — влево
          px = x1 + (i / 5) * tw;
          py = y1 + 2;
          vx = (Math.random() - 0.3) * 30;
          vy = -45 - Math.random() * 45;
        } else if (i < 9) {
          // правая грань — вниз
          px = x1 + tw - 2;
          py = y1 + ((i - 5) / 4) * th;
          vx = 30 + Math.random() * 35;
          vy = (Math.random() - 0.5) * 25;
        } else if (i < 12) {
          // нижняя грань — вправо
          px = x1 + ((i - 9) / 3) * tw;
          py = y1 + th - 2;
          vx = (Math.random() - 0.5) * 25;
          vy = 30 + Math.random() * 35;
        } else {
          // левая грань — вверх
          px = x1 + 2;
          py = y1 + ((i - 12) / 2) * th;
          vx = -30 - Math.random() * 35;
          vy = -35 - Math.random() * 35;
        }
        this.dustClouds.push({
          x: px + (Math.random() - 0.5) * 6,
          y: py + (Math.random() - 0.5) * 6,
          vx,
          vy,
          r: 7 + Math.random() * 6,
          grow: 28 + Math.random() * 14,
          life: 1.0,
          decay: 1.7 + Math.random() * 0.5,
          shade: Math.random() < 0.6 ? "rgba(255, 250, 240," : "rgba(225, 215, 200,"
        });
      }

      // 2. Разлёт 5 мелких крутящихся шестерёнок steam.png
      if (gearImg) {
        for (let i = 0; i < 5; i++) {
          const gSize = 14 + Math.random() * 10;
          this.shards.push({
            x: cx + (Math.random() - 0.5) * 20,
            y: cy + (Math.random() - 0.5) * 20,
            w: gSize,
            h: gSize,
            sx: 0,
            sy: 0,
            sWidth: gearImg.width,
            sHeight: gearImg.height,
            img: gearImg,
            bg: bgCol,
            fg: fgCol,
            vx: (Math.random() - 0.5) * 240,
            vy: -110 - Math.random() * 130,
            angle: Math.random() * Math.PI * 2,
            vAngle: (Math.random() < 0.5 ? 1 : -1) * (6 + Math.random() * 8),
            life: 1.0,
            decay: 0.85 + Math.random() * 0.25
          });
        }
      }

      this._ensureFxLoop();
      return;
    }

	const cols = 4, rows = 5;
    const sw = tw / cols, sh = th / rows;

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const px = x1 + col * sw;
        const py = y1 + row * sh;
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
          decay: 0.65 + Math.random() * 0.25
        });
      }
    }

        this._ensureFxLoop();
  }

  _ensureFxLoop() {
    if (this.shardsRaf) return;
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
        s.vy += 680 * dt;
        s.angle += s.vAngle * dt;
        s.life -= s.decay * dt;
        if (s.life <= 0 || s.y > this.logicalH + 40) {
          this.shards.splice(i, 1);
        }
      }

      for (let i = this.shakingTiles.length - 1; i >= 0; i--) {
        const st = this.shakingTiles[i];
        st.timer -= dt;
        if (st.timer <= 0) {
          this.spawnGraniteDust(st.pos, st.pos);
          this.shakingTiles.splice(i, 1);
        }
      }

      for (let i = this.dustClouds.length - 1; i >= 0; i--) {
        const d = this.dustClouds[i];
        const turbX = Math.sin(d.y * 0.04 + d.life * 8) * 9;
        const turbY = Math.cos(d.x * 0.04 + d.life * 8) * 9;
        d.x += (d.vx + turbX) * dt;
        d.y += (d.vy + turbY) * dt;
        d.vx *= 0.92;
        d.vy *= 0.92;
        d.r += d.grow * dt;
        d.life -= d.decay * dt;
        if (d.life <= 0) this.dustClouds.splice(i, 1);
      }

      this.drawOverlay();
      if (this.shards.length > 0 || this.shakingTiles.length > 0 || this.dustClouds.length > 0) {
        this.shardsRaf = requestAnimationFrame(tick);
      } else {
        this.shardsRaf = null;
      }
    };
    this.shardsRaf = requestAnimationFrame(tick);
  }

  
  startGraniteImpact(pos1, pos2, tileId1, tileId2) {
    const items = [
      { pos: pos1, tileId: tileId1 },
      { pos: pos2, tileId: tileId2 }
    ];

    for (const { pos, tileId } of items) {
      const [layer, r, c] = pos;
      const [x1, y1] = this.cellToRect(r, c, layer);
      const [fn, emoji, fgCol, bgCol] = CONFIG.TILE_TYPES[tileId];

      let suffix = this.tileStyle === 5 ? "_4" : "_1";
      if (this.tileStyle === 5) {
        if (this.board.layersCount > 1) {
          suffix = layer === 0 && this.assets.atlas5DirtLoaded ? "_4_dirt" : (layer > 0 && this.assets.atlas5TopLoaded ? "_4_top" : "_4");
        } else if (this.level > 11) {
          if (this.singleLayerAtlasMode === "top" && this.assets.atlas5TopLoaded) suffix = "_4_top";
          else if (this.singleLayerAtlasMode === "dirt" && this.assets.atlas5DirtLoaded) suffix = "_4_dirt";
        } else if (this.level <= 10 && this.singleLayerAtlasMode === "alt" && this.assets.atlas5AltLoaded) {
          suffix = "_4_alt";
        }
      } else {

        if (this.board.layersCount > 1) {
          suffix = layer === 0 && this.assets.atlas2DirtLoaded ? "_1_dirt" : (layer > 0 && this.assets.atlas2TopLoaded ? "_1_top" : "_1");
            } else if (this.level > 11) {
      if (this.tileStyle === 2) suffix = this.singleLayerAtlasMode === "top" ? "_1_top" : (this.singleLayerAtlasMode === "dirt" ? "_1_dirt" : "_1");
      else if (this.tileStyle === 5) suffix = this.singleLayerAtlasMode === "top" ? "_4_top" : (this.singleLayerAtlasMode === "dirt" ? "_4_dirt" : "_4");
    } else if (this.tileStyle === 2 && this.singleLayerAtlasMode === "alt" && this.assets.atlas2AltLoaded) {
      suffix = "_1_alt";
    }

      }

      const tileImg = this.assets.getTile(fn.replace(".png", `${suffix}.png`));
      this.shakingTiles.push({
        x: x1,
        y: y1,
        pos,
        tileId,
        tileImg,
        emoji,
        fgCol,
        bgCol,
        timer: 0.32,
        duration: 0.32
      });
    }
  }

    spawnGraniteDust(pos1, pos2) {
    for (const [layer, r, c] of [pos1, pos2]) {
      const [x1, y1] = this.cellToRect(r, c, layer);
      const tw = CONFIG.TILE_W;
      const th = CONFIG.TILE_H;

      if (this.tileStyle === 5) {
        // Винтаж: пар из щелей по периметру фишки
        const perim = 14;
        for (let i = 0; i < perim; i++) {
          if (this.dustClouds.length > 60) break;
          let px, py, vx, vy;
          if (i < 5) {
            px = x1 + (i / 5) * tw;
            py = y1 + 2;
            vx = (Math.random() - 0.3) * 30;
            vy = -45 - Math.random() * 45;
          } else if (i < 9) {
            px = x1 + tw - 2;
            py = y1 + ((i - 5) / 4) * th;
            vx = 30 + Math.random() * 35;
            vy = (Math.random() - 0.5) * 25;
          } else if (i < 12) {
            px = x1 + ((i - 9) / 3) * tw;
            py = y1 + th - 2;
            vx = (Math.random() - 0.5) * 25;
            vy = 30 + Math.random() * 35;
          } else {
            px = x1 + 2;
            py = y1 + ((i - 12) / 2) * th;
            vx = -30 - Math.random() * 35;
            vy = -35 - Math.random() * 35;
          }
          this.dustClouds.push({
            x: px + (Math.random() - 0.5) * 6,
            y: py + (Math.random() - 0.5) * 6,
            vx,
            vy,
            r: 7 + Math.random() * 6,
            grow: 28 + Math.random() * 14,
            life: 1.0,
            decay: 1.7 + Math.random() * 0.5,
            shade: Math.random() < 0.6 ? "rgba(255, 250, 240," : "rgba(225, 215, 200,"
          });
        }
      } else {
        // Гранит: пыль из центра (как было)
        const cx = x1 + tw / 2;
        const cy = y1 + th / 2;
        for (let i = 0; i < 8; i++) {
          if (this.dustClouds.length > 40) break;
          const ang = (Math.PI * 2 * i) / 8 + (Math.random() - 0.5) * 0.5;
          const speed = 25 + Math.random() * 55;
          this.dustClouds.push({
            x: cx + (Math.random() - 0.5) * 18,
            y: cy + (Math.random() - 0.5) * 18,
            vx: Math.cos(ang) * speed,
            vy: Math.sin(ang) * speed - 12,
            r: 8 + Math.random() * 8,
            grow: 22 + Math.random() * 14,
            life: 1.0,
            decay: 2.1 + Math.random() * 0.5,
            shade: Math.random() < 0.5 ? "rgba(180, 175, 168," : "rgba(130, 126, 120,"
          });
        }
      }
    }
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
      this.drawBoard();
      return;
    }

    this.hintPair = null;
    this.sound.playSfx(`click_${this.tileStyle}`);

    const fogChanged = this.isFogLevel ? this._revealInFog(clickedPos) : false;
    if (fogChanged) this._updateHud();

    if (!this.selected) {
      this.selected = clickedPos;
      this.drawBoard();
      return;
    }

    if (this._samePos(this.selected, clickedPos)) {
      this.selected = null;
      this.drawBoard();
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
      this.drawBoard();
    }

  }

    drawGear(ctx, x, y, radius, teeth, angle, fillColor, strokeColor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const innerR = radius * 0.76, step = (Math.PI * 2) / teeth;
    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a0 = i * step, a1 = a0 + step * 0.22, a2 = a0 + step * 0.5, a3 = a0 + step * 0.72;
      i === 0 ? ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR) : ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      ctx.lineTo(Math.cos(a1) * radius, Math.sin(a1) * radius);
      ctx.lineTo(Math.cos(a2) * radius, Math.sin(a2) * radius);
      ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
    }
    ctx.closePath();
    ctx.fillStyle = fillColor;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = strokeColor;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.2, 0, Math.PI * 2);
    ctx.fillStyle = "#2b1d0e";
    ctx.fill();
    ctx.restore();
  }

  drawLightningPath(path, layer) {
    const ctx = this.fxCtx;
    const pts = path.map(([r, c]) => this.cellToCenter(r, c, layer));
	    // Случайный из 4 эффектов для стиля "Малахит" (3)
    if (this.tileStyle === 3 && pts.length >= 2) {
      const mode = (this.activeBolt && this.activeBolt.malachiteType) || 0;
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      const strokePts = (col, w, dy = 0) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = w;
        ctx.beginPath();
        pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py + dy) : ctx.lineTo(px, py + dy)));
        ctx.stroke();
      };

      if (mode === 0) {
        // 1. Золотая филигрань с изумрудной сердцевиной (Клуазоне)
        strokePts("rgba(0, 40, 25, 0.55)", 11, 2);
        strokePts("#00695c", 8);
        strokePts("#00e676", 4);
        strokePts("#ffd54f", 1.8);
        pts.forEach(([px, py], i) => {
          const r = (i === 0 || i === pts.length - 1) ? 8 : 5.5;
          ctx.fillStyle = "#ffd54f";
          ctx.beginPath(); ctx.arc(px, py, r + 2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#00897b";
          ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#b9f6ca";
          ctx.beginPath(); ctx.arc(px - r * 0.3, py - r * 0.3, r * 0.32, 0, Math.PI * 2); ctx.fill();
        });
      } else if (mode === 1) {
        // 2. Восточная ало-золотая шёлковая лента с медальонами
        strokePts("rgba(40, 10, 10, 0.5)", 11, 2);
        strokePts("#ffd54f", 9);
        strokePts("#c62828", 5.5);
        strokePts("#ff8a80", 1.5, -0.5);
        [pts[0], pts[pts.length - 1]].forEach(([px, py]) => {
          ctx.fillStyle = "#ffd54f";
          ctx.beginPath(); ctx.arc(px, py, 10, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#b71c1c";
          ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "#ffd54f";
          ctx.lineWidth = 1.5;
          ctx.strokeRect(px - 3, py - 3, 6, 6);
        });
      } else if (mode === 2) {
        // 3. Нефритовый поток ци с золотыми искрами
        strokePts("rgba(0, 230, 118, 0.32)", 13);
        strokePts("#1de9b6", 5);
        strokePts("#e0f2f1", 2);
        for (let i = 0; i < pts.length - 1; i++) {
          const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
          for (let s = 0; s < 5; s++) {
            const t = Math.random();
            const sx = x1 + (x2 - x1) * t + (Math.random() - 0.5) * 20;
            const sy = y1 + (y2 - y1) * t + (Math.random() - 0.5) * 20;
            ctx.fillStyle = Math.random() < 0.6 ? "#ffd54f" : "#69f0ae";
            ctx.beginPath(); ctx.arc(sx, sy, 1.5 + Math.random() * 2, 0, Math.PI * 2); ctx.fill();
          }
        }
      } else {
        // 4. Золотой луч с лепестками сакуры и пыльцой
        strokePts("rgba(255, 183, 77, 0.35)", 10);
        strokePts("#ffca28", 4);
        strokePts("#fff8e1", 1.5);
        for (let i = 0; i < pts.length - 1; i++) {
          const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
          for (let s = 0; s < 4; s++) {
            const t = Math.random();
            const px = x1 + (x2 - x1) * t + (Math.random() - 0.5) * 24;
            const py = y1 + (y2 - y1) * t + (Math.random() - 0.5) * 24;
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(Math.random() * Math.PI * 2);
            ctx.fillStyle = Math.random() < 0.75 ? "#f48fb1" : "#ffd54f";
            ctx.beginPath();
            ctx.ellipse(0, 0, 4.5, 2.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      }

      ctx.restore();
      return;
    }

    if (this.tileStyle === 5 && pts.length >= 2) {
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      const drawLine = (col, w, dy = 0) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = w;
        ctx.beginPath();
        pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py + dy) : ctx.lineTo(px, py + dy)));
        ctx.stroke();
      };
      drawLine("rgba(35, 20, 8, 0.55)", 10, 2);
      drawLine("#5d4037", 8);
      drawLine("#d4af37", 4.5);
      drawLine("#fff8dc", 1.5, -0.5);
      const gearImg = this.assets.get("steam.png");
      const spin = this.fxEnabled ? performance.now() * 0.008 : 0;
      pts.forEach(([px, py], i) => {
        const end = i === 0 || i === pts.length - 1;
        const dir = i % 2 === 0 ? 1 : -1;
        const angle = spin * dir * (end ? 1 : 1.3);

        if (gearImg) {
          const size = end ? 30 : 22;
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(angle);
          ctx.drawImage(gearImg, -size / 2, -size / 2, size, size);
          ctx.restore();
        } else {
          this.drawGear(ctx, px, py, end ? 13 : 10, end ? 10 : 8, angle, end ? "#eab308" : "#cd7f32", end ? "#5c3a12" : "#3e2723");
        }
      });
      ctx.restore();
      return;
    }
    if (pts.length < 2) return;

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

    drawBoltLine(glowColor, 11, 0.35);
    drawBoltLine(mainColor, 5, 1);
    drawBoltLine("#ffffff", 2, 1);
    ctx.globalAlpha = 1;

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
    this.activeBolt = { path, layer: pos1[0], malachiteType: Math.floor(Math.random() * 4) };

    const t1 = this.board.grids[pos1[0]][pos1[1]][pos1[2]];
    const t2 = this.board.grids[pos2[0]][pos2[1]][pos2[2]];

    // Тряску запускаем СРАЗУ, параллельно с молнией
    if (this.fxEnabled && (this.tileStyle === 2 || this.tileStyle === 5) && t1 !== null && t2 !== null) {
      this.startGraniteImpact(pos1, pos2, t1, t2);
      this._ensureFxLoop();
    }

    if (fogChanged) this.drawBoard();
    else this.drawOverlay();

    let crackleTimer = null;
    if (this.fxEnabled) {
      crackleTimer = setInterval(() => {
        if (!this.isPaused && this.activeBolt) this.drawOverlay();
      }, 55);
    }

    setTimeout(() => {
      if (crackleTimer) clearInterval(crackleTimer);
      this.activeBolt = null;

      if (!(this.fxEnabled && (this.tileStyle === 2 || this.tileStyle === 5) && t1 !== null && t2 !== null)) {
        this.spawnTileShatter(pos1[0], pos1[1], pos1[2]);
        this.spawnTileShatter(pos2[0], pos2[1], pos2[2]);
      }

      this.board.grids[pos1[0]][pos1[1]][pos1[2]] = null;
      this.board.grids[pos2[0]][pos2[1]][pos2[2]] = null;


    
      this.revealedTiles = this.revealedTiles.filter(p => !this._samePos(p, pos1) && !this._samePos(p, pos2));
      this.selected = null;
      this.score += 10 * this.level;
	  this._updateHud();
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
              if (this.sandFill > 0) this.sandFill = Math.max(0, this.sandFill - 2.5 * dt);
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
        this._updateHud();

        if (this.level >= CONFIG.MAX_LEVELS) {
          this.showEndGameWithLeaderboard(
            "Победа!",
            `Вы прошли все ${CONFIG.MAX_LEVELS} уровней!\nФинальный счёт: ${this.score}`,
            this.level,
            () => {
              this.sessionTimeBonus = 0;
              this.showMainMenu();
            }
          );
        } else {
          const nextLvl = this.level + 1;
          const bonusText = this.unlimitedTime ? "" : `\nБонус за время: +${bonus} очков`;
          const bonusGame = (window.WEB_MINIGAMES || []).find(g => g.triggerAfterLevel === this.level);

                  this.showModal(
            `Уровень ${this.level} пройден!`,
            `Текущий счёт: ${this.score}${bonusText}`,
            () => {
              if (bonusGame && typeof bonusGame.launch === "function") {
                try {
                  bonusGame.launch(this.sound, (won, bonusSec) => {
                    if (won && bonusSec > 0) this.sessionTimeBonus += bonusSec;
                    this.startLevel(nextLvl);
                  });
                } catch (err) {
                  console.error("Ошибка запуска мини-игры:", err);
                  document.getElementById("minigame-modal")?.classList.add("hidden");
                  this.startLevel(nextLvl);
                }
              } else {
                this.startLevel(nextLvl);
              }
            }
          );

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
    }, 340);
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
	if (this.isFogLevel) this._updateHud();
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
	this._updateHud();
    this.board.shuffleRemaining();
    this.drawBoard();
  } // <-- закрываем manualShuffle()
	
  drawBoard() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.logicalW, this.logicalH);

    // Фон игрового поля
    ctx.fillStyle = "#16242f";
    ctx.fillRect(0, 0, this.logicalW, this.logicalH);

    const tileBack = this.assets.get("tile_back.png");

    for (let layer = 0; layer < this.board.layersCount; layer++) {
      for (let r = 1; r <= CONFIG.ROWS; r++) {
        for (let c = 1; c <= CONFIG.COLS; c++) {
          const tileId = this.board.grids[layer][r][c];
          if (tileId === null) continue;

          const [x1, y1] = this.cellToRect(r, c, layer);
          const pos = [layer, r, c];
          const isHiddenByFog = this.isFogLevel && !this._hasPos(this.revealedTiles, pos);
          const isAccessible = this.board.isTileAccessible(layer, r, c);
          const isLayeredAtlas = (this.tileStyle === 2 || this.tileStyle === 3 || this.tileStyle === 5);
          const isSelected = this._samePos(this.selected, pos);
          const drawX = isSelected ? x1 + 2 : x1;
          const drawY = isSelected ? y1 + 3 : y1;

          // Тень рисуем только для обычных стилей (для Гранита, Винтажа и вдавленной фишки убираем)
          if (!isLayeredAtlas && !isSelected) {

            ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
            ctx.beginPath();
            ctx.roundRect(x1 + 3, y1 + 4, CONFIG.TILE_W, CONFIG.TILE_H, 6);
            ctx.fill();
          }


          if (isHiddenByFog) {
            if (tileBack) {
              ctx.drawImage(tileBack, x1, y1, CONFIG.TILE_W, CONFIG.TILE_H);
            } else {
              ctx.fillStyle = "#37474f";
              ctx.beginPath();
              ctx.roundRect(x1, y1, CONFIG.TILE_W, CONFIG.TILE_H, 6);
              ctx.fill();
              ctx.strokeStyle = "#546e7a";
              ctx.lineWidth = 2;
              ctx.stroke();
            }
          } else {
            const [fn, emoji, fgCol, bgCol] = CONFIG.TILE_TYPES[tileId];
            const suffixMap = { 1: "", 2: "_1", 3: "_2", 4: "_3", 5: "_4" };
            let suffix = suffixMap[this.tileStyle] || "";

            if (this.board.layersCount > 1) {
              // Двухслойные уровни: низ — dirt, верх — _2
              if (this.tileStyle === 2) {
                if (layer === 0 && this.assets.atlas2DirtLoaded) suffix = "_1_dirt";
                else if (layer > 0 && this.assets.atlas2TopLoaded) suffix = "_1_top";
              } else if (this.tileStyle === 5) {
                if (layer === 0 && this.assets.atlas5DirtLoaded) suffix = "_4_dirt";
                else if (layer > 0 && this.assets.atlas5TopLoaded) suffix = "_4_top";
              }
                        } else if (this.level > 11) {
              // Однослойные уровни после 11-го: весь уровень в одном выбранном стиле
              if (this.tileStyle === 2) {
                if (this.singleLayerAtlasMode === "top" && this.assets.atlas2TopLoaded) suffix = "_1_top";
                else if (this.singleLayerAtlasMode === "dirt" && this.assets.atlas2DirtLoaded) suffix = "_1_dirt";
              } else if (this.tileStyle === 5) {
                if (this.singleLayerAtlasMode === "top" && this.assets.atlas5TopLoaded) suffix = "_4_top";
                else if (this.singleLayerAtlasMode === "dirt" && this.assets.atlas5DirtLoaded) suffix = "_4_dirt";
              }
            } else if (this.level <= 10 && this.singleLayerAtlasMode === "alt") {
              if (this.tileStyle === 2 && this.assets.atlas2AltLoaded) suffix = "_1_alt";
              else if (this.tileStyle === 5 && this.assets.atlas5AltLoaded) suffix = "_4_alt";
            }



            const imgName = this.tileStyle > 0 ? fn.replace(".png", `${suffix}.png`) : null;
            const tileImg = imgName ? this.assets.getTile(imgName) : null;

            if (tileImg) {
              ctx.drawImage(tileImg, drawX, drawY, CONFIG.TILE_W, CONFIG.TILE_H);
            } else {
              ctx.fillStyle = bgCol;
              ctx.beginPath();
              ctx.roundRect(drawX, drawY, CONFIG.TILE_W, CONFIG.TILE_H, 6);
              ctx.fill();

              ctx.strokeStyle = fgCol;
              ctx.lineWidth = 2;
              ctx.stroke();

              ctx.font = "28px sans-serif";
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              ctx.fillStyle = fgCol;
              ctx.fillText(emoji, drawX + CONFIG.TILE_W / 2, drawY + CONFIG.TILE_H / 2 + 2);
            }

            if (isSelected) {
              ctx.fillStyle = "rgba(0, 0, 0, 0.16)";
              ctx.beginPath();
              ctx.roundRect(drawX, drawY, CONFIG.TILE_W, CONFIG.TILE_H, 6);
              ctx.fill();
            }
          }

          // Затемнение закрытых нижних фишек (для Гранита и Винтажа не накладываем)
          if (!isAccessible && !isLayeredAtlas) {
            ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
            ctx.beginPath();
            ctx.roundRect(x1, y1, CONFIG.TILE_W, CONFIG.TILE_H, 6);
            ctx.fill();
          }
        }
      }
    }

    this.drawOverlay();
  }


  drawOverlay() {
    const ctx = this.fxCtx;
    ctx.clearRect(0, 0, this.logicalW, this.logicalH);

    
    // Рамки подсказки
    if (this.hintPair) {
      for (const [layer, r, c] of this.hintPair) {
        const [x1, y1] = this.cellToRect(r, c, layer);
        ctx.strokeStyle = "#29b6f6";
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.roundRect(x1 - 1, y1 - 1, CONFIG.TILE_W + 2, CONFIG.TILE_H + 2, 7);
        ctx.stroke();
      }
    }

        // Трясущиеся каменные/винтажные фишки перед разрушением (с плавным исчезновением в конце)
    for (const st of this.shakingTiles) {
      const mag = (st.timer / st.duration) * 4.5;
      const ox = (Math.random() - 0.5) * 2 * mag;
      const oy = (Math.random() - 0.5) * 2 * mag;
      const x = st.x + ox;
      const y = st.y + oy;

      // Плавное исчезновение в последние 0.08 сек
      let alpha = 1;
      if (st.timer < 0.08) alpha = Math.max(0, st.timer / 0.08);
      ctx.save();
      ctx.globalAlpha = alpha;

      if (st.tileImg) {
        ctx.drawImage(st.tileImg, x, y, CONFIG.TILE_W, CONFIG.TILE_H);
      } else {
        ctx.fillStyle = st.bgCol;
        ctx.beginPath();
        ctx.roundRect(x, y, CONFIG.TILE_W, CONFIG.TILE_H, 6);
        ctx.fill();
      }
            ctx.restore();
    }

    // Молния соединения (рисуется ПОВЕРХ трясущихся фишек, чтобы шестерёнки были видны)
    if (this.activeBolt) {
      this.drawLightningPath(this.activeBolt.path, this.activeBolt.layer);
    }

  
	    // Верхняя шкала песка во всю ширину поля
    if (!this.unlimitedTime) {
      const bx = CONFIG.MARGIN;
      const barW = CONFIG.COLS * (CONFIG.TILE_W + CONFIG.GAP) - CONFIG.GAP;
      const barH = 12;
      const by = 14;

      ctx.save();
      ctx.fillStyle = "rgba(12, 20, 28, 0.88)";
      ctx.beginPath();
      ctx.roundRect(bx, by, barW, barH, 7);
      ctx.fill();

      ctx.strokeStyle = "rgba(255, 213, 79, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      const ratio = Math.max(0, Math.min(1, this.sandDisplay / 100));
      const fillW = Math.round((barW - 4) * ratio);
      if (fillW > 0) {
        const grad = ctx.createLinearGradient(bx, by, bx + barW, by);
        grad.addColorStop(0, "#ffb300");
        grad.addColorStop(1, "#ffe082");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(bx + 2, by + 2, fillW, barH - 4, 5);
        ctx.fill();
      }

      if (this.sandMsgTimer > 0) {
        ctx.font = "bold 15px sans-serif";
        ctx.fillStyle = "#00e676";
        ctx.textAlign = "center";
        ctx.fillText("⏳ +20 сек!", this.logicalW / 2, by + barH + 17);
      }
      ctx.restore();
    }

    // Мягкий дым через радиальные градиенты
    for (const d of this.dustClouds) {
      const alpha = Math.max(0, d.life * 0.55);
      if (alpha <= 0.01) continue;
      const grad = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r);
      grad.addColorStop(0, `rgba(255, 250, 240, ${alpha.toFixed(3)})`);
      grad.addColorStop(0.45, `rgba(235, 225, 215, ${(alpha * 0.55).toFixed(3)})`);
      grad.addColorStop(1, `rgba(210, 200, 190, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }

	// Осколки при разрушении фишек
    for (const s of this.shards) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, s.life);
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      if (s.img) {
        ctx.drawImage(s.img, s.sx, s.sy, s.sWidth, s.sHeight, -s.w / 2, -s.h / 2, s.w, s.h);
      } else {
        ctx.fillStyle = s.bg;
        ctx.fillRect(-s.w / 2, -s.h / 2, s.w, s.h);
      }
      ctx.restore();
    }
  }	
	  _initTesterPanel() {
    this.devMode = false;
    const panel = document.createElement("div");
    panel.id = "dev-tester-panel";
    panel.style.cssText = `
      position: fixed;
      top: 10px;
      right: 10px;
      z-index: 99999;
      background: rgba(18, 26, 36, 0.95);
      border: 2px solid #ffb300;
      border-radius: 10px;
      padding: 10px;
      color: #fff;
      font-family: sans-serif;
      font-size: 12px;
      width: 245px;
      box-shadow: 0 6px 20px rgba(0,0,0,0.6);
      display: none;
    `;

    let levelBtns = "";
    for (let i = 1; i <= CONFIG.MAX_LEVELS; i++) {
      const isFog = i % 5 === 0;
      const is2L = [11, 15, 20].includes(i);
      const bg = is2L ? "#8e24aa" : (isFog ? "#00838f" : "#37474f");
      levelBtns += `<button data-lvl="${i}" style="padding:4px 0;background:${bg};color:#fff;border:none;border-radius:4px;cursor:pointer;font-weight:bold;">${i}</button>`;
    }

    panel.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <b style="color:#ffd54f;">🛠 Режим тестировщика</b>
        <button id="dev-close" style="background:none;border:none;color:#ff5252;font-weight:bold;cursor:pointer;font-size:14px;">✕</button>
      </div>
      <div style="margin-bottom:4px;color:#b0bec5;">Переход на уровень <span style="color:#80deea;">(туман)</span> / <span style="color:#ce93d8;">(2 слоя)</span>:</div>
      <div id="dev-levels-grid" style="display:grid;grid-template-columns:repeat(5, 1fr);gap:4px;margin-bottom:8px;">
        ${levelBtns}
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;">
        <button id="dev-win-lvl" style="padding:6px;background:#2e7d32;color:#fff;border:none;border-radius:5px;cursor:pointer;font-weight:bold;">⚡ Пройти ур.</button>
        <button id="dev-add-time" style="padding:6px;background:#1565c0;color:#fff;border:none;border-radius:5px;cursor:pointer;font-weight:bold;">⏱ +60 сек</button>
        <button id="dev-add-shuf" style="padding:6px;background:#ef6c00;color:#fff;border:none;border-radius:5px;cursor:pointer;font-weight:bold;">🔀 +5 меш.</button>
        <button id="dev-toggle-fog" style="padding:6px;background:#455a64;color:#fff;border:none;border-radius:5px;cursor:pointer;font-weight:bold;">🌫 Туман вкл/выкл</button>
        <button id="dev-del-score" style="grid-column:1 / -1;padding:6px;background:#c62828;color:#fff;border:none;border-radius:5px;cursor:pointer;font-weight:bold;">🗑 Удалить мой рекорд</button>
      </div>
    `;

    document.body.appendChild(panel);

    panel.querySelector("#dev-close").onclick = () => this.toggleDevMode(false);

    panel.querySelector("#dev-levels-grid").onclick = (e) => {
      const lvl = Number(e.target.dataset.lvl);
      if (!lvl) return;
      this.sound.playSfx("click");
      document.querySelectorAll(".modal").forEach(m => {
        if (m.id !== "pause-modal" && m.id !== "bonus-list-modal") m.remove();
      });
      document.getElementById("pause-modal")?.classList.add("hidden");
      document.getElementById("bonus-list-modal")?.classList.add("hidden");
      this._showScreen("game-screen");
      this.startLevel(lvl);
    };

        panel.querySelector("#dev-win-lvl").onclick = () => {
      if (this.gameOver) return;
      for (let l = 0; l < this.board.layersCount; l++) {
        for (let r = 1; r <= CONFIG.ROWS; r++) {
          for (let c = 1; c <= CONFIG.COLS; c++) {
            this.board.grids[l][r][c] = null;
          }
        }
      }
      this.drawBoard();
      clearInterval(this.timerInterval);
      this.sound.playSfx("level_up");
      const bonus = this.unlimitedTime ? 0 : this.timeLeft * 2;
      this.score += bonus;
      this._updateHud();

      if (this.level >= CONFIG.MAX_LEVELS) {
        this.showEndGameWithLeaderboard(
          "Победа!",
          `Вы прошли все ${CONFIG.MAX_LEVELS} уровней!\nФинальный счёт: ${this.score}`,
          this.level,
          () => {
            this.sessionTimeBonus = 0;
            this.showMainMenu();
          }
        );
      } else {
        this.startLevel(this.level + 1);
      }
    };


    panel.querySelector("#dev-add-time").onclick = () => {
      this.timeLeft += 60;
      this.levelTotalTime = Math.max(this.levelTotalTime, this.timeLeft);
      this._updateTimerBar();
    };

    panel.querySelector("#dev-add-shuf").onclick = () => {
      this.shufflesLeft += 5;
      this._updateShuffleBtn();
    };

    panel.querySelector("#dev-toggle-fog").onclick = () => {
      this.isFogLevel = !this.isFogLevel;
      this.drawBoard();
    };
	panel.querySelector("#dev-del-score").onclick = async () => {
      this.sound.playSfx("click");
      const modeTitle = this.unlimitedTime ? "♾️ Без таймера" : "⏱ На время";
      const ok = await this.deleteMahjongScore();
      const btn = panel.querySelector("#dev-del-score");
      if (ok) {
        btn.textContent = "✅ Удалено (" + modeTitle + ")";
        setTimeout(() => { btn.textContent = "🗑 Удалить мой рекорд"; }, 1800);
      } else {
        btn.textContent = "❌ Ошибка";
        setTimeout(() => { btn.textContent = "🗑 Удалить мой рекорд"; }, 1800);
      }
    };

    window.addEventListener("keydown", (e) => {
      if (e.code === "Backquote" || e.key === "F2") {
        e.preventDefault();
        this.toggleDevMode();
      }
    });
  }

  toggleDevMode(forceState) {
    this.devMode = typeof forceState === "boolean" ? forceState : !this.devMode;
    const panel = document.getElementById("dev-tester-panel");
    if (panel) panel.style.display = this.devMode ? "block" : "none";
  }

  
  
}

window.addEventListener("DOMContentLoaded", () => {
  window.app = new MahjongWebApp();
});

