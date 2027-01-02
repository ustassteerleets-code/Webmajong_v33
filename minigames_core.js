window.WEB_MINIGAMES = [];

const MG_UI = {
  _cleanupFn: null,
  _imgCache: {},
  _resizeHandler: null,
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

  _checkOrientation() {
    const modal = document.getElementById("minigame-modal");
    const stage = document.getElementById("mg-stage");
    if (!modal || modal.classList.contains("hidden") || !stage) return;

    const canvas = stage.querySelector("canvas");
    let banner = document.getElementById("mg-rotate-banner");

    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    const isPortrait = window.innerHeight > window.innerWidth;
    const isWideGame = canvas && (canvas.width / canvas.height >= 1.35);

    if (isMobile && isPortrait && isWideGame && !this._dismissedRotate) {
      if (!banner) {
        banner = document.createElement("div");
        banner.id = "mg-rotate-banner";
        banner.style.cssText =
          "position:fixed;inset:0;background:rgba(10,16,24,0.94);z-index:9999;" +
          "display:flex;flex-direction:column;justify-content:center;align-items:center;" +
          "text-align:center;padding:24px;color:#fff;font-family:Arial,sans-serif;";
        banner.innerHTML =
          '<div style="font-size:52px;margin-bottom:14px;">📱🔄</div>' +
          '<div style="font-size:20px;font-weight:bold;color:#ffd54f;margin-bottom:8px;">Поверните телефон горизонтально</div>' +
          '<div style="font-size:14px;color:#b0bec5;max-width:300px;line-height:1.4;margin-bottom:20px;">Так игровое поле станет во весь экран!</div>' +
          '<button id="mg-rotate-skip" style="padding:10px 18px;font-size:14px;font-weight:bold;background:#37474f;color:#fff;border:none;border-radius:6px;">Играть вертикально</button>';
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

   open(title, onCloseCallback) {
    this.close(false);
    this._dismissedRotate = false;

    const modal = document.getElementById("minigame-modal");
    const stage = document.getElementById("mg-stage");
    const titleEl = document.getElementById("mg-title");
    if (titleEl) titleEl.textContent = title;

    // Если в index.html нет #mg-status или #mg-hint, создаём их автоматически над игровым полем
    let statusEl = document.getElementById("mg-status");
    if (!statusEl && stage && stage.parentElement) {
      statusEl = document.createElement("div");
      statusEl.id = "mg-status";
      statusEl.style.cssText = "font-weight:bold;font-size:15px;color:#ffd54f;margin:4px 0 2px;text-align:center;";
      stage.parentElement.insertBefore(statusEl, stage);
    }
    if (statusEl) statusEl.textContent = "";

    let hintEl = document.getElementById("mg-hint");
    if (!hintEl && stage && stage.parentElement) {
      hintEl = document.createElement("div");
      hintEl.id = "mg-hint";
      hintEl.style.cssText = "font-size:13px;color:#80deea;margin-bottom:6px;text-align:center;";
      stage.parentElement.insertBefore(hintEl, stage);
    }
    if (hintEl) hintEl.textContent = "";

    if (stage) stage.innerHTML = "";
    if (modal) modal.classList.remove("hidden");

    const onResize = () => {
      this._checkOrientation();
      if (window.app && window.app._fitViewport) window.app._fitViewport();
    };
    this._resizeHandler = onResize;
    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", () => setTimeout(onResize, 200));
    setTimeout(onResize, 50);

    const closeBtn = document.getElementById("btn-close-mg");
    if (closeBtn) {
      closeBtn.onclick = () => {
        if (onCloseCallback) onCloseCallback();
        else this.close(true);
      };
    }
    return stage;
  },

  setStatus(text, color = "#ffd54f") {
    const el = document.getElementById("mg-status");
    if (!el) return;
    el.textContent = text;
    el.style.color = color;
  },

  setHint(text, color = "#80deea") {
    const el = document.getElementById("mg-hint");
    if (!el) return;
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
      this._resizeHandler = null;
    }
    if (this._cleanupFn) {
      try { this._cleanupFn(); } catch (e) {}
      this._cleanupFn = null;
    }
    if (hideModal) {
      document.getElementById("minigame-modal").classList.add("hidden");
      document.getElementById("mg-stage").innerHTML = "";
      if (window.app && window.app._fitViewport) {
        window.app._fitViewport();
      }
    }
  }
};
