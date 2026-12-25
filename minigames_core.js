window.WEB_MINIGAMES = [];

const MG_UI = {
  _cleanupFn: null,
  _imgCache: {},
  _resizeHandler: null,
  _stageObserver: null,
  _dismissedRotate: false,

  getImage(filename) {
    if (this._imgCache[filename] !== undefined) return this._imgCache[filename];
    const img = new Image();
    img.src = "tiles/" + filename;
    img.onload = () => { this._imgCache[filename] = img; };
    img.onerror = () => { this._imgCache[filename] = null; };
    this._imgCache[filename] = null;
    return null;
  },

  preload(filenames, onReady) {
    let left = filenames.length;
    if (left === 0) { onReady(); return; }
    const step = () => { if (--left <= 0) onReady(); };
    filenames.forEach(fn => {
      if (this._imgCache[fn]) { step(); return; }
      const img = new Image();
      img.src = "tiles/" + fn;
      img.onload = () => { this._imgCache[fn] = img; step(); };
      img.onerror = () => { this._imgCache[fn] = null; step(); };
    });
  },

  _updateRotateBanner(canvas) {
    const modal = document.getElementById("minigame-modal");
    if (!modal) return;
    let banner = document.getElementById("mg-rotate-banner");

    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || window.innerWidth <= 900;
    const isPortrait = window.innerHeight > window.innerWidth;
    const isWideGame = canvas && (canvas.width / canvas.height >= 1.35);

    if (isMobile && isPortrait && isWideGame && !this._dismissedRotate) {
      if (!banner) {
        banner = document.createElement("div");
        banner.id = "mg-rotate-banner";
        banner.style.cssText =
          "position:fixed;inset:0;background:rgba(10,16,24,0.92);z-index:9999;" +
          "display:flex;flex-direction:column;justify-content:center;align-items:center;" +
          "text-align:center;padding:24px;color:#fff;font-family:Arial,sans-serif;";
        banner.innerHTML =
          '<div style="font-size:52px;margin-bottom:14px;">📱🔄</div>' +
          '<div style="font-size:20px;font-weight:bold;color:#ffd54f;margin-bottom:8px;">Поверните телефон горизонтально</div>' +
          '<div style="font-size:14px;color:#b0bec5;max-width:300px;line-height:1.4;margin-bottom:20px;">Эта мини-игра рассчитана на широкий экран — так будет гораздо удобнее!</div>' +
          '<button id="mg-rotate-skip" style="padding:10px 18px;font-size:14px;font-weight:bold;background:#37474f;color:#fff;border:none;border-radius:6px;cursor:pointer;">Играть вертикально</button>';
        document.body.appendChild(banner);
        document.getElementById("mg-rotate-skip").onclick = () => {
          this._dismissedRotate = true;
          banner.remove();
        };
      }
    } else if (banner) {
      banner.remove();
    }
  },

  _fitStage() {
    const stage = document.getElementById("mg-stage");
    const modal = document.getElementById("minigame-modal");
    if (!stage || !modal || modal.classList.contains("hidden")) return;

    const canvas = stage.querySelector("canvas");
    if (!canvas || !canvas.width || !canvas.height) return;

    this._updateRotateBanner(canvas);

    const maxW = Math.min(window.innerWidth, 960) - 36;
    const maxH = window.innerHeight - 125;
    if (maxW <= 0 || maxH <= 0) return;

    const scale = Math.min(1, maxW / canvas.width, maxH / canvas.height);
    canvas.style.width = `${Math.floor(canvas.width * scale)}px`;
    canvas.style.height = `${Math.floor(canvas.height * scale)}px`;
    canvas.style.touchAction = "none";
  },

  open(title, onCloseCallback) {
    this.close(false);
    this._dismissedRotate = false;
    document.getElementById("mg-title").textContent = title;
    document.getElementById("mg-status").textContent = "";
    document.getElementById("mg-hint").textContent = "";
    const stage = document.getElementById("mg-stage");
    stage.innerHTML = "";
    document.getElementById("minigame-modal").classList.remove("hidden");

    const fit = () => {
      this._fitStage();
      setTimeout(() => this._fitStage(), 150);
    };
    this._resizeHandler = fit;
    window.addEventListener("resize", fit);
    window.addEventListener("orientationchange", fit);

    const observer = new MutationObserver(() => fit());
    observer.observe(stage, { childList: true });
    this._stageObserver = observer;

    const closeBtn = document.getElementById("btn-close-mg");
    closeBtn.onclick = () => {
      if (onCloseCallback) onCloseCallback();
      else this.close(true);
    };
    return stage;
  },

  setStatus(text, color = "#ffd54f") {
    const el = document.getElementById("mg-status");
    el.textContent = text;
    el.style.color = color;
  },

  setHint(text, color = "#80deea") {
    const el = document.getElementById("mg-hint");
    el.textContent = text;
    el.style.color = color;
  },

  onCleanup(fn) {
    this._cleanupFn = fn;
  },

  close(hideModal = true) {
    const banner = document.getElementById("mg-rotate-banner");
    if (banner) banner.remove();

    if (this._resizeHandler) {
      window.removeEventListener("resize", this._resizeHandler);
      window.removeEventListener("orientationchange", this._resizeHandler);
      this._resizeHandler = null;
    }
    if (this._stageObserver) {
      this._stageObserver.disconnect();
      this._stageObserver = null;
    }
    if (this._cleanupFn) {
      try { this._cleanupFn(); } catch (e) {}
      this._cleanupFn = null;
    }
    if (hideModal) {
      document.getElementById("minigame-modal").classList.add("hidden");
      document.getElementById("mg-stage").innerHTML = "";
    }
  }
};
