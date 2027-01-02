(() => {
  "use strict";
  // v105: load the logo display font for canvas text (non-blocking;
  // canvas falls back to system-ui until/unless it arrives).
  if (document.fonts && document.fonts.load) {
    document.fonts.load('32px "Luckiest Guy"').catch(() => {});
  }
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const overlay = document.getElementById("overlay");
  const startBtn = document.getElementById("startBtn");
  const startBtnPlayHTML = startBtn ? startBtn.innerHTML : ""; // v95 Play/Restart swap
  const gameWrap = document.getElementById("gameWrap");
  const pauseBtn = document.getElementById("pauseBtn");
  const celebrationContinueBtn = document.getElementById("celebrationContinueBtn");
  const pauseMenu = document.getElementById("pauseMenu");
  const resumeBtn = document.getElementById("resumeBtn");
  const restartBtn = document.getElementById("restartBtn");
  const restartConfirm = document.getElementById("restartConfirm");
  const restartConfirmText = document.getElementById("restartConfirmText");
  const restartCancelBtn = document.getElementById("restartCancelBtn");
  const restartYesBtn = document.getElementById("restartYesBtn");
  const freshRunConfirm = document.getElementById("freshRunConfirm");
  const freshRunTitle = document.getElementById("freshRunTitle");
  const freshRunText = document.getElementById("freshRunText");
  const freshRunCancelBtn = document.getElementById("freshRunCancelBtn");
  const freshRunYesBtn = document.getElementById("freshRunYesBtn");
  const endGameConfirm = document.getElementById("endGameConfirm");
  const endGameText = document.getElementById("endGameText");
  const endGameCancelBtn = document.getElementById("endGameCancelBtn");
  const endGameYesBtn = document.getElementById("endGameYesBtn");
  const startInventoryEl = document.getElementById("startInventory");
  const pauseInventoryEl = document.getElementById("pauseInventory");
  const continueResetNote = document.getElementById("continueResetNote");
  const mainMenuBtn = document.getElementById("mainMenuBtn");
  const mapBtn = document.getElementById("mapBtn");
  const mapOverlay = document.getElementById("mapOverlay");
  const mapCanvas = document.getElementById("mapCanvas");
  const mapCloseBtn = document.getElementById("mapCloseBtn");
  const mapJumpBtn = document.getElementById("mapJumpBtn");
  const mapStarsEl = document.getElementById("mapStars");
  const mapLivesEl = document.getElementById("mapLives");
  const mapBanner = document.getElementById("mapBanner");
  const scoresBtn = document.getElementById("scoresBtn");
  const pauseMapBtn = document.getElementById("pauseMapBtn");
  const missionsBtn = document.getElementById("missionsBtn");
  const menuRestartBtn = document.getElementById("menuRestartBtn"); // v100: Restart in Analytics' old slot
  const pauseSettingsBtn = document.getElementById("pauseSettingsBtn");
  const missionsSub = document.getElementById("missionsSub");
  const nameDiceBtn = document.getElementById("nameDiceBtn");
  const fullscreenBtn = document.getElementById("fullscreenBtn");
  const pauseFullscreenBtn = document.getElementById("pauseFullscreenBtn");
  const toastEl = document.getElementById("toast");
  const incognitoBanner = document.getElementById("incognitoBanner"); // v112
  const incognitoDismiss = document.getElementById("incognitoDismiss");
  const playerNameInput = document.getElementById("playerNameInput");
  const startNameRow = document.getElementById("startNameRow");
  const playerNameSave = document.getElementById("playerNameSave");
  const resumeSavedBtn = document.getElementById("resumeSavedBtn");
  const playClassicBtn = document.getElementById("playClassicBtn"); // v103: big Play primary when no save
  const infoBtn = document.getElementById("infoBtn");
  const menuBtn = document.getElementById("menuBtn");
  const howToBtn = document.getElementById("howToBtn");
  const pauseInfoBtn = document.getElementById("pauseInfoBtn");
  const panel = document.getElementById("panel");
  const panelBadge = document.getElementById("panelBadge");
  const panelTitle = document.getElementById("panelTitle");
  const panelBody = document.getElementById("panelBody");
  const panelActions = document.getElementById("panelActions");
  const panelClose = document.getElementById("panelClose");
  const continueMenu = document.getElementById("continueMenu");
  const continueCount = document.getElementById("continueCount");
  const continueTimerWrap = document.getElementById("continueTimerWrap");
  const continueTimerBar = document.getElementById("continueTimerBar");
  const continueScore = document.getElementById("continueScore");
  const continueLevel = document.getElementById("continueLevel");
  const continueResult = document.getElementById("continueResult");
  const spinBtn = document.getElementById("spinBtn");
  const adBtn = document.getElementById("adBtn");
  const endGameBtn = document.getElementById("endGameBtn");
  const wheelCanvas = document.getElementById("wheel");
  const giftWheelMenu = document.getElementById("giftWheelMenu");
  const giftWheelCanvas = document.getElementById("giftWheelCanvas");
  const giftSpinBtn = document.getElementById("giftSpinBtn");
  const giftWheelResult = document.getElementById("giftWheelResult");
  const giftWheelContinueBtn = document.getElementById("giftWheelContinueBtn");
  const adOverlay = document.getElementById("adOverlay");
  const adBar = document.getElementById("adBar");
  const adCount = document.getElementById("adCount");
  const adEmoji = document.getElementById("adEmoji");
  const adTitle = document.getElementById("adTitle");
  const adText = document.getElementById("adText");
  const isTouch = window.matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;

  let W = canvas.width;
  let H = canvas.height;
  let canvasCssW = 390;
  let canvasCssH = 700;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  // ---------- v36: seeded RNG, week key, random player names ----------
  // Every run is seeded: letter drops (and serve angle) come from a
  // mulberry32 stream, so Ranked (weekly seed), Challenge links (run seed)
  // and Daily (date seed) give every player the identical drop sequence.
  // Classic/Blitz get a fresh random seed per run — still random to play,
  // but shareable as a challenge afterwards.
  let rngState = (Math.random() * 4294967296) >>> 0;
  let runSeed = rngState;
  let levelSeedState = rngState; // rng state at current level start (for challenges)
  function seedRng(seed) {
    rngState = (Number(seed) >>> 0) || 1;
    runSeed = rngState;
  }
  function gameRandom() {
    rngState = (rngState + 0x6D2B79F5) >>> 0;
    let t = rngState;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function hashSeed(text) {
    let h = 2166136261;
    for (const ch of String(text)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  // Week key = Sunday (YYYY-MM-DD, Asia/Jerusalem) starting the current
  // week; boards reset Sunday 00:00 Jerusalem. The Worker computes the
  // same key server-side — the client copy only picks seeds/labels.
  function weekKey(date = new Date()) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Jerusalem",
      year: "numeric", month: "2-digit", day: "2-digit", weekday: "short"
    }).formatToParts(date);
    const get = (type) => parts.find((part) => part.type === type).value;
    const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
    const sunday = new Date(Date.UTC(+get("year"), +get("month") - 1, +get("day") - weekday));
    return sunday.toISOString().slice(0, 10);
  }
  function jerusalemDate(date = new Date()) {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Jerusalem", year: "numeric", month: "2-digit", day: "2-digit"
    }).formatToParts(date);
    const get = (type) => parts.find((part) => part.type === type).value;
    return `${get("year")}-${get("month")}-${get("day")}`;
  }
  // Random player name (word + numbers) for anyone who never set one —
  // generated once, persisted, never regenerated on load. A name the
  // player typed themselves is never overwritten (user-set flag).
  const NAME_WORDS_A = ["Cosmic", "Turbo", "Neon", "Laser", "Pixel", "Rocket", "Velvet",
    "Thunder", "Crystal", "Shadow", "Golden", "Electric", "Midnight", "Solar", "Lunar",
    "Blaze", "Frost", "Echo", "Nova", "Pixel", "Hyper", "Mega", "Ultra", "Astro", "Disco"];
  const NAME_WORDS_B = ["Falcon", "Brick", "Panda", "Tiger", "Comet", "Dragon", "Fox",
    "Wolf", "Otter", "Viper", "Koala", "Raven", "Shark", "Bison", "Lynx", "Mole",
    "Puma", "Zebra", "Heron", "Gecko", "Orca", "Bison", "Crane", "Wombat"];
  function generateRandomName() {
    for (let tries = 0; tries < 40; tries++) {
      const a = NAME_WORDS_A[Math.floor(Math.random() * NAME_WORDS_A.length)];
      const b = NAME_WORDS_B[Math.floor(Math.random() * NAME_WORDS_B.length)];
      const digits = 2 + Math.floor(Math.random() * 3); // 2-4 digit suffix
      const num = Math.floor(Math.random() * (10 ** digits - 10 ** (digits - 1))) + 10 ** (digits - 1);
      const name = `${a}${b}${num}`;
      if (name.length <= 14) return name;
    }
    return `NeonFox${10 + Math.floor(Math.random() * 90)}`;
  }
  function sanitizeName(raw) {
    return String(raw == null ? "" : raw).replace(/[<>&"'`\\]/g, "").trim().slice(0, 14);
  }
  // v65: once the player changes their name away from the generated
  // random one, the rename option moves from the start screen into
  // Settings (sticky — dice rerolls afterwards don't bring it back).
  const GENERATED_NAME_RE = new RegExp(
    "^(" + [...new Set(NAME_WORDS_A)].join("|") + ")(" +
    [...new Set(NAME_WORDS_B)].join("|") + ")\\d{2,4}$");
  function isGeneratedName(name) {
    if (!name) return false;
    try {
      if (name === localStorage.getItem("letter-breaker-generated-name")) return true;
    } catch (e) { /* ignore */ }
    return GENERATED_NAME_RE.test(name);
  }
  let cachedNameChanged = null;
  function nameChanged() {
    if (cachedNameChanged !== null) return cachedNameChanged;
    let changed = false;
    try {
      changed = localStorage.getItem("letter-breaker-name-changed") === "1";
      if (!changed) {
        // Migration: a stored name that isn't an old default and isn't
        // a generated random name means the player already renamed.
        const stored = sanitizeName(localStorage.getItem("letter-breaker-name"));
        if (stored && stored !== "Player" && stored !== "Tomer" && !isGeneratedName(stored)) {
          changed = true;
          localStorage.setItem("letter-breaker-name-changed", "1");
        }
      }
    } catch (e) { /* private mode */ }
    cachedNameChanged = changed;
    return changed;
  }
  function markNameChanged() {
    cachedNameChanged = true;
    try { localStorage.setItem("letter-breaker-name-changed", "1"); } catch (e) { /* ignore */ }
    refreshStartNameRow();
  }
  // v110 (Tomer): the main-menu name row is for FRESH players only.
  // Once a player has started playing — any mode — it never shows on
  // the main menu again (renaming stays in Settings). Sticky flag set
  // on every game start; existing players are detected from the state
  // the game already keeps (saves, Classic progress, scores/PBs,
  // lifetime stats, achievements, missions, gifts, dead-run/pending
  // reset), all of which survive the full progress reset except saves
  // and progress — scores/stats are kept, so post-reset players stay
  // hidden too. Setting a name without playing keeps the row (until
  // the v65 rename rule hides it).
  let cachedHasPlayed = null;
  function hasPlayedBefore() {
    if (cachedHasPlayed !== null) return cachedHasPlayed;
    let played = false;
    try {
      const get = (k) => localStorage.getItem(k);
      const json = (k) => { try { return JSON.parse(get(k)); } catch (e) { return null; } };
      if (get("letter-breaker-has-played") === "1") played = true;
      // Any autosave slot (Classic/Daily/Custom/Name/Ranked/Blitz/Challenge).
      const saveKeys = ["letter-breaker-save-v1", "letter-breaker-save-daily",
        "letter-breaker-save-custom", "letter-breaker-save-name",
        "letter-breaker-save-ranked", "letter-breaker-save-blitz",
        "letter-breaker-save-challenge"];
      if (!played && saveKeys.some((k) => get(k))) played = true;
      // Classic progress: map past level 1 or any stars.
      if (!played && (Number(json("letter-breaker-unlocked")) > 1 ||
          Object.keys(json("letter-breaker-stars") || {}).length > 0)) played = true;
      // Submitted/local scores and personal bests.
      const scores = json("letter-breaker-scores");
      if (!played && Array.isArray(scores) && scores.length > 0) played = true;
      if (!played) {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i) || "";
          if (k.startsWith("letter-breaker-pb-") || k.startsWith("letter-breaker-daily-")) {
            if (Number(json(k) && (json(k).score ?? json(k))) > 0 || json(k)) { played = true; break; }
          }
        }
      }
      // Lifetime stats / achievements / missions / gifts / dead run.
      const stats = json("letter-breaker-stats") || {};
      if (!played && Object.values(stats).some((v) => Number(v) > 0)) played = true;
      const earned = json("letter-breaker-achievements-earned");
      if (!played && Array.isArray(earned) && earned.length > 0) played = true;
      const missions = json("letter-breaker-missions") || {};
      if (!played && ((missions.done || []).length > 0 ||
          Object.values(missions.progress || {}).some((v) => Number(v) > 0))) played = true;
      const gifts = json("brick-jungle-gifts") || {};
      if (!played && ((gifts.claimed || []).length > 0 || gifts.shield > 0 ||
          gifts.tokens > 0 || gifts.superShield > 0 || gifts.skipTokens > 0)) played = true;
      const analytics = json("letter-breaker-analytics") || {};
      if (!played && Array.isArray(analytics.levels) && analytics.levels.length > 0) played = true;
      if (!played && (get("brick-jungle-dead-run") || get("brick-jungle-pending-reset") === "1")) played = true;
      if (played) localStorage.setItem("letter-breaker-has-played", "1"); // sticky from now on
    } catch (e) { /* private mode: fall back to rename rule only */ }
    cachedHasPlayed = played;
    return played;
  }
  function markHasPlayed() {
    cachedHasPlayed = true;
    try { localStorage.setItem("letter-breaker-has-played", "1"); } catch (e) { /* ignore */ }
    refreshStartNameRow();
  }
  function refreshStartNameRow() {
    if (startNameRow) startNameRow.classList.toggle("hidden", nameChanged() || hasPlayedBefore());
  }
  let cachedPlayerName = null;
  function playerName() {
    if (cachedPlayerName) return cachedPlayerName;
    let stored = null, userSet = false, generated = null;
    try {
      stored = localStorage.getItem("letter-breaker-name");
      userSet = localStorage.getItem("letter-breaker-name-user-set") === "1";
      generated = localStorage.getItem("letter-breaker-generated-name");
    } catch (e) { /* private mode */ }
    // Old shipped defaults ("Player", and "Tomer" from an early build)
    // with no user-set flag count as unset — replace with a generated name.
    const isOldDefault = stored === "Player" || stored === "Tomer";
    if (stored && (userSet || !isOldDefault)) {
      cachedPlayerName = sanitizeName(stored) || generateRandomName();
    } else if (generated && sanitizeName(generated)) {
      cachedPlayerName = sanitizeName(generated);
    } else {
      cachedPlayerName = generateRandomName();
      try { localStorage.setItem("letter-breaker-generated-name", cachedPlayerName); } catch (e) { /* ignore */ }
    }
    return cachedPlayerName;
  }
  function setPlayerName(raw) {
    const name = sanitizeName(raw);
    const previous = playerName();
    try {
      if (name) {
        localStorage.setItem("letter-breaker-name", name);
        localStorage.setItem("letter-breaker-name-user-set", "1");
        cachedPlayerName = name;
      } else {
        // Clearing the field rerolls a random name — never back to "Player".
        localStorage.removeItem("letter-breaker-name");
        localStorage.removeItem("letter-breaker-name-user-set");
        cachedPlayerName = generateRandomName();
        localStorage.setItem("letter-breaker-generated-name", cachedPlayerName);
      }
    } catch (e) { cachedPlayerName = name || generateRandomName(); }
    // Saving the generated name unchanged doesn't count as a change;
    // clearing/rerolling never un-marks a previous change (sticky).
    if (name && name !== previous) markNameChanged();
    if (playerNameInput) playerNameInput.value = cachedPlayerName;
    const settingsInput = document.getElementById("settingsNameInput");
    if (settingsInput) settingsInput.value = cachedPlayerName;
    return cachedPlayerName;
  }
  function rerollPlayerName() {
    cachedPlayerName = generateRandomName();
    try {
      localStorage.setItem("letter-breaker-generated-name", cachedPlayerName);
      localStorage.removeItem("letter-breaker-name");
      localStorage.removeItem("letter-breaker-name-user-set");
    } catch (e) { /* ignore */ }
    if (playerNameInput) playerNameInput.value = cachedPlayerName;
    const settingsInput = document.getElementById("settingsNameInput");
    if (settingsInput) settingsInput.value = cachedPlayerName;
    return cachedPlayerName;
  }
  // Toasts (achievements, missions, copy confirmations) sit at the TOP,
  // below the HUD bar/rival ticker — never over the paddle (v39; they
  // used to be bottom-center and hid the paddle mid-game). Multiple
  // toasts queue and show one at a time instead of stacking.
  let toastTimer = null;
  let toastQueue = [];
  let toastShowing = false;
  function showToast(text, secs = 2.6) {
    if (!toastEl) { showMessage(text, secs); return; }
    toastQueue.push({ text, secs: Math.min(secs, 2.6) });
    if (!toastShowing) nextToast();
  }
  function nextToast() {
    const item = toastQueue.shift();
    if (!item) { toastShowing = false; toastEl.classList.add("hidden"); return; }
    toastShowing = true;
    toastEl.textContent = item.text;
    toastEl.classList.remove("hidden");
    // Restart the entrance animation for each queued toast.
    toastEl.style.animation = "none";
    void toastEl.offsetWidth;
    toastEl.style.animation = "";
    clearTimeout(toastTimer);
    toastTimer = setTimeout(nextToast, item.secs * 1000);
  }


  // ---------- v112: incognito / ephemeral-storage warning ----------
  // Tomer: "Warn about playing in incognito, refresh page loses the
  // progress." There is no official private-mode API, so detection
  // combines strong storage signals and stays conservative — normal
  // players must never see this:
  //  - localStorage write/read test fails (Safari private on older
  //    iOS throws QuotaExceededError; blocked-storage browsers too):
  //    progress literally cannot save -> warn.
  //  - navigator.storage.estimate() quota is tiny (< 200 MiB):
  //    Chrome incognito caps quota around ~120 MiB and Safari
  //    private reports a similarly small quota, while normal-mode
  //    quotas are a large fraction of disk (GBs even on small
  //    phones), so a sub-200MiB quota is a strong private signal
  //    with no realistic low-storage false positive.
  // persisted()===false alone is NOT a signal (most normal origins
  // are not persisted) and is never used by itself. Native app and
  // installed-PWA (standalone) storage persists, so never warn
  // there. Dismissal is in-memory only: it hides the banner for
  // this page load, and it reappears next load — exactly the
  // refresh-loses-progress situation being warned about.
  const EPHEMERAL_QUOTA_BYTES = 200 * 1024 * 1024;
  function classifyEphemeralStorage(signals) {
    const s = signals || {};
    if (s.native || s.standalone) return false;
    if (s.localStorageOk === false) return true;
    if (Number.isFinite(s.quota) && s.quota > 0 && s.quota < EPHEMERAL_QUOTA_BYTES) return true;
    return false;
  }
  let ephemeralStorage = false;
  let incognitoDismissed = false;
  let incognitoStartWarned = false;
  function isNativeApp() {
    try {
      return window.BRICK_JUNGLE_NATIVE === true
        || !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === "function"
          && window.Capacitor.isNativePlatform());
    } catch (e) { return false; }
  }
  function localStorageWritable() {
    try {
      const k = "brick-jungle-storage-test";
      localStorage.setItem(k, "1");
      const ok = localStorage.getItem(k) === "1";
      localStorage.removeItem(k);
      return ok;
    } catch (e) { return false; }
  }
  function refreshIncognitoBanner() {
    if (!incognitoBanner) return;
    incognitoBanner.classList.toggle("hidden", !ephemeralStorage || incognitoDismissed);
  }
  function detectEphemeralStorage() {
    const base = {
      native: isNativeApp(),
      standalone: typeof isStandaloneDisplay === "function" && isStandaloneDisplay(),
      localStorageOk: localStorageWritable(),
      quota: null,
      persisted: null
    };
    ephemeralStorage = classifyEphemeralStorage(base);
    refreshIncognitoBanner();
    try {
      if (navigator.storage && typeof navigator.storage.estimate === "function") {
        navigator.storage.estimate().then((est) => {
          base.quota = est && Number.isFinite(est.quota) ? est.quota : null;
          ephemeralStorage = classifyEphemeralStorage(base);
          refreshIncognitoBanner();
        }).catch(() => {});
      }
      if (navigator.storage && typeof navigator.storage.persisted === "function") {
        navigator.storage.persisted().then((p) => { base.persisted = p === true; }).catch(() => {});
      }
    } catch (e) { /* storage API unavailable: sync signals already applied */ }
  }
  if (incognitoDismiss) incognitoDismiss.addEventListener("click", () => {
    incognitoDismissed = true;
    refreshIncognitoBanner();
  });
  // One extra nudge at the moment it matters — first game start in
  // an ephemeral session — unless the banner was already dismissed.
  function warnIncognitoOnStart() {
    if (!ephemeralStorage || incognitoDismissed || incognitoStartWarned) return;
    incognitoStartWarned = true;
    showToast("⚠️ Incognito: progress won't save — refresh loses your game!", 2.6);
  }

  // ---------- full screen (Fullscreen API; v109: suggestion banner removed) ----------
  // iPhone Safari has no Fullscreen API for web pages: true full screen
  // there is Add to Home Screen (standalone PWA, no browser chrome).
  // Android Chrome / iPad / desktop support requestFullscreen. The
  // Full Screen buttons always do something useful — API where
  // supported, the Add-to-Home-Screen instruction sheet where not.
  function isStandaloneDisplay() {
    try {
      return navigator.standalone === true
        || window.matchMedia("(display-mode: standalone)").matches
        || window.matchMedia("(display-mode: fullscreen)").matches;
    } catch (e) { return false; }
  }
  function isIOSDevice() {
    const ua = navigator.userAgent || "";
    return /iPhone|iPad|iPod/.test(ua)
      || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  }
  function fullscreenApiSupported() {
    const el = document.documentElement;
    return !!(el && (el.requestFullscreen || el.webkitRequestFullscreen));
  }
  function refreshFullscreenUI() {
    const standalone = isStandaloneDisplay();
    const inFullscreen = !!(document.fullscreenElement || document.webkitFullscreenElement);
    [fullscreenBtn, pauseFullscreenBtn].forEach((btn) => {
      if (!btn) return;
      btn.classList.toggle("hidden", standalone);
      btn.innerHTML = `<span class="wood-icon" aria-hidden="true">⤢</span><span>${inFullscreen ? "Exit Full Screen" : "Full Screen"}</span>`;
    });
  }
  function openFullscreenSheet() {
    if (isIOSDevice()) {
      openPanel("FULL SCREEN", "⛶ Play full screen", `
        <p>On iPhone, full screen means adding Brick Jungle to your
        Home Screen — it then opens like an app, with no Safari bars.</p>
        <p class="fs-note">Heads-up: the Home Screen app keeps its own saved
        progress and player name, separate from Safari.</p>
        <ol class="fs-steps">
          <li><span class="fs-step-n">1</span><span>Tap the <b>Share</b> button (box with an <b>↑</b> arrow) in Safari's toolbar.</span></li>
          <li><span class="fs-step-n">2</span><span>Scroll down and tap <b>“Add to Home Screen”</b> ➕.</span></li>
          <li><span class="fs-step-n">3</span><span>Tap <b>Add</b> — then launch <b>Brick Jungle</b> from your Home Screen.</span></li>
        </ol>`,
        [{ label: "Got it — let's play", onClick: closePanel }]);
    } else {
      openPanel("FULL SCREEN", "⛶ Play full screen", `
        <p>This browser doesn't offer a full-screen mode for web pages.
        Try Chrome or Edge, press <b>F11</b> on desktop, or install the
        game from your browser menu (“Install app” / “Add to Home
        Screen”) for app-style full-screen play.</p>`,
        [{ label: "Got it — let's play", onClick: closePanel }]);
    }
  }
  async function toggleFullscreen() {
    if (isStandaloneDisplay()) return;
    const doc = document;
    const fsEl = doc.fullscreenElement || doc.webkitFullscreenElement;
    if (fsEl) {
      try { await (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc); } catch (e) { /* ignore */ }
      refreshFullscreenUI();
      return;
    }
    const el = doc.documentElement;
    const req = el && (el.requestFullscreen || el.webkitRequestFullscreen);
    if (req) {
      try {
        await req.call(el, { navigationUI: "hide" });
      } catch (e1) {
        try { await req.call(el); }
        catch (e2) {
          // API present but refused (e.g. iPhone Safari): never a dead
          // button — fall back to the install instructions / a toast.
          if (isIOSDevice()) openFullscreenSheet();
          else showToast("⛶ Full screen isn't available in this browser");
          return;
        }
      }
      try { await screen.orientation.lock("portrait"); } catch (e) { /* optional */ }
      refreshFullscreenUI();
      setTimeout(resize, 80);
      return;
    }
    openFullscreenSheet();
  }
  if (fullscreenBtn) fullscreenBtn.addEventListener("click", toggleFullscreen);
  if (pauseFullscreenBtn) pauseFullscreenBtn.addEventListener("click", toggleFullscreen);
  document.addEventListener("fullscreenchange", () => { refreshFullscreenUI(); setTimeout(resize, 60); });
  document.addEventListener("webkitfullscreenchange", () => { refreshFullscreenUI(); setTimeout(resize, 60); });

  let safeProbe = null;
  function readSafeInsets() {
    // --sat/--sab hold env(safe-area-inset-*); getComputedStyle may return
    // the unresolved env() token (parseFloat -> NaN), so fall back to a
    // probe element whose computed padding resolves env() to real px.
    let top = NaN, bottom = NaN;
    try {
      const rootStyle = getComputedStyle(document.documentElement);
      top = parseFloat(rootStyle.getPropertyValue("--sat"));
      bottom = parseFloat(rootStyle.getPropertyValue("--sab"));
    } catch (e) { /* probe below */ }
    if (!Number.isFinite(top) || !Number.isFinite(bottom)) {
      try {
        if (!safeProbe) {
          safeProbe = document.createElement("div");
          safeProbe.style.cssText = "position:fixed;visibility:hidden;pointer-events:none;" +
            "padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)";
          document.body.appendChild(safeProbe);
        }
        const probeStyle = getComputedStyle(safeProbe);
        if (!Number.isFinite(top)) top = parseFloat(probeStyle.paddingTop) || 0;
        if (!Number.isFinite(bottom)) bottom = parseFloat(probeStyle.paddingBottom) || 0;
      } catch (e) { top = top || 0; bottom = bottom || 0; }
    }
    safeTopCss = top || 0;
    safeBottomCss = bottom || 0;
  }
  function resize() {
    const rect = gameWrap.getBoundingClientRect();
    // Full device pixel ratio (v41): capping at 1.75 on a DPR-3 iPhone
    // upscaled the canvas ~1.7x in standalone full screen, making the HUD
    // text blurry/soft. Backing store must match CSS size x DPR.
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.max(320, Math.round(rect.width * dpr));
    canvas.height = Math.max(420, Math.round(rect.height * dpr));
    W = canvas.width;
    H = canvas.height;
    canvasCssW = Math.max(320, rect.width);
    canvasCssH = Math.max(420, rect.height);
    readSafeInsets();
    // Keep the brick field anchored below the HUD when the viewport
    // changes (browser chrome showing/hiding, rotation).
    if (typeof bricks !== "undefined" && bricks.length) layoutField();
  }
  window.addEventListener("resize", resize);
  window.addEventListener("orientationchange", () => setTimeout(resize, 120));
  if (window.visualViewport) window.visualViewport.addEventListener("resize", resize);

  const POWERS = {
    S: { name: "Shooting", color: "#ff5964", seconds: 18 },
    G: { name: "Glue paddle", color: "#06d6a0", seconds: 20 },
    L: { name: "Extra life", color: "#ff8fab", seconds: 0 },
    N: { name: "Skip level", color: "#ffd23f", seconds: 0 },
    P: { name: "Piercing ball", color: "#c77dff", seconds: 14 },
    W: { name: "Wide paddle", color: "#4cc9f0", seconds: 20 },
    M: { name: "Multi-ball", color: "#fb8500", seconds: 0 },
    B: { name: "Big ball", color: "#ff006e", seconds: 16 },
    R: { name: "Reverse", color: "#e879f9", seconds: 12 },
    F: { name: "Fast x2", color: "#ffaa00", seconds: 10 }
  };
  // L (extra life) is deliberately NOT in the normal pool: it was 1 in 12
  // power letters (~one drop per level). Now it is 3% of power-letter drops
  // (~1 in 33, roughly one drop every 3 levels) and at most once per level.
  const POWER_POOL = ["S", "G", "P", "W", "M", "B", "R", "F", "S", "G", "P", "B", "R", "F", "N"]; // R/F = 2 of 15 each (~13% of power drops)
  const EXTRA_LIFE_DROP_CHANCE = 0.03;
  const GLUE_STICK_SECONDS = 5; // max time a glue-caught ball stays stuck
  let extraLifeDroppedThisLevel = false;
  function randomPowerLetter() {
    if (!extraLifeDroppedThisLevel && gameRandom() < EXTRA_LIFE_DROP_CHANCE) {
      extraLifeDroppedThisLevel = true;
      return "L";
    }
    // No skip-level (N) drops on boss levels — the boss must be beaten.
    // Ranked/Challenge/Blitz also exclude N (fairness / no field skip).
    const noSkip = boss || gameMode === "ranked" || gameMode === "challenge" || gameMode === "blitz";
    const pool = noSkip ? POWER_POOL.filter((letter) => letter !== "N") : POWER_POOL;
    return pool[Math.floor(gameRandom() * pool.length)];
  }
  // Saturated rainbow gem palette (v31): red, orange, gold, green, cyan, purple, pink.
  const BRICK_COLORS = ["#ff4d6d", "#ff9f1c", "#ffd60a", "#9be815", "#12d66b", "#00c2a8", "#22b8f0", "#a855f7"];

  let state = "ready"; // ready | playing | paused | over | win
  let level = 1;
  let score = 0;
  let lives = 3;
  let bricks = [];
  let balls = [];
  let letters = [];
  let lasers = [];
  let particles = [];
  let confetti = [];
  let shockwaves = [];
  let floaters = [];
  let heartPops = []; // v80: big heart popup when L letter grants a life
  let heartPulseTimer = 0; // v80: HUD hearts pulse after extra life
  let extraLifeSfxCount = 0; // v80 test hook
  let sadSfxCount = 0; // v111 test hook: sad game-over sting plays
  let hitFlash = 0;
  let boss = null;
  let enemyShots = [];
  let feverTimer = 0;
  // Reverse Mode (v35, R letter): controls flip for 12s (timers.R), balls
  // rewind-flip on toggle. FX state below drives banner/ghosts/flash.
  let reverseFxTimer = 0;
  let reverseBannerTimer = 0;
  let reverseBannerText = "";
  let reverseBannerSub = "";
  let reverseGhosts = [];
  let reverseGhostTimer = 0;
  let lastReverseCeil = 0;
  // Fast Mode (v38, F letter): whole game at 2x for 10 real seconds
  // (timers.F ticks in real time; everything else ticks in game time).
  let speedScale = 1; // current game-speed multiplier, ramps 1<->2
  let fastBannerTimer = 0;
  let fastBannerText = "";
  let fastBannerSub = "";
  let paddleGhosts = []; // orange afterimages while Fast
  let shieldFxTimer = 0; // v66: shield-save barrier/banner (1.5s)
  let shieldFxSuper = false; // v81: gold super-shield variant
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let wordCollected = new Set();
  const WORD = "EXTRA";
  let gameMode = "normal"; // normal | daily | custom | ranked | blitz | challenge | name
  let challenge = null; // { by, target, level, seed, kind: "level"|"blitz" }
  let nameLevelName = "";
  let blitzTime = 0;
  let blitzFields = 0;
  let rivalScores = []; // weekly board snapshot for the live rival ticker
  let rivalBoard = "classic";
  let pbAtRunStart = null; // personal best {score, level} for pace marker
  // Last-brick slow-mo (v39): predictive — engages only when a ball or
  // laser is genuinely about to land the final hit, not when the
  // second-to-last brick breaks. slowmoScale ramps 1 <-> 0.35.
  let slowmoActive = false;
  let slowmoScale = 1;
  let slowmoCooldown = 0;
  let lastBrickAnnounced = false;
  let perfectSaveCooldown = 0;
  let bossHitTakenThisLevel = false;
  let livesLostThisLevel = 0;
  let reverseSurvivedThisRun = false;
  let customPattern = null;
  let levelStartAt = 0;
  let shrinkTimer = 0;
  let transitionTimer = 0;
  let transitionDuration = 0;
  let transitionLabel = "";
  let transitionSubLabel = "";
  let celebrating = false; // level-complete celebration locked to the Victory Chime
  let celebrationBursts = 0;
  // v48: the level-complete scene plays FIRST (full chime), then the map
  // advancement walk. pendingMapAdvance holds {completed,next,skipped}
  // during the celebration; mapAdvancePhase marks the walk phase.
  let pendingMapAdvance = null;
  let mapAdvancePhase = false;
  let giftDwellPhase = false; // gift scene dwell when no map walk (v59)
  // v49: celebration waits for the Continue button (no countdown there);
  // the 3-2-1 countdown moved to when the next level appears.
  let countdownPhase = false;
  let celebrationChimeDone = false;
  const SKINS = [
    { name: "Jungle Log", stars: 0, colors: ["#7c4a21", "#d9a05b", "#7c4a21"] },
    { name: "Sunset", stars: 5, colors: ["#ff5964", "#ffd23f", "#fb8500"] },
    { name: "Mint", stars: 12, colors: ["#06d6a0", "#e0fbfc", "#00bbf9"] },
    { name: "Royal", stars: 22, colors: ["#7209b7", "#f15bb5", "#4361ee"] },
    { name: "Gold", stars: 35, colors: ["#b08900", "#ffe66d", "#b08900"] },
    { name: "Nebula", stars: 0, ach: "reverse-survivor", colors: ["#7e22ce", "#f0abfc", "#0891b2"] },
    { name: "Inferno", stars: 0, ach: "combo-x5", colors: ["#7f1d1d", "#fbbf24", "#dc2626"] },
    { name: "Diamond", stars: 0, ach: "champion", colors: ["#0e7490", "#ffffff", "#67e8f9"] }
  ];
  const TRAILS = [
    { name: "Classic", ach: null },
    { name: "Rainbow", ach: "fever" },
    { name: "Comet", ach: "blitz-3000" },
    { name: "Hearts", ach: "extra-complete" },
    { name: "Champion Gold", ach: "champion" }
  ];
  let trailIndex = 0;
  try { trailIndex = Math.min(TRAILS.length - 1, Number(localStorage.getItem("letter-breaker-trail")) || 0); } catch (e) { /* ignore */ }
  let skinIndex = 0;
  try { skinIndex = Math.min(SKINS.length - 1, Number(localStorage.getItem("letter-breaker-skin")) || 0); } catch (e) { /* ignore */ }
  let paddle = { x: 0.5, w: 0.19, targetX: 0.5 };
  let keys = { left: false, right: false };
  let timers = { S: 0, G: 0, P: 0, W: 0, B: 0, R: 0, F: 0 };
  let gluedBall = null;
  let message = "";
  let messageTimer = 0;
  let shake = 0;
  let finalBoomCount = 0; // v74 test hook
  let lastFinalExplosionAt = 0;
  let shootCooldown = 0;
  let tiltEnabled = false;
  let tiltNeutral = null;
  let tiltValue = 0;
  let tiltFiltered = 0;
  let lastTiltAt = 0;
  let lastPointerAt = 0;
  let controlMode = "swipe"; // swipe is the default; tilt is opt-in from the pause menu
  try {
    controlMode = localStorage.getItem("letter-breaker-control-v2") || "swipe";
    if (controlMode !== "tilt" && controlMode !== "swipe") controlMode = "swipe";
  } catch (e) { /* private mode */ }
  let stars = Array.from({ length: 110 }, () => ({ x: Math.random(), y: Math.random(), s: Math.random() * 1.8 + 0.4, tw: Math.random() * 6.28 }));

  let audioCtx = null;
  function beep(freq, dur = 0.07, type = "square", vol = 0.045) {
    if (!audioCtx) return;
    const o = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    o.connect(g).connect(audioCtx.destination);
    o.start();
    o.stop(audioCtx.currentTime + dur);
  }
  // v75: vibration toggle (Settings, default ON, persisted).
  // iOS Safari has no navigator.vibrate — feature-detected, silent.
  let vibrationOn = true;
  try { vibrationOn = localStorage.getItem("letter-breaker-vibration") !== "0"; } catch (e) { /* ignore */ }
  function buzz(p) {
    if (!vibrationOn || reducedMotion) return;
    if (isTouch && navigator.vibrate) { try { navigator.vibrate(p); } catch (e) { /* ignore */ } }
  }
  function showMessage(text, secs = 2) { message = text; messageTimer = secs; }

  // ---------- Pro audio engine: mix chain, reverb/delay, layered synths ----------
  let musicOn = true;
  let musicTimer = null;
  let nextNoteTime = 0;
  let step = 0;
  let brickCombo = 0;
  // Combo multiplier (v33): bricks broken since the ball last touched the
  // paddle. Bricks 1-4 of a streak score x1, 5-8 x2, 9-12 x3, 13-16 x4,
  // 17+ x5 (cap). This replaces Fever Mode's old 2x brick points; Fever
  // keeps its trail/music effects (and its existing boss-hit doubling).
  let comboStreak = 0;
  let comboPulseUntil = 0;
  let levelBrickTotal = 0;
  let safeTopCss = 0;
  let safeBottomCss = 0;
  function comboMultiplier(streak) {
    return streak <= 0 ? 1 : Math.min(5, Math.floor((streak - 1) / 4) + 1);
  }
  function resetCombo() { comboStreak = 0; brickCombo = 0; }
  function reverseActive() { return timers.R > 0; }
  function fastActive() { return timers.F > 0; }
  // Single place that owns music speed: Fast = 1.35x, Fever = 1.09x,
  // both together stack. The Victory Chime is a separate element and
  // is never sped up. Synth tempo uses stepDur() below.
  function syncMusicRate() {
    const rate = (fastActive() ? 1.35 : 1) * (feverTimer > 0 ? 1.09 : 1);
    if (musicEl) musicEl.playbackRate = rate;
    return rate;
  }
  // Hue-rotate a hex color 180 degrees for the Reverse Mode palette.
  // Cached: brick sprites are generated once per inverted color, so the
  // inverted playfield costs the same per frame as the normal one.
  const reverseColorCache = new Map();
  function reverseColor(hex) {
    let out = reverseColorCache.get(hex);
    if (out) return out;
    const n = parseInt(hex.slice(1), 16);
    let r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    let h = 0;
    if (d) {
      if (max === r) h = ((g - b) / d) % 6;
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60; if (h < 0) h += 360;
    }
    const l = (max + min) / 2;
    const sat = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
    h = (h + 180) % 360;
    const c = (1 - Math.abs(2 * l - 1)) * sat;
    const x = c * (1 - Math.abs((h / 60) % 2 - 1));
    const m = l - c / 2;
    const seg = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x]
      : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
    out = "#" + seg.map((v) => Math.round((v + m) * 255).toString(16).padStart(2, "0")).join("");
    reverseColorCache.set(hex, out);
    return out;
  }
  const BPM = 138;
  const STEP_DUR = 60 / BPM / 2; // eighth notes
  function stepDur() { return STEP_DUR / (timers.F > 0 ? 1.35 : 1); } // synth speeds up in Fast
  const CHORDS = [
    { root: 130.81, tones: [261.63, 329.63, 392.00] },  // C
    { root: 98.00,  tones: [246.94, 293.66, 392.00] },  // G
    { root: 110.00, tones: [220.00, 261.63, 329.63] },  // Am
    { root: 87.31,  tones: [174.61, 220.00, 261.63] }   // F
  ];
  const HOOK = [
    0, null, 4, 7, null, 4, 2, null,      // C:  C E G - E D
    4, null, 2, 0, null, -1, 2, null,     // G:  E D C - B D
    0, null, 4, 7, 9, null, 7, 4,         // Am: C E G A G E
    5, null, 4, 2, null, 0, 2, null,      // F:  F E D - C D
    0, null, 4, 7, null, 12, 7, null,     // C:  C E G - C' G
    11, null, 7, 4, null, 2, 4, null,     // G:  B G E - D E
    9, null, 12, 9, 7, null, 4, 7,        // Am: A C' A G E G (peak)
    5, 4, 2, null, 0, null, null, null    // F->C resolution
  ];

  // Mix graph: instruments -> musicFilter -> musicGain -+
  //              sfx ------> sfxGain -------------------+-> master -> compressor -> out
  //              sends ----> reverb / delay ------------+
  let master = null, musicGain = null, musicFilter = null, sfxGain = null;
  let reverbSend = null, delaySend = null, duckGain = null;

  function makeImpulse(seconds, decay) {
    const rate = audioCtx.sampleRate;
    const len = Math.floor(rate * seconds);
    const buffer = audioCtx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return buffer;
  }

  function initAudioGraph() {
    if (!audioCtx || master) return;
    const comp = audioCtx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 18;
    comp.ratio.value = 8;
    comp.attack.value = 0.003;
    comp.release.value = 0.18;
    comp.connect(audioCtx.destination);

    master = audioCtx.createGain();
    master.gain.value = 0.9;
    master.connect(comp);

    musicFilter = audioCtx.createBiquadFilter();
    musicFilter.type = "lowpass";
    musicFilter.frequency.value = 5200;
    musicFilter.Q.value = 0.4;
    musicGain = audioCtx.createGain();
    musicGain.gain.value = 0.85;
    musicFilter.connect(musicGain).connect(master);

    duckGain = audioCtx.createGain(); // sidechain-ducked bus (pads/bass)
    duckGain.gain.value = 1;
    duckGain.connect(musicFilter);

    sfxGain = audioCtx.createGain();
    sfxGain.gain.value = 0.95;
    sfxGain.connect(master);

    const reverb = audioCtx.createConvolver();
    reverb.buffer = makeImpulse(1.9, 2.6);
    const reverbOut = audioCtx.createGain();
    reverbOut.gain.value = 0.5;
    reverb.connect(reverbOut).connect(master);
    reverbSend = audioCtx.createGain();
    reverbSend.gain.value = 1;
    reverbSend.connect(reverb);

    const delay = audioCtx.createDelay(1);
    delay.delayTime.value = STEP_DUR * 3; // dotted-eighth echo
    const feedback = audioCtx.createGain();
    feedback.gain.value = 0.34;
    const delayFilter = audioCtx.createBiquadFilter();
    delayFilter.type = "lowpass";
    delayFilter.frequency.value = 2600;
    const delayOut = audioCtx.createGain();
    delayOut.gain.value = 0.32;
    delay.connect(delayFilter).connect(feedback).connect(delay);
    delay.connect(delayOut).connect(master);
    delaySend = audioCtx.createGain();
    delaySend.gain.value = 1;
    delaySend.connect(delay);
  }

  function panNode(x) {
    if (x === undefined || x === null || !audioCtx.createStereoPanner) return null;
    const panner = audioCtx.createStereoPanner();
    panner.pan.value = clamp((x - 0.5) * 1.5, -0.85, 0.85);
    return panner;
  }

  // opts: { dest, pan (0..1 screen x), reverb 0..1, delay 0..1, detune cents, attack }
  function tone(freq, at, dur, type, vol, slideTo, opts) {
    if (!audioCtx) return;
    initAudioGraph();
    const o = opts || {};
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    if (o.detune) osc.detune.value = o.detune;
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), at + dur);
    const attack = o.attack || 0.004;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), at + attack);
    g.gain.exponentialRampToValueAtTime(0.001, at + dur);
    let head = g;
    const panner = panNode(o.pan);
    if (panner) { g.connect(panner); head = panner; }
    head.connect(o.dest || sfxGain);
    if (o.reverb) {
      const send = audioCtx.createGain();
      send.gain.value = o.reverb;
      head.connect(send).connect(reverbSend);
    }
    if (o.delay) {
      const send = audioCtx.createGain();
      send.gain.value = o.delay;
      head.connect(send).connect(delaySend);
    }
    osc.connect(g);
    osc.start(at);
    osc.stop(at + dur + 0.05);
  }

  function noiseBurst(at, dur, vol, filterFreq, opts) {
    if (!audioCtx) return;
    initAudioGraph();
    const o = opts || {};
    const len = Math.max(1, Math.floor(audioCtx.sampleRate * dur));
    const buffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.4);
    const src = audioCtx.createBufferSource();
    src.buffer = buffer;
    const filter = audioCtx.createBiquadFilter();
    filter.type = o.filterType || "highpass";
    filter.frequency.setValueAtTime(filterFreq || 6000, at);
    if (o.filterSlide) filter.frequency.exponentialRampToValueAtTime(o.filterSlide, at + dur);
    const g = audioCtx.createGain();
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + dur);
    src.connect(filter).connect(g);
    let head = g;
    const panner = panNode(o.pan);
    if (panner) { g.connect(panner); head = panner; }
    head.connect(o.dest || sfxGain);
    if (o.reverb) {
      const send = audioCtx.createGain();
      send.gain.value = o.reverb;
      head.connect(send).connect(reverbSend);
    }
    src.start(at);
  }

  // Gold and portal bricks are permanent fixtures: the ball bounces off /
  // teleports through them, they never break, and they never block finishing
  // a level. (Level 7 was impossible: only its two portals remained.)
  const isFixture = (b) => b.kind === "gold" || b.kind === "portal";

  function intensity() {
    const total = bricks.filter((b) => !isFixture(b)).length || 1;
    const left = bricks.filter((b) => b.alive && !isFixture(b)).length;
    return clamp(0.35 + (1 - left / total) * 0.5 + (level - 1) * 0.08, 0, 1);
  }

  function scheduleStep(s, at) {
    const sd = stepDur();
    const bar = Math.floor(s / 8) % 4;
    const beat = s % 8;
    const chord = CHORDS[bar];
    const inten = intensity();
    if (musicFilter) {
      musicFilter.frequency.setTargetAtTime(1400 + inten * 5600, at, 0.1);
    }

    // Drums
    if (beat % 2 === 0) {
      tone(150, at, 0.16, "sine", 0.34, 40, { dest: musicFilter }); // kick body
      noiseBurst(at, 0.03, 0.05, 3000, { dest: musicFilter });       // kick click
      // Sidechain duck the pad/bass bus
      duckGain.gain.cancelScheduledValues(at);
      duckGain.gain.setValueAtTime(0.55, at);
      duckGain.gain.exponentialRampToValueAtTime(1, at + sd * 1.7);
    }
    if (beat === 2 || beat === 6) {
      noiseBurst(at, 0.14, 0.13, 1700, { dest: musicFilter, reverb: 0.35 }); // clap/snare
      tone(190, at, 0.09, "triangle", 0.07, 150, { dest: musicFilter });
    }
    if (beat % 2 === 1) noiseBurst(at, 0.045, 0.045, 8500, { dest: musicFilter }); // hat
    if (beat === 7) noiseBurst(at, 0.16, 0.05, 8000, { dest: musicFilter, reverb: 0.3 }); // open hat

    // Bass: sub + gritty saw through the duck bus
    const bassNote = chord.root * (beat === 6 ? 1.5 : beat === 7 ? 2 : 1);
    tone(bassNote / 2, at, sd * 0.95, "sine", 0.20, null, { dest: duckGain });
    tone(bassNote, at, sd * 0.9, "sawtooth", 0.055, null, { dest: duckGain });
    tone(bassNote, at, sd * 0.9, "square", 0.03, null, { dest: duckGain, detune: 7 });

    // Pad chord at bar start, slow attack, washed in reverb
    if (beat === 0) {
      chord.tones.forEach((f) => {
        tone(f, at, sd * 8.4, "sawtooth", 0.020, null, { dest: duckGain, detune: -9, attack: 0.25, reverb: 0.7 });
        tone(f, at, sd * 8.4, "sawtooth", 0.020, null, { dest: duckGain, detune: 9, attack: 0.25, reverb: 0.7 });
      });
    }

    // Arpeggio, brighter as intensity rises
    const arp = chord.tones[[0, 1, 2, 1][beat % 4]] * 2;
    tone(arp, at, sd * 0.85, "triangle", 0.05, null, { dest: musicFilter, delay: 0.35, reverb: 0.25 });
    if (inten > 0.62 && beat % 2 === 0) {
      tone(arp * 2, at, sd * 0.6, "sine", 0.028, null, { dest: musicFilter, delay: 0.4 });
    }

    // Hook: detuned supersaw lead with echo + reverb
    const hook = HOOK[s % 64];
    if (hook !== null && hook !== undefined) {
      const freq = 523.25 * Math.pow(2, hook / 12);
      [-11, 0, 11].forEach((det) => {
        tone(freq, at, sd * 2.1, "sawtooth", 0.030, null,
          { dest: musicFilter, detune: det, delay: 0.5, reverb: 0.45 });
      });
      tone(freq * 2, at, sd * 1.2, "sine", 0.022, null, { dest: musicFilter, reverb: 0.3 });
    }

    // End-of-loop riser
    if (s % 64 >= 60) {
      noiseBurst(at, sd, 0.018 + (s % 64 - 60) * 0.014, 2500,
        { dest: musicFilter, filterType: "bandpass", filterSlide: 7000, reverb: 0.4 });
    }
  }

  // Music tracks, switchable in the pause menu (choice is remembered).
  // Default: "Springy Two-Step" (supplied by Tomer 2026-12-23). Falls back to the synth loop if a file fails.
  const TRACKS = [
    { id: "springy", label: "🎵 Springy Two-Step", src: "music3.m4a" },
    { id: "square", label: "🎵 Square-lead Hook", src: "music2.m4a" },
    { id: "brisk", label: "🎵 Brisk 8-bit Groove", src: "music.m4a" },
    { id: "synth", label: "🎹 Synth loop", src: null },
    { id: "off", label: "🔇 Music off", src: null }
  ];
  let trackIndex = 0;
  try {
    const saved = localStorage.getItem("letter-breaker-track-v2");
    const found = TRACKS.findIndex((t) => t.id === saved);
    if (found >= 0) trackIndex = found;
  } catch (e) { /* private mode */ }
  musicOn = TRACKS[trackIndex].id !== "off";
  let musicEl = null;
  let musicElFailed = false;
  function currentTrack() { return TRACKS[trackIndex]; }
  function ensureMusicEl() {
    if (!musicEl) {
      musicEl = new Audio();
      musicEl.loop = true;
      musicEl.preload = "auto";
      musicEl.volume = 0.8;
      musicEl.addEventListener("error", () => {
        musicElFailed = true;
        if (musicOn && state === "playing") startSynthMusic();
      });
    }
    const src = currentTrack().src;
    if (src && !(musicEl.src || "").endsWith(src)) {
      musicElFailed = false;
      musicEl.src = src;
    }
    return musicEl;
  }
  function switchTrack() {
    trackIndex = (trackIndex + 1) % TRACKS.length;
    try { localStorage.setItem("letter-breaker-track-v2", currentTrack().id); } catch (e) { /* ignore */ }
    musicOn = currentTrack().id !== "off";
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
    if (musicEl) { musicEl.pause(); musicEl.currentTime = 0; }
    showMessage(currentTrack().label, 1.6);
    if (musicOn && state === "playing") startMusic();
    refreshSettingsLabels();
  }
  function startSynthMusic() {
    if (!audioCtx || !musicOn || musicTimer) return;
    initAudioGraph();
    step = 0;
    nextNoteTime = audioCtx.currentTime + 0.06;
    musicTimer = setInterval(() => {
      if (!audioCtx || state !== "playing") return;
      if (nextNoteTime < audioCtx.currentTime) nextNoteTime = audioCtx.currentTime + 0.05;
      while (nextNoteTime < audioCtx.currentTime + 0.14) {
        scheduleStep(step, nextNoteTime);
        nextNoteTime += stepDur();
        step += 1;
      }
    }, 40);
  }
  function startMusic() {
    if (!musicOn) return;
    if (currentTrack().id === "synth" || musicElFailed) { startSynthMusic(); return; }
    const el = ensureMusicEl();
    syncMusicRate();
    el.play().catch(() => { /* will retry on next user gesture */ });
  }
  function pauseMusic() {
    if (musicEl && !musicEl.paused) musicEl.pause();
  }
  function stopMusic() {
    pauseMusic();
    if (musicEl) musicEl.currentTime = 0;
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  }
  let duckTimer = null;
  function duckMusic(seconds) {
    if (musicEl && !musicEl.paused) {
      musicEl.volume = 0.25;
      clearTimeout(duckTimer);
      duckTimer = setTimeout(() => { if (musicEl) musicEl.volume = 0.8; }, seconds * 1000);
    }
    if (!audioCtx || !musicGain) return;
    const now = audioCtx.currentTime;
    musicGain.gain.cancelScheduledValues(now);
    musicGain.gain.setValueAtTime(musicGain.gain.value, now);
    musicGain.gain.exponentialRampToValueAtTime(0.18, now + 0.08);
    musicGain.gain.exponentialRampToValueAtTime(0.85, now + seconds);
  }

  // ---------- Layered, stereo-positioned sound effects ----------
  const sfx = {
    paddle(x) {
      const now = audioCtx.currentTime;
      tone(330, now, 0.09, "square", 0.07, 494, { pan: x });
      tone(165, now, 0.1, "sine", 0.10, 110, { pan: x });
      noiseBurst(now, 0.03, 0.03, 2500, { pan: x });
    },
    wall(x) {
      const now = audioCtx.currentTime;
      tone(262, now, 0.07, "triangle", 0.06, 220, { pan: x, reverb: 0.25 });
      noiseBurst(now, 0.025, 0.02, 3500, { pan: x });
    },
    brick(x, kind) {
      // Addictive explosion: sub boom + noise blast + crackle + combo sparkle
      const now = audioCtx.currentTime;
      const big = kind === "silver" ? 1.35 : 1;
      // Sub boom that drops in pitch
      tone(170 * big, now, 0.42, "sine", 0.34 * big, 38, { pan: x });
      tone(85 * big, now, 0.5, "sine", 0.22 * big, 30, { pan: x });
      // Noise blast with a sweeping lowpass (the "whoomph")
      noiseBurst(now, 0.38, 0.30 * big, 5200, { pan: x, filterType: "lowpass", filterSlide: 160, reverb: 0.45 });
      // Initial crack
      noiseBurst(now, 0.06, 0.20, 6500, { pan: x, filterType: "highpass" });
      // Random crackle pops as debris settles
      for (let i = 0; i < 5; i++) {
        const at = now + 0.05 + Math.random() * 0.22;
        noiseBurst(at, 0.03, 0.05 + Math.random() * 0.05, 2400 + Math.random() * 3000,
          { pan: clamp(x + (Math.random() - 0.5) * 0.3, 0, 1), filterType: "bandpass", reverb: 0.3 });
      }
      // Combo sparkle on top — pitch climbs the longer your streak
      const freq = 659 * Math.pow(2, brickCombo / 12);
      tone(freq, now + 0.02, 0.16, "triangle", 0.055, null, { pan: x, delay: 0.25, reverb: 0.4 });
      tone(freq * 2, now + 0.02, 0.11, "sine", 0.035, null, { pan: x, reverb: 0.4 });
      // Duck the music a touch so the boom punches through
      if (musicGain) {
        musicGain.gain.cancelScheduledValues(now);
        musicGain.gain.setValueAtTime(Math.min(musicGain.gain.value, 0.62), now);
        musicGain.gain.exponentialRampToValueAtTime(0.85, now + 0.28);
      }
    },
    silver(x) {
      const now = audioCtx.currentTime;
      [1568, 2093, 2637].forEach((f, i) =>
        tone(f, now + i * 0.012, 0.16, "sine", 0.035, null, { pan: x, reverb: 0.55 }));
      noiseBurst(now, 0.05, 0.04, 6000, { pan: x });
    },
    gold(x) {
      const now = audioCtx.currentTime;
      tone(196, now, 0.12, "square", 0.07, 185, { pan: x });
      tone(208, now, 0.12, "square", 0.05, 196, { pan: x });
      noiseBurst(now, 0.04, 0.035, 1800, { pan: x });
    },
    laser(x) {
      const now = audioCtx.currentTime;
      tone(1800, now, 0.16, "sawtooth", 0.05, 320, { pan: x, delay: 0.25 });
      tone(2400, now, 0.12, "square", 0.025, 480, { pan: x });
      noiseBurst(now, 0.1, 0.03, 5000, { pan: x, filterSlide: 1200 });
    },
    power(x) {
      const now = audioCtx.currentTime;
      [659, 880, 1108, 1318, 1760].forEach((f, i) =>
        tone(f, now + i * 0.055, 0.22, "triangle", 0.065, null, { pan: x, delay: 0.35, reverb: 0.5 }));
      noiseBurst(now, 0.35, 0.025, 7000, { pan: x, filterType: "bandpass", filterSlide: 12000, reverb: 0.5 });
    },
    extraLife(x) {
      // v80: warm major arpeggio (E-G#-B-E) + soft heartbeat thump,
      // distinct from the generic power pickup sparkle.
      const now = audioCtx.currentTime;
      extraLifeSfxCount += 1;
      duckMusic(0.8);
      tone(196, now, 0.32, "sine", 0.20, 98, { pan: x });
      tone(98, now + 0.16, 0.28, "sine", 0.14, 65, { pan: x });
      [659.25, 830.61, 987.77, 1318.51].forEach((f, i) => {
        tone(f, now + i * 0.09, 0.55, "triangle", 0.10, null, { pan: x, reverb: 0.55 });
        tone(f * 2, now + i * 0.09, 0.38, "sine", 0.04, null, { pan: x, reverb: 0.6 });
      });
      tone(2637, now + 0.36, 0.7, "sine", 0.05, null, { pan: x, reverb: 0.7 });
      noiseBurst(now + 0.05, 0.5, 0.02, 8000, { pan: x, filterType: "bandpass", filterSlide: 13000, reverb: 0.6 });
    },
    finalExplosion(x) {
      // v74: last-brick boom — deeper and longer than a normal brick,
      // pitched down to match the slow-motion moment. Sub thump +
      // sweeping noise whoomph + crack + debris crackle settling.
      const now = audioCtx.currentTime;
      finalBoomCount += 1;
      tone(130, now, 0.95, "sine", 0.52, 27, { pan: x });
      tone(64, now, 1.1, "sine", 0.34, 23, { pan: x });
      tone(210, now, 0.35, "triangle", 0.16, 52, { pan: x });
      noiseBurst(now, 0.85, 0.42, 6200, { pan: x, filterType: "lowpass", filterSlide: 85, reverb: 0.55 });
      noiseBurst(now, 0.07, 0.26, 7200, { pan: x, filterType: "highpass" });
      for (let i = 0; i < 9; i++) {
        const at = now + 0.09 + Math.random() * 0.65;
        noiseBurst(at, 0.035, 0.04 + Math.random() * 0.07, 1800 + Math.random() * 3600,
          { pan: clamp(x + (Math.random() - 0.5) * 0.45, 0, 1), filterType: "bandpass", reverb: 0.35 });
      }
      duckMusic(1.1);
    },
    shieldSave(x) {
      // v66: unmissable barrier save — low thump, glassy shield ring,
      // rising rescue arpeggio.
      const now = audioCtx.currentTime;
      tone(140, now, 0.35, "sine", 0.30, 55, { pan: x });
      noiseBurst(now, 0.30, 0.16, 4200, { pan: x, filterType: "bandpass", filterSlide: 900, reverb: 0.4 });
      [784, 1046.5, 1318.5, 1568].forEach((f, i) =>
        tone(f, now + 0.05 + i * 0.09, 0.5, "triangle", 0.10, null, { pan: x, reverb: 0.5 }));
      tone(2093, now + 0.42, 0.7, "sine", 0.06, null, { pan: x, reverb: 0.65 });
    },
    glue(x) {
      const now = audioCtx.currentTime;
      tone(340, now, 0.22, "sine", 0.10, 120, { pan: x });
      tone(520, now + 0.03, 0.16, "sine", 0.05, 180, { pan: x });
      noiseBurst(now, 0.14, 0.04, 900, { pan: x, filterType: "lowpass", filterSlide: 300 });
    },
    reverseOn(x) {
      // Tape-rewind sweep: pitch races up, then plunges back down.
      const now = audioCtx.currentTime;
      duckMusic(0.9);
      tone(240, now, 0.3, "sawtooth", 0.055, 1900, { pan: x, reverb: 0.4 });
      tone(1900, now + 0.3, 0.38, "sawtooth", 0.055, 180, { pan: x, reverb: 0.5 });
      tone(120, now, 0.68, "sine", 0.12, 60, { pan: x });
      noiseBurst(now, 0.65, 0.045, 900, { pan: x, filterType: "bandpass", filterSlide: 7000, reverb: 0.5 });
    },
    reverseOff(x) {
      const now = audioCtx.currentTime;
      duckMusic(0.9);
      tone(1900, now, 0.3, "sawtooth", 0.05, 240, { pan: x, reverb: 0.4 });
      tone(240, now + 0.3, 0.34, "sawtooth", 0.05, 1200, { pan: x, reverb: 0.5 });
      tone(60, now, 0.64, "sine", 0.11, 120, { pan: x });
      noiseBurst(now, 0.6, 0.04, 7000, { pan: x, filterType: "bandpass", filterSlide: 800, reverb: 0.5 });
    },
    fastOn(x) {
      // Rising whoosh: pitch + filter race upward.
      const now = audioCtx.currentTime;
      duckMusic(0.7);
      tone(220, now, 0.55, "sawtooth", 0.05, 1760, { pan: x, reverb: 0.4 });
      tone(440, now + 0.08, 0.47, "square", 0.03, 2640, { pan: x, reverb: 0.35 });
      noiseBurst(now, 0.55, 0.055, 700, { pan: x, filterType: "bandpass", filterSlide: 9000, reverb: 0.45 });
    },
    fastOff(x) {
      // Descending whoosh as speed settles back to normal.
      const now = audioCtx.currentTime;
      duckMusic(0.7);
      tone(1760, now, 0.5, "sawtooth", 0.045, 220, { pan: x, reverb: 0.4 });
      noiseBurst(now, 0.5, 0.045, 9000, { pan: x, filterType: "bandpass", filterSlide: 700, reverb: 0.45 });
    },
    launch(x) {
      const now = audioCtx.currentTime;
      tone(440, now, 0.22, "triangle", 0.07, 1174, { pan: x, delay: 0.3, reverb: 0.35 });
      noiseBurst(now, 0.2, 0.03, 1200, { pan: x, filterType: "bandpass", filterSlide: 5000 });
    },
    lose() {
      const now = audioCtx.currentTime;
      duckMusic(1.4);
      [392, 330, 262, 196].forEach((f, i) => {
        tone(f, now + i * 0.15, 0.28, "sawtooth", 0.07, f * 0.94, { reverb: 0.5 });
        tone(f / 2, now + i * 0.15, 0.3, "sine", 0.09, null, {});
      });
      noiseBurst(now, 0.45, 0.07, 1400, { filterType: "lowpass", filterSlide: 220, reverb: 0.4 });
      tone(70, now, 0.5, "sine", 0.22, 34, {});
    },
    gameOverSad() {
      // v111 (Tomer): sad trombone on the final fall — wah, wah,
      // wah, waaah. Chromatic descent (Bb-A-Ab-G), each note sagging
      // in pitch, last one long and drooping. Music is paused by the
      // continue offer; duck anyway for ranked/challenge game over.
      sadSfxCount += 1;
      const now = audioCtx.currentTime;
      duckMusic(2.0);
      const notes = [
        { f: 233.08, at: 0.00, dur: 0.30 },  // Bb3
        { f: 220.00, at: 0.32, dur: 0.30 },  // A3
        { f: 207.65, at: 0.64, dur: 0.30 },  // Ab3
        { f: 196.00, at: 0.96, dur: 0.85 },  // G3, long droop
      ];
      notes.forEach(({ f, at, dur }) => {
        // brassy lead + soft octave below, pitch sags ~6% per note
        tone(f, now + at, dur, "sawtooth", 0.085, f * 0.94, { attack: 0.03, reverb: 0.55 });
        tone(f * 1.003, now + at, dur, "square", 0.030, f * 0.943, { attack: 0.03, reverb: 0.4 });
        tone(f / 2, now + at, dur, "sine", 0.10, f * 0.47, { attack: 0.02 });
      });
      noiseBurst(now, 0.5, 0.05, 900, { filterType: "lowpass", filterSlide: 180, reverb: 0.4 });
      tone(65, now + 0.96, 0.9, "sine", 0.16, 40, { reverb: 0.4 });
    },

    trumpet() {
      const now = audioCtx.currentTime;
      const notes = [523.25, 659.25, 783.99, 1046.50, 783.99, 1046.50];
      const times = [0, 0.16, 0.32, 0.48, 0.78, 0.94];
      notes.forEach((freq, i) => {
        const at = now + times[i];
        const dur = i === notes.length - 1 ? 0.85 : 0.24;
        [0, 4].forEach((semi) => { // lead trumpet + harmony a third below-ish
          const f = freq * Math.pow(2, -semi / 12);
          const osc = audioCtx.createOscillator();
          osc.type = "sawtooth";
          osc.frequency.value = f;
          const vib = audioCtx.createOscillator();
          vib.frequency.value = 5.6;
          const vibGain = audioCtx.createGain();
          vibGain.gain.setValueAtTime(0, at);
          vibGain.gain.linearRampToValueAtTime(f * 0.006, at + 0.18);
          vib.connect(vibGain).connect(osc.frequency);
          const filter = audioCtx.createBiquadFilter();
          filter.type = "lowpass";
          filter.Q.value = 1.1;
          filter.frequency.setValueAtTime(f * 2.2, at);
          filter.frequency.exponentialRampToValueAtTime(f * 5.5, at + 0.07);
          filter.frequency.exponentialRampToValueAtTime(f * 3.2, at + dur);
          const g = audioCtx.createGain();
          const vol = semi === 0 ? 0.11 : 0.055;
          g.gain.setValueAtTime(0.0001, at);
          g.gain.exponentialRampToValueAtTime(vol, at + 0.045);
          g.gain.setValueAtTime(vol, at + dur * 0.72);
          g.gain.exponentialRampToValueAtTime(0.001, at + dur);
          osc.connect(filter).connect(g);
          g.connect(sfxGain);
          const send = audioCtx.createGain();
          send.gain.value = 0.55;
          g.connect(send).connect(reverbSend);
          osc.start(at); vib.start(at);
          osc.stop(at + dur + 0.05); vib.stop(at + dur + 0.05);
        });
      });
      // Timpani-ish thump under the final note
      tone(98, now + 0.94, 0.7, "sine", 0.22, 49, { reverb: 0.4 });
      noiseBurst(now + 0.94, 0.5, 0.035, 5000, { reverb: 0.6 });
    },
    intermission() {
      const now = audioCtx.currentTime;
      duckMusic(2.6);
      // Rising "next level" jingle with a little drum groove
      [392, 523, 659, 784, 659, 784, 1046].forEach((f, i) => {
        tone(f, now + i * 0.17, 0.3, "square", 0.05, null, { delay: 0.3, reverb: 0.5 });
        tone(f / 2, now + i * 0.17, 0.3, "triangle", 0.055, null, {});
      });
      [0, 0.34, 0.68, 1.02].forEach((t) => tone(130, now + t, 0.14, "sine", 0.2, 42, {}));
      [0.17, 0.51, 0.85, 1.19].forEach((t) => noiseBurst(now + t, 0.08, 0.06, 1800, { reverb: 0.35 }));
      noiseBurst(now + 1.19, 0.7, 0.03, 6000, { reverb: 0.6 });
    },
    fanfare() {
      const now = audioCtx.currentTime;
      [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => {
        tone(f, now + i * 0.11, 0.3, "square", 0.055, null, { delay: 0.3, reverb: 0.55 });
        tone(f / 2, now + i * 0.11, 0.3, "triangle", 0.06, null, {});
      });
      noiseBurst(now + 0.66, 0.5, 0.04, 6000, { reverb: 0.6 });
    }
  };
  function playSfx(name, x, extra) { if (audioCtx && sfx[name]) { initAudioGraph(); sfx[name](x, extra); } }
  let victoryEl = null;
  const VICTORY_FALLBACK_SECONDS = 5.6; // measured duration of victory.m4a
  function ensureVictoryEl() {
    if (!victoryEl) { victoryEl = new Audio("victory.m4a"); victoryEl.preload = "auto"; victoryEl.volume = 0.95; }
    return victoryEl;
  }
  function victoryDuration() {
    const el = ensureVictoryEl();
    return Number.isFinite(el.duration) && el.duration > 0 ? el.duration : VICTORY_FALLBACK_SECONDS;
  }
  function playVictory() {
    stopMusic(); // music off while the level-complete sound plays
    try {
      const el = ensureVictoryEl();
      el.currentTime = 0;
      const played = el.play();
      if (played && played.catch) played.catch(() => playSfx("trumpet"));
    } catch (e) { playSfx("trumpet"); }
    return victoryDuration();
  }
  function stopVictory() {
    if (victoryEl && !victoryEl.paused) victoryEl.pause();
  }

  const LEVELS = [
    ["1111.11111","2222.22222","3333.33333","4444.44444","5555.55555","6666.66666"],
    ["1.1.1.1.1.",".22.22222.","33..333.33",".44.44444.","5.5.55.5.5","666.666666","..7.7777.."],
    ["8..1111..8",".2.222222.","33.8..8.33",".4.444444.","55.5555.55",".6.666666.","8..7777..8"],
    [".1..22..1.","11..222.11","111.333111",".44.44444.","55..555.55","666.66.666","777.777777","..8.88.8.."],
    ["555.7.7.22..444",".5..777.2.2..4.",".5..7.7.22...4.",".5..7.7.2.2..4.",".5..7.7.2.2..4.","555.7.7.2.2.444"], // BOSS 5 — bricks spell IMRI
    ["...1..11..",".1.111111.","11.1111111",".1.111111.","...11111..","...1111...","....11...."],
    ["O..2222..O",".3.333333.","44.T..T.44",".5.555555.","66.6666.66",".7.777777."],
    ["1.2...4.5.",".6.7.1.2.3","4.5...7.1.",".2.3.4.5.6","7.1...3.4.",".5.6.7.1.2"],
    ["88.8888888","8..1111..8","8..T22T2.8","8..22222.8","8..3333..8",".4.444444."],
    ["111.3...4....6.","1...3...4...6.6","1...3...4...6.6","11..3...4...666","1...3...4...6.6","1...3...4...6.6","111.333.444.6.6"], // BOSS 10 — bricks spell ELLA (E red, L gold, L green, A purple)
    ["1...11...1","11..11..11","111.111111",".11.11111.","..1.11.1..","..1....1.."],
    ["C..3333..C",".4.444444.","55.TTT.55.",".6.666666.","77.7777.77",".1.111111."],
    ["O.88.888.O",".111.1111.","22.9..9.22",".333.3333.","44.T..T.44",".555.5555."],
    ["..1....1..",".111..111.","1111.11111","1111.11111",".111.1111.","..11.111..","...1.11..."],
    [".7..5.5.333.444","7.7.555..3...4.","7.7.5.5..3...4.","777.5.5..3...4.","7.7.5.5..3...4.","7.7.5.5.333..4."], // BOSS 15 — bricks spell AMIT
    ["7777.77777","7.88.888.7","77.7..7.77",".666.6666.","5555..5555","4444.44444","3333..3333"], // 16 fortress
    ["O.11.111.O",".222.2222.","3T33.33.3T",".444.4444.","5555.55555",".666.6666.","7777.77777"], // 17 portals
    ["8.88.888.8",".111.1111.","2222..2222",".333.3333.","4444..4444",".555.5555.","6666.66666","7777.77777"], // 18 silver maze
    ["C.11.111.C",".2T2.22.T2","3333.33333",".444.4444.","5G55.55.G5",".666.6666.","7777.77777"], // 19 curse + magnet
    ["9.88.888.9",".111.1111.","22T2.2T.22",".333.3333.","4444.44444",".555.5555.","6666.66666"], // BOSS 20
    ["1.23.332.1",".444.4444.","5555.55555",".6T6.66.T6","7777.77777",".888.8888.","1111.11111"], // 21
    ["..11.111..",".222.2222.","3333.33333",".444.4444.","5555.55555",".666.6666.","7777.77777",".888.8888."], // 22 pyramid
    ["G.11.111.G",".2C2.22.C2","3333.33333",".4T4.44.T4","5555.55555",".666.6666.","O777.777.O"], // 23 chaos
    ["8888.88888","8.11.111.8",".222.2222.","3333.33333",".444.4444.","55T5.5T.55",".666.6666.","7777.77777"], // 24 silver crown
    ["9.11.111.9",".888.8888.","33T3.3T.33",".444.4444.","55G5.5G.55",".666.6666.","7777.77777"] // FINAL BOSS 25
  ];
  // ---------- v45: 200 levels in 8 jungle worlds ----------
  // Levels 1-25 above are the original hand-made set (IMRI/ELLA/AMIT boss
  // name levels included) and never change. Levels 26-200 are generated
  // deterministically at load from a per-level seed — same layout every
  // play, no Math.random — across 7 new worlds of 25. Fixtures (gold 9 /
  // portal O) are only placed if a flood-fill proves every required brick
  // stays reachable, so no generated level can seal itself off.
  const WORLDS = [
    { name: "Jungle Trail", icon: "🌴", tint: ["#0d3d24", "#082a1a", "#04170f", "255,244,180"] },
    { name: "Bamboo Grove", icon: "🎋", tint: ["#14401c", "#0a2c14", "#051a0c", "220,255,190"] },
    { name: "River Rapids", icon: "🌊", tint: ["#0b3a3a", "#072a2e", "#04181c", "190,245,255"] },
    { name: "Ancient Ruins", icon: "🗿", tint: ["#2c3a1e", "#1c2a16", "#0e180b", "255,238,190"] },
    { name: "Firefly Hollow", icon: "✨", tint: ["#14283e", "#0c1e30", "#06121e", "255,240,170"] },
    { name: "Gorilla Mountain", icon: "🦍", tint: ["#1e3328", "#12241c", "#08150f", "225,255,225"] },
    { name: "Rainbow Falls", icon: "🌈", tint: ["#0e3542", "#0a2438", "#05141f", "210,235,255"] },
    { name: "Golden Temple", icon: "🏯", tint: ["#3a3010", "#2a220c", "#171204", "255,226,150"] }
  ];
  function worldForLevel(n) {
    return WORLDS[Math.min(WORLDS.length - 1, Math.floor((Math.max(1, n) - 1) / 25))];
  }
  // v113: celebration sublabel for the NEXT level. The world name must
  // always be the next level's world — previously the gift-chest and
  // boss branches replaced this line entirely, so at every world
  // boundary (25->26, 50->51, ... — all boss levels with a chest
  // waiting) the new world was never announced and players only ever
  // saw the plain "Next: Level N · Jungle Trail" line inside world 1.
  function nextLevelSubLabel(next, opts) {
    const o = opts || {};
    const world = worldForLevel(next);
    const newWorld = next % 25 === 1 && next > 1;
    let label;
    if (o.bossNext) label = `🦍 Next: BOSS LEVEL ${next} · ${world.name}`;
    else if (newWorld && !o.pendingChest) label = `${world.icon} New world: ${world.name} · Level ${next}!`;
    else label = `Next: Level ${next} · ${world.icon} ${world.name}`;
    if (o.pendingChest) label += " · 🎁 gift waiting";
    return label;
  }
  // v116: level-start "Get ready" sublabel. Worlds span 25 levels
  // each, so inside world 1 every level start legitimately said
  // "Jungle Trail" (Tomer flagged it as always-the-same). Show the
  // progress within the world too — the line now changes every
  // level and makes the 25-level worlds visible: level 4 reads
  // "🌴 Jungle Trail 4/25 · Get ready…", level 26 reads
  // "🎋 Bamboo Grove 1/25 · Get ready…". One shared helper for the
  // countdown, Resume and the map dwell banner so they can't drift.
  function levelStartSubLabel(n, mode) {
    if (!["normal", "ranked", "challenge"].includes(mode)) return "Get ready…";
    const world = worldForLevel(n);
    const within = ((Math.max(1, n) - 1) % 25) + 1;
    return `${world.icon} ${world.name} ${within}/25 · Get ready…`;
  }
  // Pattern families: score(r,c) in ~[0,1]; the top-K scoring cells (plus
  // seeded jitter) become bricks, so every family yields an exact brick
  // count at any difficulty. sym families are mirrored left-right.
  const LEVEL_FAMILIES = [
    { name: "waves", sym: true, score: (x, y, p) => 1 - Math.abs(Math.sin((y * (2.2 + p[0]) + Math.abs(x) * 0.55 + p[1]) * Math.PI)) },
    { name: "checkerboard", sym: true, score: (x, y, p, r, c) => ((r + c) % 2 === 0 ? 0.96 : 0.3) + y * 0.05 },
    { name: "diamond", sym: true, score: (x, y) => 1 - Math.abs(Math.abs(x) * 0.92 + Math.abs(y - 0.48) * 1.55 - 0.72) },
    { name: "pyramid", sym: true, score: (x, y) => 1 - (Math.abs(x) - (0.08 + y * 0.88)) },
    { name: "fortress", sym: true, score: (x, y, p, r, c, R) => (c % 3 !== 1 || r === 0 || r === R - 1 ? 0.95 : 0.25) - Math.abs(y - 0.5) * 0.15 },
    { name: "spiral", sym: false, score: (x, y) => { const d = Math.hypot(x * 0.82, (y - 0.48) * 1.5); const a = Math.atan2((y - 0.48) * 1.5, x * 0.82); return 1 - Math.abs(((a / Math.PI + d * 2.6) % 1 + 1) % 1 - 0.5) * 1.7; } },
    { name: "heart", sym: true, score: (x, y) => { const yy = (0.62 - y) * 1.75; const v = Math.pow(x * x + yy * yy - 0.62, 3) - x * x * Math.pow(yy, 3); return v < 0 ? 0.97 : 0.55 + v; } },
    { name: "zigzag", sym: false, score: (x, y, p) => { const tri = Math.abs(((x * 0.5 + 0.5) * (2 + Math.floor(p[0] * 2))) % 1 - 0.5) * 2; return 1 - Math.abs(y - (0.18 + tri * 0.64)) * 2.4; } },
    { name: "rings", sym: true, score: (x, y) => { const d = Math.hypot(x * 0.85, (y - 0.48) * 1.55); return 1 - Math.abs(Math.sin(d * Math.PI * 2.6)) * 0.95; } },
    { name: "leaf", sym: true, score: (x, y) => (Math.abs(x) < Math.sin(Math.PI * Math.min(1, Math.max(0.02, y))) * 0.86 ? 0.95 : 0.2) - (Math.abs(x) < 0.09 ? 0.55 : 0) },
    { name: "tree", sym: true, score: (x, y) => Math.max(1 - Math.hypot(x * 0.95, (y - 0.3) * 1.7) * 1.5, Math.abs(x) < 0.14 && y > 0.42 ? 0.96 : 0.1) },
    { name: "waterfall", sym: false, score: (x, y, p, r, c, R) => (r === R - 1 ? 0.9 : [1, 4, 6, 8].includes(c) && (r + c) % 4 !== 3 ? 0.94 : 0.28) },
    { name: "temple", sym: true, score: (x, y) => { const w = 0.3 + Math.floor(y * 4) * 0.19; const door = Math.abs(x) < 0.13 && y > 0.62; return door ? 0.05 : Math.abs(x) < w ? 0.96 - y * 0.08 : 0.15; } },
    { name: "arch", sym: true, score: (x, y) => { const d = Math.hypot(x * 0.9, (y - 0.72) * 1.6); return Math.max(1 - Math.abs(d - 0.78) * 2.6, Math.abs(x) > 0.78 ? 0.9 : 0.1); } },
    { name: "canopy", sym: true, score: (x, y, p, r, c, R, C, blobs) => Math.max(...blobs.map(([bx, by, br]) => 1 - Math.hypot(x - bx, (y - by) * 1.6) / br)) },
    { name: "cross", sym: true, score: (x, y) => Math.max(1 - Math.abs(Math.abs(x) - Math.abs(y - 0.48) * 1.5) * 2.2, 1 - Math.abs(x) * 2.4, 1 - Math.abs(y - 0.48) * 3) }
  ];
  function generatedLevel(n) {
    const rand = seededRand(0xB17C0DE + n * 7919);
    const t = (n - 26) / 174; // difficulty 0..1 across the new levels
    const bossLevel = n % 5 === 0;
    let rows = 6 + (t > 0.25 ? 1 : 0) + (t > 0.55 ? 1 : 0) + (t > 0.8 ? 1 : 0) + (rand() < 0.35 ? 1 : 0);
    rows = Math.min(9, bossLevel ? Math.max(6, rows - 1) : rows);
    const cols = 10;
    let target = Math.round((32 + t * 34) * (0.92 + rand() * 0.16));
    if (bossLevel) target = Math.round(target * 0.78);
    if (n % 25 === 0) target = Math.round(target * 1.08); // world finale
    if (n === 200) { rows = 9; target = 64; }
    target = Math.max(26, Math.min(rows * cols - 14, target));
    const family = n === 200
      ? LEVEL_FAMILIES.find((f) => f.name === "temple")
      : LEVEL_FAMILIES[(n * 7 + Math.floor(rand() * 5)) % LEVEL_FAMILIES.length];
    const p = [rand(), rand(), rand()];
    const blobs = Array.from({ length: 5 }, () => [(rand() * 2 - 1) * 0.75, 0.15 + rand() * 0.7, 0.42 + rand() * 0.4]);
    const noise = [];
    for (let r = 0; r < rows; r++) {
      noise.push([]);
      for (let c = 0; c < cols; c++) noise[r].push(rand());
    }
    if (family.sym) for (let r = 0; r < rows; r++) for (let c = 5; c < cols; c++) noise[r][c] = noise[r][cols - 1 - c];
    const cells = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = c / (cols - 1) * 2 - 1;
      const y = rows === 1 ? 0 : r / (rows - 1);
      cells.push({ r, c, s: family.score(x, y, p, r, c, rows, cols, blobs) + noise[r][c] * 0.22 });
    }
    cells.sort((a, b) => b.s - a.s);
    const grid = Array.from({ length: rows }, () => Array(cols).fill("."));
    const colorMode = Math.floor(rand() * 3);
    const colorOff = Math.floor((n - 1) / 25) + Math.floor(rand() * 7);
    const digit = (r, c) => String(((colorMode === 0 ? r : colorMode === 1 ? r + c : c) + colorOff) % 7 + 1);
    // Symmetric families are selected in mirrored pairs so the shape
    // stays symmetric instead of fraying at the score threshold.
    let chosen;
    if (family.sym) {
      chosen = [];
      const seenPair = new Set();
      for (const cell of cells) {
        if (chosen.length >= target) break;
        const key = cell.r * cols + Math.min(cell.c, cols - 1 - cell.c);
        if (seenPair.has(key)) continue;
        seenPair.add(key);
        chosen.push(cell, { r: cell.r, c: cols - 1 - cell.c });
      }
    } else {
      chosen = cells.slice(0, target);
    }
    chosen.forEach(({ r, c }) => { grid[r][c] = digit(r, c); });
    // Specials replace normal bricks; counts scale with t and stay capped.
    const shuffled = [...chosen];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    let cursor = 0;
    const place = (count, ch) => {
      for (let i = 0; i < count && cursor < shuffled.length; i++, cursor++) {
        grid[shuffled[cursor].r][shuffled[cursor].c] = ch;
      }
    };
    place(Math.round(target * (0.04 + t * 0.14)), "8"); // silver, 2 HP
    place(2 + Math.round(t * 3), "T"); // explosive
    if (t > 0.15) place(1 + (t > 0.6 ? 1 : 0), "G"); // magnet
    if (t > 0.3) place(1 + (t > 0.75 ? 1 : 0), "C"); // curse
    // Fixtures (gold/portal) in mirrored pairs, never in the bottom row,
    // never touching another fixture — and only kept if every required
    // brick remains reachable around them (flood fill through any
    // non-fixture cell, since breakable bricks eventually open).
    const reachable = () => {
      const seen = Array.from({ length: rows }, () => Array(cols).fill(false));
      const queue = [];
      for (let c = 0; c < cols; c++) if (!"9O".includes(grid[rows - 1][c])) { seen[rows - 1][c] = true; queue.push([rows - 1, c]); }
      while (queue.length) {
        const [r, c] = queue.pop();
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dr, dc]) => {
          const nr = r + dr, nc = c + dc;
          if (nr < 0 || nc < 0 || nr >= rows || nc >= cols || seen[nr][nc]) return;
          if ("9O".includes(grid[nr][nc])) return;
          seen[nr][nc] = true;
          queue.push([nr, nc]);
        });
      }
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        if (grid[r][c] !== "." && !"9O".includes(grid[r][c]) && !seen[r][c]) return false;
      }
      return true;
    };
    const fixturePairs = [];
    const wantGold = n === 200 ? 2 : (n >= 40 && rand() < 0.35 + t * 0.45 ? 1 : 0) + (t > 0.55 && rand() < 0.5 ? 1 : 0);
    const wantPortal = n === 200 ? 1 : (t > 0.1 && rand() < 0.45 ? 1 : 0);
    const tryFixturePair = (ch) => {
      const spots = shuffled.filter(({ r, c }) => c < 4 && r < rows - 1
        && /[1-7]/.test(grid[r][c]) && /[1-7]/.test(grid[r][cols - 1 - c]));
      for (const { r, c } of spots) {
        // No fixture near another, and none within 3 rows in the same
        // column band: a vertical ball must never get trapped bouncing
        // between two fixtures (found by bot playthrough on L200).
        const nearFixture = [[r, c], [r, cols - 1 - c]].some(([fr, fc]) => {
          for (let nr = 0; nr < rows; nr++) for (let nc = 0; nc < cols; nc++) {
            if (!"9O".includes(grid[nr][nc])) continue;
            if (Math.abs(nr - fr) + Math.abs(nc - fc) <= 1) return true;
            if (Math.abs(nc - fc) <= 1 && Math.abs(nr - fr) <= 3) return true;
          }
          return false;
        });
        if (nearFixture) continue;
        const savedA = grid[r][c], savedB = grid[r][cols - 1 - c];
        grid[r][c] = ch;
        grid[r][cols - 1 - c] = ch;
        if (reachable()) { fixturePairs.push([r, c, ch]); return; }
        grid[r][c] = savedA;
        grid[r][cols - 1 - c] = savedB;
      }
    };
    for (let i = 0; i < wantGold; i++) tryFixturePair("9");
    for (let i = 0; i < wantPortal; i++) tryFixturePair("O");
    // Trim fully empty edge rows so the field anchors to the top.
    while (grid.length > 5 && grid[0].every((ch) => ch === ".")) grid.shift();
    while (grid.length > 5 && grid[grid.length - 1].every((ch) => ch === ".")) grid.pop();
    return grid.map((row) => row.join(""));
  }
  for (let n = 26; n <= 200; n++) LEVELS.push(generatedLevel(n));

  // The HUD bar is a fixed CSS-pixel height while bricks use height
  // fractions, so on shorter viewports (browser chrome visible) a fixed
  // fraction put the top row right against the badge. Anchor the field
  // to the HUD's bottom edge instead: badge bottom sits at
  // safeTop + 154 * (canvasCssW / 720) CSS px (see renderHUD geometry:
  // 20 top gap + 134 badge). HUD size is width-proportioned, so it is the
  // same CSS size in Safari and in taller standalone full screen (v41).
  function hudBottomCss() {
    return safeTopCss + 198 * canvasCssW / 720; // +44 ticker strip above bar (v54)
  }
  function bossCenterY() {
    // Room for the BOSS label/HP bar above the boss, clear of the badge.
    return clamp((hudBottomCss() + 30) / canvasCssH + 0.026, 0.145, 0.27);
  }
  let fieldCols = 10;
  function layoutField() {
    if (boss) {
      boss.y = bossCenterY();
      // Boss height width-proportioned (was a height fraction, so it grew
      // taller in standalone full screen).
      boss.h = 38 * (canvasCssW / 393) / canvasCssH;
    }
    const cols = fieldCols;
    const marginX = 0.045;
    const top = boss
      ? boss.y + 0.026 + 16 / canvasCssH
      : clamp((hudBottomCss() + 46) / canvasCssH, 0.14, 0.26);
    const bw = (1 - marginX * 2) / cols;
    const brickScale = 10 / cols;
    const brickGap = 0.006 * brickScale;
    // Brick height/gap width-proportioned (v41): a height fraction made
    // bricks square-ish/taller in standalone full screen than in Safari.
    const bh = (bw - brickGap) * (canvasCssW / canvasCssH) * 0.72;
    const brickGapY = brickGap * canvasCssW / canvasCssH;
    bricks.forEach((b) => {
      b.x = marginX + b.col * bw;
      b.y = top + b.row * (bh + brickGapY);
      b.w = bw - brickGap;
      b.h = bh;
    });
  }

  function buildLevel(n, keepBall) {
    const pattern = customPattern || LEVELS[(n - 1) % LEVELS.length];
    levelStartAt = performance.now();
    extraLifeDroppedThisLevel = false;
    bossHitTakenThisLevel = false;
    livesLostThisLevel = 0;
    lastBrickAnnounced = false;
    resetClutchSlowmo();
    levelSeedState = rngState;
    boss = null;
    enemyShots = [];
    if (["normal", "ranked", "challenge"].includes(gameMode) && n % 5 === 0) {
      const tier = n / 5;
      // HP/speed scale gently past level 25 and cap, so late bosses are
      // marathons of skill, not patience (L25: 64 HP, L200: 90 HP).
      const bossHp = tier <= 5 ? 14 + tier * 10
        : 64 + Math.round(28 * (1 - Math.exp(-(tier - 5) / 14)));
      boss = {
        x: 0.5, y: bossCenterY(),
        w: 0.34 + Math.min(0.06, Math.max(0, tier - 5) * 0.002), h: 0.052,
        hp: bossHp, maxHp: bossHp,
        vx: Math.min(0.34, 0.10 + tier * 0.035),
        flash: 0, shootTimer: 2.2, hitCooldown: 0, tier
      };
    }
    // Most levels are 10 columns; wider patterns (Level 10's ELLA, 15 cols)
    // shrink brick height/gaps proportionally so bricks keep their gem shape.
    const cols = Math.max(10, ...pattern.map((row) => row.length));
    fieldCols = cols;
    bricks = [];
    pattern.forEach((row, r) => {
      [...row.padEnd(cols, ".")].forEach((ch, c) => {
        if (ch === ".") return;
        const kind = ch === "8" ? "silver" : ch === "9" ? "gold"
          : ch === "T" ? "explosive" : ch === "O" ? "portal"
          : ch === "G" ? "magnet" : ch === "C" ? "curse" : "normal";
        const specialColors = { explosive: "#e63946", portal: "#00e5c7", magnet: "#8b2fc9", curse: "#4a14b8" };
        bricks.push({
          col: c, row: r, x: 0, y: 0, w: 0, h: 0,
          color: specialColors[kind] || BRICK_COLORS[(Number(ch) - 1) % BRICK_COLORS.length],
          kind, hp: kind === "silver" ? 2 : (kind === "gold" || kind === "portal") ? 999 : 1,
          alive: true, flash: 0
        });
      });
    });
    layoutField();
    levelBrickTotal = bricks.filter((b) => !isFixture(b)).length;
    resetCombo();
    letters = [];
    lasers = [];
    if (!keepBall) resetBall();
  }
  // Blitz field: seeded endless bricks, denser/faster as fields clear.
  function blitzPattern(field) {
    const rows = 5 + Math.min(3, field);
    const density = Math.min(0.92, 0.72 + field * 0.04);
    const out = [];
    for (let r = 0; r < rows; r++) {
      let row = "";
      for (let c = 0; c < 10; c++) {
        if (c === 4) { row += "."; continue; } // entry column
        const roll = gameRandom();
        if (roll > density) row += ".";
        else if (roll < 0.05 + field * 0.008) row += "8";
        else if (roll < 0.09 + field * 0.01) row += "T";
        else row += String(1 + Math.floor(gameRandom() * 7));
      }
      out.push(row);
    }
    if (!out.some((row) => /[1-8T]/.test(row))) out[0] = "1111.11111";
    return out;
  }

  function ballRadius(ball) { return timers.B > 0 ? ball.r * 2.3 : ball.r; }
  function paddleWidth() {
    if (shrinkTimer > 0) return 0.125;
    return timers.W > 0 ? 0.30 : 0.21;
  }
  function paddleY() { return 0.925; }

  function resetBall() {
    // The serve ball waits for a tap — glueTimer stays 0, so the 5-second
    // glue limit below never auto-launches the opening serve.
    balls = [{ x: paddle.x, y: paddleY() - 0.022, vx: 0, vy: 0, r: 0.013, stuck: true, glueTimer: 0, trail: [] }];
    gluedBall = balls[0];
  }

  function releaseBall(ball, auto) {
    if (!ball || !ball.stuck) return false;
    const wasGlued = ball.glueTimer > 0;
    ball.stuck = false;
    ball.glueTimer = 0;
    gluedBall = balls.find((b) => b.stuck) || null;
    // A glue release (tap or the 5s auto-release) aims by where the ball
    // stuck on the paddle, so the player can plan the angle while waiting.
    // The opening serve keeps its familiar slight-random launch.
    const rel = clamp((ball.x - paddle.x) / (paddleWidth() / 2), -1, 1);
    const angle = wasGlued
      ? -Math.PI / 2 + rel * 1.05
      : -Math.PI / 2 + (gameRandom() * 0.5 - 0.25); // seeded serve angle
    const speed = clamp(Math.hypot(ball.vx, ball.vy) || (0.56 + level * 0.03), 0.5, 1.05);
    ball.vx = Math.cos(angle) * speed;
    ball.vy = Math.sin(angle) * speed;
    ball.y = paddleY() - ballRadius(ball) - 0.002;
    playSfx("launch", paddle.x);
    // v81: Extra Balls ×3 wheel prize — two golden companions join
    // the serve, making three balls total.
    if (gifts.pendingBalls > 0 && gameMode === "normal") {
      gifts.pendingBalls = 0;
      saveGifts();
      refreshInventory();
      [-0.5, 0.5].forEach((off) => {
        const a = angle + off;
        balls.push({ x: ball.x, y: ball.y, vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed, r: ball.r, stuck: false, trail: [], golden: true });
      });
      ball.golden = true;
      showMessage("🟡 Extra Balls ×3!", 2);
      buzz([40, 40, 90]);
    }
    if (auto) { showMessage("🧲 Glue released!", 0.9); buzz(20); }
    return true;
  }

  function launchBall() {
    return releaseBall(balls.find((b) => b.stuck), false);
  }

  async function enableTilt() {
    try {
      if (typeof DeviceOrientationEvent !== "undefined"
          && typeof DeviceOrientationEvent.requestPermission === "function") {
        const result = await DeviceOrientationEvent.requestPermission();
        if (result !== "granted") return;
      }
      if (typeof DeviceMotionEvent !== "undefined"
          && typeof DeviceMotionEvent.requestPermission === "function") {
        await DeviceMotionEvent.requestPermission().catch(() => {});
      }
      tiltEnabled = true;
      tiltNeutral = null; // calibrate on first reading
    } catch (e) { /* tilt unavailable; drag still works */ }
  }

  function onOrientation(event) {
    if (!tiltEnabled || event.gamma === null || event.gamma === undefined) return;
    if (tiltNeutral === null) tiltNeutral = event.gamma;
    const delta = event.gamma - tiltNeutral;
    // Gentle curve: small tilts move slowly, bigger tilts move faster.
    const raw = clamp(delta / 26, -1, 1);
    tiltValue = Math.sign(raw) * Math.pow(Math.abs(raw), 1.35);
    // Low-pass filter so sensor noise never makes the paddle jitter.
    const now = performance.now();
    const dt = clamp((now - lastTiltAt) / 1000, 0.001, 0.1);
    lastTiltAt = now;
    const alpha = 1 - Math.exp(-dt / 0.09);
    tiltFiltered += (tiltValue - tiltFiltered) * alpha;
  }
  window.addEventListener("deviceorientation", onOrientation);

  function goFullscreen() {
    const el = document.documentElement;
    if (el.requestFullscreen && !document.fullscreenElement) {
      el.requestFullscreen().catch(() => {});
    }
    if (screen.orientation && screen.orientation.lock) {
      screen.orientation.lock("portrait").catch(() => {});
    }
  }

  function dailyPattern() {
    const seedText = jerusalemDate();
    let seed = 2166136261;
    for (const ch of seedText) { seed ^= ch.charCodeAt(0); seed = Math.imul(seed, 16777619); }
    const rand = () => {
      seed = Math.imul(seed ^ (seed >>> 15), 2246822519);
      seed ^= seed >>> 13;
      return ((seed >>> 0) % 10000) / 10000;
    };
    const rows = [];
    for (let r = 0; r < 7; r++) {
      let row = "";
      for (let c = 0; c < 5; c++) {
        const roll = rand();
        row += roll < 0.14 ? "." : roll < 0.20 ? "8" : roll < 0.25 ? "T" : String(1 + Math.floor(rand() * 7));
      }
      const full = row + [...row].reverse().join("");
      rows.push(full.slice(0, 4) + "." + full.slice(5)); // empty entry column
    }
    return rows;
  }

  function startGame(mode, startLevel, pattern, opts = {}) {
    markHasPlayed(); // v110: main-menu name row is fresh-players only
    warnIncognitoOnStart(); // v112: one toast if storage is ephemeral
    gameMode = mode || "normal";
    if (gameMode !== "challenge") challenge = null;
    if (gameMode !== "name") nameLevelName = "";
    // Seed the run: Ranked = weekly seed (same drops for everyone this
    // week), Daily = date seed, Challenge = link seed, Name = name seed,
    // Classic/Blitz/Custom = fresh random seed (shareable afterwards).
    if (opts.seed != null) seedRng(opts.seed);
    else if (gameMode === "ranked") seedRng(hashSeed("ranked-" + weekKey()));
    else if (gameMode === "daily") seedRng(hashSeed("daily-" + jerusalemDate()));
    else if (gameMode === "name") seedRng(hashSeed("name-" + nameLevelName));
    else seedRng((Math.random() * 4294967296) >>> 0);
    customPattern = pattern
      || (gameMode === "daily" ? dailyPattern()
        : gameMode === "blitz" ? blitzPattern(0)
        : gameMode === "name" ? namePattern(nameLevelName)
        : null);
    if (!audioCtx) {
      try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* no audio */ }
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
    initAudioGraph();
    stopVictory();
    celebrating = false;
    countdownPhase = false;
    pendingMapAdvance = null;
    mapAdvancePhase = false;
    giftDwellPhase = false;
    if (celebrationContinueBtn) celebrationContinueBtn.classList.add("hidden");
    ensureVictoryEl(); // preload so its duration is known at level end
    level = startLevel || 1;
    score = 0;
    wordCollected.clear();
    continueUsed = 0;
    continueWheelUsed = false; // v87: new game = wheel available again
    feverTimer = 0;
    shrinkTimer = 0;
    resetClutchSlowmo();
    lives = 3; // v85: SPARE hearts — ❤️3 + current ball; ❤️0 is the last playable ball, failing at ❤️0 ends
    blitzTime = gameMode === "blitz" ? 60 : 0;
    blitzFields = 0;
    timers = { S: 0, G: 0, P: 0, W: 0, B: 0, R: 0, F: 0 };
    clearReverseFx();
    clearFast();
    paddle.x = paddle.targetX = 0.5;
    pbAtRunStart = personalBest(gameMode);
    clearSavedGame(gameMode);
    buildLevel(level);
    if (gameMode === "normal") applyPendingPower();
    overlay.classList.add("hidden");
    pauseMenu.classList.add("hidden");
    pauseBtn.classList.remove("hidden");
    state = "playing";
    if (isTouch) { if (controlMode === "tilt") enableTilt(); goFullscreen(); }
    startMusic();
    fetchRivalScores();
    if (gameMode === "ranked") missionEvent("ranked");
    if (gameMode === "daily") missionEvent("daily");
    if (gameMode === "name") missionEvent("nameLevel");
    saveGame();
    showMessage(
      gameMode === "blitz" ? "⚡ BLITZ — 60 seconds, endless bricks!"
      : gameMode === "ranked" ? "🏆 Ranked — same drops for everyone this week!"
      : gameMode === "challenge" && challenge ? `🎯 Beat ${challenge.by}'s ${challenge.target.toLocaleString("en-US")}!`
      : gameMode === "name" ? `🔤 ${nameLevelName}'s level — tap to launch!`
      : gameMode === "daily" ? "📅 Daily challenge — good luck!"
      : gameMode === "custom" ? "✏️ Your custom level!"
      : boss ? `🦍 BOSS LEVEL ${level}!`
      : isTouch ? (controlMode === "tilt" ? "Tilt to move — tap to launch!" : "Swipe to move — tap to launch!")
      : `Level ${level} — tap to launch!`, 2.4);
  }

  function refreshSettingsLabels() {
    const rows = {
      control: controlMode === "tilt"
        ? `<span class="row-icon" aria-hidden="true">🎚️</span><span class="row-text"><b>Control: Tilt</b></span><span class="row-chip">Tap for Swipe</span>`
        : `<span class="row-icon" aria-hidden="true">👆</span><span class="row-text"><b>Control: Swipe</b></span><span class="row-chip">Tap for Tilt</span>`,
      music: `<span class="row-icon" aria-hidden="true">🎵</span><span class="row-text"><b>Music: ${escapeHTML(currentTrack().label.replace(/^[^\p{L}\p{N}]+/u, ""))}</b><small>(Tap to switch)</small></span>`,
      skin: `<span class="row-icon paddle-glyph" aria-hidden="true"></span><span class="row-text"><b>Paddle Skin: ${escapeHTML(SKINS[skinIndex].name)} <span class="stars-gold">⭐ ${totalStars()}</span></b><small>(Tap to switch)</small></span>`,
      trail: `<span class="row-icon" aria-hidden="true">☄️</span><span class="row-text"><b>Ball Trail: ${escapeHTML(TRAILS[trailIndex].name)}</b><small>(Tap to switch)</small></span>`,
      vibration: `<span class="row-icon" aria-hidden="true">📳</span><span class="row-text"><b>Vibration: ${vibrationOn ? "On" : "Off"}</b><small>${navigator.vibrate ? "(Tap to switch)" : "not supported on this device"}</small></span><span class="row-chip">${vibrationOn ? "ON" : "OFF"}</span>`
    };
    Object.entries(rows).forEach(([key, html]) => {
      const btn = panelBody.querySelector(`[data-setting="${key}"]`);
      if (btn) btn.innerHTML = html;
    });
  }
  let pausedFrom = "playing";
  function pauseGame() {
    if (mapOpen && mapMode === "transition") return; // explorer is walking
    if (state !== "playing" && state !== "transition") return;
    saveGame();
    pausedFrom = state;
    state = "paused";
    refreshInventory(); // v66: pause shows shields/tokens/pending power
    pauseMusic();
    if (celebrating) stopVictory();
    pauseMenu.classList.remove("hidden");
    pauseBtn.classList.add("hidden");
  }
  function resumeGame() {
    if (state !== "paused") return;
    state = pausedFrom;
    pauseMenu.classList.add("hidden");
    pauseBtn.classList.remove("hidden");
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
    if (celebrating && pausedFrom === "transition") {
      if (!celebrationChimeDone) {
        const played = ensureVictoryEl().play();
        if (played && played.catch) played.catch(() => {});
      } // chime already ended: keep waiting for Continue, no music yet
    } else {
      startMusic();
    }
    if (controlMode === "tilt") { tiltNeutral = null; tiltFiltered = 0; }
    showMessage("▶ Go!", 0.8);
  }

  // Back to the main menu from anywhere (v37): pause menu in every mode,
  // both end screens, and the continue offer. The start screen DOM is
  // replaced by the end screens, so returning is a clean reload to ?v=88
  // (fresh timers/effects/music, exactly like a fresh load) — but the
  // run's fate is settled first:
  //  - Blitz / Ranked / Challenge mid-run: run discarded, autosave
  //    cleared, NO partial score submitted. Ranked/Challenge ask first
  //    (single-attempt runs); Blitz quits immediately.
  //  - Classic / Daily / Custom / Name mid-run: autosaved, so the start
  //    screen offers Resume exactly where the player left off.
  //  - Continue offer: treated as declining — final score recorded once.
  //  - End screens: score was already submitted by showEnd; just exit.
  // state is set to "ready" before navigating so the pagehide /
  // beforeunload autosave can't resurrect a discarded run.
  function quitToMainMenu() {
    const inRun = ["playing", "paused", "transition", "continue"].includes(state);
    if (inRun && (gameMode === "ranked" || gameMode === "challenge")) {
      const label = gameMode === "ranked" ? "ranked run" : "challenge attempt";
      if (!window.confirm(`Quit this ${label}? Your score won't be submitted.`)) return;
    }
    if (inRun) {
      if (state === "continue") {
        recordHighScore();
        clearSavedGame(gameMode);
        if (gameMode === "normal") resetAllProgress(); // v66 finish reset
      } else if (gameMode === "blitz" || gameMode === "ranked" || gameMode === "challenge") {
        clearSavedGame(gameMode);
      } else {
        saveGame();
      }
    }
    state = "ready";
    celebrating = false;
    pendingMapAdvance = null;
    mapAdvancePhase = false;
    countdownPhase = false;
    if (celebrationContinueBtn) celebrationContinueBtn.classList.add("hidden");
    resetClutchSlowmo();
    timers.R = 0;
    clearReverseFx();
    clearFast();
    messageTimer = 0;
    rivalScores = [];
    stopMusic();
    stopVictory();
    pauseMenu.classList.add("hidden");
    continueMenu.classList.add("hidden");
    adOverlay.classList.add("hidden");
    panel.classList.add("hidden");
    pauseBtn.classList.add("hidden");
    location.href = location.pathname + "?v=98";
  }


  function loadJSON(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; }
  }
  function saveJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* ignore */ }
  }

  const API_BASE = (window.LETTER_BREAKER_API || "").replace(/\/$/, "");
  // ---------- v91: privacy consent ----------
  // First launch (and whenever the policy version changes) the player
  // chooses: analytics, leaderboard sharing, personalised ads.
  // Accept all and Essential only are equally prominent; toggles are
  // pre-ticked ON for a new player (v119, Tomer's call) — nothing is
  // recorded or sent until the player taps a save/accept button, and
  // any toggle can be switched off first. Choices persist on-device and
  // can be changed/withdrawn in Settings -> Privacy Choices.
  // Analytics events and leaderboard submissions are gated on these.
  const POLICY_VERSION = 1;
  const CONSENT_KEY = "brick-jungle-consent";
  let consentReturnToSettings = false;
  function loadConsent() {
    const c = loadJSON(CONSENT_KEY, null);
    if (!c || c.version !== POLICY_VERSION) return null;
    return { analytics: !!c.analytics, leaderboard: !!c.leaderboard, ads: !!c.ads };
  }
  function consentAllows(key) {
    const c = loadConsent();
    return !!(c && c[key]);
  }
  function saveConsent(choices) {
    saveJSON(CONSENT_KEY, {
      version: POLICY_VERSION,
      analytics: !!choices.analytics,
      leaderboard: !!choices.leaderboard,
      ads: !!choices.ads,
      at: new Date().toISOString()
    });
  }
  function consentEl(id) { return document.getElementById(id); }
  function showConsentSheet(fromSettings) {
    consentReturnToSettings = !!fromSettings;
    const current = loadConsent();
    const set = (id, on) => { const el = consentEl(id); if (el) el.checked = !!on; };
    // v119: fresh player (no stored consent) -> all toggles ON by
    // default; returning player -> stored choices exactly as saved.
    set("consentAnalytics", current ? current.analytics : true);
    set("consentLeaderboard", current ? current.leaderboard : true);
    set("consentAds", current ? current.ads : true);
    const overlay = consentEl("consentOverlay");
    if (overlay) overlay.classList.remove("hidden");
  }
  function hideConsentSheet() {
    const overlay = consentEl("consentOverlay");
    if (overlay) overlay.classList.add("hidden");
  }
  function applyConsent(choices) {
    saveConsent(choices);
    hideConsentSheet();
    if (choices.analytics) recordVisit();
    if (consentReturnToSettings) { consentReturnToSettings = false; openSettings(); }
  }
  function initConsent() {
    const on = (id, fn) => { const el = consentEl(id); if (el) el.addEventListener("click", fn); };
    on("consentAcceptBtn", () => applyConsent({ analytics: true, leaderboard: true, ads: true }));
    on("consentEssentialBtn", () => applyConsent({ analytics: false, leaderboard: false, ads: false }));
    on("consentSaveBtn", () => applyConsent({
      analytics: !!(consentEl("consentAnalytics") || {}).checked,
      leaderboard: !!(consentEl("consentLeaderboard") || {}).checked,
      ads: !!(consentEl("consentAds") || {}).checked
    }));
    if (loadConsent()) {
      if (consentAllows("analytics")) recordVisit();
    } else {
      showConsentSheet(false);
    }
  }

  function escapeHTML(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
  }
  function analyticsData() {
    const data = loadJSON("letter-breaker-analytics", { visits: [], levels: [] });
    if (!Array.isArray(data.visits)) data.visits = [];
    if (!Array.isArray(data.levels)) data.levels = [];
    // v67 privacy: scrub IPs / user-agents stored by older versions.
    let scrubbed = false;
    data.visits.forEach((v) => {
      if (v && ("ip" in v || "userAgent" in v)) { delete v.ip; delete v.userAgent; scrubbed = true; }
    });
    if (scrubbed) saveJSON("letter-breaker-analytics", data);
    return data;
  }
  function saveAnalytics(data) {
    data.visits = data.visits.slice(-500);
    data.levels = data.levels.slice(-1000);
    saveJSON("letter-breaker-analytics", data);
  }
  function apiPost(path, payload) {
    if (!API_BASE || typeof fetch !== "function") return;
    try {
      fetch(API_BASE + path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload || {}),
        keepalive: true
      }).catch(() => {});
    } catch (e) { /* analytics must never break the game */ }
  }
  function recordVisit() {
    if (!consentAllows("analytics")) return; // v91 consent gate
    // v67 privacy: no IP lookup, no user-agent — the server records only
    // the country from Cloudflare geolocation.
    let already = false;
    try {
      already = sessionStorage.getItem("letter-breaker-visit-recorded") === "1";
      sessionStorage.setItem("letter-breaker-visit-recorded", "1");
    } catch (e) { /* ignore */ }
    if (already) return;
    const data = analyticsData();
    data.visits.push({ at: new Date().toISOString(), name: playerName() });
    saveAnalytics(data);
    apiPost("/visit", { name: playerName() });
  }
  function recordLevelFinished(finishedLevel) {
    if (!consentAllows("analytics")) return; // v91 consent gate
    const entry = { at: new Date().toISOString(), level: finishedLevel, mode: gameMode, name: playerName(), score };
    const data = analyticsData();
    data.levels.push(entry);
    saveAnalytics(data);
    apiPost("/level", entry);
  }

  // ---------- v36: lifetime stats, missions, achievements ----------
  function lifetimeStats() {
    const stats = loadJSON("letter-breaker-stats", {});
    return stats && typeof stats === "object" ? stats : {};
  }
  function statAdd(key, amount = 1) {
    const stats = lifetimeStats();
    stats[key] = (stats[key] || 0) + amount;
    saveJSON("letter-breaker-stats", stats);
    return stats[key];
  }
  function statMax(key, value) {
    const stats = lifetimeStats();
    if (value > (stats[key] || 0)) {
      stats[key] = value;
      saveJSON("letter-breaker-stats", stats);
    }
    return stats[key] || 0;
  }
  const ACHIEVEMENTS = [
    { id: "first-boss", icon: "👾", name: "Boss Slayer", desc: "Defeat your first boss", stat: "bossesDefeated", target: 1 },
    { id: "combo-x5", icon: "⚡", name: "Combo King", desc: "Reach a x5 combo multiplier", stat: "maxMultiplier", target: 5, reward: "Inferno paddle skin" },
    { id: "reverse-survivor", icon: "⟲", name: "Reverse Survivor", desc: "Survive a full 12s Reverse", stat: "reverseSurvived", target: 1, reward: "Nebula paddle skin" },
    { id: "extra-complete", icon: "✨", name: "EXTRA!", desc: "Complete the EXTRA word", stat: "extraCompleted", target: 1, reward: "Hearts ball trail" },
    { id: "fever", icon: "🔥", name: "Fever Pitch", desc: "Trigger Fever Mode", stat: "fevers", target: 1, reward: "Rainbow ball trail" },
    { id: "blitz-3000", icon: "⏱️", name: "Blitz Runner", desc: "Score 3,000 in one Blitz", stat: "blitzBest", target: 3000, reward: "Comet ball trail" },
    { id: "challenge-win", icon: "🎯", name: "Challenger", desc: "Win a friend challenge", stat: "challengesWon", target: 1 },
    { id: "perfect-saves", icon: "🧤", name: "Safe Hands", desc: "Make 10 Perfect Saves", stat: "perfectSaves", target: 10 },
    { id: "missions-10", icon: "🎯", name: "Mission Pro", desc: "Complete 10 daily missions", stat: "missionsCompleted", target: 10 },
    { id: "level-15", icon: "🗺️", name: "Halfway Hero", desc: "Reach level 15", stat: "maxLevel", target: 15 },
    { id: "champion", icon: "🏆", name: "Brick Champion", desc: "Clear all 200 levels", stat: "maxLevel", target: 201, reward: "Diamond skin + Champion Gold trail" }
  ];
  // v46: achievements, once earned, are permanent. The earned set is
  // persisted and merged with the live-computed set, so raising a target
  // later (Champion: clear 25 -> clear 200 in v45) never re-locks an
  // achievement or its skin/trail reward. On first run the set is seeded
  // from current stats using the OLD targets, grandfathering anyone who
  // had already earned Champion under the 25-level rule.
  const LEGACY_ACH_TARGETS = { champion: 26 }; // pre-v45: maxLevel 26 = cleared all 25
  let earnedAchCache = null;
  function earnedAchievements() {
    if (earnedAchCache) return earnedAchCache;
    const stored = loadJSON("letter-breaker-achievements-earned", null);
    if (Array.isArray(stored)) {
      earnedAchCache = new Set(stored.filter((id) => ACHIEVEMENTS.some((a) => a.id === id)));
    } else {
      const stats = lifetimeStats();
      earnedAchCache = new Set(ACHIEVEMENTS
        .filter((a) => (stats[a.stat] || 0) >= (LEGACY_ACH_TARGETS[a.id] ?? a.target))
        .map((a) => a.id));
      // A selected Diamond skin / Champion Gold trail also proves Champion
      // was earned under the old rule, even if stats were somehow lost.
      if ((SKINS[skinIndex] && SKINS[skinIndex].ach === "champion") ||
          (TRAILS[trailIndex] && TRAILS[trailIndex].ach === "champion")) {
        earnedAchCache.add("champion");
      }
      saveJSON("letter-breaker-achievements-earned", [...earnedAchCache]);
    }
    return earnedAchCache;
  }
  function unlockedAchievements() {
    const stats = lifetimeStats();
    const earned = earnedAchievements();
    let grew = false;
    ACHIEVEMENTS.forEach((a) => {
      if (!earned.has(a.id) && (stats[a.stat] || 0) >= a.target) { earned.add(a.id); grew = true; }
    });
    if (grew) saveJSON("letter-breaker-achievements-earned", [...earned]);
    return new Set(earned);
  }
  let knownAchievements = null;
  function checkAchievements() {
    const now = unlockedAchievements();
    if (knownAchievements) {
      ACHIEVEMENTS.forEach((a) => {
        if (now.has(a.id) && !knownAchievements.has(a.id)) {
          showToast(`${a.icon} Achievement: ${a.name}!${a.reward ? ` Unlocked ${a.reward}` : ""}`, 4);
          playSfx("fanfare");
          buzz([40, 50, 40, 50, 120]);
        }
      });
    }
    knownAchievements = now;
    return now;
  }
  function skinUnlocked(skin) {
    if (skin.ach) return unlockedAchievements().has(skin.ach);
    return totalStars() >= (skin.stars || 0);
  }
  function trailUnlocked(trail) {
    return !trail.ach || unlockedAchievements().has(trail.ach);
  }

  // Daily missions: 3 per day, seeded by Jerusalem date — same for everyone.
  const MISSION_POOL = [
    { id: "bricks-150", icon: "🧱", text: "Break 150 bricks", metric: "bricks", target: 150 },
    { id: "bricks-300", icon: "🧱", text: "Break 300 bricks", metric: "bricks", target: 300 },
    { id: "streak-12", icon: "🔥", text: "Reach a 12-brick combo streak", metric: "streak", target: 12, max: true },
    { id: "mult-x4", icon: "⚡", text: "Reach a x4 combo multiplier", metric: "multiplier", target: 4, max: true },
    { id: "reverse-1", icon: "⟲", text: "Survive a full Reverse (12s)", metric: "reverseSurvived", target: 1 },
    { id: "boss-clean", icon: "👾", text: "Beat a boss without its shots hitting you", metric: "bossClean", target: 1 },
    { id: "extra-1", icon: "✨", text: "Complete the EXTRA word", metric: "extra", target: 1 },
    { id: "no-life-level", icon: "💎", text: "Clear a level without losing a life", metric: "noLifeLevel", target: 1 },
    { id: "blitz-2500", icon: "⏱️", text: "Score 2,500 in one Blitz run", metric: "blitzScore", target: 2500, max: true },
    { id: "challenge-1", icon: "🎯", text: "Complete a friend challenge", metric: "challenge", target: 1 },
    { id: "perfect-3", icon: "🧤", text: "Make 3 Perfect Saves", metric: "perfectSave", target: 3 },
    { id: "letters-10", icon: "🔤", text: "Catch 10 power letters", metric: "letters", target: 10 },
    { id: "fever-2", icon: "🔥", text: "Trigger Fever Mode twice", metric: "fever", target: 2 },
    { id: "ranked-1", icon: "🏆", text: "Play a Ranked run", metric: "ranked", target: 1 },
    { id: "daily-1", icon: "📅", text: "Play today's Daily challenge", metric: "daily", target: 1 },
    { id: "name-1", icon: "🔤", text: "Play a name level", metric: "nameLevel", target: 1 }
  ];
  function missionsForDate(dateText) {
    let seed = hashSeed("missions-" + dateText);
    const rand = () => {
      seed = (seed + 0x6D2B79F5) >>> 0;
      let t = seed;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const pool = [...MISSION_POOL];
    const picked = [];
    while (picked.length < 3 && pool.length) {
      picked.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
    }
    return picked;
  }
  function missionState() {
    const today = jerusalemDate();
    let state = loadJSON("letter-breaker-missions", null);
    if (!state || state.date !== today) {
      state = { date: today, progress: {}, done: [] };
      saveJSON("letter-breaker-missions", state);
    }
    if (!state.progress) state.progress = {};
    if (!Array.isArray(state.done)) state.done = [];
    return state;
  }
  function missionEvent(metric, value = 1, isMax = false) {
    const state = missionState();
    const before = state.progress[metric] || 0;
    const after = isMax ? Math.max(before, value) : before + value;
    if (after === before) return;
    state.progress[metric] = after;
    missionsForDate(state.date).forEach((mission) => {
      if (mission.metric === metric && after >= mission.target && !state.done.includes(mission.id)) {
        state.done.push(mission.id);
        statAdd("missionsCompleted");
        showToast(`🎯 Mission complete: ${mission.text}!`, 4);
        playSfx("fanfare");
        buzz([40, 50, 120]);
      }
    });
    saveJSON("letter-breaker-missions", state);
    refreshMissionsSub();
    checkAchievements();
  }
  function refreshMissionsSub() {
    if (!missionsSub) return;
    const state = missionState();
    const done = state.done.length;
    missionsSub.textContent = done >= 3 ? "All Done Today ✓" : `${done}/3 Done Today`;
    missionsSub.classList.toggle("missions-done", done >= 3);
  }

  // ---------- v36: name-level generator (full A-Z brick letters) ----------
  const LETTER_PATTERNS = {
    A: [".#.", "#.#", "###", "#.#", "#.#"], B: ["##.", "#.#", "##.", "#.#", "##."],
    C: [".##", "#..", "#..", "#..", ".##"], D: ["##.", "#.#", "#.#", "#.#", "##."],
    E: ["###", "#..", "##.", "#..", "###"], F: ["###", "#..", "##.", "#..", "#.."],
    G: [".##", "#..", "#.#", "#.#", ".#."],
    H: ["#.#", "#.#", "###", "#.#", "#.#"], I: ["###", ".#.", ".#.", ".#.", "###"],
    J: ["..#", "..#", "..#", "#.#", ".#."],
    K: ["#.#", "#.#", "##.", "#.#", "#.#"], L: ["#..", "#..", "#..", "#..", "###"],
    M: ["#..#", "####", "####", "#..#", "#..#"], N: ["#..#", "##.#", "#.##", "#..#", "#..#"],
    O: [".#.", "#.#", "#.#", "#.#", ".#."],
    P: ["##.", "#.#", "##.", "#..", "#.."], Q: [".#.", "#.#", "#.#", "##.", ".##"],
    R: ["##.", "#.#", "##.", "#.#", "#.#"], S: [".##", "#..", ".#.", "..#", "##."],
    T: ["###", ".#.", ".#.", ".#.", ".#."], U: ["#.#", "#.#", "#.#", "#.#", "###"],
    V: ["#.#", "#.#", "#.#", "#.#", ".#."],
    W: ["#..#", "#..#", "####", "####", "#..#"], X: ["#.#", "#.#", ".#.", "#.#", "#.#"],
    Y: ["#.#", "#.#", ".#.", ".#.", ".#."], Z: ["###", "..#", ".#.", "#..", "###"]
  };
  function cleanNameLevel(raw) {
    return String(raw || "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 10);
  }
  function namePattern(rawName) {
    const name = cleanNameLevel(rawName);
    if (name.length < 2) return null;
    // One line up to 5 letters; longer names wrap to two lines so bricks
    // stay big enough to read on a phone.
    const perLine = name.length <= 5 ? name.length : Math.ceil(name.length / 2);
    const lines = [];
    for (let i = 0; i < name.length; i += perLine) lines.push(name.slice(i, i + perLine));
    const rows = [];
    lines.forEach((line, lineIndex) => {
      if (lineIndex > 0) rows.push("");
      for (let r = 0; r < 5; r++) {
        let row = "";
        [...line].forEach((ch, letterIndex) => {
          if (letterIndex > 0) row += ".";
          const colorDigit = String(((lineIndex * perLine + letterIndex) % 7) + 1);
          row += LETTER_PATTERNS[ch][r].replaceAll("#", colorDigit);
        });
        rows.push(row);
      }
    });
    const width = Math.max(...rows.map((row) => row.length));
    return rows.map((row) => row.padEnd(width, "."));
  }

  // ---------- v36: challenges, personal best, rival ticker ----------
  function challengeLink(kind, targetScore, challengeLevel, seed) {
    const params = new URLSearchParams({
      challenge: "1",
      by: playerName(),
      target: String(Math.max(0, Math.round(targetScore))),
      level: String(clamp(Math.round(challengeLevel) || 1, 1, LEVELS.length)),
      seed: String(seed >>> 0),
      kind: kind === "blitz" ? "blitz" : "level"
    });
    return `${location.origin}${location.pathname}?v=98#${params.toString()}`;
  }
  function parseChallenge(hash) {
    try {
      const params = new URLSearchParams(String(hash || "").replace(/^#/, ""));
      if (params.get("challenge") !== "1") return null;
      const by = sanitizeName(params.get("by")) || "A friend";
      const target = clamp(Math.round(Number(params.get("target"))) || 0, 0, 2000000);
      const challengeLevel = clamp(Math.round(Number(params.get("level"))) || 1, 1, LEVELS.length);
      const seed = (Number(params.get("seed")) >>> 0) || 1;
      const kind = params.get("kind") === "blitz" ? "blitz" : "level";
      return { by, target, level: challengeLevel, seed, kind };
    } catch (e) { return null; }
  }
  async function shareText(title, text, url) {
    const full = url ? `${text}\n${url}` : text;
    try {
      if (navigator.share) { await navigator.share({ title, text, url }); return "shared"; }
    } catch (e) { if (e && e.name === "AbortError") return "cancelled"; }
    try {
      await navigator.clipboard.writeText(full);
      showToast("🔗 Copied — paste it to your friend!");
      return "copied";
    } catch (e) {
      window.open(`https://wa.me/?text=${encodeURIComponent(full)}`, "_blank");
      return "whatsapp";
    }
  }
  function resultCardImage(title, bigScore, subText) {
    const card = document.createElement("canvas");
    card.width = 1080; card.height = 1080;
    const c = card.getContext("2d");
    const grad = c.createLinearGradient(0, 0, 1080, 1080);
    grad.addColorStop(0, "#0d1440"); grad.addColorStop(0.6, "#1c0f3d"); grad.addColorStop(1, "#3d1052");
    c.fillStyle = grad; c.fillRect(0, 0, 1080, 1080);
    for (let i = 0; i < 160; i++) {
      c.globalAlpha = 0.25 + Math.random() * 0.6;
      c.fillStyle = "#dbe7ff";
      c.beginPath(); c.arc(Math.random() * 1080, Math.random() * 1080, 1 + Math.random() * 2.4, 0, Math.PI * 2); c.fill();
    }
    c.globalAlpha = 1;
    c.textAlign = "center";
    c.font = "220px 'Luckiest Guy',system-ui";
    c.fillText("🏆", 540, 360);
    c.fillStyle = "#dceaff";
    c.font = "1000 64px 'Luckiest Guy',system-ui";
    c.fillText(title, 540, 500);
    const gold = c.createLinearGradient(0, 540, 0, 700);
    gold.addColorStop(0, "#fff3b0"); gold.addColorStop(0.55, "#ffd23f"); gold.addColorStop(1, "#f59e0b");
    c.fillStyle = gold;
    c.font = "1000 170px 'Luckiest Guy',system-ui";
    c.fillText(Number(bigScore).toLocaleString("en-US"), 540, 700);
    c.fillStyle = "#aeb8e8";
    c.font = "800 46px 'Luckiest Guy',system-ui";
    c.fillText(subText, 540, 790);
    c.fillStyle = "#ffffff";
    c.font = "1000 54px 'Luckiest Guy',system-ui";
    c.fillText("🌿 Brick Jungle", 540, 940);
    c.fillStyle = "#8f99c9";
    c.font = "700 38px 'Luckiest Guy',system-ui";
    c.fillText("ark.tomerr.com", 540, 1000);
    return card;
  }
  async function shareResultCard(title, bigScore, subText, fallbackText, url) {
    try {
      const card = resultCardImage(title, bigScore, subText);
      const blob = await new Promise((resolve) => card.toBlob(resolve, "image/png"));
      if (blob && navigator.canShare) {
        const file = new File([blob], "brick-jungle-result.png", { type: "image/png" });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ title: "Brick Jungle", text: fallbackText, url, files: [file] });
          return;
        }
      }
      if (blob) {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "brick-jungle-result.png";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        showToast("🖼️ Result card saved!");
        return;
      }
    } catch (e) { if (e && e.name === "AbortError") return; }
    await shareText("Brick Jungle", fallbackText, url);
  }
  function boardForMode(mode) {
    if (mode === "ranked") return "ranked";
    if (mode === "blitz") return "blitz";
    return "classic";
  }
  function personalBest(mode) {
    const pb = loadJSON("letter-breaker-pb-" + boardForMode(mode), null);
    return pb && Number.isFinite(pb.score) && pb.score > 0 ? pb : null;
  }
  function recordPersonalBest(mode, finalScore, finalLevel) {
    const key = "letter-breaker-pb-" + boardForMode(mode);
    const pb = personalBest(mode);
    if (!pb || finalScore > pb.score) saveJSON(key, { score: finalScore, level: finalLevel });
  }
  async function fetchRivalScores() {
    rivalScores = [];
    rivalBoard = boardForMode(gameMode);
    if (!API_BASE || typeof fetch !== "function") return;
    try {
      const res = await fetch(`${API_BASE}/leaderboard?mode=${rivalBoard}&period=weekly&limit=20`);
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.scores)) {
        const me = playerName();
        rivalScores = data.scores
          .filter((row) => row && Number.isFinite(row.score) && sanitizeName(row.name) !== me)
          .sort((a, b) => b.score - a.score);
      }
    } catch (e) { /* offline: ticker hides */ }
  }
  function rivalTickerText() {
    if (challenge) {
      const diff = score - challenge.target;
      return diff > 0
        ? `🎯 Ahead of ${challenge.by} by ${diff.toLocaleString("en-US")}!`
        : `🎯 Beat ${challenge.by}: ${challenge.target.toLocaleString("en-US")} · you ${score.toLocaleString("en-US")}`;
    }
    if (!rivalScores.length) return "";
    const ahead = rivalScores.filter((row) => row.score > score);
    if (!ahead.length) return "👑 You're #1 this week!";
    const next = ahead[ahead.length - 1];
    const rank = ahead.length + 1;
    return `👑 #${rank} · ${sanitizeName(next.name)} is ${(next.score - score).toLocaleString("en-US")} ahead`;
  }
  function pbPaceText() {
    if (!pbAtRunStart || challenge) return "";
    let fraction = 0;
    if (gameMode === "blitz") fraction = clamp((60 - blitzTime) / 60, 0, 1);
    else {
      const aliveRequired = bricks.filter((b) => b.alive && !isFixture(b)).length;
      const levelProgress = levelBrickTotal > 0 ? clamp(1 - aliveRequired / levelBrickTotal, 0, 1) : 0;
      const totalLevels = Math.max(1, pbAtRunStart.level || 1);
      fraction = clamp(((level - 1) + levelProgress) / totalLevels, 0, 1);
    }
    if (fraction < 0.04) return "";
    const pace = Math.round(score - pbAtRunStart.score * fraction);
    return pace >= 0 ? `PB pace +${pace.toLocaleString("en-US")}` : `PB pace ${pace.toLocaleString("en-US")}`;
  }

  // ---------- Autosave / resume ----------
  const SAVE_KEY = "letter-breaker-save-v1";
  // One autosave slot per mode (v37: daily/custom/name got their own keys
  // too, so playing or quitting them can never clobber the Classic save).
  const SAVE_KEYS = {
    normal: SAVE_KEY,
    daily: "letter-breaker-save-daily",
    custom: "letter-breaker-save-custom",
    name: "letter-breaker-save-name",
    ranked: "letter-breaker-save-ranked",
    blitz: "letter-breaker-save-blitz",
    challenge: "letter-breaker-save-challenge"
  };
  function saveKeyForMode(mode) { return SAVE_KEYS[mode] || SAVE_KEY; }
  let saveTimer = 0;
  function clearSavedGame(mode) {
    const targetMode = mode || gameMode;
    try {
      localStorage.removeItem(saveKeyForMode(targetMode));
      // Pre-v37 daily/custom/name saves lived under the Classic key —
      // remove a legacy copy too so it can't resurrect as a stale resume.
      if (targetMode !== "normal") {
        const legacy = savedGame(SAVE_KEY);
        if (legacy && legacy.mode === targetMode) localStorage.removeItem(SAVE_KEY);
      }
    } catch (e) { /* ignore */ }
    refreshResumeUI();
  }
  function savedGame(key) {
    const save = loadJSON(key || SAVE_KEY, null);
    if (!save || save.version !== 1 || !Number.isFinite(save.level)) return null;
    if (save.level < 1 || save.level > LEVELS.length) return null;
    // v78: a run that lost all lives is never resumable — legacy
    // continue-pending / dead saves are ignored (no Resume offered).
    if (save.continuePending || (save.lives != null && save.lives < 0)) return null;
    // v85 migration: hearts are SPARE lives again (Tomer: game
    // continues at ❤️0, ends on the NEXT fail). v83/84 saves stored
    // TOTAL lives -> spare = total-1. Pre-v83 saves already stored
    // spare hearts -> unchanged. New saves: livesModel:"spare2".
    if (save.livesModel === "total" && save.lives != null) {
      save.lives = Math.max(0, save.lives - 1);
    }
    save.livesModel = "spare2";
    // ❤️0 is a playable last ball — only negative/continue-pending
    // saves are dead.
    return save;
  }
  function latestSavedGame() {
    let best = null;
    Object.values(SAVE_KEYS).forEach((key) => {
      const save = savedGame(key);
      if (save && (!best || String(save.savedAt) > String(best.save.savedAt))) best = { key, save };
    });
    return best;
  }
  function saveGame() {
    // v78: never save a dead run — the continue offer (lost all lives)
    // is not progress. Only a successful continue revives saving.
    if (state === "continue") return; // v85: ❤️0 playing IS saveable (last ball); offer state is not
    if (!["playing", "paused", "transition"].includes(state)) return;
    const snapshot = {
      version: 1,
      savedAt: new Date().toISOString(),
      mode: gameMode,
      customPattern,
      challenge, nameLevelName, blitzTime, blitzFields,
      rngState, runSeed,
      level, score, lives, livesModel: "spare2", // v85 spare hearts
      paddleX: paddle.x,
      timers: { ...timers },
      shrinkTimer, feverTimer, comboStreak,
      wordCollected: [...wordCollected],
      continueUsed,
      continueWheelUsed, // v87: persisted so reload can't reset the wheel
      continuePending: false,
      levelElapsed: Math.max(0, (performance.now() - levelStartAt) / 1000),
      bricks: bricks.map((b) => ({ alive: b.alive, hp: b.hp })),
      boss: boss ? { hp: boss.hp, x: boss.x, vx: boss.vx } : null,
      extraLifeDroppedThisLevel,
      balls: balls.map((b) => ({ x: b.x, y: b.y, vx: b.vx, vy: b.vy, r: b.r, stuck: !!b.stuck, stuckOffset: b.stuckOffset || 0, glueTimer: b.glueTimer || 0 }))
    };
    saveJSON(saveKeyForMode(gameMode), snapshot);
  }
  function refreshResumeUI() {
    refreshStartNameRow(); // v110: name row only for fresh players
    if (!resumeSavedBtn) return;
    const latest = latestSavedGame();
    const save = latest ? latest.save : null;
    const show = !!save;
    resumeSavedBtn.classList.toggle("hidden", !show);
    // v103: no saved run => big green Play primary in Resume's slot,
    // starts Classic directly. With a save, Resume is the primary.
    if (playClassicBtn) playClassicBtn.classList.toggle("hidden", show);
    if (startBtn) {
      // v100: Play stays Play even with a save — Restart moved to the
      // bottom row (Analytics' old slot), so there's exactly one
      // Restart on the menu. Resume is the green primary with a save.
      startBtn.classList.remove("has-save");
      if (!overlay.classList.contains("link-intro") && startBtnPlayHTML) {
        startBtn.innerHTML = startBtnPlayHTML;
      }
    }
    if (show) {
      const when = new Date(save.savedAt);
      const whenText = isNaN(when) ? "" : ` • Saved ${when.toLocaleDateString("en-GB", { day: "numeric", month: "short" })} at ${when.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false })}`;
      const modeLabel = { ranked: "🏆 Ranked", blitz: "⚡ Blitz", challenge: "🎯 Challenge", daily: "📅 Daily", name: "🔤 Name", custom: "✏️ Custom" }[save.mode] || "";
      const resumeTitle = save.mode === "blitz"
        ? `▶ Resume Blitz (${Math.ceil(save.blitzTime || 0)}s left)`
        : `▶ Resume ${modeLabel ? modeLabel + " " : ""}Level ${save.level}`;
      const resumeSub = `Score: ${(save.score || 0).toLocaleString("en-US")}${save.mode === "blitz" ? ` • Field ${(save.blitzFields || 0) + 1}` : ` • ${Math.max(0, save.lives || 0)} Hearts Left`}${whenText}`;
      const joystick = `<span class="play-icon" aria-hidden="true"><svg viewBox="0 0 64 44"><defs><linearGradient id="gp2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a3"/><stop offset=".55" stop-color="#f5c542"/><stop offset="1" stop-color="#c9930a"/></linearGradient></defs><path d="M18 6h28a14 14 0 0 1 13 17l-2.2 8.6A8 8 0 0 1 44.6 36L38 29H26l-6.6 7A8 8 0 0 1 7.2 31.6L5 23A14 14 0 0 1 18 6Z" fill="url(#gp2)" stroke="#8a5f04" stroke-width="2"/><path d="M17 15v12M11 21h12" stroke="#7a4d03" stroke-width="4.4" stroke-linecap="round"/><circle cx="44" cy="17" r="3.1" fill="#7a4d03"/><circle cx="51" cy="23" r="3.1" fill="#7a4d03"/><circle cx="37" cy="23" r="2.5" fill="#a86e06"/></svg></span>`;
      resumeSavedBtn.innerHTML = `<span class="resume-main">${joystick}<span>${escapeHTML(resumeTitle.replace(/^▶ /, ""))}</span></span><small>${escapeHTML(resumeSub)}</small>`;
    }
  }
  function resumeSavedGame() {
    markHasPlayed(); // v110: resuming is playing — no main-menu name row
    const latest = latestSavedGame();
    const save = latest ? latest.save : null;
    if (!save) { refreshResumeUI(); return; }
    if (!audioCtx) {
      try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* no audio */ }
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
    initAudioGraph();
    gameMode = ["normal", "daily", "custom", "ranked", "blitz", "challenge", "name"].includes(save.mode) ? save.mode : "normal";
    if (latest.key !== saveKeyForMode(gameMode)) {
      try { localStorage.removeItem(latest.key); } catch (e) { /* ignore */ }
    }
    challenge = gameMode === "challenge" ? (save.challenge || null) : null;
    nameLevelName = save.nameLevelName || "";
    blitzTime = save.blitzTime || 0;
    blitzFields = save.blitzFields || 0;
    if (save.rngState != null) { rngState = save.rngState >>> 0; runSeed = save.runSeed >>> 0; }
    pbAtRunStart = personalBest(gameMode);
    customPattern = save.customPattern || (gameMode === "daily" ? dailyPattern()
      : gameMode === "name" ? namePattern(nameLevelName) : null);
    level = save.level;
    score = save.score || 0;
    lives = save.lives == null ? 3 : save.lives;
    timers = { S: 0, G: 0, P: 0, W: 0, B: 0, R: 0, F: 0, ...(save.timers || {}) }; // old saves: R/F default off
    shrinkTimer = save.shrinkTimer || 0;
    feverTimer = save.feverTimer || 0;
    comboStreak = Math.max(0, save.comboStreak || 0); // old saves default to 0
    brickCombo = Math.min(comboStreak, 24);
    wordCollected = new Set(save.wordCollected || []);
    continueUsed = save.continueUsed || 0;
    continueWheelUsed = !!save.continueWheelUsed; // v87
    paddle.x = paddle.targetX = clamp(save.paddleX || 0.5, 0.1, 0.9);
    buildLevel(level);
    comboStreak = Math.max(0, save.comboStreak || 0);
    brickCombo = Math.min(comboStreak, 24);
    extraLifeDroppedThisLevel = !!save.extraLifeDroppedThisLevel;
    if (Array.isArray(save.bricks) && save.bricks.length === bricks.length) {
      save.bricks.forEach((savedBrick, i) => {
        bricks[i].alive = !!savedBrick.alive;
        bricks[i].hp = savedBrick.hp == null ? bricks[i].hp : savedBrick.hp;
      });
    }
    if (boss && save.boss) {
      boss.hp = save.boss.hp;
      boss.x = save.boss.x;
      boss.vx = save.boss.vx;
    }
    if (Array.isArray(save.balls) && save.balls.length) {
      balls = save.balls.map((b) => ({
        ...b,
        trail: [],
        glueTimer: b.glueTimer == null
          ? (b.stuck && timers.G > 0 ? GLUE_STICK_SECONDS : 0)
          : clamp(b.glueTimer, 0, GLUE_STICK_SECONDS)
      }));
      gluedBall = balls.find((b) => b.stuck) || null;
    }
    if (timers.F > 0) {
      speedScale = 2;
      fastBannerText = "⏩ x2 SPEED!";
      fastBannerSub = `everything 2x — ${Math.ceil(timers.F)}s left`;
      fastBannerTimer = 1.6;
    }
    if (timers.R > 0) {
      reverseBannerText = "⟲ REVERSE!";
      reverseBannerSub = `controls flipped — ${Math.ceil(timers.R)}s left`;
      reverseBannerTimer = 1.6;
      lastReverseCeil = Math.ceil(timers.R);
    }
    levelStartAt = performance.now() - (save.levelElapsed || 0) * 1000;
    overlay.classList.add("hidden");
    pauseMenu.classList.add("hidden");
    if (isTouch) { if (controlMode === "tilt") enableTilt(); goFullscreen(); }
    startMusic();
    fetchRivalScores();
    // v78: continuePending saves are filtered out by savedGame() —
    // a dead run can never be resumed.
    pauseBtn.classList.remove("hidden");
    // v90: a banked gift Skip token must fire when the player
    // reaches the next level even if the app was closed between
    // levels (pending gift/wheel on launch -> Resume). Only skip
    // an untouched level — a half-played level is never skipped
    // out from under the player; the token waits for the next one.
    const untouched = bricks.every((b) => b.alive || isFixture(b)) &&
      (!boss || boss.hp >= boss.maxHp);
    if (gameMode === "normal" && gifts.skipTokens > 0 &&
        level % 5 !== 0 && level <= LEVELS.length && untouched) {
      gifts.skipTokens -= 1;
      saveGifts();
      refreshInventory();
      showMessage(`🧭 Skip Level token — skipping Level ${level}!`, 2.2);
      buzz([50, 50, 120]);
      nextLevel(true);
      saveGame();
      return;
    }
    state = "transition";
    celebrating = false;
    transitionDuration = 1.6;
    transitionTimer = 1.6;
    transitionLabel = gameMode === "blitz" ? `▶ Resumed · Blitz ${Math.ceil(blitzTime)}s` : `▶ Resumed · Level ${level}`;
    transitionSubLabel = levelStartSubLabel(level, gameMode);
    showMessage(transitionLabel, 1.6);
    saveGame();
  }
  function unlockedLevel() { return loadJSON("letter-breaker-unlocked", 1); }
  function starsMap() { return loadJSON("letter-breaker-stars", {}); }
  function totalStars() { return Object.values(starsMap()).reduce((a, b) => a + b, 0); }
  function recordLevelComplete(completedLevel) {
    if (gameMode !== "normal") return;
    const secs = (performance.now() - levelStartAt) / 1000;
    const stars = lives >= 2 && secs < 150 ? 3 : lives >= 1 ? 2 : 1; // v85 spare hearts
    const map = starsMap();
    map[completedLevel] = Math.max(map[completedLevel] || 0, stars);
    saveJSON("letter-breaker-stars", map);
    saveJSON("letter-breaker-unlocked", Math.max(unlockedLevel(), Math.min(LEVELS.length, completedLevel + 1)));
  }
  let lastScoreId = null;
  function recordHighScore() {
    const scores = loadJSON("letter-breaker-scores", []);
    lastScoreId = Date.now();
    const scoreLevel = gameMode === "blitz" ? blitzFields : Math.min(level, LEVELS.length);
    scores.push({ id: lastScoreId, name: playerName(), score, level: scoreLevel, mode: gameMode, week: weekKey(), date: jerusalemDate() });
    scores.sort((a, b) => b.score - a.score);
    saveJSON("letter-breaker-scores", scores.slice(0, 50));
    if (consentAllows("leaderboard")) // v91 consent gate; local score always kept
      apiPost("/score", { id: lastScoreId, name: playerName(), score, level: scoreLevel, mode: gameMode });
    recordPersonalBest(gameMode, score, Math.min(level, LEVELS.length));
    if (gameMode === "daily") {
      const key = "letter-breaker-daily-" + jerusalemDate();
      saveJSON(key, Math.max(loadJSON(key, 0), score));
    }
    if (gameMode === "blitz") {
      statMax("blitzBest", score);
      missionEvent("blitzScore", score, true);
    }
    checkAchievements();
  }

  // ---------- Gift chests every 5 levels (v53) ----------
  // A chest sits on the path after every boss node (v60). Beating the boss
  // opens it (reward announced in the celebration + map dwell);
  // chests for already-beaten bosses can be tapped open on the map.
  // Banked rewards persist: shield saves, continue tokens, and a
  // pending power that starts active on the next level.
  const gifts = (() => {
    try {
      const g = JSON.parse(localStorage.getItem("brick-jungle-gifts")) || {};
      return { claimed: g.claimed || [], shield: g.shield || 0,
        tokens: g.tokens || 0, pendingPower: g.pendingPower || null,
        // v81: Jungle Wheel banked prizes + never-lose pending spin.
        superShield: g.superShield || 0, skipTokens: g.skipTokens || 0,
        pendingBalls: g.pendingBalls || 0, pendingWheel: g.pendingWheel || null,
        // v59: a claimed chest whose gift scene hasn't been seen yet.
        // Persisted so reduced-motion / tap-skip / closing the app can
        // never silently eat the gift — it re-shows until seen.
        pendingScene: g.pendingScene || null,
        // v115: rolled reward per opened chest (no re-roll on re-show).
        opened: g.opened || {} };
    } catch (e) { return { claimed: [], shield: 0, tokens: 0, pendingPower: null, superShield: 0, skipTokens: 0, pendingBalls: 0, pendingWheel: null, pendingScene: null, opened: {} }; }
  })();
  let pendingChest = null;
  function saveGifts() {
    try { localStorage.setItem("brick-jungle-gifts", JSON.stringify(gifts)); } catch (e) { /* ignore */ }
  }
  // v66: inventory (banked shields / continue tokens / pending start
  // power) shown on the start screen and in the pause menu.
  function inventoryHTML() {
    const power = gifts.pendingPower && POWERS[gifts.pendingPower]
      ? `<span class="inv-chip"><span class="inv-icon" aria-hidden="true">🎁</span> Next level: <b>${POWERS[gifts.pendingPower].name}</b></span>` : "";
    return `<span class="inv-chip${gifts.shield ? "" : " inv-empty"}"><span class="inv-icon" aria-hidden="true"><svg viewBox="0 0 48 52" aria-hidden="true"><defs><linearGradient id="sh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a3"/><stop offset="1" stop-color="#c9930a"/></linearGradient></defs><path d="M24 3 42 9v15c0 12-8 20-18 25C14 44 6 36 6 24V9Z" fill="url(#sh)" stroke="#8a5f04" stroke-width="2"/><path d="M24 8l13 4v12c0 9-6 15-13 19C17 39 11 33 11 24V12Z" fill="#0f766e"/><circle cx="24" cy="25" r="6" fill="#2ee6a8" stroke="#f5c542" stroke-width="2.4"/><path d="M24 12v5M24 33v5M11 25h5M32 25h5M15 16l3.5 3.5M29.5 30.5 33 34M33 16l-3.5 3.5M18.5 30.5 15 34" stroke="#f5c542" stroke-width="2.4" stroke-linecap="round"/></svg></span> Shield <b>×${gifts.shield}</b></span>`
      + (gifts.superShield ? `<span class="inv-chip"><span class="inv-icon" aria-hidden="true"><svg viewBox="0 0 48 52" aria-hidden="true"><path d="M24 3 42 9v15c0 12-8 20-18 25C14 44 6 36 6 24V9Z" fill="#f472b6" stroke="#9d174d" stroke-width="2"/><path d="M24 8l13 4v12c0 9-6 15-13 19C17 39 11 33 11 24V12Z" fill="#be185d"/><path d="M24 14l3 7 7 1-5 5 1.2 7L24 30.5 17.8 34 19 27l-5-5 7-1Z" fill="#ffe9a3"/></svg></span> Super Shield <b>×${gifts.superShield}</b></span>` : "")
      + (gifts.skipTokens ? `<span class="inv-chip"><span class="inv-icon" aria-hidden="true">🧭</span> Skip <b>×${gifts.skipTokens}</b></span>` : "")
      + (gifts.pendingBalls ? `<span class="inv-chip"><span class="inv-icon" aria-hidden="true">🟡</span> Extra Balls <b>×3</b></span>` : "")
      + `<span class="inv-chip${gifts.tokens ? "" : " inv-empty"}"><span class="inv-icon inv-ticket" aria-hidden="true"><svg viewBox="0 0 56 40" aria-hidden="true"><defs><linearGradient id="tk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffb25e"/><stop offset="1" stop-color="#e4572e"/></linearGradient></defs><g transform="rotate(-14 28 20)"><path d="M5 8h46v9a6 6 0 0 0 0 6v9H5v-9a6 6 0 0 0 0-6Z" fill="#fb923c" stroke="#9a3412" stroke-width="2"/><path d="M38 9v22" stroke="#fff3d6" stroke-width="2" stroke-dasharray="3 4"/><path d="M21 13l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8Z" fill="#b91c1c" stroke="#fff3d6" stroke-width="1.2"/></g></svg></span> Continue <b>×${gifts.tokens}</b></span>${power}`;
  }
  function refreshInventory() {
    [startInventoryEl, pauseInventoryEl].forEach((el) => {
      if (el) el.innerHTML = inventoryHTML();
    });
  }
  // v66 (Tomer chose "reset everything"): when a Classic game finishes
  // — game over or clearing level 200 — ALL progress resets: map back
  // to level 1, stars cleared, gift chests closed again, banked
  // shields/tokens/pending power cleared, every saved game cleared.
  // Kept: player name, settings, leaderboard scores/PBs, lifetime
  // stats, achievements + unlocked skins/trails, daily missions
  // (date-seeded, not tied to Classic progress).
  const PENDING_RESET_KEY = "brick-jungle-pending-reset";
  // v78: set when Classic lives run out and the continue offer opens.
  // Cleared only by a successful continue or the finish reset — so
  // closing the app during the offer can't preserve progress either;
  // on next launch the dead run is settled (score submitted, reset).
  const DEAD_RUN_KEY = "brick-jungle-dead-run";
  function resetAllProgress() {
    saveJSON("letter-breaker-unlocked", 1);
    saveJSON("letter-breaker-stars", {});
    gifts.claimed = [];
    gifts.shield = 0;
    gifts.tokens = 0;
    gifts.pendingPower = null;
    gifts.superShield = 0;
    gifts.skipTokens = 0;
    gifts.pendingBalls = 0;
    gifts.pendingWheel = null;
    gifts.pendingScene = null;
    gifts.opened = {};
    pendingChest = null;
    saveGifts();
    Object.values(SAVE_KEYS).forEach((key) => {
      try { localStorage.removeItem(key); } catch (e) { /* ignore */ }
    });
    try { localStorage.removeItem(PENDING_RESET_KEY); } catch (e) { /* ignore */ }
    try { localStorage.removeItem(DEAD_RUN_KEY); } catch (e) { /* ignore */ }
    hideGiftScene();
    refreshResumeUI();
    refreshInventory();
  }
  // Winning level 200 defers the reset until the Monkey Trophy gift
  // scene has been seen (Continue clicked); the flag persists so
  // closing the app on the trophy/win scene can't dodge the reset.
  function applyPendingFinishReset() {
    let pending = false;
    try { pending = localStorage.getItem(PENDING_RESET_KEY) === "1"; } catch (e) { /* ignore */ }
    if (!pending) return false;
    resetAllProgress();
    const note = document.getElementById("endResetNote");
    if (note) note.textContent = "🌿 Progress reset — fresh jungle awaits! Map, stars and gifts start over.";
    return true;
  }
  function applyPendingDeadRun() {
    let dead = null;
    try { dead = JSON.parse(localStorage.getItem(DEAD_RUN_KEY) || "null"); } catch (e) { /* ignore */ }
    if (!dead) return false;
    // App was closed during the continue offer = declining: submit
    // the final score once, then reset all progress (v66/v78).
    gameMode = "normal";
    score = Math.max(0, dead.score || 0);
    level = clamp(dead.level || 1, 1, LEVELS.length);
    recordHighScore();
    resetAllProgress(); // also clears DEAD_RUN_KEY + pending gift scene
    return true;
  }
  function chestClaimed(n) { return gifts.claimed.includes(n); }
  // v115: random reward rolled at claim time (Tomer: level 5 always
  // gave the same reward — it was a deterministic hash of the level).
  // Weights: +1 life 20%, shield 18%, pending power 16%, continue
  // token 14%, +1,000 points 14%, Jungle Wheel spin 18%. World gates
  // (25/50/.../175) keep their guaranteed bundle; 200 = Monkey Trophy.
  // apply() grants it exactly once; the rolled result is persisted in
  // gifts.opened so re-showing never re-rolls.
  function chestReward(n, roll = Math.random()) {
    if (n === 200) return { icon: "🐵🏆",
      text: "Monkey Trophy — Champion of the Jungle! ❤️ +1 · 🛡️ Shield · ⭐ +5,000",
      apply() { lives += 1; gifts.shield += 1; score += 5000; } };
    if (n % 25 === 0) return { icon: "👑", text: "❤️ +1 Life · 🛡️ Shield · ⭐ +1,500",
      apply() { lives += 1; gifts.shield += 1; score += 1500; } };
    if (roll < 0.20) return { icon: "❤️", text: "+1 Extra Life", apply() { lives += 1; } };
    if (roll < 0.38) return { icon: "🛡️", text: "Shield — saves one fall", apply() { gifts.shield += 1; } };
    if (roll < 0.54) {
      const letter = ["S", "W", "G"][Math.min(2, Math.floor(((roll - 0.38) / 0.16) * 3))];
      return { icon: letter === "S" ? "🔫" : letter === "W" ? "↔️" : "🧲",
        text: `Start next level with ${POWERS[letter].name}`,
        apply() { gifts.pendingPower = letter; } };
    }
    if (roll < 0.68) return { icon: "🎟️", text: "Free Continue token", apply() { gifts.tokens += 1; } };
    if (roll < 0.82) return { icon: "⭐", text: "+1,000 points", apply() { score += 1000; } };
    // v81: spin prize — the wheel itself grants the real prize, once.
    return { icon: "🎡", text: "🎡 JUNGLE WHEEL SPIN!", spin: true,
      apply() { gifts.pendingWheel = { level: n, prizeId: null, granted: false }; } };
  }
  function claimChest(n) {
    // v78: only collect a gift the player has actually reached.
    if (n % 5 !== 0 || chestClaimed(n) || !chestReached(n)) return null;
    gifts.claimed.push(n);
    const reward = chestReward(n);
    reward.apply(); // granted exactly once, here
    const chest = { level: n, icon: reward.icon, text: reward.text, spin: !!reward.spin };
    gifts.opened[n] = { icon: chest.icon, text: chest.text, spin: chest.spin };
    gifts.pendingScene = chest; // until the scene is actually seen
    saveGifts();
    refreshInventory();
    return chest;
  }
  // v78: a chest is reached only when the boss was completed in the
  // current progression (stars recorded) AND progression has moved
  // past it (next level unlocked). Either alone is not enough — a
  // reset/restart clears both, so unreached chests stay locked.
  // Level 200 is the finale: completing it is reaching its chest.
  function chestReached(n) {
    if (!starsMap()[n]) return false;
    return n >= LEVELS.length || unlockedLevel() > n;
  }
  // A pending gift scene is only valid if its chest was claimed and
  // reached in current progression (not left over from before a
  // restart/reset). Invalid leftovers are cleared, never granted.
  function validPendingScene() {
    const chest = gifts.pendingScene;
    if (!chest) {
      if (gifts.pendingWheel && chestClaimed(gifts.pendingWheel.level) &&
          chestReached(gifts.pendingWheel.level)) {
        return { level: gifts.pendingWheel.level, icon: "🎡",
          text: "🎡 JUNGLE WHEEL SPIN!", spin: true };
      }
      return null;
    }
    let deferredReset = false;
    try { deferredReset = localStorage.getItem(PENDING_RESET_KEY) === "1"; } catch (e) { /* ignore */ }
    if (chestClaimed(chest.level) && (chestReached(chest.level) || deferredReset)) return chest;
    // v81: an unspun/unseen wheel prize re-shows even if its scene
    // was already seen (app closed on the wheel itself).
    if (gifts.pendingWheel && chestClaimed(gifts.pendingWheel.level) &&
        chestReached(gifts.pendingWheel.level)) {
      return { level: gifts.pendingWheel.level, icon: "🎡",
        text: "🎡 JUNGLE WHEEL SPIN!", spin: true };
    }
    gifts.pendingScene = null;
    saveGifts();
    return null;
  }
  const giftSceneEl = document.getElementById("giftScene");
  const giftPrizeEl = document.getElementById("giftPrize");
  const giftBoxEl = document.getElementById("giftBox");
  const giftTextEl = document.getElementById("giftText");
  const giftContinueBtn = document.getElementById("giftContinueBtn");
  let giftSceneTimer = null; // reveals the Continue button (not auto-dismiss)
  // v62: the gift scene waits for the player, like level-complete.
  // giftWaiting pauses transition timers behind it; giftResume runs
  // exactly once when Continue is clicked; pendingScene clears only
  // then, so closing the app while it waits re-shows it next open.
  let giftWaiting = false;
  let giftResume = null;
  let giftShownChest = null;
  function playGiftSfx() {
    if (!audioCtx) return;
    initAudioGraph();
    const t0 = audioCtx.currentTime + 0.03;
    // box rattle -> pop -> happy arpeggio + sparkle gliss + warm chord
    [0, 0.14, 0.28, 0.42].forEach((d, i) =>
      tone(180 + i * 40, t0 + d, 0.09, "triangle", 0.05, 120));
    noiseBurst(t0 + 0.58, 0.22, 0.10, 2600);
    tone(520, t0 + 0.58, 0.28, "sine", 0.10, 1180, { reverb: 0.35 });
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
      tone(f, t0 + 0.66 + i * 0.11, 0.55, "triangle", 0.11, null, { reverb: 0.45, delay: 0.18 }));
    [1567.98, 2093, 2637].forEach((f, i) =>
      tone(f, t0 + 1.25 + i * 0.09, 0.4, "sine", 0.05, null, { reverb: 0.6 }));
    [523.25, 659.25, 783.99].forEach((f) =>
      tone(f, t0 + 1.32, 1.1, "triangle", 0.06, null, { reverb: 0.5 }));
  }
  let giftSceneShownAt = 0;
  function showGiftScene(chest, onContinue) {
    if (!chest || !giftSceneEl) { if (onContinue) onContinue(); return; }
    // Already waiting on this chest (e.g. launch re-show + map open):
    // keep the original resume flow instead of resetting the scene.
    if (giftWaiting && giftShownChest && giftShownChest.level === chest.level) return;
    giftSceneShownAt = performance.now();
    giftWaiting = true;
    giftShownChest = chest;
    giftResume = typeof onContinue === "function" ? onContinue : null;
    giftPrizeEl.textContent = chest.icon;
    giftTextEl.textContent = chest.text;
    giftBoxEl.textContent = "🎁";
    if (giftContinueBtn) giftContinueBtn.classList.add("hidden");
    // restart CSS animations
    giftSceneEl.classList.add("hidden");
    void giftSceneEl.offsetWidth;
    giftSceneEl.classList.remove("hidden");
    setTimeout(() => { giftBoxEl.textContent = "📦"; }, 650);
    playGiftSfx();
    buzz([60, 50, 60, 50, 160]);
    confettiSplash(true);
    // Prize rises and settles, then Continue appears and the scene
    // waits indefinitely for the player (v62, no auto-dismiss).
    clearTimeout(giftSceneTimer);
    giftSceneTimer = setTimeout(() => {
      if (!giftWaiting || !giftContinueBtn) return;
      giftContinueBtn.classList.remove("hidden");
      if (giftContinueBtn.focus) giftContinueBtn.focus();
    }, reducedMotion ? 400 : 1500);
  }
  function hideGiftScene() {
    clearTimeout(giftSceneTimer);
    giftWaiting = false;
    giftResume = null;
    giftShownChest = null;
    if (giftContinueBtn) giftContinueBtn.classList.add("hidden");
    if (giftSceneEl) giftSceneEl.classList.add("hidden");
  }
  function continueGiftScene() {
    if (!giftWaiting) return;
    // v81: spin prize — gift scene Continue opens the Jungle Wheel;
    // giftWaiting stays true so transition timers stay paused, and
    // pendingScene/pendingWheel persist until the prize is seen.
    if (giftShownChest && giftShownChest.spin && gifts.pendingWheel) {
      if (giftSceneEl) giftSceneEl.classList.add("hidden");
      openGiftWheel();
      return;
    }
    // Seen at last: clear the persisted pending scene only now
    // (reward was granted once at claim; re-showing never re-grants).
    if (gifts.pendingScene && giftShownChest &&
        gifts.pendingScene.level === giftShownChest.level) {
      gifts.pendingScene = null;
      saveGifts();
    }
    const resume = giftResume;
    hideGiftScene();
    if (resume) resume();
    applyPendingFinishReset(); // v66: trophy seen -> finish reset lands
  }
  // Only Continue dismisses — tapping elsewhere can't skip the prize.
  if (giftContinueBtn) giftContinueBtn.addEventListener("click", continueGiftScene);

  function applyPendingPower() {
    if (gifts.pendingBalls) showMessage("🟡 Extra Balls ×3 — tap to launch!", 2.2);
    if (!gifts.pendingPower || !POWERS[gifts.pendingPower]) return;
    const letter = gifts.pendingPower;
    gifts.pendingPower = null;
    saveGifts();
    refreshInventory();
    timers[letter] = POWERS[letter].seconds;
    showMessage(`🎁 ${POWERS[letter].name} active!`, 2.2);
  }

  // v49 flow: level-complete scene (chime + Continue button, waits for
  // the player) -> jungle-map walk -> next level appears with a 3-2-1
  // countdown -> tap to launch.
  function startNextLevelCountdown() {
    hideGiftScene();
    // v81: banked Skip Level token auto-skips the next non-boss level
    // (boss levels are never skipped; token waits past the boss).
    if (gameMode === "normal" && gifts.skipTokens > 0 && level % 5 !== 0 &&
        level <= LEVELS.length) {
      gifts.skipTokens -= 1;
      saveGifts();
      refreshInventory();
      showMessage(`🧭 Skip Level token — skipping Level ${level}!`, 2.2);
      buzz([50, 50, 120]);
      nextLevel(true);
      return;
    }
    countdownPhase = true;
    mapAdvancePhase = false;
    state = "transition";
    transitionDuration = 3;
    transitionTimer = 3;
    transitionLabel = boss ? `🦍 BOSS LEVEL ${level}` : `Level ${level}`;
    transitionSubLabel = levelStartSubLabel(level, gameMode);
    showMessage(transitionLabel, 3);
    applyPendingPower();
  }
  function continueFromCelebration() {
    if (!celebrating || state !== "transition") return;
    if (celebrationContinueBtn) celebrationContinueBtn.classList.add("hidden");
    stopVictory();
    celebrating = false;
    celebrationChimeDone = true;
    startMusic(); // music returns when the player continues
    if (pendingMapAdvance) {
      const adv = pendingMapAdvance;
      pendingMapAdvance = null;
      if (startMapTransition(adv.completed, adv.next, adv.skipped)) {
        mapAdvancePhase = true;
        transitionDuration = 14; // safety cap; arrival sets the dwell
        transitionTimer = transitionDuration;
        return;
      }
    }
    // No map walk (reduced motion / map already open): the gift scene
    // still gets its moment before the countdown (v59) — previously it
    // was claimed silently and never shown.
    const chest = (pendingChest && claimChest(pendingChest.level)) ||
      validPendingScene();
    if (chest) {
      pendingChest = null;
      giftDwellPhase = true;
      transitionDuration = 3.1;
      transitionTimer = transitionDuration; // paused while gift waits
      transitionLabel = `Level ${level}`;
      transitionSubLabel = "🎁 Gift opened!";
      showGiftScene(chest, () => {
        giftDwellPhase = false;
        startNextLevelCountdown();
      });
      return;
    }
    startNextLevelCountdown();
  }
  if (celebrationContinueBtn) {
    celebrationContinueBtn.addEventListener("click", continueFromCelebration);
  }

  function nextLevel(skipped) {
    timers.R = 0; // Reverse never carries into the next level / win scene
    clearReverseFx();
    clearFast(); // Fast never carries either (chime timing stays normal)
    const completedLevel = level;
    if (skipped && gameMode === "normal") {
      // v90: skipping unlocks the next level on the map (no stars
      // for a skipped level — same as the N letter always behaved).
      saveJSON("letter-breaker-unlocked",
        Math.max(unlockedLevel(), Math.min(LEVELS.length, completedLevel + 1)));
    }
    if (!skipped) {
      recordLevelFinished(level);
      recordLevelComplete(level);
      if (livesLostThisLevel === 0 && gameMode !== "blitz") missionEvent("noLifeLevel");
      statMax("maxLevel", Math.min(LEVELS.length + 1, level + 1));
      checkAchievements();
    }
    if (gameMode !== "normal" && gameMode !== "ranked") {
      state = "win";
      stopMusic();
      pauseBtn.classList.add("hidden");
      confettiSplash(true);
      showEnd(true);
      return;
    }
    level += 1;
    timers.S = timers.G = timers.P = timers.B = timers.R = timers.F = 0;
    const maxLevel = gameMode === "ranked" ? 25 : LEVELS.length;
    if (level > maxLevel) {
      if (gameMode === "normal" && !skipped) {
        const finalChest = claimChest(completedLevel);
        if (finalChest) {
          // v66: finish resets ALL progress, but only after the Monkey
          // Trophy scene is seen — flag persists across app close.
          try { localStorage.setItem(PENDING_RESET_KEY, "1"); } catch (e) { /* ignore */ }
          setTimeout(() => showGiftScene(finalChest), 600);
        }
      }
      statMax("maxLevel", LEVELS.length + 1);
      checkAchievements();
      state = "win";
      stopMusic();
      pauseBtn.classList.add("hidden");
      confettiSplash(true);
      showEnd(true);
      return;
    }
    buildLevel(level);
    // v60: chest is claimed when the explorer picks it up on the map,
    // not here — closing the app mid-celebration leaves it claimable
    // as a backlog chest instead of silently eating the gift.
    pendingChest = gameMode === "normal" && !skipped &&
      completedLevel % 5 === 0 && !chestClaimed(completedLevel)
      ? { level: completedLevel } : null;
    state = "transition";
    // Celebration is locked to the Victory Chime: music off, chime plays,
    // and the next level cannot start until the sound has ended.
    // Skipping with N uses the same level-complete scene.
    celebrating = true;
    celebrationBursts = 1;
    transitionDuration = playVictory();
    transitionTimer = transitionDuration;
    transitionLabel = skipped
      ? `⏭ Level ${completedLevel} skipped!`
      : `🎉 Level ${completedLevel} complete!`;
    transitionSubLabel = nextLevelSubLabel(level,
      { bossNext: !!boss, pendingChest: !!pendingChest });
    showMessage(transitionLabel, transitionDuration);
    countdownPhase = false;
    celebrationChimeDone = false;
    if (celebrationContinueBtn) celebrationContinueBtn.classList.remove("hidden");
    confettiSplash(true);
    buzz([40, 60, 40, 60, 120]);
    // Map advancement comes AFTER the level-complete scene (v48).
    pendingMapAdvance = gameMode === "normal"
      ? { completed: completedLevel, next: level, skipped } : null;
    mapAdvancePhase = false;
  }

  function showEnd(won) {
    clearFast(); // safety: end screens always run at normal speed/rate
    clearSavedGame(gameMode);
    recordHighScore(); // score submitted BEFORE any reset (v66)
    const starsAtEnd = totalStars();
    // v66: a finished Classic game resets ALL progress (map, stars,
    // gifts, inventory, saves). Other modes never touch Classic
    // progress. Win-200 with the trophy scene still to see defers the
    // reset until its Continue (pending flag); see nextLevel.
    let finishResetNote = "";
    if (gameMode === "normal") {
      let deferred = false;
      try { deferred = localStorage.getItem(PENDING_RESET_KEY) === "1"; } catch (e) { /* ignore */ }
      if (!deferred) resetAllProgress();
      finishResetNote = `<p class="reset-note" id="endResetNote">${deferred
        ? "🌿 After the trophy, all progress resets — fresh jungle awaits!"
        : "🌿 Progress reset — fresh jungle awaits! Map, stars and gifts start over."}</p>`;
    }
    fetchRivalScores();
    const top = leaderboardHTML(5, boardForMode(gameMode), "all");
    const isChallenge = gameMode === "challenge" && challenge;
    const challengeWon = isChallenge && score > challenge.target;
    if (isChallenge) {
      missionEvent("challenge");
      if (challengeWon) { statAdd("challengesWon"); checkAchievements(); }
    }
    const modeTitle = gameMode === "blitz" ? "⚡ BLITZ OVER"
      : gameMode === "ranked" ? "🏆 RANKED RUN"
      : isChallenge ? (challengeWon ? "🎯 CHALLENGE WON!" : "🎯 CHALLENGE LOST")
      : won ? "🏆 YOU WIN" : "GAME OVER";
    const challengeBlock = isChallenge ? `
      <div class="challenge-vs">
        <div class="vs-side"><span>${escapeHTML(playerName())} (you)</span><b>${score.toLocaleString("en-US")}</b></div>
        <div class="vs-mid">vs</div>
        <div class="vs-side"><span>${escapeHTML(challenge.by)}</span><b>${challenge.target.toLocaleString("en-US")}</b></div>
      </div>
      <p>${challengeWon ? `🎉 You beat ${escapeHTML(challenge.by)} by ${(score - challenge.target).toLocaleString("en-US")}!`
        : `So close — ${(challenge.target - score).toLocaleString("en-US")} short of ${escapeHTML(challenge.by)}. Rematch?`}</p>` : "";
    const challengeKind = gameMode === "blitz" || (isChallenge && challenge.kind === "blitz") ? "blitz" : "level";
    const challengeSeedForLink = gameMode === "blitz" ? runSeed : levelSeedState;
    const challengeLevelForLink = gameMode === "blitz" ? 1 : Math.min(level, LEVELS.length);
    if (!won && !isChallenge && gameMode !== "blitz") {
      overlay.innerHTML = `<div class="card end-card">
        <div class="badge">${modeTitle}</div>
        <h2>${gameMode === "ranked" ? "🏆 Ranked run over" : "💥 Out of lives"}</h2>
        <p>Final score <strong>${score.toLocaleString("en-US")}</strong> · reached level <strong>${Math.min(level, LEVELS.length)}</strong></p>
        ${endWheelNote ? `<p class="reset-note">${endWheelNote}</p>` : ""}
        ${finishResetNote}
        ${top}
        <button id="againBtn" class="primary" type="button">▶ Play again</button>
        <div class="menu-grid">
          <button id="challengeBtn" class="secondary center-btn" type="button">🎯 Challenge a Friend</button>
          <button id="endScoresBtn" class="secondary center-btn" type="button">👑 Leaderboards</button>
          <button id="menuBtn" class="secondary center-btn" type="button">🏠 Main Menu</button>
        </div>
      </div>`;
      overlay.classList.remove("hidden");
      document.getElementById("againBtn").addEventListener("click", () => startGame(gameMode === "ranked" ? "ranked" : "normal"));
      wireEndButtons(challengeKind, challengeLevelForLink, challengeSeedForLink);
      return;
    }
    // Rewarding win / blitz / challenge scene.
    const fullGame = gameMode === "normal" && won;
    const stars = starsAtEnd; // captured pre-reset (v66)
    const headline = isChallenge ? (challengeWon ? "You win the challenge! 🎉" : "Challenge lost 😤")
      : gameMode === "blitz" ? "Time! ⚡"
      : fullGame ? "Brick Champion!" : "Champion!";
    overlay.innerHTML = `<div class="card reward-card end-card">
      <div class="reward-rays" aria-hidden="true"></div>
      <div class="badge">${modeTitle}</div>
      <div class="reward-trophy" aria-hidden="true">${isChallenge && !challengeWon ? "😤" : gameMode === "blitz" ? "⚡" : "🏆"}</div>
      <h2>${headline}</h2>
      <p class="reward-sub">${isChallenge ? `Challenge from ${escapeHTML(challenge.by)}`
        : gameMode === "blitz" ? `60 seconds of chaos, ${escapeHTML(playerName())}!`
        : fullGame ? `You cleared all ${LEVELS.length} levels, ${escapeHTML(playerName())}!`
        : `Beautifully played, ${escapeHTML(playerName())}!`}</p>
      ${finishResetNote}
      <div class="reward-score"><span id="rewardScore">0</span><small>points</small></div>
      ${challengeBlock}
      <div class="reward-stats">
        <div><b>${gameMode === "blitz" ? blitzFields : Math.min(level, LEVELS.length)}</b><span>${gameMode === "blitz" ? "Fields cleared" : "Levels cleared"}</span></div>
        <div><b>${gameMode === "blitz" ? "60s" : Math.max(0, lives)}</b><span>${gameMode === "blitz" ? "Blitz time" : "Hearts left"}</span></div>
        <div><b>⭐ ${stars}</b><span>Total stars</span></div>
      </div>
      ${top}
      <button id="againBtn" class="primary" type="button">▶ Play again</button>
      <div class="menu-grid">
        <button id="challengeBtn" class="secondary center-btn" type="button">🎯 Challenge a Friend</button>
        <button id="shareScoreBtn" class="secondary center-btn" type="button">📣 Share result</button>
        <button id="endScoresBtn" class="secondary center-btn" type="button">👑 Leaderboards</button>
        <button id="menuBtn" class="secondary center-btn" type="button">🏠 Main Menu</button>
      </div>
    </div>`;
    overlay.classList.remove("hidden");
    document.getElementById("againBtn").addEventListener("click", () => {
      if (gameMode === "blitz") startGame("blitz");
      else if (gameMode === "ranked") startGame("ranked");
      else if (gameMode === "daily") startGame("daily", 1);
      else if (gameMode === "name") startGame("name", 1);
      else if (isChallenge) startChallenge(challenge);
      else startGame();
    });
    wireEndButtons(challengeKind, challengeLevelForLink, challengeSeedForLink);
    const shareButton = document.getElementById("shareScoreBtn");
    if (shareButton) shareButton.addEventListener("click", async () => {
      const text = isChallenge
        ? `${challengeWon ? "🎉 I beat" : "😤 I lost to"} ${challenge.by} in Brick Jungle: ${score.toLocaleString("en-US")} vs ${challenge.target.toLocaleString("en-US")}!`
        : gameMode === "blitz"
          ? `⚡ I scored ${score.toLocaleString("en-US")} in 60-second Brick Jungle Blitz!`
          : `🏆 I ${fullGame ? `beat all ${LEVELS.length} levels of` : "won"} Brick Jungle with ${score.toLocaleString("en-US")} points!`;
      const url = challengeLink(challengeKind, score, challengeLevelForLink, challengeSeedForLink);
      await shareResultCard(headline, score,
        isChallenge ? `vs ${challenge.by} · ${challenge.target.toLocaleString("en-US")}` : gameMode === "blitz" ? "60-second Blitz" : `Level ${Math.min(level, LEVELS.length)}`,
        text + " Can you beat me?", url);
    });
    const scoreEl = document.getElementById("rewardScore");
    if (scoreEl) {
      const startedAt = performance.now();
      const tick = (now) => {
        const t = Math.min(1, (now - startedAt) / 1400);
        scoreEl.textContent = Math.round(score * (1 - Math.pow(1 - t, 3))).toLocaleString("en-US");
        if (t < 1 && document.getElementById("rewardScore")) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
    confettiSplash(true);
    playVictory();
    buzz([60, 60, 60, 60, 180]);
    [0.30, 0.58, 0.82].forEach((fraction, i) => setTimeout(() => {
      if (state === "win" || state === "over") { confettiSplash(i === 2); buzz(45); }
    }, fraction * victoryDuration() * 1000));
  }
  function wireEndButtons(kind, challengeLevel, seed) {
    const challengeButton = document.getElementById("challengeBtn");
    if (challengeButton) challengeButton.addEventListener("click", async () => {
      const url = challengeLink(kind, score, challengeLevel, seed);
      const text = kind === "blitz"
        ? `⚡ I scored ${score.toLocaleString("en-US")} in Brick Jungle Blitz — beat me in 60 seconds!`
        : `🎯 I scored ${score.toLocaleString("en-US")} on Brick Jungle Level ${challengeLevel} — same bricks, same letters. Beat me!`;
      await shareText("Brick Jungle Challenge", text, url);
    });
    const scoresButton = document.getElementById("endScoresBtn");
    if (scoresButton) scoresButton.addEventListener("click", () => openScores(boardForMode(gameMode)));
    const menuButton = document.getElementById("menuBtn");
    if (menuButton) menuButton.addEventListener("click", quitToMainMenu);
  }
  function startChallenge(ch) {
    challenge = ch;
    if (ch.kind === "blitz") {
      gameMode = "challenge";
      startGame("challenge", 1, blitzPattern(0), { seed: ch.seed });
      blitzTime = 60;
      blitzFields = 0;
    } else {
      startGame("challenge", ch.level, null, { seed: ch.seed });
    }
  }

  // ---------- Continue: countdown + spin wheel / watch ad ----------
  // v88: 40 seconds to decide (was 10, too easy to miss) with a big
  // timer plaque + depleting bar; urgent red pulse under 10s, tick
  // beeps in the last 5s. Pauses while the No-thanks warning is open
  // or the tab is hidden; spin/ad cancel it (continueTimer = 999).
  const CONTINUE_OFFER_SECONDS = 40;
  let continueTimer = 0;
  let continueTickSecond = -1; // last whole second ticked (last-5s beeps)
  function updateContinueTimerUI() {
    // Stopped (999 = spin/ad chosen): freeze the last shown value.
    if (continueTimer < 100) {
      const left = Math.max(0, Math.ceil(continueTimer));
      if (continueCount) continueCount.textContent = String(left);
      if (continueTimerBar) {
        const frac = clamp(continueTimer / CONTINUE_OFFER_SECONDS, 0, 1);
        continueTimerBar.style.width = `${(frac * 100).toFixed(1)}%`;
      }
    }
    if (continueTimerWrap) {
      continueTimerWrap.classList.toggle("urgent", continueTimer <= 10);
      continueTimerWrap.classList.toggle("stopped", continueTimer >= 100);
    }
  }
  let continueUsed = 0;
  let continueWheelUsed = false; // v87: game-over wheel is once per run
  let continueExtraSpins = 0; // v89: +2 CONTINUES grants another spin
  let continuePendingHearts = 0; // v89: hearts banked across chained spins
  let continuePendingSkip = false; // v90: wheel SKIP skips the CURRENT level on continue
  let continueChainPrizes = 0; // v116: prizes banked in this offer's spin chain
  let endWheelNote = ""; // v89: 5,000-points prize shown on end screen
  let endConfirmOpen = false; // v66/v115: END GAME warning pauses countdown
  // v81 Jungle Wheel — 8 equal segments like Tomer's reference;
  // weights are the odds (jackpot rare). Same wheel for the gift
  // spin and the end-of-game continue spin. v99 continue rules:
  // segments give the bonus + another round at ❤️0, NO heart —
  // except +3 LIVES (3 spare hearts) and 5,000 POINTS (points
  // only — v117: offer stays open, watch an ad to continue).
  // +2 CONTINUES grants another spin (chainable, bonuses
  // accumulate, hearts stay 0 unless +3 lands). Gift wheel
  // unchanged: prize only, points never end anything.
  const WHEEL = [
    { id: "lives3", icon: "❤️", lines: ["+3 LIVES"], continueLines: ["+3 LIVES"], color: "#d63a2f", color2: "#a31f16", weight: 18 },
    { id: "shield", icon: "🛡️", lines: ["SHIELD ×1"], continueLines: ["SHIELD ×1", "+1 LIFE"], color: "#2b6cb0", color2: "#1a4a7a", weight: 18 },
    { id: "skip", icon: "🧭", lines: ["SKIP LEVEL"], continueLines: ["SKIP LEVEL", "+1 LIFE"], color: "#2f9e44", color2: "#1e6b2e", weight: 10 },
    { id: "points5k", icon: "⭐", lines: ["5,000", "POINTS"], continueLines: ["5,000 POINTS", "WATCH AD", "TO CONTINUE"], color: "#e8a812", color2: "#b97a06", weight: 16 },
    { id: "continues", icon: "🎟️", lines: ["+2", "CONTINUES"], continueLines: ["+2 CONTINUES", "+1 LIFE", "SPIN AGAIN"], color: "#7b3fa0", color2: "#552a73", weight: 12 },
    { id: "balls", icon: "🟡", lines: ["EXTRA", "BALLS ×3"], continueLines: ["EXTRA BALLS ×3", "+1 LIFE"], color: "#dd7e1f", color2: "#a85a10", weight: 12 },
    { id: "superShield", icon: "🪽", lines: ["SUPER", "SHIELD"], continueLines: ["SUPER SHIELD", "+1 LIFE"], color: "#14957f", color2: "#0b6656", weight: 10 },
    { id: "jackpot", icon: "🏆", lines: ["JACKPOT", "10,000 PTS"], continueLines: ["JACKPOT", "10,000 PTS", "+1 LIFE"], color: "#8f1d1d", color2: "#5f1010", weight: 4 }
  ];
  let wheelAngle = 0;
  let wheelSpinning = false;
  let forcedWheelPrize = null; // test hook
  function refreshWheelBars() {
    // v116: indicators must show what the player has won so far,
    // including mid-chain banked hearts and extra spins (Tomer:
    // won +2 CONTINUES +1 LIFE and the pills didn't move).
    const livesShown = Math.max(0, lives) + continuePendingHearts;
    const shieldsShown = gifts.shield + gifts.superShield;
    const tokensShown = gifts.tokens + continueExtraSpins;
    [["continueWheel"], ["giftWheel"]].forEach(([prefix]) => {
      const set = (suffix, val) => {
        const el = document.getElementById(prefix + suffix);
        if (el) el.textContent = val;
      };
      set("Lives", livesShown);
      set("Shields", shieldsShown);
      set("Tokens", tokensShown);
      set("Score", score.toLocaleString("en-US"));
    });
  }
  // v115: wheel rendering is pre-rendered into layers (rotating base,
  // upright label sprites, static hub) so each animation frame is a
  // handful of drawImage calls instead of hundreds of gradient /
  // shadow / text operations — the spin now holds the display's full
  // refresh rate (60/120Hz) with no stepping.
  let wheelLayers = null; // { size, base, hub, labels: {gift, continue} }
  let wheelPointerFlap = 0; // radians; kicked as segment pegs pass
  function makeLayerCanvas(size) {
    const c = document.createElement("canvas");
    c.width = size; c.height = size;
    return c;
  }
  function buildWheelLayers(size) {
    const cx = size / 2, cy = size / 2;
    const R = size / 2 - 6;
    const rimR = R, segR = R * 0.845, hubR = R * 0.30;
    const sweep = Math.PI * 2 / WHEEL.length;
    const base = makeLayerCanvas(size);
    const b = base.getContext("2d");
    const rimGrad = b.createRadialGradient(cx, cy, segR, cx, cy, rimR);
    rimGrad.addColorStop(0, "#8a7a5f"); rimGrad.addColorStop(0.6, "#a8977a");
    rimGrad.addColorStop(1, "#6f6353");
    b.beginPath(); b.arc(cx, cy, rimR, 0, Math.PI * 2);
    b.fillStyle = rimGrad; b.fill();
    b.lineWidth = 5; b.strokeStyle = "#4c4234"; b.stroke();
    b.save(); b.translate(cx, cy);
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      b.save(); b.rotate(a); b.translate((segR + rimR) / 2, 0); b.rotate(Math.PI / 2);
      b.strokeStyle = "rgba(76,66,52,.85)"; b.lineWidth = 3;
      const g = R * 0.035;
      b.beginPath();
      if (i % 3 === 0) { b.moveTo(-g, g); b.lineTo(0, -g); b.lineTo(g, g); }
      else if (i % 3 === 1) { b.rect(-g * 0.7, -g * 0.7, g * 1.4, g * 1.4); }
      else { b.moveTo(-g, 0); b.lineTo(g, 0); b.moveTo(0, -g); b.lineTo(0, g); }
      b.stroke(); b.restore();
    }
    WHEEL.forEach((seg, i) => {
      const a0 = -Math.PI / 2 - sweep / 2 + i * sweep;
      const grad = b.createRadialGradient(0, 0, hubR * 0.6, 0, 0, segR);
      grad.addColorStop(0, seg.color); grad.addColorStop(1, seg.color2);
      b.beginPath(); b.moveTo(0, 0); b.arc(0, 0, segR, a0, a0 + sweep); b.closePath();
      b.fillStyle = grad; b.fill();
      b.lineWidth = 4; b.strokeStyle = "#c9930a"; b.stroke();
    });
    for (let i = 0; i < WHEEL.length; i++) {
      const a = -Math.PI / 2 - sweep / 2 + i * sweep;
      const gx = Math.cos(a) * (segR + rimR) / 2;
      const gy = Math.sin(a) * (segR + rimR) / 2;
      b.save(); b.translate(gx, gy); b.rotate(a + Math.PI / 4);
      const gs = R * 0.052;
      b.fillStyle = "#c9930a"; b.fillRect(-gs, -gs, gs * 2, gs * 2);
      b.fillStyle = "#10b981"; b.fillRect(-gs * 0.62, -gs * 0.62, gs * 1.24, gs * 1.24);
      b.fillStyle = "rgba(255,255,255,.75)"; b.fillRect(-gs * 0.4, -gs * 0.5, gs * 0.35, gs * 0.35);
      b.restore();
    }
    b.restore();
    b.beginPath(); b.arc(cx, cy, segR + 2, 0, Math.PI * 2);
    b.lineWidth = 5; b.strokeStyle = "#c9930a"; b.stroke();
    const spriteSize = Math.ceil(R * 0.58);
    function labelSprite(seg, context) {
      const c = makeLayerCanvas(spriteSize);
      const wctx = c.getContext("2d");
      wctx.translate(spriteSize / 2, spriteSize / 2);
      wctx.textAlign = "center"; wctx.textBaseline = "middle";
      wctx.shadowColor = "rgba(0,0,0,.55)"; wctx.shadowBlur = 6; wctx.shadowOffsetY = 3;
      const segLines = context === "continue" && seg.continueLines ? seg.continueLines : seg.lines;
      if (seg.id === "balls") {
        [[-0.085, segLines.length > 2 ? -0.125 : -0.085, 0.052], [0.085, segLines.length > 2 ? -0.125 : -0.085, 0.052], [0, segLines.length > 2 ? -0.18 : -0.145, 0.06]].forEach(([bx, by, br]) => {
          const bg = wctx.createRadialGradient(bx * R - br * R * 0.35, by * R - br * R * 0.4, br * R * 0.15, bx * R, by * R, br * R);
          bg.addColorStop(0, "#fff3b0"); bg.addColorStop(0.55, "#f5c542"); bg.addColorStop(1, "#b97a06");
          wctx.beginPath(); wctx.arc(bx * R, by * R, br * R, 0, Math.PI * 2);
          wctx.fillStyle = bg; wctx.fill();
          wctx.lineWidth = 2; wctx.strokeStyle = "rgba(122,77,3,.8)"; wctx.stroke();
        });
      } else {
        wctx.font = `${Math.round(R * (segLines.length > 2 ? 0.155 : 0.19))}px 'Luckiest Guy',system-ui`;
        wctx.fillText(seg.icon, 0, segLines.length > 2 ? -R * 0.145 : -R * 0.12);
      }
      wctx.shadowBlur = 0; wctx.shadowOffsetY = 2;
      wctx.strokeStyle = "rgba(0,0,0,.45)"; wctx.lineWidth = 3;
      segLines.forEach((line, li) => {
        let fs = line.length > 9 ? R * 0.068 : R * 0.08;
        wctx.font = `1000 ${Math.round(fs)}px 'Luckiest Guy',system-ui`;
        const maxW = R * 0.40;
        const w = wctx.measureText(line).width;
        if (w > maxW) {
          fs *= maxW / w;
          wctx.font = `1000 ${Math.round(fs)}px 'Luckiest Guy',system-ui`;
        }
        const y = (segLines.length > 2 ? -R * 0.035 : segLines.length > 1 ? R * 0.012 : R * 0.04) +
          li * R * (segLines.length > 2 ? 0.082 : 0.088);
        wctx.fillStyle = line === "WATCH AD" || line === "TO CONTINUE" ? "#ffe9a3"
          : line.includes("+1 LIFE") || line === "SPIN AGAIN" ? "#ffe9a3" : "#ffffff";
        wctx.strokeText(line, 0, y);
        wctx.fillText(line, 0, y);
      });
      return c;
    }
    const hub = makeLayerCanvas(size);
    const h = hub.getContext("2d");
    h.save(); h.translate(cx, cy);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const long = i % 2 === 0;
      h.save(); h.rotate(a);
      h.beginPath();
      h.moveTo(hubR * 0.82, -hubR * 0.13);
      h.lineTo(hubR * (long ? 1.22 : 1.05), 0);
      h.lineTo(hubR * 0.82, hubR * 0.13);
      h.closePath();
      const rg = h.createLinearGradient(hubR * 0.8, 0, hubR * 1.22, 0);
      rg.addColorStop(0, "#f5c542"); rg.addColorStop(1, "#b97a06");
      h.fillStyle = rg; h.fill();
      h.lineWidth = 2; h.strokeStyle = "#8a5f04"; h.stroke();
      h.restore();
    }
    const hubGrad = h.createRadialGradient(-hubR * 0.3, -hubR * 0.35, hubR * 0.15, 0, 0, hubR);
    hubGrad.addColorStop(0, "#fff0b3"); hubGrad.addColorStop(0.55, "#f5c542");
    hubGrad.addColorStop(1, "#c9930a");
    h.beginPath(); h.arc(0, 0, hubR, 0, Math.PI * 2);
    h.fillStyle = hubGrad; h.fill();
    h.lineWidth = 4; h.strokeStyle = "#8a5f04"; h.stroke();
    h.strokeStyle = "#7a4d03"; h.fillStyle = "#7a4d03";
    h.lineWidth = Math.max(3, hubR * 0.07); h.lineCap = "round";
    [-1, 1].forEach((side) => {
      h.beginPath();
      h.arc(side * hubR * 0.38, -hubR * 0.16, hubR * 0.17, Math.PI * 0.15, Math.PI * 0.85);
      h.stroke();
      h.beginPath();
      h.moveTo(side * hubR * 0.58, -hubR * 0.38);
      h.quadraticCurveTo(side * hubR * 0.38, -hubR * 0.5, side * hubR * 0.18, -hubR * 0.38);
      h.stroke();
    });
    h.beginPath();
    h.moveTo(0, -hubR * 0.22); h.lineTo(hubR * 0.13, hubR * 0.14);
    h.lineTo(-hubR * 0.05, hubR * 0.2); h.stroke();
    h.beginPath();
    h.ellipse(0, hubR * 0.48, hubR * 0.3, hubR * 0.2, 0, 0, Math.PI * 2);
    h.fillStyle = "#8a5f04"; h.fill();
    h.fillStyle = "#ffe9a3";
    h.fillRect(-hubR * 0.24, hubR * 0.33, hubR * 0.48, hubR * 0.1);
    h.beginPath();
    h.moveTo(0, -hubR * 0.72); h.lineTo(hubR * 0.14, -hubR * 0.52);
    h.lineTo(0, -hubR * 0.34); h.lineTo(-hubR * 0.14, -hubR * 0.52);
    h.closePath(); h.fillStyle = "#10b981"; h.fill();
    h.restore();
    return {
      size, base, hub, spriteSize,
      labels: {
        gift: WHEEL.map((seg) => labelSprite(seg, "gift")),
        continue: WHEEL.map((seg) => labelSprite(seg, "continue"))
      }
    };
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => { wheelLayers = null; });
  }
  function drawWheelPointer(wctx, cx, cy, R) {
    wctx.save(); wctx.translate(cx, cy - R + 10);
    wctx.rotate(wheelPointerFlap); // v115: peg flap while spinning
    [-1, 1].forEach((side) => {
      for (let f = 0; f < 3; f++) {
        wctx.save(); wctx.scale(side, 1);
        wctx.beginPath();
        wctx.ellipse(R * (0.16 + f * 0.07), -R * 0.02 - f * R * 0.036,
          R * 0.14, R * 0.04, -0.35 - f * 0.22, 0, Math.PI * 2);
        const wg = wctx.createLinearGradient(0, 0, R * 0.3, 0);
        wg.addColorStop(0, "#f5c542"); wg.addColorStop(1, "#b97a06");
        wctx.fillStyle = wg; wctx.fill();
        wctx.lineWidth = 2; wctx.strokeStyle = "#8a5f04"; wctx.stroke();
        wctx.restore();
      }
    });
    wctx.beginPath();
    wctx.moveTo(-R * 0.07, -R * 0.06); wctx.lineTo(R * 0.07, -R * 0.06);
    wctx.lineTo(0, R * 0.17); wctx.closePath();
    const pg = wctx.createLinearGradient(0, -R * 0.05, 0, R * 0.14);
    pg.addColorStop(0, "#fff0b3"); pg.addColorStop(1, "#e8a812");
    wctx.fillStyle = pg; wctx.fill();
    wctx.lineWidth = 3; wctx.strokeStyle = "#8a5f04"; wctx.stroke();
    wctx.beginPath(); wctx.arc(0, -R * 0.055, R * 0.045, 0, Math.PI * 2);
    wctx.fillStyle = "#f5c542"; wctx.fill(); wctx.stroke();
    wctx.restore();
  }
  function drawWheelOn(canvas, angle, context = "gift") {
    if (!canvas) return;
    const wctx = canvas.getContext("2d");
    const size = canvas.width;
    if (!wheelLayers || wheelLayers.size !== size) wheelLayers = buildWheelLayers(size);
    const cx = size / 2, cy = size / 2;
    const R = size / 2 - 6;
    const segR = R * 0.845;
    const sweep = Math.PI * 2 / WHEEL.length;
    wctx.clearRect(0, 0, size, size);
    wctx.save(); wctx.translate(cx, cy); wctx.rotate(angle);
    wctx.drawImage(wheelLayers.base, -cx, -cy);
    wctx.restore();
    const sprites = wheelLayers.labels[context] || wheelLayers.labels.gift;
    const half = wheelLayers.spriteSize / 2;
    for (let i = 0; i < WHEEL.length; i++) {
      const mid = -Math.PI / 2 + i * sweep + angle;
      const x = cx + Math.cos(mid) * segR * 0.715;
      const y = cy + Math.sin(mid) * segR * 0.715;
      wctx.drawImage(sprites[i], x - half, y - half);
    }
    wctx.drawImage(wheelLayers.hub, 0, 0);
    drawWheelPointer(wctx, cx, cy, R);
  }
  function drawWheel() { drawWheelOn(wheelCanvas, wheelAngle, "continue"); }
  // v115 spin profile: a real flick — quick ramp-up (~150ms) to peak
  // speed, then a long friction decay to a gentle stop. Built by
  // integrating a velocity curve into a lookup table, so motion is
  // smooth at any refresh rate and lands exactly on the prize.
  const WHEEL_SPIN_TABLE = (() => {
    const steps = 960, table = new Float64Array(steps + 1);
    let acc = 0;
    for (let i = 1; i <= steps; i++) {
      const u = (i - 0.5) / steps;
      const rampT = Math.min(1, u / 0.035);
      const ramp = rampT * rampT * (3 - 2 * rampT); // smoothstep flick
      acc += Math.pow(1 - u, 2.4) * ramp / steps;
      table[i] = acc;
    }
    for (let i = 0; i <= steps; i++) table[i] /= acc;
    return table;
  })();
  function wheelSpinEase(t) {
    const x = clamp(t, 0, 1) * (WHEEL_SPIN_TABLE.length - 1);
    const i = Math.floor(x), frac = x - i;
    const a = WHEEL_SPIN_TABLE[i];
    const b = WHEEL_SPIN_TABLE[Math.min(i + 1, WHEEL_SPIN_TABLE.length - 1)];
    return a + (b - a) * frac;
  }
  // Shared spin: weighted pick (odds unchanged), ~4.8s natural spin,
  // pointer peg flap + tick as segment boundaries pass.
  function spinJungleWheel(canvas, onDone, context = "gift") {
    if (wheelSpinning) return;
    wheelSpinning = true;
    const total = WHEEL.reduce((a, seg) => a + seg.weight, 0);
    let winner = WHEEL.find((seg) => seg.id === forcedWheelPrize) || null;
    forcedWheelPrize = null;
    if (!winner) {
      let roll = Math.random() * total;
      winner = WHEEL[WHEEL.length - 1];
      for (const seg of WHEEL) {
        if (roll < seg.weight) { winner = seg; break; }
        roll -= seg.weight;
      }
    }
    const idx = WHEEL.indexOf(winner);
    const sweep = Math.PI * 2 / WHEEL.length;
    // Segment idx center sits at -PI/2 + idx*sweep + angle; land it
    // under the top pointer with a little in-segment jitter.
    const jitter = (Math.random() - 0.5) * sweep * 0.55;
    const target = -idx * sweep + jitter;
    const from = wheelAngle;
    const turns = reducedMotion ? 2 : 7;
    const to = from + Math.PI * 2 * turns +
      (((target - from) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const duration = reducedMotion ? 900 : 4800;
    let started = null, lastNow = null, lastAngle = from;
    let lastPeg = Math.floor(from / sweep);
    let lastTickAt = 0, flapVel = 0, settleUntil = 0;
    wheelPointerFlap = 0;
    function animate(now) {
      if (started === null) { started = now; lastNow = now; }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      const t = clamp((now - started) / duration, 0, 1);
      wheelAngle = from + (to - from) * wheelSpinEase(t);
      const speed = Math.abs(wheelAngle - lastAngle) / dt; // rad/s
      lastAngle = wheelAngle;
      const peg = Math.floor(wheelAngle / sweep);
      if (peg !== lastPeg) {
        lastPeg = peg;
        // Peg kicks the pointer; tick sound throttled so fast spins
        // don't stack oscillators (a jank source).
        flapVel -= Math.min(2.2, 0.35 + speed * 0.09);
        if (now - lastTickAt > 55) { lastTickAt = now; playSfx("wall", 0.5); }
      }
      // Pointer spring back to rest.
      flapVel += (-260 * wheelPointerFlap - 16 * flapVel) * dt;
      wheelPointerFlap += flapVel * dt;
      drawWheelOn(canvas, wheelAngle, context);
      if (t < 1) { requestAnimationFrame(animate); return; }
      if (!settleUntil) settleUntil = now + 450;
      if (now < settleUntil && Math.abs(wheelPointerFlap) > 0.002) {
        requestAnimationFrame(animate); return;
      }
      wheelPointerFlap = 0;
      wheelAngle = to;
      drawWheelOn(canvas, wheelAngle, context);
      wheelSpinning = false;
      playSfx("power", 0.5);
      buzz([50, 50, 140]);
      confettiSplash(false);
      if (onDone) onDone(winner);
    }
    requestAnimationFrame(animate);
  }
  // Grant a wheel prize's bonus (gift context). Returns label text.
  function applyWheelPrize(seg) {
    switch (seg.id) {
      case "lives3": lives += 3; spawnHeartPop(); heartPulseTimer = 0.9;
        return "❤️ +3 LIVES!";
      case "shield": gifts.shield += 1; return "🛡️ SHIELD ×1 banked!";
      case "skip": gifts.skipTokens += 1;
        return "🧭 SKIP LEVEL token — next non-boss level auto-skips!";
      case "points5k": score += 5000; return "⭐ +5,000 POINTS!";
      case "continues": gifts.tokens += 2; return "🎟️ +2 CONTINUES banked!";
      case "balls": gifts.pendingBalls = 3;
        return "🟡 EXTRA BALLS ×3 on your next launch!";
      case "superShield": gifts.superShield += 3;
        return "🪽 SUPER SHIELD — saves your next 3 falls!";
      case "jackpot": score += 10000; return "🏆 JACKPOT +10,000 PTS!";
      default: return seg.lines.join(" ");
    }
  }
  // Gift wheel screen: spin once, prize granted exactly once and
  // persisted before Continue, so closing the app re-shows the
  // result instead of re-spinning or losing the prize.
  function openGiftWheel() {
    if (!giftWheelMenu) return;
    refreshWheelBars();
    drawWheelOn(giftWheelCanvas, wheelAngle);
    const pending = gifts.pendingWheel;
    if (pending && pending.granted && pending.prizeId) {
      const seg = WHEEL.find((w) => w.id === pending.prizeId);
      giftWheelResult.textContent = `🎉 You won ${seg ? seg.lines.join(" ") : "a prize"}!`;
      giftSpinBtn.classList.add("hidden");
      giftWheelContinueBtn.classList.remove("hidden");
      giftWheelMenu.classList.add("wheel-spent"); // v111: greyed, out of spins
    } else {
      giftWheelMenu.classList.remove("wheel-spent");
      giftWheelResult.textContent = "";
      giftSpinBtn.disabled = false;
      giftSpinBtn.classList.remove("hidden");
      giftWheelContinueBtn.classList.add("hidden");
    }
    giftWheelMenu.classList.remove("hidden");
  }
  if (giftSpinBtn) giftSpinBtn.addEventListener("click", () => {
    if (wheelSpinning || !gifts.pendingWheel || gifts.pendingWheel.granted) return;
    giftSpinBtn.disabled = true;
    spinJungleWheel(giftWheelCanvas, (winner) => {
      const label = applyWheelPrize(winner);
      gifts.pendingWheel.prizeId = winner.id;
      gifts.pendingWheel.granted = true;
      saveGifts();
      refreshInventory();
      refreshWheelBars();
      giftWheelResult.textContent = `🎉 ${label}`;
      giftWheelMenu.classList.add("wheel-spent"); // v111: greyed, out of spins
      giftSpinBtn.classList.add("hidden");
      giftWheelContinueBtn.classList.remove("hidden");
      if (giftWheelContinueBtn.focus) giftWheelContinueBtn.focus();
    });
  });
  if (giftWheelContinueBtn) giftWheelContinueBtn.addEventListener("click", () => {
    if (wheelSpinning) return;
    // Prize seen: clear pending spin + scene, resume exact flow.
    gifts.pendingWheel = null;
    if (gifts.pendingScene && giftShownChest &&
        gifts.pendingScene.level === giftShownChest.level) {
      gifts.pendingScene = null;
    }
    saveGifts();
    if (giftWheelMenu) giftWheelMenu.classList.add("hidden");
    const resume = giftResume;
    hideGiftScene();
    if (resume) resume();
    applyPendingFinishReset();
  });
  function offerContinue() {
    // v87: the game-over WHEEL is a single option per game. Once it
    // has been spun, later offers show Watch-ad only (ad = another round at ❤️0, no heart,
    // repeatable — Tomer: "Leave the option for ads to get more
    // life"). Token auto-use below keeps its existing behavior and
    // runs first; END GAME still ends + resets.
    if (gifts.tokens > 0) {
      gifts.tokens -= 1;
      saveGifts();
      refreshInventory();
      playSfx("lose"); // token saved the run — no sad sting (v111)
      grantContinue(0, 0, "🎟️ Continue token used — last ball, keep going!");
      return;
    }
    // v78: lost all lives — the dead run is not saved progress.
    // Clear its autosave now so reload/quit during the offer can
    // never offer Resume; Classic also arms the dead-run flag so
    // closing the app settles as a decline (reset) on next launch.
    clearSavedGame(gameMode);
    if (gameMode === "normal") {
      try {
        localStorage.setItem(DEAD_RUN_KEY,
          JSON.stringify({ score, level: Math.min(level, LEVELS.length) }));
      } catch (e) { /* ignore */ }
    }
    state = "continue";
    continueExtraSpins = 0; // v89: fresh offer, no chained spins pending
    continuePendingHearts = 0;
    continuePendingSkip = false;
    continueChainPrizes = 0;
    endWheelNote = "";
    continueTimer = CONTINUE_OFFER_SECONDS; // v88: 40s to decide
    continueTickSecond = -1;
    continueUsed += 1;
    pauseMusic();
    pauseBtn.classList.add("hidden");
    continueScore.textContent = score;
    continueLevel.textContent = Math.min(level, LEVELS.length);
    updateContinueTimerUI();
    continueResult.textContent = "";
    // v66: warn on the offer itself — countdown expiry also ends the
    // game and (Classic) resets all progress.
    if (continueResetNote) continueResetNote.classList.toggle("hidden", gameMode !== "normal");
    spinBtn.disabled = continueWheelUsed;
    spinBtn.textContent = continueWheelUsed ? "🎡 WHEEL USED" : "SPIN!";
    const wheelSub = document.getElementById("continueWheelSub");
    if (wheelSub) wheelSub.textContent = continueWheelUsed
      ? "WHEEL USED — WATCH AD FOR ONE MORE ROUND!" : "ONE SPIN — ONE MORE ROUND! 5,000 POINTS = WATCH AD TO CONTINUE!";
    // v96: wheel used up => the ad IS the continue chance. Make it
    // the big primary action (CSS .wheel-used), always enabled and
    // visible — never hidden/disabled on a game-over offer.
    continueMenu.classList.toggle("wheel-used", continueWheelUsed);
    adBtn.disabled = false;
    adBtn.classList.remove("hidden");
    adBtn.textContent = continueWheelUsed
      ? "📺 WATCH AD — CONTINUE" : "📺 Watch ad — continue";
    refreshWheelBars();
    drawWheel();
    continueMenu.classList.remove("hidden");
    playSfx("gameOverSad"); // v111: sad sting as the offer appears
  }
  function endContinueOffer() {
    continueMenu.classList.add("hidden");
    state = "over";
    stopMusic();
    showEnd(false);
  }
  function grantContinue(heartsWon, pointsWon, label, skipCurrentLevel = false) { // v85: heartsWon = spare hearts granted; ball always served
    // v78: successful continue revives the run — clear the dead-run
    // flag and resume saving (saveGame at the end of this function).
    try { localStorage.removeItem(DEAD_RUN_KEY); } catch (e) { /* ignore */ }
    endWheelNote = ""; // v117: revived run — points note no longer an end note
    lives = Math.max(0, heartsWon); // v85: spare hearts; ❤️0 + served ball is playable
    if (pointsWon) score += pointsWon;
    continueMenu.classList.add("hidden");
    timers = { S: 0, G: 0, P: 0, W: 0, B: 0, R: 0, F: 0 };
    clearReverseFx();
    clearFast();
    shrinkTimer = 0;
    resetCombo();
    enemyShots = [];
    if (skipCurrentLevel && gameMode === "normal" && level % 5 !== 0) {
      // v90: continue-wheel SKIP LEVEL skips the level the player
      // just died on (previously it banked a token and resumed the
      // same level, so nothing appeared to skip). Same flow as the
      // N letter: level-complete "skipped" scene -> map walk ->
      // countdown at the next level, no stars for the skipped level.
      pauseBtn.classList.remove("hidden");
      startMusic();
      nextLevel(true);
      saveGame(); // revived run at the next level is progress again
      confettiSplash(false);
      playSfx("power", paddle.x);
      buzz([50, 50, 120]);
      return;
    }
    resetBall();
    state = "playing";
    pauseBtn.classList.remove("hidden");
    startMusic();
    showMessage(label, 2.4);
    saveGame(); // revived run is progress again
    confettiSplash(false);
    playSfx("power", paddle.x);
    buzz([50, 50, 120]);
  }
  spinBtn.addEventListener("click", () => {
    if (wheelSpinning || state !== "continue") return;
    if (continueWheelUsed && continueExtraSpins <= 0) return;
    if (continueExtraSpins > 0) continueExtraSpins -= 1; // v89 chained spin
    else continueWheelUsed = true; // v87: one base game-over spin per run
    spinBtn.disabled = true;
    adBtn.disabled = true;
    continueTimer = 999; // v88/v89: countdown paused while spinning/deciding chain
    updateContinueTimerUI();
    spinJungleWheel(wheelCanvas, (winner) => {
      // v117: 5,000 POINTS = points, NO life — offer stays open,
      // watch an ad to continue. In a chain (e.g. +2
      // CONTINUES +1 LIFE, then points) the banked life/continues
      // are kept: points granted AND the player continues with
      // what they banked (Tomer lost a won life this way).
      if (winner.id === "points5k") {
        const applied = applyWheelPrize(winner);
        const bankedHearts = continuePendingHearts;
        const bankedSkip = continuePendingSkip;
        const hadBanked = continueChainPrizes > 0 || bankedHearts > 0 ||
          bankedSkip || continueExtraSpins > 0;
        continuePendingHearts = 0;
        continueExtraSpins = 0;
        continuePendingSkip = false;
        continueChainPrizes = 0;
        continueScore.textContent = score; // v117: header shows points at once
        saveGifts();
        refreshInventory();
        continueMenu.classList.add("wheel-used"); // v111: greyed, out of spins
        const wheelSub = document.getElementById("continueWheelSub");
        if (hadBanked) {
          refreshWheelBars();
          continueResult.textContent = bankedSkip
            ? `🎉 ${applied} — banked continue kept, next level at ❤️×${bankedHearts}!`
            : `🎉 ${applied} — banked continue kept, you continue with ❤️×${bankedHearts}!`;
          if (wheelSub) wheelSub.textContent = "⭐ +5,000 POINTS — BANKED LIFE KEPT!";
          setTimeout(() => grantContinue(bankedHearts, 0,
            bankedSkip ? `🧭 Level skipped! ⭐ +5,000 — ❤️×${bankedHearts}`
              : `🎡 Continue! ⭐ +5,000 — ❤️×${bankedHearts} hearts`, bankedSkip), 1100);
          return;
        }
        // v117: base 5,000 POINTS no longer ends the game on the
        // spot — points are banked and the offer stays open with
        // Watch Ad as the big primary way to keep progress (wheel
        // spent/greyed, END GAME muted, fresh 40s to decide).
        endWheelNote = "🎡 Wheel prize: ⭐ +5,000 POINTS — included in your score.";
        // Closing the app during this offer settles as declining:
        // the dead-run record must carry the points exactly once.
        if (gameMode === "normal") {
          try {
            localStorage.setItem(DEAD_RUN_KEY,
              JSON.stringify({ score, level: Math.min(level, LEVELS.length) }));
          } catch (e) { /* ignore */ }
        }
        refreshWheelBars();
        continueResult.textContent = `🎉 ${applied} Watch an ad to keep your progress!`;
        if (wheelSub) wheelSub.textContent = "⭐ +5,000 POINTS — WATCH AD TO CONTINUE!";
        spinBtn.disabled = true;
        spinBtn.textContent = "🎡 WHEEL USED";
        adBtn.disabled = false;
        adBtn.classList.remove("hidden");
        adBtn.textContent = "📺 WATCH AD — CONTINUE";
        continueTimer = CONTINUE_OFFER_SECONDS;
        continueTickSecond = -1;
        updateContinueTimerUI();
        if (adBtn.focus) adBtn.focus();
        return;
      }
      continueChainPrizes += 1;
      // v99/v116 hearts: +3 segment = 3 spare hearts; +2 CONTINUES
      // banks its labelled +1 LIFE as a spare heart; every other
      // segment = another round at ❤️0, no heart granted.
      const hearts = winner.id === "lives3" ? 3
        : winner.id === "continues" ? 1 : 0;
      continuePendingHearts += hearts;
      // Bonus (continues/lives handled here, not via applyWheelPrize
      // so no tokens bank and hearts are not double-counted).
      let bonus = "";
      if (winner.id === "lives3") { spawnHeartPop(); heartPulseTimer = 0.9; bonus = "❤️ +3 LIVES"; }
      else if (winner.id === "continues") bonus = "🎟️ +2 CONTINUES";
      else if (winner.id === "skip" && gameMode === "normal" && level % 5 !== 0) {
        // v90: skip the CURRENT level on continue — do not bank a
        // token (that only fired after beating this level anyway).
        continuePendingSkip = true;
        bonus = `🧭 SKIP LEVEL — Level ${level} skipped!`;
      }
      else if (winner.id === "skip") {
        // Boss level: never skipped. Bank the token; it auto-skips
        // the next non-boss level after the boss is beaten.
        bonus = applyWheelPrize(winner).replace(/!$/, "") +
          " (boss can't be skipped)";
      }
      else bonus = applyWheelPrize(winner).replace(/!$/, "");
      saveGifts();
      refreshInventory();
      refreshWheelBars();
      if (winner.id === "continues") {
        // v99/v116: spin again (chainable); the labelled +1 LIFE is
        // banked as a spare heart and shown in the indicators.
        // Timer stays paused until the extra spin is tapped; ad
        // stays disabled so banked bonuses can't be lost.
        continueExtraSpins += 1;
        refreshWheelBars(); // v116: pills show banked ❤️ + extra spin
        continueResult.textContent =
          `🎉 🎟️ SPIN AGAIN! +1 LIFE banked — ❤️×${continuePendingHearts} is safe`;
        const wheelSub = document.getElementById("continueWheelSub");
        if (wheelSub) wheelSub.textContent = "🎡 SPIN AGAIN — BANKED LIFE IS SAFE!";
        continueMenu.classList.remove("wheel-used"); // v111: spin again = full color
        spinBtn.disabled = false;
        spinBtn.textContent = "🎡 SPIN AGAIN!";
        if (spinBtn.focus) spinBtn.focus();
        return;
      }
      const totalHearts = continuePendingHearts;
      const skipNow = continuePendingSkip;
      continuePendingHearts = 0;
      continueExtraSpins = 0;
      continuePendingSkip = false;
      continueMenu.classList.add("wheel-used"); // v111: greyed, out of spins
      continueResult.textContent = skipNow
        ? `🎉 ${bonus} — one more round at ❤️×${totalHearts}, next level!`
        : totalHearts > 0
          ? `🎉 ${bonus} — you continue with ❤️×${totalHearts}!`
          : `🎉 ${bonus} — one more round at ❤️×0, no hearts!`;
      setTimeout(() => grantContinue(totalHearts, 0,
        skipNow ? `🧭 Level skipped! One more round — ❤️×${totalHearts}`
          : totalHearts > 0 ? `🎡 Continue! ❤️×${totalHearts} hearts`
          : "🎡 Continue! One more round — ❤️×0, no hearts", skipNow), 1100);
    }, "continue");
  });
  const ADS = [
    { emoji: "🏎️", title: "Turbo Kart Racer", text: "Race, drift and dodge the poop!" },
    { emoji: "🧱", title: "Brick Jungle Pro", text: "Now with boss levels and fever mode!" },
    { emoji: "🍕", title: "Pizza Planet", text: "Hot pizza in 30 minutes or it's free!" },
    { emoji: "🚀", title: "Moon Missions", text: "Your trip to the moon starts here!" }
  ];
  adBtn.addEventListener("click", () => {
    if (state !== "continue" || wheelSpinning || continueExtraSpins > 0) return;
    continueTimer = 999; // v88: ad cancels the countdown
    updateContinueTimerUI();
    const ad = ADS[Math.floor(Math.random() * ADS.length)];
    adEmoji.textContent = ad.emoji;
    adTitle.textContent = ad.title;
    adText.textContent = ad.text;
    continueMenu.classList.add("hidden");
    adOverlay.classList.remove("hidden");
    const started = performance.now();
    const duration = 5000;
    function tick(now) {
      const t = clamp((now - started) / duration, 0, 1);
      adBar.style.width = `${Math.round(t * 100)}%`;
      adCount.textContent = t < 1 ? `Reward in ${Math.ceil((1 - t) * 5)}s…` : "Reward earned! 🎉";
      if (t < 1) { requestAnimationFrame(tick); return; }
      setTimeout(() => {
        adOverlay.classList.add("hidden");
        grantContinue(0, 0, "📺 Continue! One more round — ❤️×0, no hearts");
      }, 450);
    }
    requestAnimationFrame(tick);
  });
  // v66/v115: END GAME asks first — ending
  // submits the score and, in Classic, resets ALL progress. The
  // countdown pauses while the warning is open and resumes on cancel.
  function openEndGameConfirm() {
    if (state !== "continue" || wheelSpinning || !endGameConfirm) return;
    if (endGameText) endGameText.textContent = gameMode === "normal"
      ? "Your score will be submitted and ALL progress resets — map back to Level 1, stars and gifts cleared. Your name, settings and achievements are kept."
      : "Your score will be submitted and this game will end.";
    endConfirmOpen = true;
    endGameConfirm.classList.remove("hidden");
    if (endGameCancelBtn && endGameCancelBtn.focus) endGameCancelBtn.focus();
  }
  function closeEndGameConfirm() {
    endConfirmOpen = false;
    if (endGameConfirm) endGameConfirm.classList.add("hidden");
  }
  if (endGameBtn) endGameBtn.addEventListener("click", openEndGameConfirm);
  if (endGameCancelBtn) endGameCancelBtn.addEventListener("click", closeEndGameConfirm);
  if (endGameYesBtn) endGameYesBtn.addEventListener("click", () => {
    closeEndGameConfirm();
    if (state === "continue" && !wheelSpinning) endContinueOffer();
  });
  if (endGameConfirm) endGameConfirm.addEventListener("click", (event) => {
    if (event.target === endGameConfirm) closeEndGameConfirm(); // backdrop cancels
  });

  function isBlitz() { return gameMode === "blitz" || (gameMode === "challenge" && challenge && challenge.kind === "blitz"); }
  function loseLife() {
    if (isBlitz()) {
      // Blitz: ball loss costs 3 seconds, quick respawn, no lives.
      blitzTime = Math.max(0, blitzTime - 3);
      buzz([70, 40, 70]);
      playSfx("lose");
      resetCombo();
      timers = { S: 0, G: 0, P: 0, W: 0, B: 0, R: 0, F: 0 };
      clearReverseFx();
      floaters.push({ x: 0.5, y: 0.55, age: 0, life: 1.1, text: "-3s ⏱️", color: "#ff5964", big: true });
      showMessage("⏱️ -3 seconds!", 1.2);
      if (blitzTime <= 0) { endBlitz(); return; }
      resetBall();
      return;
    }
    if (gifts.superShield > 0) {
      gifts.superShield -= 1;
      saveGifts();
      refreshInventory();
      shieldFxTimer = 1.5;
      shieldFxSuper = true;
      buzz([60, 50, 160]);
      playSfx("shieldSave", paddle.x);
      resetCombo();
      timers = { S: 0, G: 0, P: 0, W: 0, B: 0, R: 0, F: 0 };
      clearReverseFx();
      clearFast();
      showMessage("🪽 Super Shield saved you!", 2.2);
      shockwaves.push({ x: paddle.x, y: paddleY(), age: 0, life: 0.8, color: "#ffd23f", maxR: 0.34 });
      resetBall();
      return;
    }
    if (gifts.shield > 0) {
      gifts.shield -= 1;
      shieldFxSuper = false;
      saveGifts();
      refreshInventory();
      shieldFxTimer = 1.5; // barrier flash + banner + chip pulse (v66)
      buzz([50, 50, 120]);
      playSfx("shieldSave", paddle.x);
      resetCombo();
      timers = { S: 0, G: 0, P: 0, W: 0, B: 0, R: 0, F: 0 };
      clearReverseFx();
      clearFast();
      showMessage("🛡️ Shield saved you!", 2.2);
      shockwaves.push({ x: paddle.x, y: paddleY(), age: 0, life: 0.7, color: "#4cc9f0", maxR: 0.3 });
      resetBall();
      return;
    }
    // v85 spare hearts: failing spends a heart and serves again —
    // including ❤️1 -> ❤️0 last ball. Only failing AT ❤️0 ends.
    livesLostThisLevel += 1;
    buzz([70, 40, 70]);
    // v111: final fall at ❤️0 gets the sad sting (offerContinue, or
    // ranked/challenge below) instead of the plain lose sound.
    if (lives > 0) playSfx("lose");
    resetCombo();
    timers = { S: 0, G: 0, P: 0, W: 0, B: 0, R: 0, F: 0 };
    clearReverseFx();
    clearFast();
    if (lives > 0) {
      lives -= 1;
      showMessage(lives === 0 ? "❤️0 — Last ball!" : `❤️ ${lives} hearts left`, 2);
      resetBall();
    } else {
      // Ranked and Challenge are single-attempt: no wheel, no ad continue.
      if (gameMode === "ranked" || gameMode === "challenge") {
        playSfx("gameOverSad"); // v111: no continue offer in these modes
        state = "over";
        stopMusic();
        pauseBtn.classList.add("hidden");
        showEnd(false);
      } else {
        offerContinue();
      }
    }
  }

  function spawnLetter(x, y) {
    const missing = [...WORD].filter((ch) => !wordCollected.has(ch));
    if (missing.length && gameRandom() < 0.07) {
      letters.push({ letter: missing[Math.floor(gameRandom() * missing.length)], word: true, x, y, vy: 0.15, spin: Math.random() * 6.28 });
      return;
    }
    if (gameRandom() > 0.20) return;
    const letter = randomPowerLetter();
    letters.push({ letter, x, y, vy: 0.16, spin: Math.random() * 6.28 });
  }

  function clearFastFx() {
    fastBannerTimer = 0;
    paddleGhosts = [];
  }
  // Hard-clear Fast (life loss / level change / quit / new game):
  // speed and music rate restore immediately, no ramp.
  function clearFast() {
    timers.F = 0;
    speedScale = 1;
    clearFastFx();
    syncMusicRate();
  }
  // F = FAST: whole game at 2x for 10 real seconds. Catching another
  // F refreshes to 10s (never stacks to x4). Reverse can run at the
  // same time — reversed controls at 2x, magenta paddle wins.
  function activateFast(x) {
    const refreshing = fastActive();
    timers.F = POWERS.F.seconds;
    fastBannerTimer = 1.15;
    fastBannerText = "⏩ x2 SPEED!";
    fastBannerSub = refreshing ? "refreshed — 10 more seconds" : "everything 2x — 10 seconds";
    shockwaves.push({ x: paddle.x, y: paddleY(), age: 0, life: 0.55, color: "#ffaa00" });
    shockwaves.push({ x: paddle.x, y: paddleY(), age: 0, life: 0.8, color: "#ffd23f" });
    buzz([30, 30, 30, 30, 90]);
    playSfx("fastOn", x == null ? paddle.x : x);
    syncMusicRate();
  }
  function clearReverseFx() {
    reverseFxTimer = 0;
    reverseBannerTimer = 0;
    reverseGhosts = [];
    reverseGhostTimer = 0;
    lastReverseCeil = 0;
  }
  // R = REVERSE: catching it flips paddle controls for 12s and instantly
  // rewind-flips every live ball. Catching another R toggles it back off
  // early (same flip). Stuck serve/glue balls stay stuck.
  function toggleReverse(x) {
    const turningOn = !reverseActive();
    timers.R = turningOn ? POWERS.R.seconds : 0;
    balls.forEach((ball) => {
      if (ball.stuck) return;
      ball.vx *= -1;
      ball.vy *= -1;
      ball.trail = [];
    });
    reverseFxTimer = 0.5;
    reverseGhostTimer = 1; // fading ghost copies along the reversed path
    reverseBannerTimer = 1.15;
    reverseBannerText = turningOn ? "⟲ REVERSE!" : "⟲ REVERSED BACK!";
    reverseBannerSub = turningOn ? "controls flipped — 12s" : "controls normal again";
    lastReverseCeil = Math.ceil(timers.R);
    shockwaves.push({ x: paddle.x, y: paddleY(), age: 0, life: 0.55, color: "#e879f9" });
    shockwaves.push({ x: paddle.x, y: paddleY(), age: 0, life: 0.8, color: "#22d3ee" });
    buzz(turningOn ? [35, 40, 35, 40, 90] : [90, 40, 35]);
    playSfx(turningOn ? "reverseOn" : "reverseOff", x == null ? paddle.x : x);
  }

  // v80: heart pops out of the paddle when L grants a life — big
  // bounce-in heart, mini hearts/sparkles, rises and fades so it
  // never hides the paddle or ball for long.
  function spawnHeartPop() {
    heartPops.push({ x: paddle.x, y: paddleY() - 0.035, age: 0, life: 1.25 });
    heartPulseTimer = 0.9;
    const n = reducedMotion ? 4 : 14;
    for (let i = 0; i < n; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
      const speed = 0.10 + Math.random() * 0.20;
      particles.push({
        x: paddle.x * W + (Math.random() - 0.5) * W * 0.05,
        y: (paddleY() - 0.03) * H,
        vx: Math.cos(angle) * W * speed,
        vy: Math.sin(angle) * H * speed - H * 0.10,
        life: 0.7 + Math.random() * 0.6, age: 0,
        size: 13 + Math.random() * 13,
        color: ["#ff4d6d", "#ff8fab", "#ffd23f"][i % 3],
        heart: i % 3 !== 2, spark: i % 3 === 2,
        rot: (Math.random() - 0.5) * 0.7, vr: (Math.random() - 0.5) * 3
      });
    }
    shockwaves.push({ x: paddle.x, y: paddleY() - 0.02, age: 0, life: 0.55, color: "#ff4d6d", maxR: 0.11 });
  }

  function applyPower(letter, x) {
    const power = POWERS[letter];
    score += 50;
    buzz(25);
    missionEvent("letters");
    if (letter === "R") { toggleReverse(x); return; }
    if (letter === "F") { activateFast(x); return; }
    if (letter === "L" && !isBlitz()) playSfx("extraLife", x);
    else playSfx("power", x);
    if (letter === "L") {
      if (isBlitz()) {
        blitzTime += 3;
        showMessage("⏱️ +3 seconds!", 2);
        floaters.push({ x: paddle.x, y: 0.8, age: 0, life: 1, text: "+3s", color: "#06d6a0", big: true });
      } else {
        lives += 1;
        spawnHeartPop();
        buzz(40);
        showMessage("❤️ Extra life!", 2);
      }
    } else if (letter === "N") {
      if (boss) { showMessage("👾 No skipping the boss!", 1.6); return; }
      showMessage("⏭ Skip level!", 1.6);
      nextLevel(true);
    } else if (letter === "M") {
      const source = balls.find((b) => !b.stuck) || balls[0];
      for (let i = 0; i < 2; i++) {
        const speed = Math.hypot(source.vx, source.vy) || 0.65;
        const angle = Math.atan2(source.vy, source.vx) + (i === 0 ? 0.45 : -0.45);
        balls.push({ x: source.x, y: source.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, r: source.r, stuck: false, trail: [] });
      }
      showMessage("⚪ Multi-ball!", 2);
    } else {
      timers[letter] = power.seconds;
      showMessage(`${letter} — ${power.name}!`, 2);
    }
  }

  
  function confettiSplash(big) {
    const colors = ["#ff5964", "#ffd23f", "#06d6a0", "#00bbf9", "#9b5de5", "#f15bb5", "#fb8500"];
    const count = big ? 320 : 190;
    for (let i = 0; i < count; i++) {
      const fromLeft = i % 3 === 0;
      const fromRight = i % 3 === 1;
      confetti.push({
        x: fromLeft ? -0.02 : fromRight ? 1.02 : Math.random(),
        y: fromLeft || fromRight ? 0.75 + Math.random() * 0.2 : -0.05 - Math.random() * 0.25,
        vx: fromLeft ? 0.25 + Math.random() * 0.35 : fromRight ? -(0.25 + Math.random() * 0.35) : (Math.random() - 0.5) * 0.12,
        vy: fromLeft || fromRight ? -(0.55 + Math.random() * 0.5) : 0.05 + Math.random() * 0.15,
        w: 0.008 + Math.random() * 0.010,
        h: 0.014 + Math.random() * 0.016,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 14,
        sway: Math.random() * Math.PI * 2,
        color: colors[i % colors.length],
        age: 0, life: 3.2 + Math.random() * 1.6
      });
    }
  }

  // v49: the final brick (and any bomb) goes out BIG — triple
  // shockwave rings, screen-wide particle burst, flash, shake, buzz.
  function megaExplosion(cx, cy, color) {
    shockwaves.push({ x: cx, y: cy, age: 0, life: 0.55, color, maxR: 0.24 });
    shockwaves.push({ x: cx, y: cy, age: -0.09, life: 0.75, color: "#ffd23f", maxR: 0.38 });
    shockwaves.push({ x: cx, y: cy, age: -0.18, life: 0.95, color: "#ff8500", maxR: 0.55 });
    hitFlash = Math.min(0.85, hitFlash + 0.55);
    shake = 1;
    buzz([70, 40, 90, 40, 160]);
    const colors = [color, "#ffd23f", "#ff8500", "#ffffff", "#06d6a0"];
    for (let i = 0; i < 170; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.35 + Math.random() * 1.5;
      particles.push({
        x: cx * W, y: cy * H,
        vx: Math.cos(angle) * W * speed * 0.62,
        vy: Math.sin(angle) * H * speed * 0.45 - H * 0.16,
        life: 0.7 + Math.random() * 0.9, age: 0,
        size: 2.5 + Math.random() * 8,
        color: colors[i % colors.length],
        spark: Math.random() < 0.55,
        leaf: Math.random() < 0.22,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 11
      });
    }
  }

  // v74: the last brick explodes TO PIECES — the brick shatters into
  // a grid of physical shards in its gem color that burst outward,
  // spin, fall under gravity and bounce off the floor/walls. They
  // tick in game time, so the slow-mo stretches the shatter, then
  // they settle during the level-complete scene and clear before
  // Continue matters. Reduced motion: few pieces, no shake.
  function shadeColor(hex, f) {
    const n = parseInt(String(hex).replace("#", ""), 16);
    if (!Number.isFinite(n)) return hex;
    const r = clamp(Math.round(((n >> 16) & 255) * f), 0, 255);
    const gg = clamp(Math.round(((n >> 8) & 255) * f), 0, 255);
    const b = clamp(Math.round((n & 255) * f), 0, 255);
    return `rgb(${r},${gg},${b})`;
  }
  function brickShards(rect, color) {
    const cols = reducedMotion ? 3 : 7;
    const rows = reducedMotion ? 2 : 3;
    const cx = rect.x + rect.w / 2, cy = rect.y + rect.h / 2;
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        const px = rect.x + (i + 0.5) * rect.w / cols;
        const py = rect.y + (j + 0.5) * rect.h / rows;
        const dx = (px - cx) / Math.max(rect.w, 0.001);
        const dy = (py - cy) / Math.max(rect.h, 0.001);
        particles.push({
          shard: true,
          x: px * W, y: py * H,
          w: rect.w * W / cols * (1.8 + Math.random() * 0.7),
          h: rect.h * H / rows * (1.8 + Math.random() * 0.7),
          vx: (dx * 1.5 + (Math.random() - 0.5) * 0.45) * W * 0.72,
          vy: (dy * 0.7 - 0.5 - Math.random() * 0.38) * H * 0.68,
          life: 2.0 + Math.random() * 0.9, age: 0,
          size: 4,
          color: shadeColor(color, 0.62 + Math.random() * 0.42),
          edge: shadeColor(color, 0.45),
          rot: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 16,
          seed: Math.random() * 10
        });
      }
    }
    // A few extra spark/leaf flecks mixed into the debris.
    for (let i = 0; i < (reducedMotion ? 4 : 22); i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.3 + Math.random() * 1.1;
      particles.push({
        x: cx * W, y: cy * H,
        vx: Math.cos(angle) * W * speed * 0.6,
        vy: Math.sin(angle) * H * speed * 0.45 - H * 0.18,
        life: 0.8 + Math.random() * 0.9, age: 0,
        size: 2.5 + Math.random() * 6,
        color: i % 3 === 0 ? "#ffffff" : color,
        spark: Math.random() < 0.5,
        leaf: Math.random() < 0.3,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 11
      });
    }
  }

  function breakBrick(brick) {
    brick.alive = false;
    comboStreak += 1;
    brickCombo = Math.min(comboStreak, 24);
    const mult = comboMultiplier(comboStreak);
    missionEvent("bricks");
    missionEvent("streak", comboStreak, true);
    missionEvent("multiplier", mult, true);
    statMax("maxStreak", comboStreak);
    statMax("maxMultiplier", mult);
    if (mult > comboMultiplier(comboStreak - 1)) comboPulseUntil = performance.now() + 380;
    const points = (brick.kind === "silver" ? 30 : 10) * mult;
    score += points;
    const cx = brick.x + brick.w / 2;
    const cy = brick.y + brick.h / 2;
    // Shockwave ring + flash + floating score: the addictive juice
    shockwaves.push({ x: cx, y: cy, age: 0, life: 0.38, color: brick.color });
    floaters.push({ x: cx, y: cy, age: 0, life: 0.85, text: mult > 1 ? `+${points} x${mult}` : `+${points}`, color: mult > 1 ? "#ffd23f" : brick.color, big: brick.kind === "silver" || mult >= 3 });
    hitFlash = Math.min(0.5, hitFlash + 0.16);
    shake = Math.min(0.85, shake + 0.22);
    for (let i = 0; i < 30; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.25 + Math.random() * 0.85;
      particles.push({
        x: cx * W, y: cy * H,
        vx: Math.cos(angle) * W * speed * 0.55,
        vy: Math.sin(angle) * H * speed * 0.4 - H * 0.12,
        life: 0.45 + Math.random() * 0.45, age: 0,
        size: 2 + Math.random() * 5.5,
        color: Math.random() < 0.3 ? "#ffffff" : brick.color,
        spark: Math.random() < 0.45,
        leaf: Math.random() < 0.28,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 9
      });
    }
    if (brickCombo >= 10 && feverTimer <= 0) {
      feverTimer = 8;
      missionEvent("fever");
      statAdd("fevers");
      checkAchievements();
      floaters.push({ x: 0.5, y: 0.36, age: 0, life: 1.4, text: "🔥 FEVER MODE! 🔥", color: "#ff5964", big: true });
      syncMusicRate(); // Fever 1.09x (stacks with Fast 1.35x)
      buzz([60, 40, 60, 40, 140]);
    }
    if (brickCombo > 0 && brickCombo % 8 === 0) {
      floaters.push({ x: 0.5, y: 0.42, age: 0, life: 1.15, text: `🔥 ${brickCombo} COMBO!`, color: "#ffd23f", big: true });
    }
    // Last required brick down (no boss left): mega explosion (v49).
    const isFinalBrick = !bricks.some((b) => b.alive && !isFixture(b))
      && !(boss && boss.hp > 0) && gameMode !== "blitz";
    if (isFinalBrick) {
      megaExplosion(cx, cy, brick.color);
      brickShards(brick, brick.color); // v74: explode to pieces
      lastFinalExplosionAt = performance.now();
      buzz([70, 40, 130]); // v75: synced with the boom
      if (reducedMotion) shake = 0;
      floaters.push({ x: 0.5, y: 0.34, age: 0, life: 1.5, text: "💥 FINAL BRICK! 💥", color: "#ffd23f", big: true });
    }
    spawnLetter(brick.x + brick.w / 2, brick.y + brick.h / 2);
    if (brick.kind === "explosive") {
      const victims = bricks.filter((b) => b.alive && b !== brick && !isFixture(b)
        && Math.abs((b.x + b.w / 2) - cx) < brick.w * 1.7
        && Math.abs((b.y + b.h / 2) - cy) < brick.h * 2.1);
      shake = Math.min(1, shake + 0.8);
      megaExplosion(cx, cy, "#ff8500");
      victims.forEach((v, i) => setTimeout(() => { if (v.alive) { v.hp = 1; hitBrick(v); } }, 70 * (i + 1)));
    }
    if (brick.kind === "curse") {
      shrinkTimer = 8;
      showMessage("☠️ Cursed! Paddle shrunk!", 1.8);
    }
    // v74: final brick gets the deep explosion boom instead of the
    // normal brick pop (one boom, not both).
    if (isFinalBrick) playSfx("finalExplosion", brick.x + brick.w / 2);
    else playSfx("brick", brick.x + brick.w / 2, brick.kind);
    checkLevelComplete();
  }

  let completingLevel = false;
  function endBlitz() {
    if (state !== "playing" && state !== "paused") return;
    clearFast();
    state = "over";
    stopMusic();
    pauseBtn.classList.add("hidden");
    balls.forEach((b) => { b.vx = 0; b.vy = 0; b.stuck = true; });
    showEnd(true);
  }

  // ---------- Predictive last-brick slow-mo (v39, fixed v49) ----------
  // Engages when the final hit is on its way: ball/laser path —
  // including ONE wall bounce — intersects the last required brick
  // (hp 1) or boss at 1 HP, time-to-impact <= 0.95 game-seconds.
  // v49 fix: prediction uses the ball's REAL vertical speed
  // (movement scales vy by (W/H)*1.35; the old ray used raw vy, so
  // trajectory/time were wrong and slow-mo almost never fired).
  // Hysteresis to 1.25s; eases out + 0.2s re-arm on a miss.
  // Blitz fields are excluded (endless flow).
  const SLOWMO_TRIGGER_T = 0.95;
  const SLOWMO_RELEASE_T = 1.25;
  const SLOWMO_SCALE = 0.27;
  function resetClutchSlowmo() {
    slowmoActive = false;
    slowmoScale = 1;
    slowmoCooldown = 0;
  }
  // Ray vs AABB (slab method), rect expanded by ball radius rx/ry.
  // Returns seconds until impact, or null if the path misses.
  function rayRectHitTime(x, y, vx, vy, rect, rx, ry) {
    let tmin = 0, tmax = Infinity;
    const axes = [
      [x, vx, rect.x - rx, rect.x + rect.w + rx],
      [y, vy, rect.y - ry, rect.y + rect.h + ry]
    ];
    for (const [p, v, lo, hi] of axes) {
      if (Math.abs(v) < 1e-9) {
        if (p < lo || p > hi) return null;
      } else {
        let t1 = (lo - p) / v, t2 = (hi - p) / v;
        if (t1 > t2) [t1, t2] = [t2, t1];
        tmin = Math.max(tmin, t1);
        tmax = Math.min(tmax, t2);
        if (tmin > tmax) return null;
      }
    }
    return tmin;
  }
  function finalObjective() {
    if (isBlitz() || levelBrickTotal <= 3) return null;
    const remaining = bricks.filter((b) => b.alive && !isFixture(b));
    const bossLeft = boss && boss.hp > 0;
    if (remaining.length === 1 && !bossLeft && remaining[0].hp <= 1) {
      const b = remaining[0];
      return { rect: { x: b.x, y: b.y, w: b.w, h: b.h } };
    }
    if (remaining.length === 0 && bossLeft && boss.hp === 1) {
      return { rect: { x: boss.x - boss.w / 2, y: boss.y - boss.h / 2, w: boss.w, h: boss.h } };
    }
    return null;
  }
  function clutchImminentTime() {
    const target = finalObjective();
    if (!target) return null;
    let best = null;
    for (const ball of balls) {
      if (ball.stuck || (ball.vx === 0 && ball.vy === 0)) continue;
      const br = ballRadius(ball);
      const ry = br * (canvasCssW / Math.max(canvasCssH, 1));
      // Real movement: x += vx*dt, y += vy*dt*(W/H)*1.35 (see update).
      const evy = ball.vy * (W / Math.max(H, 1)) * 1.35;
      // Direct path + one-bounce paths (mirror target across walls).
      const topWall = (hudBottomCss() + 6) / Math.max(canvasCssH, 1);
      const r = target.rect;
      const rects = [
        r,
        { x: -r.x - r.w, y: r.y, w: r.w, h: r.h },
        { x: 2 - r.x - r.w, y: r.y, w: r.w, h: r.h },
        { x: r.x, y: 2 * topWall - r.y - r.h, w: r.w, h: r.h }
      ];
      for (const rect of rects) {
        const t = rayRectHitTime(ball.x, ball.y, ball.vx, evy, rect, br, ry);
        if (t == null) continue;
        const blocked = bricks.some((b) => b.alive && isFixture(b)
          && rayRectHitTime(ball.x, ball.y, ball.vx, evy, b, br, ry) < t - 0.01);
        if (!blocked && (best == null || t < best)) best = t;
      }
    }
    for (const laser of lasers) {
      if (laser.x < target.rect.x - 0.011 || laser.x > target.rect.x + target.rect.w + 0.011) continue;
      const dy = laser.y - (target.rect.y + target.rect.h);
      if (dy < 0) continue;
      const t = dy / Math.abs(laser.vy || 1.5);
      if (best == null || t < best) best = t;
    }
    return best;
  }
  function updateClutchSlowmo(dt) {
    slowmoCooldown = Math.max(0, slowmoCooldown - dt);
    if (reducedMotion) {
      slowmoActive = false;
    } else {
      const t = clutchImminentTime();
      if (slowmoActive) {
        if (t == null || t > SLOWMO_RELEASE_T) {
          slowmoActive = false;
          slowmoCooldown = 0.2; // re-arm delay, avoids flicker on grazes
        }
      } else if (t != null && t <= SLOWMO_TRIGGER_T && slowmoCooldown <= 0) {
        slowmoActive = true;
      }
    }
    const target = slowmoActive ? SLOWMO_SCALE : 1;
    if (slowmoScale > target) slowmoScale = Math.max(target, slowmoScale - dt / 0.08 * (1 - SLOWMO_SCALE));
    else if (slowmoScale < target) slowmoScale = Math.min(target, slowmoScale + dt / 0.25 * (1 - SLOWMO_SCALE));
    return slowmoScale;
  }
  function checkLevelComplete() {
    if (completingLevel || state !== "playing") return false;
    const bricksDone = bricks.every((b) => !b.alive || isFixture(b));
    if (bricksDone && isBlitz()) {
      // Endless fields: next field immediately, ball keeps flying.
      blitzFields += 1;
      score += 100;
      floaters.push({ x: 0.5, y: 0.4, age: 0, life: 1.2, text: `⚡ Field ${blitzFields + 1}! +100`, color: "#ffd23f", big: true });
      playSfx("fanfare");
      customPattern = blitzPattern(blitzFields);
      buildLevel(1, true);
      return true;
    }
    if (bricksDone && (!boss || boss.hp <= 0)) {
      completingLevel = true;
      score += 200;
      balls.forEach((b) => { b.vx = 0; b.vy = 0; b.stuck = true; b.glueTimer = 0; });
      // v74: brief explosion beat — shards burst in the slow-mo
      // aftermath before the level-complete scene takes over.
      // (Skips/reduced-motion: scene immediately, as before.)
      const exploded = performance.now() - lastFinalExplosionAt < 150;
      if (exploded && !reducedMotion) {
        const advance = () => {
          if (state === "paused") { setTimeout(advance, 250); return; }
          nextLevel(false);
          completingLevel = false;
        };
        setTimeout(advance, 850);
      } else {
        nextLevel(false);
        completingLevel = false;
      }
      return true;
    }
    return false;
  }
  function damageBoss(dmg, x) {
    if (!boss || boss.hp <= 0) return;
    boss.hp -= dmg;
    boss.flash = 0.18;
    score += 25 * dmg * (feverTimer > 0 ? 2 : 1);
    shake = Math.min(1, shake + 0.35);
    shockwaves.push({ x: boss.x, y: boss.y, age: 0, life: 0.4, color: "#ff5964" });
    floaters.push({ x: boss.x, y: boss.y - 0.05, age: 0, life: 0.8, text: `-${dmg} HP`, color: "#ff8fab", big: false });
    playSfx("brick", x, "silver");
    if (boss.hp > 0 && boss.hp % 5 === 0) {
      const letter = randomPowerLetter();
      letters.push({ letter, x: boss.x, y: boss.y + 0.05, vy: 0.16, spin: 0 });
    }
    if (boss.hp <= 0) {
      // v74: boss as the final objective shatters too (one boom —
      // trumpet still plays, normal brick pop already fired above).
      if (bricks.every((b) => !b.alive || isFixture(b)) && gameMode !== "blitz") {
        megaExplosion(boss.x, boss.y, "#c9930a");
        brickShards({ x: boss.x - boss.w / 2, y: boss.y - boss.h / 2, w: boss.w, h: boss.h }, "#a9742f");
        lastFinalExplosionAt = performance.now();
        if (reducedMotion) shake = 0;
        playSfx("finalExplosion", boss.x);
      }
      score += 500;
      statAdd("bossesDefeated");
      if (!bossHitTakenThisLevel) missionEvent("bossClean");
      checkAchievements();
      confettiSplash(true);
      showMessage("👾 BOSS DEFEATED! +500", 2.4);
      playSfx("trumpet");
      buzz([80, 50, 80, 50, 200]);
      checkLevelComplete();
    }
  }
  function hitBrick(brick) {
    if (isFixture(brick)) {
      playSfx("gold", brick.x + brick.w / 2);
      brick.flash = 0.15;
      return;
    }
    brick.hp -= 1;
    brick.flash = 0.15;
    if (brick.hp <= 0) breakBrick(brick);
    else playSfx("silver", brick.x + brick.w / 2);
  }

  function shoot() {
    if (timers.S <= 0 || shootCooldown > 0 || state !== "playing") return;
    shootCooldown = 0.22;
    const pw = paddleWidth();
    [-0.42, 0.42].forEach((off) => {
      lasers.push({ x: paddle.x + off * pw, y: paddleY() - 0.02, vy: -1.5 });
    });
    playSfx("laser", paddle.x);
    buzz(8);
  }

  // dt = game time (2x real time while Fast is on, split into
  // substeps by the frame loop so nothing tunnels). realDt = wall
  // time, used only for the exceptions: Fast's own 10s duration,
  // the Blitz 60s clock, level-transition/chime timing, continue
  // countdown. Everything else (balls, letters, boss, paddle
  // velocity, particles, other power timers, glue) ticks in dt.
  function update(dt, realDt) {
    if (realDt == null) realDt = dt;
    if (messageTimer > 0) messageTimer -= dt;
    if (shieldFxTimer > 0) shieldFxTimer = Math.max(0, shieldFxTimer - realDt);
    shake = Math.max(0, shake - dt * 3);
    shootCooldown = Math.max(0, shootCooldown - dt);
    particles.forEach((pt) => {
      pt.age += dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += H * (pt.heart ? -0.06 : pt.leaf ? 0.16 : pt.shard ? 1.05 : 0.55) * dt; // leaves flutter, shards plummet
      if (pt.leaf) { pt.rot += pt.vr * dt; pt.x += Math.sin(pt.age * 9 + pt.rot) * W * 0.05 * dt; }
      if (pt.shard) {
        pt.rot += pt.vr * dt;
        pt.vx *= Math.max(0, 1 - dt * 0.55); // air drag
        const floor = H * 0.985;
        if (pt.y > floor && pt.vy > 0) { // bounce + settle
          pt.y = floor;
          pt.vy = -pt.vy * 0.42;
          pt.vx *= 0.72;
          pt.vr *= 0.55;
          if (Math.abs(pt.vy) < H * 0.05) pt.vy = 0;
        }
        if (pt.x < 4 && pt.vx < 0) { pt.x = 4; pt.vx = -pt.vx * 0.55; }
        if (pt.x > W - 4 && pt.vx > 0) { pt.x = W - 4; pt.vx = -pt.vx * 0.55; }
      }
    });
    particles = particles.filter((pt) => pt.age < pt.life);
    confetti.forEach((c) => {
      c.age += dt;
      c.sway += dt * 5;
      c.vy += dt * 0.55;                       // gravity
      c.vy = Math.min(c.vy, 0.34);             // flutter terminal velocity
      c.x += (c.vx + Math.sin(c.sway) * 0.05) * dt;
      c.y += c.vy * dt;
      c.rot += c.vr * dt;
    });
    confetti = confetti.filter((c) => c.age < c.life && c.y < 1.08);
    shockwaves.forEach((s) => { s.age += dt; });
    shockwaves = shockwaves.filter((s) => s.age < s.life);
    floaters.forEach((f) => { f.age += dt; f.y -= dt * 0.075; });
    floaters = floaters.filter((f) => f.age < f.life);
    heartPops.forEach((hp) => { hp.age += dt; });
    heartPops = heartPops.filter((hp) => hp.age < hp.life);
    if (heartPulseTimer > 0) heartPulseTimer = Math.max(0, heartPulseTimer - realDt);
    hitFlash = Math.max(0, hitFlash - dt * 2.6);
    balls.forEach((b) => { b.squash = Math.max(0, (b.squash || 0) - dt * 7); });
    if (state === "continue") {
      // v88: 40s countdown. Pauses while the No-thanks warning is
      // open (v66) or the tab is hidden — never expires in background.
      if (continueTimer < 100 && !endConfirmOpen && !document.hidden) {
        continueTimer -= realDt;
        updateContinueTimerUI();
        const left = Math.ceil(continueTimer);
        if (left <= 5 && left > 0 && left !== continueTickSecond) {
          continueTickSecond = left; // tick each of the last 5 seconds
          beep(left === 1 ? 1320 : 880, 0.09, "square", 0.045);
        }
        if (continueTimer <= 0) endContinueOffer();
      }
      return;
    }
    if (state === "transition") {
      // v62: while the gift scene waits for Continue, nothing behind
      // it advances (map dwell / safety cap / countdown all hold).
      if (!giftWaiting) transitionTimer -= realDt; // chime/countdown: real time
      if (celebrating) {
        // Level-complete scene: progress + confetti sync to the chime,
        // then it WAITS for the Continue button (v49, no countdown here).
        if (transitionDuration > 0) {
          const elapsed = transitionDuration - Math.max(0, transitionTimer);
          const burstAt = [0.30, 0.58, 0.82].map((f) => f * transitionDuration);
          while (celebrationBursts <= burstAt.length && elapsed >= burstAt[celebrationBursts - 1]) {
            confettiSplash(celebrationBursts === burstAt.length);
            buzz(45);
            celebrationBursts += 1;
          }
        }
        if (transitionTimer <= 0) {
          transitionTimer = 0;
          celebrationChimeDone = true;
        }
        return;
      }
      if (transitionTimer <= 0) {
        if (giftDwellPhase) {
          giftDwellPhase = false;
          startNextLevelCountdown();
          return;
        }
        if (mapAdvancePhase) {
          // Map walk done: next level appears with the 3-2-1 countdown.
          if (mapOpen && mapMode === "transition") closeMap();
          startNextLevelCountdown();
          return;
        }
        if (mapOpen && mapMode === "transition") closeMap();
        pendingMapAdvance = null;
        mapAdvancePhase = false;
        countdownPhase = false;
        state = "playing";
        showMessage(boss ? `🦍 BOSS LEVEL ${level} — tap to launch!` : "Tap to launch! 🚀", 1.8);
      }
      return;
    }
    if (state !== "playing") return;
    // Also checked every frame (not only on brick break) so a resumed save
    // with only gold/portal fixtures left completes instead of soft-locking.
    if (checkLevelComplete()) return;
    perfectSaveCooldown = Math.max(0, perfectSaveCooldown - dt);
    if (isBlitz()) {
      const before = Math.ceil(blitzTime);
      blitzTime -= realDt; // Blitz clock stays real-time in Fast
      const after = Math.ceil(blitzTime);
      if (after !== before && after <= 5 && after > 0) beep(after === 1 ? 1320 : 880, 0.09, "square", 0.045);
      if (blitzTime <= 0) { blitzTime = 0; endBlitz(); return; }
    } else if (!lastBrickAnnounced && levelBrickTotal > 3) {
      // Clutch callout: one objective left -> "LAST BRICK!" + glow ring.
      // NO slow-motion here (v39): time only stretches when a hit on the
      // final objective is actually imminent (see updateClutchSlowmo).
      const remaining = bricks.filter((b) => b.alive && !isFixture(b)).length;
      const bossLeft = boss && boss.hp > 0;
      if (remaining + (bossLeft ? 1 : 0) === 1) {
        lastBrickAnnounced = true;
        showMessage(bossLeft && remaining === 0 ? "👾 FINISH THE BOSS!" : "🧱 LAST BRICK!", 1.4);
        playSfx("power", paddle.x);
        buzz([30, 40, 80]);
      }
    }

    const reverseWas = timers.R;
    Object.keys(timers).forEach((k) => { if (k !== "F") timers[k] = Math.max(0, timers[k] - dt); });
    if (timers.F > 0) {
      timers.F = Math.max(0, timers.F - realDt); // Fast duration is real-time
      if (timers.F <= 0) {
        // Expiry: speedScale ramps back to 1 over ~0.3s in the frame
        // loop (no sudden ball teleport), music rate restores now.
        fastBannerTimer = 1.0;
        fastBannerText = "⏩ NORMAL SPEED";
        fastBannerSub = "back to 1x";
        paddleGhosts = [];
        syncMusicRate();
        playSfx("fastOff", paddle.x);
        buzz([50, 40, 50]);
      }
    }
    fastBannerTimer = Math.max(0, fastBannerTimer - realDt);
    if (reverseWas > 0 && timers.R <= 0) {
      missionEvent("reverseSurvived");
      statAdd("reverseSurvived");
      checkAchievements();
      // Timer expiry restores controls with the mirror transition (no ball
      // flip — that only happens when the player catches R).
      reverseFxTimer = 0.5;
      reverseBannerTimer = 1.0;
      reverseBannerText = "⟲ BACK TO NORMAL";
      reverseBannerSub = "controls restored";
      lastReverseCeil = 0;
      shockwaves.push({ x: paddle.x, y: paddleY(), age: 0, life: 0.55, color: "#22d3ee" });
      playSfx("reverseOff", paddle.x);
      buzz([60, 40, 60]);
    }
    if (timers.R > 0) {
      const ceil = Math.ceil(timers.R);
      if (ceil !== lastReverseCeil) {
        lastReverseCeil = ceil;
        if (ceil <= 2) beep(ceil === 1 ? 1320 : 880, 0.09, "square", 0.04); // warning ticks
      }
    }
    reverseFxTimer = Math.max(0, reverseFxTimer - dt);
    reverseBannerTimer = Math.max(0, reverseBannerTimer - dt);
    if (reverseGhostTimer > 0) {
      reverseGhostTimer -= dt;
      balls.forEach((ball) => {
        if (!ball.stuck) reverseGhosts.push({ x: ball.x, y: ball.y, r: ballRadius(ball), age: 0, life: 0.5 });
      });
      if (reverseGhosts.length > 140) reverseGhosts.splice(0, reverseGhosts.length - 140);
    }
    reverseGhosts.forEach((g) => { g.age += dt; });
    reverseGhosts = reverseGhosts.filter((g) => g.age < g.life);
    shrinkTimer = Math.max(0, shrinkTimer - dt);
    if (feverTimer > 0) {
      feverTimer -= dt;
      if (feverTimer <= 0) syncMusicRate(); // restore (Fast may still be on)
    }

    // Paddle
    const pw = paddleWidth();
    const controlSign = reverseActive() ? -1 : 1; // Reverse Mode flips every input
    if (keys.left) paddle.targetX -= controlSign * dt * 1.15;
    if (keys.right) paddle.targetX += controlSign * dt * 1.15;
    if (controlMode === "tilt" && tiltEnabled && performance.now() - lastPointerAt > 800) {
      const tilt = Math.abs(tiltFiltered) < 0.035 ? 0 : tiltFiltered;
      paddle.targetX += controlSign * tilt * dt * 1.55;
    }
    paddle.targetX = clamp(paddle.targetX, pw / 2, 1 - pw / 2);
    paddle.x = lerp(paddle.x, paddle.targetX, 1 - Math.exp(-dt / 0.045));
    if (fastActive() && !reducedMotion) {
      paddleGhosts.push({ x: paddle.x, w: pw, age: 0, life: 0.28 });
      if (paddleGhosts.length > 42) paddleGhosts.splice(0, paddleGhosts.length - 42);
    }
    paddleGhosts.forEach((g) => { g.age += dt; });
    paddleGhosts = paddleGhosts.filter((g) => g.age < g.life);

    // Boss movement, shooting, enemy shots
    if (boss && boss.hp > 0) {
      boss.x += boss.vx * dt;
      if (boss.x < boss.w / 2 + 0.02 || boss.x > 1 - boss.w / 2 - 0.02) boss.vx *= -1;
      boss.x = clamp(boss.x, boss.w / 2 + 0.02, 1 - boss.w / 2 - 0.02);
      boss.flash = Math.max(0, boss.flash - dt);
      boss.hitCooldown = Math.max(0, boss.hitCooldown - dt);
      boss.shootTimer -= dt;
      if (boss.shootTimer <= 0 && balls.some((b) => !b.stuck)) {
        boss.shootTimer = Math.max(1.15, 2.3 - boss.tier * 0.35);
        enemyShots.push({ x: boss.x, y: boss.y + boss.h / 2, vx: clamp((paddle.x - boss.x) * 0.35, -0.22, 0.22), vy: 0.42 });
        playSfx("laser", boss.x);
      }
    }
    enemyShots = enemyShots.filter((shot) => {
      shot.x += shot.vx * dt;
      shot.y += shot.vy * dt;
      const hitPaddle = shot.y > paddleY() - 0.015 && shot.y < paddleY() + 0.03
        && Math.abs(shot.x - paddle.x) <= paddleWidth() / 2;
      if (hitPaddle) {
        bossHitTakenThisLevel = true;
        shrinkTimer = Math.max(shrinkTimer, 4);
        resetCombo();
        shake = Math.min(1, shake + 0.6);
        showMessage("💥 Boss hit! Paddle shrunk!", 1.6);
        buzz([70, 40, 70]);
        playSfx("lose");
        return false;
      }
      return shot.y < 1.03;
    });

    // Glue limit: a glue-caught ball auto-releases after 5 seconds stuck.
    // Only glue-caught balls carry glueTimer, so the opening serve is exempt.
    balls.forEach((ball) => {
      if (ball.stuck && ball.glueTimer > 0) {
        ball.glueTimer -= dt;
        if (ball.glueTimer <= 0) releaseBall(ball, true);
      }
    });

    // Balls (sub-stepped so fast balls don't tunnel)
    const steps = 4;
    for (let s = 0; s < steps; s++) {
      const sdt = dt / steps;
      balls.forEach((ball) => {
        if (ball.stuck) {
          ball.x = paddle.x + (ball.stuckOffset || 0);
          ball.y = paddleY() - 0.022;
          return;
        }
        ball.trail.push({ x: ball.x, y: ball.y });
        if (ball.trail.length > (fastActive() ? 26 : 14)) ball.trail.shift(); // stretched trail in Fast
        ball.portalCd = Math.max(0, (ball.portalCd || 0) - sdt);
        bricks.forEach((b) => {
          if (!b.alive || b.kind !== "magnet") return;
          const dx = (b.x + b.w / 2) - ball.x;
          const dy = (b.y + b.h / 2) - ball.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 0.03 && dist < 0.24) {
            ball.vx += (dx / dist) * sdt * 0.55;
            ball.vy += (dy / dist) * sdt * 0.55;
            const sp = Math.hypot(ball.vx, ball.vy);
            const target = clamp(sp, 0.45, 1.0);
            ball.vx *= target / sp;
            ball.vy *= target / sp;
          }
        });
        // Anti-stall (v45): a ball trapped in a periodic bounce loop
        // between fixtures/walls far from the paddle gets a gentle angle
        // nudge after 14s so no level can soft-lock. Invisible in normal
        // play — the paddle resets the timer on every touch.
        ball.stallT = (ball.stallT || 0) + sdt;
        if (ball.stallT > 14) {
          ball.stallT = 8;
          const sp = Math.hypot(ball.vx, ball.vy) || 0.7;
          ball.stallFlip = !ball.stallFlip;
          ball.vx += (ball.stallFlip ? 0.08 : -0.08);
          const sp2 = Math.hypot(ball.vx, ball.vy);
          ball.vx *= sp / sp2;
          ball.vy *= sp / sp2;
        }
        ball.x += ball.vx * sdt;
        ball.y += ball.vy * sdt * (W / H) * 1.35;
        const br = ballRadius(ball);

        if (ball.x < br) { ball.x = br; ball.vx = Math.abs(ball.vx); playSfx("wall", ball.x); }
        if (ball.x > 1 - br) { ball.x = 1 - br; ball.vx = -Math.abs(ball.vx); playSfx("wall", ball.x); }
        const topWall = (hudBottomCss() + 6) / canvasCssH;
        if (ball.y < topWall + br) { ball.y = topWall + br; ball.vy = Math.abs(ball.vy); playSfx("wall", ball.x); }

        // Paddle bounce with angle control
        const py = paddleY();
        if (ball.vy > 0 && ball.y + br >= py && ball.y < py + 0.03
            && Math.abs(ball.x - paddle.x) <= pw / 2 + br) {
          if (timers.G > 0) {
            ball.stuck = true;
            ball.glueTimer = GLUE_STICK_SECONDS;
            ball.stuckOffset = clamp(ball.x - paddle.x, -pw / 2, pw / 2);
            ball.y = py - 0.022;
            gluedBall = ball;
            resetCombo(); // glue catch is a paddle touch
            playSfx("glue", ball.x);
            showMessage("🧲 Glued! Tap to release · auto in 5s", 1.8);
          } else {
            const rel = clamp((ball.x - paddle.x) / (pw / 2), -1, 1);
            const incomingSpeed = Math.hypot(ball.vx, ball.vy);
            if (Math.abs(rel) >= 0.92 && incomingSpeed > 0.55 && perfectSaveCooldown <= 0) {
              // Clutch: caught on the extreme paddle edge at speed. +25 is
              // pure skill, so it counts in Ranked too.
              perfectSaveCooldown = 1;
              score += 25;
              floaters.push({ x: ball.x, y: paddleY() - 0.06, age: 0, life: 1.1, text: "🧤 PERFECT SAVE! +25", color: "#06d6a0", big: true });
              shockwaves.push({ x: ball.x, y: paddleY(), age: 0, life: 0.45, color: "#06d6a0" });
              playSfx("power", ball.x);
              buzz([25, 30, 60]);
              missionEvent("perfectSave");
              statAdd("perfectSaves");
              checkAchievements();
            }
            const speed = Math.min(1.05, incomingSpeed * 1.012 + 0.004);
            const angle = -Math.PI / 2 + rel * 1.05;
            ball.vx = Math.cos(angle) * speed;
            ball.vy = Math.sin(angle) * speed;
            ball.y = py - br;
            ball.stallT = 0;
            playSfx("paddle", ball.x); resetCombo(); ball.squash = 1;
          }
        }

        // Brick collisions
        for (const brick of bricks) {
          if (!brick.alive) continue;
          if (ball.x + br < brick.x || ball.x - br > brick.x + brick.w
              || ball.y + br * (W / H) < brick.y || ball.y - br * (W / H) > brick.y + brick.h) continue;
          if (brick.kind === "portal" && ball.portalCd <= 0) {
            const other = bricks.find((b) => b !== brick && b.alive && b.kind === "portal");
            if (other) {
              ball.x = other.x + other.w / 2;
              ball.y = other.y + other.h + br + 0.01;
              ball.vy = Math.abs(ball.vy);
              ball.portalCd = 0.8;
              shockwaves.push({ x: ball.x, y: ball.y, age: 0, life: 0.4, color: "#00f5d4" });
              playSfx("power", ball.x);
              break;
            }
          }
          const piercing = timers.P > 0 && brick.kind !== "gold";
          if (!piercing) {
            const overlapLeft = (ball.x + br) - brick.x;
            const overlapRight = (brick.x + brick.w) - (ball.x - br);
            const overlapTop = (ball.y + br) - brick.y;
            const overlapBottom = (brick.y + brick.h) - (ball.y - br);
            const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);
            if (minOverlap === overlapLeft || minOverlap === overlapRight) ball.vx *= -1;
            else ball.vy *= -1;
          }
          if (timers.B > 0 && brick.kind !== "gold") {
            const cx = brick.x + brick.w / 2;
            const cy = brick.y + brick.h / 2;
            const victims = bricks
              .filter((b) => b.alive && !isFixture(b))
              .sort((a, b2) => {
                const da = (a.x + a.w / 2 - cx) ** 2 + (a.y + a.h / 2 - cy) ** 2;
                const db = (b2.x + b2.w / 2 - cx) ** 2 + (b2.y + b2.h / 2 - cy) ** 2;
                return da - db;
              })
              .slice(0, 4);
            victims.forEach((v) => { v.hp = 1; hitBrick(v); });
            shake = Math.min(1, shake + 0.7);
            buzz([30, 30, 60]);
          } else {
            hitBrick(brick);
          }
          if (!piercing) break;
        }
      });
    }
    // Ball vs boss
    if (boss && boss.hp > 0) {
      balls.forEach((ball) => {
        if (ball.stuck) return;
        const br = ballRadius(ball);
        const overlapX = Math.abs(ball.x - boss.x) < boss.w / 2 + br;
        const overlapY = Math.abs(ball.y - boss.y) < boss.h / 2 + br;
        if (overlapX && overlapY) {
          ball.vy = Math.abs(ball.vy) * (ball.y > boss.y ? 1 : -1);
          ball.y = boss.y + (ball.y > boss.y ? boss.h / 2 + br : -boss.h / 2 - br);
          if (boss.hitCooldown <= 0) {
            boss.hitCooldown = 0.25;
            damageBoss(timers.B > 0 ? 3 : 1, ball.x);
          }
        }
      });
    }
    balls = balls.filter((b) => b.y < 1.04);
    if (!balls.length) loseLife();

    // Clutch glow on the final brick
    if (lastBrickAnnounced && state === "playing" && !isBlitz()) {
      const last = bricks.find((b) => b.alive && !isFixture(b));
      if (last) {
        const pulse = reducedMotion ? 0.6 : 0.5 + 0.5 * Math.sin(performance.now() / 140);
        ctx.save();
        ctx.strokeStyle = `rgba(255,210,63,${0.45 + pulse * 0.5})`;
        ctx.lineWidth = 3 + pulse * 2;
        ctx.shadowColor = "#ffd23f";
        ctx.shadowBlur = 18;
        roundedRect(last.x * W - 4, last.y * H - 4, last.w * W + 8, last.h * H + 8, last.h * H * 0.3);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Boss
    if (boss && boss.hp > 0) {
      const bx = boss.x * W;
      const by = boss.y * H;
      const bw2 = boss.w * W;
      const bh2 = boss.h * H;
      ctx.save();
      ctx.shadowColor = "#ff5964";
      ctx.shadowBlur = 26;
      const bgrad2 = ctx.createLinearGradient(bx - bw2 / 2, by - bh2 / 2, bx + bw2 / 2, by + bh2 / 2);
      bgrad2.addColorStop(0, boss.flash > 0 ? "#ffffff" : "#590d22");
      bgrad2.addColorStop(0.5, boss.flash > 0 ? "#ffe3e6" : "#a4133c");
      bgrad2.addColorStop(1, "#590d22");
      ctx.fillStyle = bgrad2;
      roundedRect(bx - bw2 / 2, by - bh2 / 2, bw2, bh2, bh2 * 0.32);
      ctx.fill();
      ctx.restore();
      drawBossFace(bx, by, bh2, boss.flash > 0);
      // Health bar
      const hpFrac = clamp(boss.hp / boss.maxHp, 0, 1);
      ctx.fillStyle = "rgba(10,14,38,.8)";
      roundedRect(bx - bw2 / 2, by - bh2 / 2 - 20, bw2, 12, 6);
      ctx.fill();
      ctx.fillStyle = hpFrac > 0.35 ? "#06d6a0" : "#ff5964";
      if (hpFrac > 0) {
        roundedRect(bx - bw2 / 2 + 2, by - bh2 / 2 - 18, (bw2 - 4) * hpFrac, 8, 4);
        ctx.fill();
      }
      ctx.font = `900 ${Math.round(13 * W / canvasCssW)}px 'Luckiest Guy',system-ui`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(8,10,32,.9)";
      ctx.strokeText(`BOSS ${boss.hp}/${boss.maxHp}`, bx, by - bh2 / 2 - 26);
      ctx.fillStyle = "#fff";
      ctx.fillText(`BOSS ${boss.hp}/${boss.maxHp}`, bx, by - bh2 / 2 - 26);
    }
    // Enemy shots
    enemyShots.forEach((shot) => {
      ctx.save();
      ctx.shadowColor = "#ff006e";
      ctx.shadowBlur = 16;
      ctx.fillStyle = "#ff8fab";
      ctx.beginPath();
      ctx.arc(shot.x * W, shot.y * H, W * 0.011, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Falling letters
    letters.forEach((item) => {
      item.y += item.vy * dt;
      item.spin += dt * 4;
    });
    letters = letters.filter((item) => {
      const caught = item.y > paddleY() - 0.025 && item.y < paddleY() + 0.035
        && Math.abs(item.x - paddle.x) <= pw / 2 + 0.02;
      if (caught && item.word) {
        wordCollected.add(item.letter);
        score += 100;
        playSfx("power", item.x);
        if (wordCollected.size >= WORD.length) {
          score += 1000;
          missionEvent("extra");
          statAdd("extraCompleted");
          checkAchievements();
          wordCollected.clear();
          showMessage("✨ EXTRA complete! +1000 ✨", 2.6);
          confettiSplash(true);
          playSfx("trumpet");
        } else {
          showMessage(`✨ ${[...WORD].map((ch) => wordCollected.has(ch) ? ch : "·").join(" ")}`, 1.6);
        }
      } else if (caught) applyPower(item.letter, item.x);
      return !caught && item.y < 1.03;
    });

    // Lasers: swept collision with a forgiving hitbox, so fast shots
    // can't tunnel past a brick or slip through the gap at a corner.
    lasers = lasers.filter((laser) => {
      const prevY = laser.y;
      laser.y += laser.vy * dt;
      if (laser.y < 0.05) return false;
      const halfWidth = 0.011;
      const top = Math.min(prevY, laser.y);
      const bottom = Math.max(prevY, laser.y);
      let target = null;
      for (const b of bricks) {
        if (!b.alive) continue;
        const overlapsX = laser.x + halfWidth >= b.x && laser.x - halfWidth <= b.x + b.w;
        const overlapsY = bottom >= b.y && top <= b.y + b.h;
        if (overlapsX && overlapsY && (!target || b.y > target.y)) target = b;
      }
      if (target) {
        hitBrick(target);
        return false;
      }
      if (boss && boss.hp > 0
          && Math.abs(laser.x - boss.x) <= boss.w / 2
          && bottom >= boss.y - boss.h / 2 && top <= boss.y + boss.h / 2) {
        damageBoss(1, laser.x);
        return false;
      }
      return true;
    });

    bricks.forEach((b) => { b.flash = Math.max(0, b.flash - dt); });
  }


  // Boss figure: drawn gorilla face (v107). The old emoji was tinted by
  // the leftover dark-red gradient fillStyle on Android (monochrome emoji
  // font), making it almost invisible inside the boss body. Canvas paths
  // with explicit high-contrast colors render identically everywhere.
  function drawBossFace(bx, by, bh2, flash) {
    const u = bh2; // unit = boss body height
    ctx.save();
    ctx.translate(bx, by);
    ctx.lineJoin = "round";
    const ell = (x, y, rx, ry, fill, stroke, lw) => {
      ctx.beginPath();
      ctx.ellipse(x * u, y * u, rx * u, ry * u, 0, 0, Math.PI * 2);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = (lw || 0.04) * u; ctx.stroke(); }
    };
    // Golden glow halo so the face pops off the dark-red body
    ell(0, 0, 0.72, 0.52, "rgba(255,210,63,.28)");
    // Ears
    ell(-0.54, -0.04, 0.19, 0.19, "#2b2118", "#ffd23f", 0.035);
    ell(0.54, -0.04, 0.19, 0.19, "#2b2118", "#ffd23f", 0.035);
    ell(-0.54, -0.04, 0.09, 0.09, "#e8c39a");
    ell(0.54, -0.04, 0.09, 0.09, "#e8c39a");
    // Head
    ell(0, 0, 0.56, 0.49, "#3a2a1e", "#ffd23f", 0.045);
    // Cream face mask
    ell(0, 0.05, 0.41, 0.37, "#e8c39a");
    // Heavy brow ridge
    ell(0, -0.19, 0.39, 0.16, "#2b2118");
    // Eyes (white + dark pupil, glaring down at the paddle)
    ell(-0.17, -0.08, 0.09, 0.105, "#ffffff", "#2b2118", 0.025);
    ell(0.17, -0.08, 0.09, 0.105, "#ffffff", "#2b2118", 0.025);
    ell(-0.17, -0.045, 0.045, 0.055, "#14100c");
    ell(0.17, -0.045, 0.045, 0.055, "#14100c");
    // Angry brow slashes
    ctx.strokeStyle = "#ffd23f";
    ctx.lineWidth = 0.05 * u;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-0.30 * u, -0.24 * u); ctx.lineTo(-0.06 * u, -0.155 * u);
    ctx.moveTo(0.30 * u, -0.24 * u); ctx.lineTo(0.06 * u, -0.155 * u);
    ctx.stroke();
    // Muzzle + nostrils
    ell(0, 0.23, 0.27, 0.185, "#f4d7ae", "#8a5a33", 0.03);
    ell(-0.09, 0.165, 0.04, 0.055, "#4a2f1a");
    ell(0.09, 0.165, 0.04, 0.055, "#4a2f1a");
    // Mouth + fangs
    ctx.strokeStyle = "#4a2f1a";
    ctx.lineWidth = 0.04 * u;
    ctx.beginPath();
    ctx.arc(0, 0.24 * u, 0.15 * u, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    [-0.13, 0.13].forEach((fx) => {
      ctx.beginPath();
      ctx.moveTo((fx - 0.045) * u, 0.315 * u);
      ctx.lineTo((fx + 0.045) * u, 0.315 * u);
      ctx.lineTo(fx * u, 0.425 * u);
      ctx.closePath();
      ctx.fill();
    });
    if (flash) ell(0, 0, 0.56, 0.49, "rgba(255,255,255,.45)");
    ctx.restore();
  }

  function roundedRect(x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function drawConfetti() {
    // Confetti
    confetti.forEach((c) => {
      ctx.save();
      ctx.globalAlpha = clamp(1 - Math.max(0, c.age - c.life + 0.7) / 0.7, 0, 1);
      ctx.translate(c.x * W, c.y * H);
      ctx.rotate(c.rot);
      ctx.scale(1, Math.abs(Math.sin(c.sway * 1.7)) * 0.85 + 0.15);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.w * W / 2, -c.h * H / 2, c.w * W, c.h * H);
      ctx.restore();
    });
    ctx.globalAlpha = 1;
  }

  function drawTransitionAndFloaters() {
    if (state === "transition") {
      ctx.save();
      ctx.fillStyle = "rgba(5,8,28,.45)";
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = "center";
      ctx.font = `1000 ${Math.round(W * 0.085)}px 'Luckiest Guy',system-ui`;
      ctx.lineWidth = 8;
      ctx.strokeStyle = "rgba(8,10,32,.85)";
      ctx.strokeText(transitionLabel, W / 2, H * (celebrating ? 0.50 : 0.44));
      ctx.fillStyle = "#ffffff";
      ctx.fillText(transitionLabel, W / 2, H * (celebrating ? 0.50 : 0.44));
      if (celebrating) {
        const progress = transitionDuration > 0
          ? clamp(1 - Math.max(0, transitionTimer) / transitionDuration, 0, 1) : 1;
        const bounce = Math.abs(Math.sin(progress * Math.PI * 5)) * H * 0.018;
        ctx.font = `${Math.round(W * 0.17)}px 'Luckiest Guy',system-ui`;
        ctx.fillText("🏆", W / 2, H * 0.40 - bounce);
        // progress bar fills exactly with the Victory Chime
        const barW = W * 0.62;
        const barX = (W - barW) / 2;
        const barY = H * 0.555;
        ctx.fillStyle = "rgba(255,255,255,.18)";
        roundedRect(barX, barY, barW, 12, 6); ctx.fill();
        const pgrad2 = ctx.createLinearGradient(barX, 0, barX + barW, 0);
        pgrad2.addColorStop(0, "#06d6a0"); pgrad2.addColorStop(0.6, "#ffd23f"); pgrad2.addColorStop(1, "#ff7b54");
        ctx.fillStyle = pgrad2;
        if (progress > 0.01) { roundedRect(barX, barY, barW * progress, 12, 6); ctx.fill(); }
      }
      if (!celebrating) { // countdown lives on the next level now (v49)
        const count = Math.max(1, Math.ceil(transitionTimer));
        ctx.font = `1000 ${Math.round(W * 0.16)}px 'Luckiest Guy',system-ui`;
        ctx.fillStyle = "#ffd23f";
        ctx.strokeText(String(count), W / 2, H * (celebrating ? 0.665 : 0.58));
        ctx.fillText(String(count), W / 2, H * (celebrating ? 0.665 : 0.58));
      }
      const subText = transitionSubLabel || "Get ready…";
      let subSize = Math.round(W * 0.04);
      ctx.font = `700 ${subSize}px 'Luckiest Guy',system-ui`;
      const subW = ctx.measureText(subText).width;
      if (subW > W * 0.94) { // v113: shrink long next-world/gift lines to fit
        subSize = Math.max(10, Math.floor(subSize * (W * 0.94) / subW));
        ctx.font = `700 ${subSize}px 'Luckiest Guy',system-ui`;
      }
      ctx.fillStyle = "rgba(255,255,255,.85)";
      ctx.fillText(subText, W / 2, H * (celebrating ? 0.725 : 0.64));
      ctx.restore();
    }
    // Floating score popups
    floaters.forEach((f) => {
      const t = f.age / f.life;
      const scale = t < 0.18 ? 0.6 + (t / 0.18) * 0.65 : 1.25 - (t - 0.18) * 0.3;
      ctx.save();
      ctx.globalAlpha = clamp(1 - Math.max(0, t - 0.55) / 0.45, 0, 1);
      ctx.translate(f.x * W, f.y * H);
      ctx.scale(scale, scale);
      ctx.font = `1000 ${f.big ? 34 : 24}px 'Luckiest Guy',system-ui`;
      ctx.textAlign = "center";
      ctx.lineWidth = 6;
      ctx.strokeStyle = "rgba(8,10,32,.85)";
      ctx.strokeText(f.text, 0, 0);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, 0, 0);
      ctx.restore();
    });
    // v80: extra-life heart popup from the paddle
    heartPops.forEach((hp) => {
      const t = clamp(hp.age / hp.life, 0, 1);
      const rise = reducedMotion ? t * H * 0.05 : (1 - Math.pow(1 - t, 2)) * H * 0.16;
      let scale = 1;
      if (!reducedMotion) {
        const popT = clamp(hp.age / 0.32, 0, 1);
        const back = 1 + 2.2 * Math.pow(popT - 1, 3) + 1.2 * Math.pow(popT - 1, 2); // easeOutBack-ish overshoot
        scale = 0.3 + 0.85 * back + Math.sin(clamp((hp.age - 0.32) / 0.5, 0, 1) * Math.PI) * 0.08;
      }
      const alpha = t < 0.12 ? t / 0.12 : 1 - clamp((t - 0.55) / 0.45, 0, 1);
      ctx.save();
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.translate(hp.x * W, hp.y * H - rise);
      ctx.scale(scale, scale);
      ctx.shadowColor = "rgba(255,45,85,.85)";
      ctx.shadowBlur = 26;
      ctx.font = `${Math.round(W * 0.17)}px 'Luckiest Guy',system-ui`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("❤️", 0, 0);
      ctx.shadowBlur = 10;
      ctx.font = `1000 ${Math.round(W * 0.045)}px 'Luckiest Guy',system-ui`;
      ctx.lineWidth = 6;
      ctx.strokeStyle = "rgba(90,8,32,.9)";
      ctx.strokeText("+1 LIFE", 0, W * 0.115);
      ctx.fillStyle = "#ffe3ec";
      ctx.fillText("+1 LIFE", 0, W * 0.115);
      ctx.restore();
    });
    ctx.globalAlpha = 1;
    // Hit flash vignette
    if (hitFlash > 0.01) {
      const flash = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.32, W / 2, H / 2, Math.max(W, H) * 0.72);
      flash.addColorStop(0, "rgba(255,255,255,0)");
      flash.addColorStop(1, `rgba(255,220,120,${hitFlash * 0.55})`);
      ctx.fillStyle = flash;
      ctx.fillRect(0, 0, W, H);
    }
  }

  function drawGlueCountdown(x, y, r, ball) {
    if (ball.stuck && ball.glueTimer > 0) {
      ctx.save();
      ctx.strokeStyle = "#06d6a0";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, r + 6, -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * clamp(ball.glueTimer / GLUE_STICK_SECONDS, 0, 1));
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = `900 ${Math.round(13 * W / canvasCssW)}px 'Luckiest Guy',system-ui`;
      ctx.textAlign = "center";
      ctx.fillText(String(Math.ceil(ball.glueTimer)), x, y - r - 12);
      ctx.restore();
    }
  }

  // ---------- Gem bricks (v31) ----------
  // Each brick is pre-rendered once per color/size/damage into an offscreen
  // sprite (chunky beveled frame, glossy radial inner face, diagonal shine,
  // specular highlight, baked-in glow/shadow, crack lines when damaged), so
  // per frame the cost is a single drawImage per brick — no per-frame
  // gradients or shadowBlur. Sprites are rendered at the canvas's actual
  // (devicePixelRatio-scaled) pixel size, so they stay sharp on retina.
  const brickSpriteCache = new Map();
  function shadeColor(hex, amt) { // amt: -1 (black) .. 1 (white)
    const n = parseInt(hex.slice(1), 16);
    const target = amt < 0 ? 0 : 255;
    const p = Math.abs(amt);
    const mix = (v) => Math.round(v + (target - v) * p);
    return `rgb(${mix((n >> 16) & 255)},${mix((n >> 8) & 255)},${mix(n & 255)})`;
  }
  function rgbaColor(hex, alpha) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
  }
  function rrPath(c, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rad, y);
    c.arcTo(x + w, y, x + w, y + h, rad);
    c.arcTo(x + w, y + h, x, y + h, rad);
    c.arcTo(x, y + h, x, y, rad);
    c.arcTo(x, y, x + w, y, rad);
    c.closePath();
  }
  function polyPath(c, pts) {
    c.beginPath();
    pts.forEach((pt, i) => { if (i === 0) c.moveTo(pt[0], pt[1]); else c.lineTo(pt[0], pt[1]); });
    c.closePath();
  }
  function seededRand(seed) {
    let s = (seed >>> 0) || 1;
    return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  }
  // Dark jagged crack lines radiating from an impact point, like the cracked
  // gems in the reference art. Level 2 adds branches, a darker face and a chip.
  function drawBrickCracks(c, x, y, w, h, level, seed) {
    const rand = seededRand(seed);
    const cx = x + w * (0.3 + rand() * 0.4);
    const cy = y + h * (0.3 + rand() * 0.4);
    c.save();
    rrPath(c, x, y, w, h, h * 0.24);
    c.clip();
    if (level >= 2) { c.fillStyle = "rgba(12,6,26,.15)"; c.fillRect(x, y, w, h); }
    const lines = [];
    const branches = level >= 2 ? 6 : 4;
    for (let i = 0; i < branches; i++) {
      let angle = (i / branches) * Math.PI * 2 + rand() * 0.8;
      let px = cx, py = cy;
      const pts = [[px, py]];
      const segs = 3 + Math.floor(rand() * 2);
      for (let s = 0; s < segs; s++) {
        const len = w * (0.12 + rand() * 0.13);
        angle += (rand() - 0.5) * 1.0;
        px += Math.cos(angle) * len;
        py += Math.sin(angle) * len * 0.65;
        pts.push([px, py]);
      }
      lines.push(pts);
      if (level >= 2 && rand() < 0.75) { // secondary branch off a mid point
        const base = pts[1 + Math.floor(rand() * (pts.length - 1))];
        let bx = base[0], by = base[1];
        let bAngle = angle + (rand() < 0.5 ? -1 : 1) * (0.7 + rand() * 0.6);
        const bPts = [[bx, by]];
        for (let s = 0; s < 2; s++) {
          const len = w * (0.08 + rand() * 0.1);
          bAngle += (rand() - 0.5) * 0.8;
          bx += Math.cos(bAngle) * len;
          by += Math.sin(bAngle) * len * 0.5;
          bPts.push([bx, by]);
        }
        lines.push(bPts);
      }
    }
    const lw = Math.max(1.4, h * 0.06);
    c.lineCap = "round";
    c.lineJoin = "round";
    // Chiseled look: pale offset line under the dark crack.
    [["rgba(255,255,255,.38)", 1, 1], ["rgba(24,10,28,.8)", 0, 0]].forEach(([style, dx, dy]) => {
      c.strokeStyle = style;
      c.lineWidth = lw;
      lines.forEach((pts) => {
        c.beginPath();
        pts.forEach((pt, i) => { if (i === 0) c.moveTo(pt[0] + dx, pt[1] + dy); else c.lineTo(pt[0] + dx, pt[1] + dy); });
        c.stroke();
      });
    });
    // Impact chip at the crack origin.
    c.fillStyle = "rgba(24,10,28,.55)";
    const chipR = h * 0.1;
    polyPath(c, Array.from({ length: 6 }, (_, i) => {
      const a = (i / 6) * Math.PI * 2;
      const rr = chipR * (0.6 + rand() * 0.7);
      return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.7];
    }));
    c.fill();
    c.restore();
  }
  function makeBrickSprite(color, w, h, crack, variant) {
    const pad = Math.ceil(Math.max(8, h * 0.45)); // room for glow + drop shadow
    const sprite = document.createElement("canvas");
    sprite.width = w + pad * 2;
    sprite.height = h + pad * 2;
    const c = sprite.getContext("2d");
    const x = pad, y = pad;
    const r = Math.min(h * 0.24, w * 0.2);
    const t = Math.max(3, Math.round(h * 0.17)); // bevel frame thickness
    // Outer glow + drop shadow so the gem pops off the dark background.
    c.save();
    c.shadowColor = rgbaColor(color, 0.55);
    c.shadowBlur = h * 0.4;
    c.shadowOffsetY = h * 0.1;
    c.fillStyle = shadeColor(color, -0.35);
    rrPath(c, x, y, w, h, r);
    c.fill();
    c.fill();
    c.restore();
    // Bevel frame base: light top-left sweeping to deep bottom-right.
    const frame = c.createLinearGradient(x, y, x + w, y + h);
    frame.addColorStop(0, shadeColor(color, 0.55));
    frame.addColorStop(0.38, shadeColor(color, 0.12));
    frame.addColorStop(0.62, color);
    frame.addColorStop(1, shadeColor(color, -0.48));
    c.fillStyle = frame;
    rrPath(c, x, y, w, h, r);
    c.fill();
    // Bevel facets: bright top/left, deep right/bottom (chunky cut-gem edge).
    c.save();
    rrPath(c, x, y, w, h, r);
    c.clip();
    const topGrad = c.createLinearGradient(0, y, 0, y + t);
    topGrad.addColorStop(0, shadeColor(color, 0.66));
    topGrad.addColorStop(1, shadeColor(color, 0.3));
    c.fillStyle = topGrad;
    polyPath(c, [[x, y], [x + w, y], [x + w - t, y + t], [x + t, y + t]]);
    c.fill();
    const leftGrad = c.createLinearGradient(x, 0, x + t, 0);
    leftGrad.addColorStop(0, shadeColor(color, 0.4));
    leftGrad.addColorStop(1, shadeColor(color, 0.08));
    c.fillStyle = leftGrad;
    polyPath(c, [[x, y], [x + t, y + t], [x + t, y + h - t], [x, y + h]]);
    c.fill();
    const rightGrad = c.createLinearGradient(x + w - t, 0, x + w, 0);
    rightGrad.addColorStop(0, shadeColor(color, -0.16));
    rightGrad.addColorStop(1, shadeColor(color, -0.42));
    c.fillStyle = rightGrad;
    polyPath(c, [[x + w, y], [x + w, y + h], [x + w - t, y + h - t], [x + w - t, y + t]]);
    c.fill();
    const bottomGrad = c.createLinearGradient(0, y + h - t, 0, y + h);
    bottomGrad.addColorStop(0, shadeColor(color, -0.3));
    bottomGrad.addColorStop(1, shadeColor(color, -0.58));
    c.fillStyle = bottomGrad;
    polyPath(c, [[x, y + h], [x + w, y + h], [x + w - t, y + h - t], [x + t, y + h - t]]);
    c.fill();
    // Facet seam lines from the corners.
    c.strokeStyle = "rgba(10,6,26,.22)";
    c.lineWidth = 1;
    [[x, y, x + t, y + t], [x + w, y, x + w - t, y + t],
     [x, y + h, x + t, y + h - t], [x + w, y + h, x + w - t, y + h - t]].forEach(([x1, y1, x2, y2]) => {
      c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    });
    c.restore();
    // Inner face: translucent-looking radial gradient, bright center-left.
    const ix = x + t, iy = y + t, iw = w - t * 2, ih = h - t * 2;
    const ir = Math.max(2, r - t * 0.55);
    const face = c.createRadialGradient(
      ix + iw * 0.34, iy + ih * 0.26, ih * 0.1,
      ix + iw * 0.5, iy + ih * 0.55, iw * 0.72);
    face.addColorStop(0, shadeColor(color, 0.58));
    face.addColorStop(0.35, shadeColor(color, 0.26));
    face.addColorStop(0.68, color);
    face.addColorStop(1, shadeColor(color, -0.24));
    c.fillStyle = face;
    rrPath(c, ix, iy, iw, ih, ir);
    c.fill();
    // Diagonal shine streaks + soft top gloss, clipped to the inner face.
    c.save();
    rrPath(c, ix, iy, iw, ih, ir);
    c.clip();
    const shine = c.createLinearGradient(ix, iy, ix + iw, iy + ih);
    shine.addColorStop(0, "rgba(255,255,255,.26)");
    shine.addColorStop(0.3, "rgba(255,255,255,.04)");
    shine.addColorStop(0.46, "rgba(255,255,255,.34)");
    shine.addColorStop(0.6, "rgba(255,255,255,.05)");
    shine.addColorStop(0.76, "rgba(255,255,255,.16)");
    shine.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = shine;
    c.fillRect(ix, iy, iw, ih);
    c.fillStyle = "rgba(255,255,255,.15)";
    c.beginPath();
    c.ellipse(ix + iw * 0.5, iy + ih * 0.02, iw * 0.44, ih * 0.34, 0, 0, Math.PI * 2);
    c.fill();
    const footShade = c.createLinearGradient(0, iy, 0, iy + ih);
    footShade.addColorStop(0.55, "rgba(0,0,0,0)");
    footShade.addColorStop(1, "rgba(0,0,0,.2)");
    c.fillStyle = footShade;
    c.fillRect(ix, iy, iw, ih);
    // Subtle leaf-vein sheen (Brick Jungle): a soft center vein with side
    // veins, direction varies per brick so the field feels organic.
    const veinFlip = variant % 2 === 0 ? 1 : -1;
    c.strokeStyle = "rgba(255,255,255,.13)";
    c.lineWidth = Math.max(1, ih * 0.045);
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(ix + iw * (veinFlip > 0 ? 0.08 : 0.92), iy + ih * 0.86);
    c.quadraticCurveTo(ix + iw * 0.5, iy + ih * 0.42,
      ix + iw * (veinFlip > 0 ? 0.92 : 0.08), iy + ih * 0.14);
    c.stroke();
    c.strokeStyle = "rgba(255,255,255,.08)";
    c.lineWidth = Math.max(1, ih * 0.032);
    for (let vi = 1; vi <= 3; vi++) {
      const vt = vi / 4;
      const vx = ix + iw * (veinFlip > 0 ? 0.08 + 0.84 * vt : 0.92 - 0.84 * vt);
      const vy = iy + ih * (0.86 - 0.72 * vt);
      c.beginPath();
      c.moveTo(vx, vy);
      c.quadraticCurveTo(vx + veinFlip * iw * 0.07, vy - ih * 0.16,
        vx + veinFlip * iw * 0.13, vy - ih * 0.3);
      c.stroke();
    }
    c.restore();
    // Groove around the inner face + bright top/left inner edges.
    c.strokeStyle = "rgba(10,6,26,.3)";
    c.lineWidth = 1;
    rrPath(c, ix, iy, iw, ih, ir);
    c.stroke();
    c.strokeStyle = "rgba(255,255,255,.5)";
    c.beginPath();
    c.moveTo(ix + ir, iy + 0.5);
    c.lineTo(ix + iw - ir, iy + 0.5);
    c.moveTo(ix + 0.5, iy + ir);
    c.lineTo(ix + 0.5, iy + ih - ir);
    c.stroke();
    if (crack > 0) drawBrickCracks(c, x, y, w, h, crack, variant * 7919 + w * 31 + h * 7 + 13);
    // Rim light on the top/left outer edge, dark outline all round.
    c.strokeStyle = "rgba(255,255,255,.55)";
    c.lineWidth = Math.max(1, h * 0.035);
    c.beginPath();
    c.moveTo(x + r, y + 0.7);
    c.lineTo(x + w - r, y + 0.7);
    c.moveTo(x + 0.7, y + r);
    c.lineTo(x + 0.7, y + h - r);
    c.stroke();
    c.strokeStyle = "rgba(8,6,24,.45)";
    c.lineWidth = 1;
    rrPath(c, x, y, w, h, r);
    c.stroke();
    // Specular highlight near the top-left corner.
    const sx = x + w * 0.15, sy = y + h * 0.2, sr = h * 0.21;
    const spec = c.createRadialGradient(sx, sy, 0, sx, sy, sr);
    spec.addColorStop(0, "rgba(255,255,255,.95)");
    spec.addColorStop(0.4, "rgba(255,255,255,.35)");
    spec.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = spec;
    c.beginPath();
    c.arc(sx, sy, sr, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "rgba(255,255,255,.9)";
    c.beginPath();
    c.arc(sx, sy, Math.max(1, sr * 0.3), 0, Math.PI * 2);
    c.fill();
    sprite._pad = pad;
    return sprite;
  }
  function brickSprite(color, w, h, crack, variant) {
    const key = `${color}|${w}x${h}|${crack}|${variant}`;
    let sprite = brickSpriteCache.get(key);
    if (!sprite) {
      if (brickSpriteCache.size > 260) brickSpriteCache.clear(); // resize churn
      sprite = makeBrickSprite(color, w, h, crack, variant);
      brickSpriteCache.set(key, sprite);
    }
    return sprite;
  }

  // ---------- Brick Jungle backdrop (v44) ----------
  // Deep jungle-green gradient, god rays, canopy + vine silhouettes and
  // bottom foliage, pre-rendered once per canvas size (and Reverse tint)
  // into a cached sprite; only the fireflies animate per frame. Everything
  // is kept dim and pushed to the edges so bricks/ball/paddle/HUD stay
  // perfectly readable.
  let jungleBgCache = null;
  function leafShape(c, x, y, len, ang, color) {
    c.save();
    c.translate(x, y);
    c.rotate(ang);
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(len * 0.32, -len * 0.24, len, 0);
    c.quadraticCurveTo(len * 0.32, len * 0.24, 0, 0);
    c.fill();
    c.restore();
  }
  function makeJungleBackdrop(rev, world) {
    const sprite = document.createElement("canvas");
    sprite.width = W; sprite.height = H;
    const c = sprite.getContext("2d");
    const bg = c.createLinearGradient(0, 0, 0, H);
    if (rev) { bg.addColorStop(0, "#2b0a3e"); bg.addColorStop(0.6, "#3d1052"); bg.addColorStop(1, "#062a3a"); }
    else { bg.addColorStop(0, world.tint[0]); bg.addColorStop(0.55, world.tint[1]); bg.addColorStop(1, world.tint[2]); }
    c.fillStyle = bg;
    c.fillRect(0, 0, W, H);
    // Soft light pool from the canopy opening, upper center.
    const pool = c.createRadialGradient(W * 0.5, -H * 0.08, 10, W * 0.5, -H * 0.08, H * 0.85);
    pool.addColorStop(0, rev ? "rgba(240,171,252,.16)" : `rgba(${world.tint[3]},.17)`);
    pool.addColorStop(1, "rgba(255,244,180,0)");
    c.fillStyle = pool;
    c.fillRect(0, 0, W, H);
    // God rays slanting down through the canopy.
    c.save();
    [[0.16, 0.10, 0.055], [0.38, 0.15, 0.075], [0.60, 0.12, 0.06], [0.82, 0.09, 0.045]].forEach(([fx, fw, alpha]) => {
      const ray = c.createLinearGradient(0, 0, 0, H * 0.78);
      ray.addColorStop(0, rev ? `rgba(240,171,252,${alpha})` : `rgba(255,240,175,${alpha})`);
      ray.addColorStop(1, "rgba(255,240,175,0)");
      c.fillStyle = ray;
      c.beginPath();
      c.moveTo(W * fx, -H * 0.02);
      c.lineTo(W * (fx + fw), -H * 0.02);
      c.lineTo(W * (fx + fw + 0.17), H * 0.78);
      c.lineTo(W * (fx + 0.17), H * 0.78);
      c.closePath();
      c.fill();
    });
    c.restore();
    const dark = rev ? "rgba(26,6,44,.66)" : "rgba(3,30,18,.68)";
    const mid = rev ? "rgba(52,14,80,.5)" : "rgba(8,56,34,.52)";
    const leafDark = rev ? "rgba(40,10,66,.62)" : "rgba(5,42,25,.66)";
    const leafMid = rev ? "rgba(80,24,110,.42)" : "rgba(14,84,48,.46)";
    const rand = seededRand(20261225);
    // Canopy silhouettes crowding the top corners (two depth layers).
    [[mid, 0.05], [dark, 0]].forEach(([color, lift]) => {
      c.fillStyle = color;
      for (let i = 0; i < 26; i++) {
        const side = i % 2 === 0 ? 0 : 1;
        const cx = (side ? W : 0) + (side ? -1 : 1) * rand() * W * 0.34;
        const cy = -H * (0.02 + lift) + rand() * H * 0.1;
        const r = W * (0.05 + rand() * 0.09);
        c.beginPath();
        c.ellipse(cx, cy, r * 1.5, r * 0.72, (rand() - 0.5) * 0.7, 0, Math.PI * 2);
        c.fill();
      }
      // A few canopy blobs along the very top edge, center kept open.
      for (let i = 0; i < 8; i++) {
        const cx = W * (0.08 + rand() * 0.84);
        if (cx > W * 0.34 && cx < W * 0.66) continue;
        const r = W * (0.04 + rand() * 0.06);
        c.beginPath();
        c.ellipse(cx, -H * 0.015 + rand() * H * 0.03, r * 1.6, r * 0.66, 0, 0, Math.PI * 2);
        c.fill();
      }
    });
    // Big leaves framing the top corners and upper sides.
    for (let i = 0; i < 34; i++) {
      const side = i % 2 === 0 ? 0 : 1;
      const x = side ? W + W * 0.02 : -W * 0.02;
      const y = H * rand() * 0.34;
      const len = W * (0.09 + rand() * 0.13);
      const ang = (side ? Math.PI : 0) + (rand() - 0.5) * 1.15 + (side ? -0.35 : 0.35);
      leafShape(c, x, y, len, ang, i % 3 === 0 ? leafMid : leafDark);
    }
    // Hanging vines down both sides with little leaves.
    [0.018, 0.05, 0.95, 0.982].forEach((fx, vi) => {
      const x0 = W * fx;
      const len = H * (0.34 + rand() * 0.3);
      const sway = W * (0.012 + rand() * 0.02) * (fx < 0.5 ? 1 : -1);
      c.strokeStyle = rev ? "rgba(90,30,130,.55)" : "rgba(16,92,52,.6)";
      c.lineWidth = Math.max(2, W * 0.006);
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(x0, -H * 0.01);
      c.bezierCurveTo(x0 + sway, len * 0.35, x0 - sway, len * 0.7, x0 + sway * 0.6, len);
      c.stroke();
      for (let ly = H * 0.05; ly < len; ly += H * 0.055) {
        const t = ly / len;
        const lx = x0 + Math.sin(t * 5.2 + vi) * sway * 0.8;
        leafShape(c, lx, ly, W * (0.035 + rand() * 0.03),
          (fx < 0.5 ? 0.5 : Math.PI - 0.5) + (rand() - 0.5) * 0.8, leafMid);
      }
    });
    // Bottom foliage silhouette, dim, below the paddle line.
    c.fillStyle = dark;
    for (let i = 0; i < 22; i++) {
      const cx = rand() * W;
      const r = W * (0.05 + rand() * 0.09);
      c.beginPath();
      c.ellipse(cx, H + r * 0.32, r * 1.55, r * 0.8, 0, 0, Math.PI * 2);
      c.fill();
    }
    for (let i = 0; i < 16; i++) {
      const x = rand() * W;
      leafShape(c, x, H + H * 0.01, W * (0.07 + rand() * 0.08),
        -Math.PI / 2 + (rand() - 0.5) * 1.1, leafDark);
    }
    return sprite;
  }
  function drawJungleBackdrop(rev) {
    const world = ["normal", "ranked", "challenge"].includes(gameMode)
      ? worldForLevel(level) : WORLDS[0];
    const key = `${W}x${H}|${rev ? 1 : 0}|${world.name}`;
    if (!jungleBgCache || jungleBgCache.key !== key) {
      jungleBgCache = { key, sprite: makeJungleBackdrop(rev, world) };
    }
    ctx.drawImage(jungleBgCache.sprite, 0, 0);
    // Drifting fireflies (the old starfield, now warm and alive).
    const t = reducedMotion ? 0 : performance.now() / 1000;
    for (let i = 0; i < 52; i++) {
      const star = stars[i];
      const fx = (star.x + Math.sin(t * 0.24 + star.tw * 3.1) * 0.016 + 1) % 1;
      const fy = (star.y + Math.cos(t * 0.19 + star.tw * 2.3) * 0.02 + 1) % 1;
      const glow = 0.22 + 0.6 * Math.abs(Math.sin(t * 1.35 + star.tw * 2.7));
      const r = (1.1 + star.s) * (W / 720);
      ctx.globalAlpha = glow * 0.2;
      ctx.fillStyle = rev ? "#f0abfc" : "#ffe98a";
      ctx.beginPath();
      ctx.arc(fx * W, fy * H, r * 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = glow;
      ctx.fillStyle = rev ? "#ffd6fb" : "#fff6c9";
      ctx.beginPath();
      ctx.arc(fx * W, fy * H, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function render() {
    const rev = reverseActive();
    drawJungleBackdrop(rev);

    ctx.save();
    if (shake > 0) ctx.translate((Math.random() - 0.5) * shake * 10, (Math.random() - 0.5) * shake * 8);
    if (reverseFxTimer > 0 && !reducedMotion) {
      // Brief horizontal squeeze — the playfield "flips" without mirroring
      // positions, so gameplay stays readable throughout the transition.
      const fxProgress = 1 - reverseFxTimer / 0.5;
      const squeeze = 1 - Math.sin(fxProgress * Math.PI) * 0.09;
      ctx.translate(W / 2, 0);
      ctx.scale(squeeze, 1);
      ctx.translate(-W / 2, 0);
    }

    // Walls
    ctx.fillStyle = rev ? "rgba(232,121,249,.20)" : "rgba(110,255,175,.17)";
    ctx.fillRect(0, 0.05 * H, W * 0.012, H);
    ctx.fillRect(W * 0.988, 0.05 * H, W * 0.012, H);
    ctx.fillRect(0, 0.05 * H, W, 3);

    // Bricks: pre-rendered gem sprites (see makeBrickSprite above).
    bricks.forEach((brick) => {
      if (!brick.alive) return;
      const x = brick.x * W;
      const y = brick.y * H;
      const w = brick.w * W;
      const h = brick.h * H;
      let color = brick.color;
      if (brick.kind === "silver") color = brick.hp === 2 ? "#d3dce8" : "#93a3b8";
      if (brick.kind === "gold") color = "#f0b429";
      if (rev) color = reverseColor(color);
      // Silver is the multi-hit brick: once damaged it shows heavy cracks.
      const crack = brick.kind === "silver" && brick.hp < 2 ? 2 : 0;
      const variant = Math.abs(Math.round(brick.x * 97 + brick.y * 389)) % 4;
      const sprite = brickSprite(color, Math.max(8, Math.round(w)), Math.max(6, Math.round(h)), crack, variant);
      ctx.drawImage(sprite, x - sprite._pad, y - sprite._pad);
      if (brick.flash > 0) {
        ctx.save();
        ctx.globalAlpha = clamp(brick.flash / 0.15, 0, 1) * 0.85;
        ctx.fillStyle = "#ffffff";
        roundedRect(x, y, w, h, h * 0.24);
        ctx.fill();
        ctx.restore();
      }
      if (brick.kind !== "normal") {
        const icons = { gold: "★", explosive: "💣", portal: "🌀", magnet: "🧲", curse: "☠️" };
        ctx.save();
        ctx.shadowColor = "rgba(0,0,0,.5)";
        ctx.shadowBlur = 3;
        ctx.shadowOffsetY = 1;
        ctx.fillStyle = brick.kind === "gold" ? "#8a5a00"
          : brick.kind === "silver" ? "#2b3852" : "rgba(20,24,40,.8)";
        ctx.font = `1000 ${h * 0.62}px 'Luckiest Guy',system-ui`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(icons[brick.kind] || String(brick.hp), x + w / 2, y + h / 2 + 1);
        ctx.restore();
        ctx.textBaseline = "alphabetic";
      }
    });

    // Boss
    if (boss && boss.hp > 0) {
      const bx = boss.x * W;
      const by = boss.y * H;
      const bw2 = boss.w * W;
      const bh2 = boss.h * H;
      ctx.save();
      ctx.shadowColor = "#ff5964";
      ctx.shadowBlur = 26;
      const bgrad2 = ctx.createLinearGradient(bx - bw2 / 2, by - bh2 / 2, bx + bw2 / 2, by + bh2 / 2);
      bgrad2.addColorStop(0, boss.flash > 0 ? "#ffffff" : "#590d22");
      bgrad2.addColorStop(0.5, boss.flash > 0 ? "#ffe3e6" : "#a4133c");
      bgrad2.addColorStop(1, "#590d22");
      ctx.fillStyle = bgrad2;
      roundedRect(bx - bw2 / 2, by - bh2 / 2, bw2, bh2, bh2 * 0.32);
      ctx.fill();
      ctx.restore();
      drawBossFace(bx, by, bh2, boss.flash > 0);
      // Health bar
      const hpFrac = clamp(boss.hp / boss.maxHp, 0, 1);
      ctx.fillStyle = "rgba(10,14,38,.8)";
      roundedRect(bx - bw2 / 2, by - bh2 / 2 - 20, bw2, 12, 6);
      ctx.fill();
      ctx.fillStyle = hpFrac > 0.35 ? "#06d6a0" : "#ff5964";
      if (hpFrac > 0) {
        roundedRect(bx - bw2 / 2 + 2, by - bh2 / 2 - 18, (bw2 - 4) * hpFrac, 8, 4);
        ctx.fill();
      }
      ctx.font = `900 ${Math.round(13 * W / canvasCssW)}px 'Luckiest Guy',system-ui`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(8,10,32,.9)";
      ctx.strokeText(`BOSS ${boss.hp}/${boss.maxHp}`, bx, by - bh2 / 2 - 26);
      ctx.fillStyle = "#fff";
      ctx.fillText(`BOSS ${boss.hp}/${boss.maxHp}`, bx, by - bh2 / 2 - 26);
    }
    // Enemy shots
    enemyShots.forEach((shot) => {
      ctx.save();
      ctx.shadowColor = "#ff006e";
      ctx.shadowBlur = 16;
      ctx.fillStyle = "#ff8fab";
      ctx.beginPath();
      ctx.arc(shot.x * W, shot.y * H, W * 0.011, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Falling letters
    letters.forEach((item) => {
      const power = item.word ? { name: "EXTRA letter", color: "#ffd23f" } : POWERS[item.letter];
      const x = item.x * W;
      const y = item.y * H;
      const size = W * 0.052;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.sin(item.spin) * 0.18);
      ctx.shadowColor = power.color;
      ctx.shadowBlur = 18;
      const grad = ctx.createLinearGradient(-size / 2, -size / 2, size / 2, size / 2);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.35, power.color);
      grad.addColorStop(1, power.color);
      if (item.letter === "R" && !item.word) {
        grad.addColorStop(0.55, "#a21caf");
        grad.addColorStop(1, "#0891b2");
      }
      if (item.letter === "F" && !item.word) {
        grad.addColorStop(0.45, "#ff8a00");
        grad.addColorStop(1, "#e63946");
      }
      ctx.fillStyle = grad;
      roundedRect(-size / 2, -size / 2, size, size, size * 0.3);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "rgba(255,255,255,.9)";
      ctx.lineWidth = 2;
      ctx.stroke();
      if (item.letter === "R" && !item.word) {
        // Circular-arrow motif spinning around the capsule.
        ctx.save();
        ctx.rotate(item.spin * 1.6);
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = Math.max(2, size * 0.07);
        ctx.beginPath();
        ctx.arc(0, 0, size * 0.68, -0.4, Math.PI * 1.45);
        ctx.stroke();
        const ah = Math.PI * 1.45;
        const ax = Math.cos(ah) * size * 0.68, ay = Math.sin(ah) * size * 0.68;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.moveTo(ax + size * 0.16, ay);
        ctx.lineTo(ax - size * 0.05, ay - size * 0.13);
        ctx.lineTo(ax - size * 0.05, ay + size * 0.13);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      if (item.letter === "F" && !item.word) {
        // "»" speed chevrons trailing the capsule.
        ctx.save();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = Math.max(2, size * 0.09);
        ctx.lineCap = "round";
        [-0.62, -0.88].forEach((off, i) => {
          ctx.globalAlpha = i === 0 ? 0.95 : 0.55;
          ctx.beginPath();
          ctx.moveTo(size * off, -size * 0.22);
          ctx.lineTo(size * (off + 0.2), 0);
          ctx.lineTo(size * off, size * 0.22);
          ctx.stroke();
        });
        ctx.restore();
      }
      if (item.word) {
        ctx.strokeStyle = "#ffd23f";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, size * 0.72, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = (item.letter === "R" || item.letter === "F") && !item.word ? "#ffffff" : "#10142e";
      if ((item.letter === "R" || item.letter === "F") && !item.word) {
        ctx.shadowColor = "rgba(60,0,80,.9)";
        ctx.shadowBlur = 4;
      }
      ctx.font = `1000 ${size * 0.66}px 'Luckiest Guy',system-ui`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(item.letter, 0, size * 0.04);
      ctx.restore();
    });
    ctx.textBaseline = "alphabetic";

    // Lasers
    lasers.forEach((laser) => {
      const x = laser.x * W;
      const y = laser.y * H;
      ctx.save();
      ctx.shadowColor = "#ff5964";
      ctx.shadowBlur = 14;
      ctx.fillStyle = "#ffe3e6";
      roundedRect(x - 2.5, y, 5, H * 0.035, 3);
      ctx.fill();
      ctx.fillStyle = "#ff5964";
      roundedRect(x - 1.4, y, 2.8, H * 0.035, 2);
      ctx.fill();
      ctx.restore();
    });

    // Particles
    particles.forEach((pt) => {
      ctx.globalAlpha = clamp(1 - pt.age / pt.life, 0, 1);
      ctx.fillStyle = pt.color;
      if (pt.shard) {
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot || 0);
        const w = pt.w || 10, h = pt.h || 6;
        ctx.fillStyle = pt.color;
        ctx.strokeStyle = "rgba(255,255,255,.85)";
        ctx.lineWidth = 1.6;
        ctx.shadowColor = pt.color;
        ctx.shadowBlur = 9;
        ctx.beginPath();
        ctx.moveTo(-w / 2, -h / 2 + (pt.seed % 3));
        ctx.lineTo(w / 2 - (pt.seed % 4), -h / 2);
        ctx.lineTo(w / 2, h / 2 - (pt.seed % 2.5));
        ctx.lineTo(-w / 2 + (pt.seed % 3.5), h / 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.globalAlpha *= 0.32;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(-w / 2 + 1.5, -h / 2 + 1.5, w * 0.34, Math.max(1.4, h * 0.16));
        ctx.restore();
      } else       if (pt.leaf) {
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot || 0);
        ctx.fillStyle = ["#4ade80", "#a3e635", "#22c55e"][Math.abs(Math.round(pt.vr * 10)) % 3];
        ctx.beginPath();
        ctx.ellipse(0, 0, pt.size * 1.5, pt.size * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(6,40,20,.55)";
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(-pt.size * 1.5, 0); ctx.lineTo(pt.size * 1.5, 0); ctx.stroke();
        ctx.restore();
      } else if (pt.heart) {
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot || 0);
        ctx.font = `${Math.round(pt.size)}px 'Luckiest Guy',system-ui`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("❤️", 0, 0);
        ctx.restore();
      } else if (pt.spark) {
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(Math.atan2(pt.vy, pt.vx));
        ctx.fillRect(-pt.size * 1.8, -1, pt.size * 3.6, 2);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size / 2, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    // Shockwave rings
    shockwaves.forEach((s) => {
      if (s.age < 0) return; // staggered ring, not started yet
      const t = clamp(s.age / s.life, 0, 1);
      const maxR = s.maxR || 0.14;
      ctx.globalAlpha = (1 - t) * 0.85;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = (s.maxR ? 9 : 5) * (1 - t) + 1;
      ctx.beginPath();
      ctx.arc(s.x * W, s.y * H, (0.02 + t * maxR) * W, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = (1 - t) * 0.35;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(s.x * W, s.y * H, (0.015 + t * maxR * 0.5) * W, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    ctx.globalAlpha = 1;

    drawConfetti();

    // Paddle
    const pw = paddleWidth() * W;
    const px = paddle.x * W;
    const py = paddleY() * H;
    const ph = W * 0.036; // width-proportioned (was height fraction: taller in standalone)
    // Reverse paddle (Tomer's request): vivid magenta/violet with a cyan
    // edge glow for the whole Reverse, whatever skin is equipped. In the
    // last 2s it flashes between reverse and normal colors as a warning.
    const paddleWarningFlash = rev && timers.R <= 2
      && Math.floor(performance.now() / 180) % 2 === 0;
    const paddleReversed = rev && !paddleWarningFlash;
    // Fast afterimages (orange ghosts behind the paddle).
    paddleGhosts.forEach((g) => {
      ctx.save();
      ctx.globalAlpha = (1 - g.age / g.life) * 0.4;
      ctx.fillStyle = "#ff8a00";
      roundedRect(g.x * W - g.w * W / 2, py, g.w * W, ph, ph / 2);
      ctx.fill();
      ctx.restore();
    });
    ctx.save();
    ctx.shadowColor = paddleReversed ? "#e879f9" : fastActive() ? "#ff8a00" : timers.G > 0 ? "#06d6a0" : skinIndex === 0 ? "rgba(217,160,91,.95)" : "#00bbf9";
    ctx.shadowBlur = paddleReversed ? 28 : 20;
    const pgrad = ctx.createLinearGradient(px - pw / 2, py, px + pw / 2, py);
    const skin = SKINS[skinIndex];
    if (paddleReversed) {
      pgrad.addColorStop(0, "#7e22ce");
      pgrad.addColorStop(0.5, "#f0abfc");
      pgrad.addColorStop(1, "#d946ef");
    } else {
      pgrad.addColorStop(0, skin.colors[0]);
      pgrad.addColorStop(0.5, skin.colors[1]);
      pgrad.addColorStop(1, skin.colors[2]);
    }
    ctx.fillStyle = pgrad;
    roundedRect(px - pw / 2, py, pw, ph, ph / 2);
    ctx.fill();
    if (fastActive() && !paddleReversed) {
      ctx.shadowColor = "#ffaa00";
      ctx.shadowBlur = 14;
      ctx.strokeStyle = "#ffaa00";
      ctx.lineWidth = Math.max(2, ph * 0.16);
      roundedRect(px - pw / 2, py, pw, ph, ph / 2);
      ctx.stroke();
    }
    if (paddleReversed) {
      ctx.shadowColor = "#22d3ee";
      ctx.shadowBlur = 14;
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = Math.max(2, ph * 0.16);
      roundedRect(px - pw / 2, py, pw, ph, ph / 2);
      ctx.stroke();
    }
    if (!paddleReversed && skinIndex === 0) {
      // Jungle Log paddle: wood grain, bamboo segment rings, mossy top.
      ctx.save();
      ctx.shadowBlur = 0;
      roundedRect(px - pw / 2, py, pw, ph, ph / 2);
      ctx.clip();
      const shade = ctx.createLinearGradient(0, py, 0, py + ph);
      shade.addColorStop(0, "rgba(255,240,200,.5)");
      shade.addColorStop(0.38, "rgba(255,240,200,0)");
      shade.addColorStop(1, "rgba(46,24,6,.55)");
      ctx.fillStyle = shade;
      ctx.fillRect(px - pw / 2, py, pw, ph);
      ctx.strokeStyle = "rgba(84,48,16,.55)";
      ctx.lineWidth = Math.max(1, ph * 0.07);
      [0.34, 0.58, 0.8].forEach((fy) => {
        ctx.beginPath();
        ctx.moveTo(px - pw / 2, py + ph * fy);
        ctx.bezierCurveTo(px - pw * 0.18, py + ph * (fy - 0.09),
          px + pw * 0.18, py + ph * (fy + 0.09), px + pw / 2, py + ph * fy);
        ctx.stroke();
      });
      ctx.strokeStyle = "rgba(70,40,14,.7)";
      ctx.lineWidth = Math.max(1.6, ph * 0.11);
      [0.16, 0.38, 0.62, 0.84].forEach((fx) => {
        ctx.beginPath();
        ctx.moveTo(px - pw / 2 + pw * fx, py + ph * 0.06);
        ctx.lineTo(px - pw / 2 + pw * fx, py + ph * 0.94);
        ctx.stroke();
      });
      ctx.fillStyle = "rgba(74,222,128,.5)";
      ctx.fillRect(px - pw / 2, py, pw, ph * 0.16);
      ctx.restore();
    }
    ctx.restore();
    if (timers.S > 0) {
      ctx.fillStyle = "#ff5964";
      [-0.42, 0.42].forEach((off) => {
        ctx.fillRect(px + off * pw - 4, py - H * 0.018, 8, H * 0.02);
      });
    }
    if (timers.G > 0) {
      ctx.fillStyle = "rgba(6,214,160,.85)";
      roundedRect(px - pw / 2, py - 4, pw, 5, 3);
      ctx.fill();
    }
    if (rev) {
      // ⟲ marker + opposite-pointing chevrons so the flip is unmissable.
      const bob = reducedMotion ? 0 : Math.sin(performance.now() / 160) * 2;
      ctx.save();
      ctx.shadowColor = "#e879f9";
      ctx.shadowBlur = 12;
      ctx.fillStyle = "#f5d0fe";
      ctx.font = `1000 ${Math.max(17, W * 0.045)}px 'Luckiest Guy',system-ui`;
      ctx.textAlign = "center";
      ctx.fillText("⟲", px, py - 10 + bob);
      ctx.font = `1000 ${Math.max(14, W * 0.036)}px 'Luckiest Guy',system-ui`;
      ctx.fillText("◀", px - pw / 2 - W * 0.028, py + ph * 0.85);
      ctx.fillText("▶", px + pw / 2 + W * 0.028, py + ph * 0.85);
      ctx.restore();
    }

    // Rewind ghosts (first second after an R flip)
    reverseGhosts.forEach((g) => {
      ctx.save();
      ctx.globalAlpha = (1 - g.age / g.life) * 0.55;
      ctx.strokeStyle = "#e879f9";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(g.x * W, g.y * H, g.r * W * (1 + g.age * 0.7), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });

    // Balls with trails
    balls.forEach((ball) => {
      ball.trail.forEach((pos, i) => {
        ctx.globalAlpha = (i / ball.trail.length) * (fastActive() ? 0.5 : 0.35);
        ctx.fillStyle = feverTimer > 0 || trailIndex === 1 ? `hsl(${(performance.now() / 4 + i * 24) % 360} 95% 65%)`
          : rev ? "#f0abfc"
          : fastActive() ? "#ffb703"
          : trailIndex === 2 ? (i % 2 ? "#fb8500" : "#ffe8c2")
          : trailIndex === 3 ? "#ff8fab"
          : trailIndex === 4 ? "#ffd23f"
          : timers.P > 0 ? "#c77dff" : "#c6f07a";
        ctx.beginPath();
        ctx.arc(pos.x * W, pos.y * H, ball.r * W * (i / ball.trail.length), 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      const x = ball.x * W;
      const y = ball.y * H;
      const r = ballRadius(ball) * W;
      ctx.save();
      ctx.shadowColor = rev ? "#e879f9" : timers.B > 0 ? "#ff006e" : timers.P > 0 ? "#c77dff" : "#ffd23f";
      ctx.shadowBlur = timers.P > 0 ? 26 : 14;
      const bgrad = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
      bgrad.addColorStop(0, "#ffffff");
      bgrad.addColorStop(0.6, rev ? "#f5d0fe" : timers.B > 0 ? "#ff8fab" : timers.P > 0 ? "#e0aaff" : "#ffe27a");
      bgrad.addColorStop(1, rev ? "#a21caf" : timers.B > 0 ? "#c9184a" : timers.P > 0 ? "#7b2cbf" : "#e08a00");
      ctx.fillStyle = bgrad;
      ctx.beginPath();
      const squash = ball.squash || 0;
      ctx.ellipse(x, y, r * (1 + squash * 0.35), r * (1 - squash * 0.3), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      drawGlueCountdown(x, y, r, ball);
    });

    drawTransitionAndFloaters();
    ctx.restore();
    drawReverseOverlay();
    drawFastOverlay();
    drawShieldOverlay();
    renderHUD(); // HUD always stays normal/readable, even in Reverse
  }

  function drawReverseOverlay() {
    const rev = reverseActive();
    // Flip flash during the 0.5s transition.
    if (reverseFxTimer > 0 && !reducedMotion) {
      const p = 1 - reverseFxTimer / 0.5;
      const alpha = Math.sin(p * Math.PI) * 0.22;
      const flash = ctx.createRadialGradient(W / 2, H * 0.55, 10, W / 2, H * 0.55, Math.max(W, H) * 0.75);
      flash.addColorStop(0, `rgba(232,121,249,${alpha})`);
      flash.addColorStop(1, `rgba(34,211,238,${alpha * 0.6})`);
      ctx.fillStyle = flash;
      ctx.fillRect(0, 0, W, H);
    }
    // Pulsing opposite-color edge vignette while reversed; faster + brighter
    // in the last 2 seconds as the flip-back warning.
    if (rev) {
      const warning = timers.R <= 2;
      const pulse = 0.45 + 0.35 * Math.sin(performance.now() / (warning ? 90 : 260));
      ctx.save();
      ctx.strokeStyle = warning
        ? `rgba(255,210,63,${0.55 + pulse * 0.4})`
        : `rgba(232,121,249,${0.35 + pulse * 0.35})`;
      ctx.lineWidth = warning ? 7 : 5;
      ctx.shadowColor = warning ? "#ffd23f" : "#e879f9";
      ctx.shadowBlur = 22;
      ctx.strokeRect(3, 3, W - 6, H - 6);
      ctx.restore();
    }
    // Banner: sweeps in mirrored, then settles readable (fades under
    // reduced-motion instead of flipping).
    if (reverseBannerTimer > 0 && reverseBannerText) {
      const total = 1.15;
      const age = total - Math.min(total, reverseBannerTimer);
      const inP = clamp(age / 0.38, 0, 1);
      const outP = clamp(reverseBannerTimer / 0.3, 0, 1);
      ctx.save();
      ctx.globalAlpha = Math.min(inP * 1.6, 1) * outP;
      ctx.translate(W / 2, H * 0.40);
      if (!reducedMotion) {
        const flip = Math.cos((1 - inP) * Math.PI); // -1 (mirrored) -> 1
        ctx.scale(Math.max(0.08, Math.abs(flip)) * Math.sign(flip || 1), 1);
      }
      const fontSize = Math.round(W * 0.082);
      ctx.font = `1000 ${fontSize}px 'Luckiest Guy',system-ui`;
      ctx.textAlign = "center";
      ctx.lineWidth = 8;
      ctx.strokeStyle = "rgba(40,4,54,.88)";
      ctx.shadowColor = "#e879f9";
      ctx.shadowBlur = 24;
      ctx.strokeText(reverseBannerText, 0, 0);
      const bgrad = ctx.createLinearGradient(-W * 0.3, 0, W * 0.3, 0);
      bgrad.addColorStop(0, "#22d3ee");
      bgrad.addColorStop(0.5, "#ffffff");
      bgrad.addColorStop(1, "#e879f9");
      ctx.fillStyle = bgrad;
      ctx.fillText(reverseBannerText, 0, 0);
      ctx.shadowBlur = 0;
      ctx.font = `800 ${Math.round(W * 0.038)}px 'Luckiest Guy',system-ui`;
      ctx.lineWidth = 5;
      ctx.strokeText(reverseBannerSub, 0, fontSize * 0.72);
      ctx.fillStyle = "#f5d0fe";
      ctx.fillText(reverseBannerSub, 0, fontSize * 0.72);
      ctx.restore();
    }
  }

  // v66: shield save — glowing barrier across the bottom + big banner
  // for 1.5s, so using a shield can never be missed. Banner sits at
  // 40% height (never over the paddle); reduced-motion gets the banner
  // without the barrier flash.
  function drawShieldOverlay() {
    if (shieldFxTimer <= 0) return;
    const total = 1.5;
    const age = total - Math.min(total, shieldFxTimer);
    const inP = clamp(age / 0.18, 0, 1);
    const outP = clamp(shieldFxTimer / 0.35, 0, 1);
    const alpha = Math.min(inP * 1.8, 1) * outP;
    ctx.save();
    if (!reducedMotion) {
      const by = (paddleY() + 0.045) * H;
      const grad = ctx.createLinearGradient(0, by - H * 0.05, 0, by + H * 0.02);
      grad.addColorStop(0, "rgba(76,201,240,0)");
      grad.addColorStop(0.75, `rgba(76,201,240,${0.35 * alpha})`);
      grad.addColorStop(1, `rgba(160,240,255,${0.75 * alpha})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, by - H * 0.05, W, H * 0.07);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = "#a0f0ff";
      ctx.lineWidth = Math.max(3, H * 0.006);
      ctx.shadowColor = "#4cc9f0";
      ctx.shadowBlur = 26;
      ctx.beginPath();
      ctx.moveTo(0, by);
      ctx.lineTo(W, by);
      ctx.stroke();
      ctx.shadowBlur = 0;
      // hex-ish sparkles along the barrier
      ctx.fillStyle = "#dff8ff";
      for (let i = 0; i < 14; i++) {
        const x = ((i * 0.618) % 1) * W;
        const y = by - ((i * 37) % 23) - 4;
        ctx.beginPath();
        ctx.arc(x, y, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    ctx.globalAlpha = alpha;
    ctx.translate(W / 2, H * 0.40);
    const pop = reducedMotion ? 1 : 0.7 + 0.3 * inP;
    ctx.scale(pop, pop);
    const fontSize = Math.round(W * 0.078);
    ctx.font = `1000 ${fontSize}px 'Luckiest Guy',system-ui`;
    ctx.textAlign = "center";
    ctx.lineWidth = 8;
    ctx.strokeStyle = "rgba(2,32,48,.9)";
    ctx.shadowColor = "#4cc9f0";
    ctx.shadowBlur = 26;
    ctx.strokeText(shieldFxSuper ? "🪽 Super Shield saved you!" : "🛡️ Shield saved you!", 0, 0);
    const bgrad = ctx.createLinearGradient(-W * 0.3, 0, W * 0.3, 0);
    bgrad.addColorStop(0, "#4cc9f0");
    bgrad.addColorStop(0.5, "#ffffff");
    bgrad.addColorStop(1, "#06d6a0");
    ctx.fillStyle = bgrad;
    ctx.fillText(shieldFxSuper ? "🪽 Super Shield saved you!" : "🛡️ Shield saved you!", 0, 0);
    ctx.shadowBlur = 0;
    ctx.font = `800 ${Math.round(W * 0.038)}px 'Luckiest Guy',system-ui`;
    ctx.lineWidth = 5;
    const sub = shieldFxSuper
      ? `${gifts.superShield} super shield save${gifts.superShield === 1 ? "" : "s"} left`
      : gifts.shield > 0 ? `${gifts.shield} shield${gifts.shield === 1 ? "" : "s"} left` : "no shields left";
    ctx.strokeText(sub, 0, fontSize * 0.75);
    ctx.fillStyle = "#dff8ff";
    ctx.fillText(sub, 0, fontSize * 0.75);
    ctx.restore();
  }

  function drawFastOverlay() {
    if (fastActive() && !reducedMotion && state === "playing") {
      // Speed lines streaming down both edges (never over gameplay).
      const t = performance.now();
      ctx.save();
      ctx.lineCap = "round";
      for (let i = 0; i < 22; i++) {
        const left = i % 2 === 0;
        const seed = i * 137.5;
        const y = ((seed + t * (0.9 + (i % 5) * 0.22)) % (H + 160)) - 80;
        const x = left ? 8 + (i % 4) * 7 : W - 8 - (i % 4) * 7;
        const len = 42 + (i % 4) * 22;
        ctx.strokeStyle = i % 3 === 0 ? "rgba(255,214,10,.5)" : "rgba(255,138,0,.42)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + len);
        ctx.stroke();
      }
      ctx.restore();
    }
    if (fastBannerTimer > 0 && fastBannerText) {
      const total = 1.15;
      const age = total - Math.min(total, fastBannerTimer);
      const inP = clamp(age / 0.3, 0, 1);
      const outP = clamp(fastBannerTimer / 0.3, 0, 1);
      ctx.save();
      ctx.globalAlpha = Math.min(inP * 1.6, 1) * outP;
      ctx.translate(W / 2 + (reducedMotion ? 0 : (1 - inP) * -W * 0.25), H * 0.40);
      const fontSize = Math.round(W * 0.082);
      ctx.font = `1000 ${fontSize}px 'Luckiest Guy',system-ui`;
      ctx.textAlign = "center";
      ctx.lineWidth = 8;
      ctx.strokeStyle = "rgba(54,24,0,.88)";
      ctx.shadowColor = "#ff8a00";
      ctx.shadowBlur = 24;
      ctx.strokeText(fastBannerText, 0, 0);
      const fgrad = ctx.createLinearGradient(-W * 0.3, 0, W * 0.3, 0);
      fgrad.addColorStop(0, "#ffd60a");
      fgrad.addColorStop(0.5, "#ffffff");
      fgrad.addColorStop(1, "#ff8a00");
      ctx.fillStyle = fgrad;
      ctx.fillText(fastBannerText, 0, 0);
      ctx.shadowBlur = 0;
      ctx.font = `800 ${Math.round(W * 0.038)}px 'Luckiest Guy',system-ui`;
      ctx.lineWidth = 5;
      ctx.strokeText(fastBannerSub, 0, fontSize * 0.72);
      ctx.fillStyle = "#ffe8c2";
      ctx.fillText(fastBannerSub, 0, fontSize * 0.72);
      ctx.restore();
    }
  }

  function renderHUD() {
    const ui = clamp(W / 720, 0.62, 1.5);
    ctx.save();
    ctx.scale(ui, ui);
    const w = W / ui;
    const s = w / 720; // HUD scale (720 logical px wide on phones)
    const cssPerLogical = (canvas.clientWidth || w) / w;
    const barY = 64 * s + safeTopCss / Math.max(cssPerLogical, 0.01); // ticker strip above (v54)
    const barH = 92 * s;
    const barX = 18 * s;
    const barW = w - 36 * s;

    // --- Glassy top bar (v33, per reference) ---
    const barGrad = ctx.createLinearGradient(0, barY, 0, barY + barH);
    barGrad.addColorStop(0, "rgba(20,74,46,.88)");
    barGrad.addColorStop(0.45, "rgba(10,46,30,.86)");
    barGrad.addColorStop(1, "rgba(5,30,19,.90)");
    ctx.save();
    ctx.shadowColor = "rgba(74,222,128,.4)";
    ctx.shadowBlur = 14 * s;
    ctx.fillStyle = barGrad;
    roundedRect(barX, barY, barW, barH, 20 * s);
    ctx.fill();
    ctx.restore();
    const edgeGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    edgeGrad.addColorStop(0, "rgba(110,255,175,.85)");
    edgeGrad.addColorStop(0.5, "rgba(255,214,64,.7)");
    edgeGrad.addColorStop(1, "rgba(110,255,175,.6)");
    ctx.strokeStyle = edgeGrad;
    ctx.lineWidth = 2 * s;
    roundedRect(barX, barY, barW, barH, 20 * s);
    ctx.stroke();
    // inner top highlight
    ctx.fillStyle = "rgba(200,255,220,.13)";
    roundedRect(barX + 4 * s, barY + 4 * s, barW - 8 * s, barH * 0.42, 16 * s);
    ctx.fill();

    // --- Score (left) ---
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    try { ctx.letterSpacing = `${3 * s}px`; } catch (e) { /* older canvas */ }
    ctx.fillStyle = "rgba(205,245,220,.92)";
    ctx.font = `800 ${21 * s}px 'Luckiest Guy',system-ui`;
    ctx.fillText("SCORE", barX + 22 * s, barY + 34 * s);
    try { ctx.letterSpacing = "0px"; } catch (e) { /* ignore */ }
    const scoreText = score.toLocaleString("en-US");
    let scoreFont = 46 * s;
    ctx.font = `1000 ${scoreFont}px 'Luckiest Guy',system-ui`;
    const scoreMaxW = w * 0.27;
    const scoreW = ctx.measureText(scoreText).width;
    if (scoreW > scoreMaxW) {
      scoreFont = Math.max(24 * s, scoreFont * scoreMaxW / scoreW);
      ctx.font = `1000 ${scoreFont}px 'Luckiest Guy',system-ui`;
    }
    ctx.save();
    ctx.shadowColor = "rgba(255,190,40,.75)";
    ctx.shadowBlur = 12 * s;
    const goldGrad = ctx.createLinearGradient(0, barY + 40 * s, 0, barY + 86 * s);
    goldGrad.addColorStop(0, "#fff3b0");
    goldGrad.addColorStop(0.55, "#ffd23f");
    goldGrad.addColorStop(1, "#f59e0b");
    ctx.fillStyle = goldGrad;
    ctx.fillText(scoreText, barX + 20 * s, barY + 82 * s);
    ctx.restore();

    // --- Combo tab (attached below score; always shown, dim at x1) ---
    const mult = comboMultiplier(comboStreak);
    const tabW = 198 * s, tabH = 46 * s;
    const tabX = barX + 6 * s, tabY = barY + barH - 8 * s;
    const pulseLeft = Math.max(0, comboPulseUntil - performance.now());
    const pulse = pulseLeft > 0 ? 1 + 0.16 * (pulseLeft / 380) : 1;
    ctx.save();
    ctx.translate(tabX + tabW / 2, tabY + tabH / 2);
    ctx.scale(pulse, pulse);
    ctx.translate(-(tabX + tabW / 2), -(tabY + tabH / 2));
    const tabGrad = ctx.createLinearGradient(0, tabY, 0, tabY + tabH);
    tabGrad.addColorStop(0, mult > 1 ? "rgba(16,64,40,.94)" : "rgba(12,44,29,.78)");
    tabGrad.addColorStop(1, mult > 1 ? "rgba(6,34,21,.94)" : "rgba(6,30,19,.78)");
    if (mult > 1) { ctx.shadowColor = "rgba(255,205,40,.65)"; ctx.shadowBlur = 14 * s; }
    ctx.fillStyle = tabGrad;
    roundedRect(tabX, tabY, tabW, tabH, 14 * s);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = mult > 1 ? "rgba(255,214,64,.9)" : "rgba(140,230,180,.45)";
    ctx.lineWidth = 2 * s;
    roundedRect(tabX, tabY, tabW, tabH, 14 * s);
    ctx.stroke();
    ctx.font = `1000 ${27 * s}px 'Luckiest Guy',system-ui`;
    ctx.textAlign = "left";
    ctx.fillStyle = mult > 1 ? "#ffffff" : "rgba(215,245,225,.55)";
    ctx.fillText("COMBO", tabX + 16 * s, tabY + 33 * s);
    ctx.fillStyle = mult > 1 ? "#ffd23f" : "rgba(255,210,63,.5)";
    ctx.fillText(`x${mult}`, tabX + 128 * s, tabY + 33 * s);
    // lightning bolt accent
    const bx0 = tabX + tabW - 24 * s, by0 = tabY + 6 * s;
    ctx.beginPath();
    ctx.moveTo(bx0 + 10 * s, by0);
    ctx.lineTo(bx0 - 4 * s, by0 + 20 * s);
    ctx.lineTo(bx0 + 4 * s, by0 + 20 * s);
    ctx.lineTo(bx0 - 2 * s, by0 + 36 * s);
    ctx.lineTo(bx0 + 14 * s, by0 + 15 * s);
    ctx.lineTo(bx0 + 6 * s, by0 + 15 * s);
    ctx.closePath();
    ctx.fillStyle = mult > 1 ? "#ffe45e" : "rgba(255,228,94,.35)";
    ctx.fill();
    ctx.restore();

    // --- Center level badge (trapezoid protruding below the bar) ---
    const badgeW = 228 * s, badgeBotW = 192 * s, badgeH = 138 * s;
    const badgeX = w / 2 - badgeW / 2, badgeY = barY - 4 * s;
    const inset = (badgeW - badgeBotW) / 2;
    ctx.save();
    ctx.shadowColor = "rgba(74,222,128,.5)";
    ctx.shadowBlur = 16 * s;
    const badgeGrad = ctx.createLinearGradient(0, badgeY, 0, badgeY + badgeH);
    badgeGrad.addColorStop(0, "rgba(18,80,48,.96)");
    badgeGrad.addColorStop(1, "rgba(6,40,24,.96)");
    ctx.fillStyle = badgeGrad;
    ctx.beginPath();
    ctx.moveTo(badgeX + 18 * s, badgeY);
    ctx.lineTo(badgeX + badgeW - 18 * s, badgeY);
    ctx.quadraticCurveTo(badgeX + badgeW, badgeY, badgeX + badgeW - inset * 0.55, badgeY + badgeH - 18 * s);
    ctx.quadraticCurveTo(badgeX + badgeW - inset, badgeY + badgeH, badgeX + badgeW - inset - 18 * s, badgeY + badgeH);
    ctx.lineTo(badgeX + inset + 18 * s, badgeY + badgeH);
    ctx.quadraticCurveTo(badgeX + inset, badgeY + badgeH, badgeX + inset * 0.45, badgeY + badgeH - 18 * s);
    ctx.quadraticCurveTo(badgeX, badgeY, badgeX + 18 * s, badgeY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = "rgba(110,255,175,.8)";
    ctx.lineWidth = 2 * s;
    ctx.stroke();
    // glowing purple bottom edge
    ctx.save();
    ctx.shadowColor = "rgba(163,230,53,.8)";
    ctx.shadowBlur = 12 * s;
    ctx.strokeStyle = "rgba(163,230,53,.9)";
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(badgeX + inset + 22 * s, badgeY + badgeH - 2 * s);
    ctx.lineTo(badgeX + badgeW - inset - 22 * s, badgeY + badgeH - 2 * s);
    ctx.stroke();
    ctx.restore();

    ctx.textAlign = "center";
    try { ctx.letterSpacing = `${2 * s}px`; } catch (e) { /* ignore */ }
    ctx.fillStyle = "#dceaff";
    const badgeTitle = isBlitz() ? `⏱ ${Math.max(0, Math.ceil(blitzTime))}`
      : gameMode === "ranked" ? `🏆 RANKED ${Math.min(level, LEVELS.length)}`
      : gameMode === "daily" ? "📅 DAILY"
      : gameMode === "name" ? `🔤 ${nameLevelName}`
      : gameMode === "challenge" ? `🎯 LEVEL ${Math.min(level, LEVELS.length)}`
      : `LEVEL ${Math.min(level, LEVELS.length)}`;
    ctx.font = `1000 ${(badgeTitle.length > 13 ? 21 : badgeTitle.length > 10 ? 26 : 34) * s}px 'Luckiest Guy',system-ui`;
    if (isBlitz() && blitzTime <= 10) ctx.fillStyle = Math.floor(performance.now() / 250) % 2 ? "#ff5964" : "#ffffff";
    ctx.fillText(badgeTitle, w / 2, badgeY + 44 * s);
    try { ctx.letterSpacing = "0px"; } catch (e) { /* ignore */ }

    // progress: cleared required bricks (+ boss HP share on boss levels)
    const aliveRequired = bricks.filter((b) => b.alive && !isFixture(b)).length;
    const cleared = Math.max(0, levelBrickTotal - aliveRequired);
    let progress = levelBrickTotal > 0 ? cleared / levelBrickTotal : 0;
    if (isBlitz()) progress = clamp(blitzTime / 60, 0, 1);
    else if (boss && levelBrickTotal > 0) {
      progress = (cleared + (boss.maxHp - Math.max(0, boss.hp))) / (levelBrickTotal + boss.maxHp);
    }
    progress = clamp(progress, 0, 1);
    const progW = 176 * s, progH = 15 * s;
    const progX = w / 2 - progW / 2, progY = badgeY + 58 * s;
    ctx.fillStyle = "rgba(6,10,34,.85)";
    roundedRect(progX, progY, progW, progH, progH / 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(170,240,200,.35)";
    ctx.lineWidth = 1.5 * s;
    roundedRect(progX, progY, progW, progH, progH / 2);
    ctx.stroke();
    if (progress > 0) {
      const progGrad = ctx.createLinearGradient(progX, 0, progX + progW, 0);
      progGrad.addColorStop(0, "#ffe45e");
      progGrad.addColorStop(1, "#f59e0b");
      ctx.save();
      ctx.shadowColor = "rgba(255,190,40,.8)";
      ctx.shadowBlur = 8 * s;
      ctx.fillStyle = progGrad;
      roundedRect(progX + 2 * s, progY + 2 * s, Math.max(progH - 4 * s, (progW - 4 * s) * progress), progH - 4 * s, (progH - 4 * s) / 2);
      ctx.fill();
      ctx.restore();
    }

    // stars: best of earned stars and live projection (same rule as completion)
    const secs = Math.max(0, (performance.now() - levelStartAt) / 1000);
    const liveStars = lives >= 2 && secs < 150 ? 3 : lives >= 1 ? 2 : 1; // v85 spare hearts
    const earnedStars = gameMode === "normal" ? (starsMap()[level] || 0) : 0;
    const shownStars = Math.max(earnedStars, state === "playing" || state === "paused" || state === "transition" ? liveStars : earnedStars);
    if (isBlitz()) {
      ctx.font = `1000 ${25 * s}px 'Luckiest Guy',system-ui`;
      ctx.fillStyle = "#ffd23f";
      ctx.fillText(`FIELD ${blitzFields + 1}`, w / 2, badgeY + 120 * s);
    }
    ctx.font = `${36 * s}px 'Luckiest Guy',system-ui`;
    for (let i = 0; i < (isBlitz() ? 0 : 3); i++) {
      const sx = w / 2 + (i - 1) * 46 * s;
      if (i < shownStars) {
        ctx.save();
        ctx.shadowColor = "rgba(255,190,40,.85)";
        ctx.shadowBlur = 10 * s;
        ctx.fillStyle = "#ffd23f";
        ctx.fillText("★", sx, badgeY + 122 * s);
        ctx.restore();
      } else {
        ctx.fillStyle = "rgba(170,195,240,.45)";
        ctx.fillText("☆", sx, badgeY + 122 * s);
      }
    }

    // --- Hearts (right, clear of the pause button) ---
    const pauseVisible = !pauseBtn.classList.contains("hidden");
    const heartsRight = w - (pauseVisible ? 112 * s : 26 * s);
    const heartCount = Math.max(0, lives); // v85: HUD hearts = spare hearts (0 = last ball)
    ctx.textAlign = "right";
    ctx.save();
    const heartPulse = heartPulseTimer > 0 && !isBlitz()
      ? 1 + 0.38 * Math.sin((1 - heartPulseTimer / 0.9) * Math.PI) : 1;
    ctx.shadowColor = "rgba(255,60,80,.65)";
    ctx.shadowBlur = (heartPulseTimer > 0 ? 22 : 10) * s;
    ctx.font = `${31 * s * heartPulse}px 'Luckiest Guy',system-ui`;
    ctx.fillStyle = "#ff4757";
    // Collapse to ❤️×N whenever the full row would reach the center badge
    // (badge right edge is w/2 + 114*s) — 5-6 hearts used to overlap it.
    let heartsText = isBlitz() ? `⏱${Math.max(0, Math.ceil(blitzTime))}s` : heartCount === 0 ? "❤️×0" : "❤️".repeat(heartCount);
    const heartsAvail = heartsRight - (w / 2 + 122 * s);
    if (heartCount > 3 && ctx.measureText(heartsText).width > heartsAvail) {
      heartsText = `❤️×${heartCount}`;
    }
    ctx.fillText(heartsText, heartsRight, barY + 58 * s);
    ctx.restore();

    // --- Rival ticker + PB pace (compact pill in the gap under the badge) ---
    if (state === "playing" || state === "paused" || state === "transition") {
      const parts = messageTimer > 0 ? [] : [rivalTickerText(), pbPaceText()].filter(Boolean); // message owns the gap while shown
      if (parts.length) {
        const tickerText = parts.join("  ·  ");
        ctx.font = `800 ${21 * s}px 'Luckiest Guy',system-ui`;
        const textW = ctx.measureText(tickerText).width;
        const pillW = Math.min(w - 24 * s, textW + 36 * s);
        const pillX = w / 2 - pillW / 2;
        const pillY = barY - 42 * s; // ranking ticker ABOVE the bar (v54)
        ctx.fillStyle = "rgba(8,12,40,.72)";
        roundedRect(pillX, pillY, pillW, 34 * s, 17 * s);
        ctx.fill();
        ctx.strokeStyle = challenge ? "rgba(255,210,63,.65)" : "rgba(120,170,255,.4)";
        ctx.lineWidth = 1.5 * s;
        roundedRect(pillX, pillY, pillW, 34 * s, 17 * s);
        ctx.stroke();
        ctx.fillStyle = "#e6eeff";
        ctx.textAlign = "center";
        ctx.fillText(tickerText, w / 2, pillY + 24 * s, pillW - 24 * s);
      }
    }

    // Active power timers + EXTRA + Fever live in the bottom strip BELOW
    // the paddle line (v37 — chips at the old height hid the paddle when
    // it moved left, per Tomer's screenshot). Chips are compact and
    // shrink to fit one row; EXTRA sits bottom-right on the same line.
    const logicalH = H / ui;
    const chipH = 32 * s;
    const paddleBottom = (paddleY() + 0.02) * logicalH;
    const bottomMargin = 10 + safeBottomCss / Math.max(cssPerLogical, 0.01);
    // Never let the strip rise over the paddle, even with a big bottom
    // safe-area inset on a short (Safari-toolbar) viewport.
    const timerY = Math.max(paddleBottom + 6, logicalH - bottomMargin - chipH);
    const timerEntries = Object.entries(timers)
      .filter(([, secs]) => secs > 0)
      .map(([letter, secs]) => ({
        letter, secs, color: POWERS[letter].color, total: POWERS[letter].seconds,
        label: letter === "R" ? `⟲ R ${Math.ceil(secs)}s` : letter === "F" ? `⏩ F ${Math.ceil(secs)}s` : `${letter} ${Math.ceil(secs)}s`
      }));
    if (feverTimer > 0) {
      timerEntries.push({ letter: "FEVER", secs: feverTimer, color: "#ff5964", total: 8,
        label: `🔥 ${Math.ceil(feverTimer)}s` });
    }
    if (gifts.superShield > 0) timerEntries.push({ letter: "SUPER", secs: 1, color: "#ffd23f", total: 1, label: `🪽×${gifts.superShield}` });
    if (gifts.shield > 0 || shieldFxTimer > 0) timerEntries.push({ letter: "SHIELD", secs: 1, color: "#4cc9f0", total: 1, label: `🛡️×${gifts.shield}` });
    if (gifts.skipTokens > 0) timerEntries.push({ letter: "SKIP", secs: 1, color: "#2ee6a8", total: 1, label: `🧭×${gifts.skipTokens}` });
    if (gifts.tokens > 0) timerEntries.push({ letter: "TOKEN", secs: 1, color: "#ffd23f", total: 1, label: `🎟️×${gifts.tokens}` });
    ctx.font = `1000 ${17 * s}px 'Luckiest Guy',system-ui`;
    const extraText = [...WORD].map((ch) => wordCollected.has(ch) ? ch : "·").join("");
    const extraW = ctx.measureText(extraText).width;
    const chipsAvail = w - 18 * s - (extraW + 30 * s); // left margin + EXTRA zone
    let chipScale = 1;
    const chipWidths = timerEntries.map((e) => Math.max(58 * s, ctx.measureText(e.label).width + 24 * s));
    const chipsTotal = chipWidths.reduce((a, b) => a + b, 0) + Math.max(0, timerEntries.length - 1) * 8 * s;
    if (chipsTotal > chipsAvail && chipsTotal > 0) chipScale = Math.max(0.7, chipsAvail / chipsTotal);
    let tx = 18 * s;
    timerEntries.forEach((entry, i) => {
      const chipW = chipWidths[i] * chipScale;
      const warnFlash = entry.letter === "R" && entry.secs <= 2
        && Math.floor(performance.now() / 180) % 2 === 0;
      const shieldPulse = entry.letter === "SHIELD" && shieldFxTimer > 0;
      ctx.fillStyle = warnFlash ? "rgba(120,72,0,.92)"
        : shieldPulse ? "rgba(8,80,110,.95)" : "rgba(10,14,38,.78)";
      roundedRect(tx, timerY, chipW, chipH, 10 * s);
      ctx.fill();
      if (shieldPulse) {
        ctx.strokeStyle = "#4cc9f0";
        ctx.lineWidth = 2.5;
        ctx.shadowColor = "#4cc9f0";
        ctx.shadowBlur = 12 * s;
        roundedRect(tx, timerY, chipW, chipH, 10 * s);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
      if (entry.letter === "R" || entry.letter === "F") {
        ctx.strokeStyle = warnFlash ? "#ffd23f" : entry.color;
        ctx.lineWidth = 1.5;
        roundedRect(tx, timerY, chipW, chipH, 10 * s);
        ctx.stroke();
      }
      ctx.fillStyle = warnFlash ? "#ffd23f" : entry.color;
      ctx.font = `1000 ${Math.round(17 * s * chipScale)}px 'Luckiest Guy',system-ui`;
      ctx.textAlign = "left";
      ctx.fillText(entry.label, tx + 12 * s * chipScale, timerY + 21 * s);
      ctx.fillStyle = "rgba(255,255,255,.25)";
      ctx.fillRect(tx + 10 * s * chipScale, timerY + 26 * s, chipW - 20 * s * chipScale, 3 * s);
      ctx.fillStyle = entry.color;
      ctx.fillRect(tx + 10 * s * chipScale, timerY + 26 * s,
        (chipW - 20 * s * chipScale) * clamp(entry.secs / entry.total, 0, 1), 3 * s);
      tx += chipW + 8 * s * chipScale;
    });

    // EXTRA word progress, bottom-right on the timer line.
    ctx.textAlign = "right";
    ctx.font = `1000 ${17 * s}px 'Luckiest Guy',system-ui`;
    ctx.fillStyle = "#ffd23f";
    ctx.fillText(extraText, w - 18 * s, timerY + 21 * s);
    if (messageTimer > 0 && message && state !== "transition") { // v113: no duplicate of the big transition label
      ctx.textAlign = "center";
      ctx.font = `1000 ${34 * s}px 'Luckiest Guy',system-ui`;
      ctx.lineWidth = 7;
      ctx.strokeStyle = "rgba(8,10,32,.8)";
      let msgY = 256 * s + safeTopCss / Math.max(cssPerLogical, 0.01);
      if (boss && boss.hp > 0) {
        const bossBottom = (boss.y + boss.h / 2) * (H / ui);
        msgY = Math.max(msgY, bossBottom + 46 * s);
      }
      ctx.strokeText(message, w / 2, msgY);
      ctx.fillStyle = "#fff";
      ctx.fillText(message, w / 2, msgY);
    }
    if (controlMode === "tilt" && tiltEnabled && state === "playing") {
      const barW = Math.min(220, w * 0.4);
      const bx = w / 2 - barW / 2;
      const by = H / ui - 26;
      ctx.fillStyle = "rgba(10,14,38,.7)";
      roundedRect(bx, by, barW, 14, 7);
      ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.35)";
      ctx.fillRect(w / 2 - 1, by + 2, 2, 10);
      ctx.fillStyle = "#06d6a0";
      ctx.beginPath();
      ctx.arc(w / 2 + tiltFiltered * (barW / 2 - 10), by + 7, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = `700 ${11 * s}px 'Luckiest Guy',system-ui`;
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(255,255,255,.75)";
      ctx.fillText("◀ tilt ▶", w / 2, by - 5);
    }

    ctx.restore();
  }

  function action() {
    if (state === "ready" || state === "over" || state === "win") {
      if (gameMode === "custom") startGame("custom", 1, customPattern);
      else if (gameMode === "challenge" && challenge) startChallenge(challenge);
      else if (["ranked", "blitz", "daily", "name"].includes(gameMode)) startGame(gameMode, 1);
      else startGame("normal", 1);
      return;
    }
    if (state !== "playing") return;
    if (!launchBall()) shoot();
  }

  function pointerToPaddle(event) {
    lastPointerAt = performance.now();
    const rect = canvas.getBoundingClientRect();
    const frac = clamp((event.clientX - rect.left) / rect.width, 0, 1);
    paddle.targetX = reverseActive() ? 1 - frac : frac; // mouse mirrors in Reverse
  }
  let touchStart = null;
  canvas.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") {
      if (controlMode !== "swipe" || !touchStart || state !== "playing") return;
      const rect = canvas.getBoundingClientRect();
      const dx = (event.clientX - touchStart.lastX) / rect.width;
      touchStart.lastX = event.clientX;
      touchStart.moved += Math.abs(event.clientX - touchStart.startX);
      // Relative swipe: paddle follows your finger movement, amplified a little.
      paddle.targetX = clamp(paddle.targetX + (reverseActive() ? -dx : dx) * 1.45, 0, 1);
      lastPointerAt = performance.now();
      return;
    }
    pointerToPaddle(event);
  });
  canvas.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "touch") {
      touchStart = { startX: event.clientX, lastX: event.clientX, at: performance.now(), moved: 0 };
      return; // decide tap vs swipe on release
    }
    action(); // mouse click launches/shoots — never moves the paddle
  });
  canvas.addEventListener("pointerup", (event) => {
    if (event.pointerType !== "touch" || !touchStart) return;
    const wasTap = performance.now() - touchStart.at < 350
      && Math.abs(event.clientX - touchStart.startX) < 14;
    touchStart = null;
    if (wasTap) action(); // tap only launches/shoots — it never moves the paddle
  });
  canvas.addEventListener("pointercancel", () => { touchStart = null; });
  document.addEventListener("touchmove", (event) => {
    if (event.target === canvas) event.preventDefault();
  }, { passive: false });

  window.addEventListener("keydown", (event) => {
    if (event.code === "ArrowLeft" || event.code === "KeyA") { keys.left = true; event.preventDefault(); }
    else if (event.code === "ArrowRight" || event.code === "KeyD") { keys.right = true; event.preventDefault(); }
    else if (event.code === "Space") { event.preventDefault(); if (giftWaiting) continueGiftScene(); else if (celebrating && state === "transition") continueFromCelebration(); else action(); }
    else if (event.code === "KeyP" || event.code === "Escape") {
      if (endConfirmOpen) closeEndGameConfirm(); // v66: Escape cancels, back to offer
      else if (freshRunConfirmOpen()) closeFreshRunConfirm(); // v64: Escape cancels, nothing reset
      else if (restartConfirmOpen()) closeRestartConfirm(); // v61: Escape cancels, stays paused
      else if (playMenuOpen) closePanel(); // Escape = Back from Game Type menu
      else if (state === "playing") pauseGame();
      else if (state === "paused") resumeGame();
    } else if (event.code === "KeyM") {
      switchTrack();
    } else if (event.code === "Enter" && playMenuOpen) choosePlay("classic"); // Enter = Classic (default)
    else if (event.code === "Enter" && giftWaiting) continueGiftScene();
    else if (event.code === "Enter" && celebrating && state === "transition") continueFromCelebration();
    else if (event.code === "Enter" && (state === "ready" || state === "over" || state === "win"))
      warnBeforeFreshClassicRun(0, () => startGame()); // v64: same warning as Play > Classic
  });
  window.addEventListener("keyup", (event) => {
    if (event.code === "ArrowLeft" || event.code === "KeyA") keys.left = false;
    if (event.code === "ArrowRight" || event.code === "KeyD") keys.right = false;
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { saveGame(); pauseGame(); }
  });
  window.addEventListener("pagehide", saveGame);
  window.addEventListener("beforeunload", saveGame);
  pauseBtn.addEventListener("click", pauseGame);
  resumeBtn.addEventListener("click", resumeGame);
  if (mainMenuBtn) mainMenuBtn.addEventListener("click", quitToMainMenu);
  // v61: Restart asks first — an accidental tap shouldn't wipe a run.
  function restartConfirmOpen() {
    return restartConfirm && !restartConfirm.classList.contains("hidden");
  }
  function openRestartConfirm() {
    if (!restartConfirm) return;
    if (restartConfirmText) {
      restartConfirmText.textContent = gameMode === "challenge" && challenge
        ? "Restart this challenge? Your current attempt and score will be lost."
        : gameMode === "normal"
          ? `Level ${level} · Score ${score.toLocaleString("en-US")} — restarting resets ALL progress: map back to Level 1, stars and gifts cleared, saved game deleted.`
          : `Level ${level} · Score ${score.toLocaleString("en-US")} — this run's progress and score will be lost.`;
    }
    restartConfirm.classList.remove("hidden");
    if (restartCancelBtn && restartCancelBtn.focus) restartCancelBtn.focus();
  }
  function closeRestartConfirm() {
    if (restartConfirm) restartConfirm.classList.add("hidden");
  }
  restartBtn.addEventListener("click", openRestartConfirm);
  if (restartCancelBtn) restartCancelBtn.addEventListener("click", closeRestartConfirm);
  if (restartYesBtn) restartYesBtn.addEventListener("click", () => {
    closeRestartConfirm();
    if (gameMode === "challenge" && challenge) startChallenge(challenge);
    else {
      // v78: Classic restart resets level progress like a game
      // finish (map/stars/gifts/inventory/saves) before the fresh
      // Level 1 run. Other modes restart only themselves and never
      // wipe Classic progress.
      if (gameMode === "normal") resetAllProgress();
      startGame(gameMode, 1, gameMode === "custom" ? customPattern : null);
    }
  });
  if (restartConfirm) restartConfirm.addEventListener("click", (event) => {
    if (event.target === restartConfirm) closeRestartConfirm(); // backdrop tap cancels
  });

  // v64: picking a level on the map (or Classic in the Play menu) calls
  // startGame(), which resets score/lives and clears the Classic save —
  // a brand-new run. Warn first, but only when there's a run to lose;
  // a fresh player with no save starts directly, no friction.
  let freshRunConfirmAction = null;
  function classicRunAtRisk() {
    const save = savedGame(SAVE_KEY); // Classic slot (or legacy save in it)
    if (save && ((save.score || 0) > 0 || save.level > 1)) return save;
    if (["playing", "paused", "transition", "continue"].includes(state)
      && gameMode === "normal" && (score > 0 || level > 1))
      return { level, score };
    return null;
  }
  function freshRunConfirmOpen() {
    return freshRunConfirm && !freshRunConfirm.classList.contains("hidden");
  }
  function closeFreshRunConfirm() {
    freshRunConfirmAction = null;
    if (freshRunConfirm) freshRunConfirm.classList.add("hidden");
  }
  // startLevel > 0: map pick. startLevel 0: fresh Classic run from 1.
  function warnBeforeFreshClassicRun(startLevel, onConfirm) {
    const save = classicRunAtRisk();
    if (!save || !freshRunConfirm) { onConfirm(); return; }
    const savedText = `Saved run: Level ${save.level} · ${(save.score || 0).toLocaleString("en-US")} points will be replaced.`;
    if (freshRunTitle) freshRunTitle.textContent = startLevel
      ? `▶ Start at Level ${startLevel}?` : "🌿 Start a new Classic run?";
    if (freshRunText) freshRunText.textContent = startLevel
      ? `This starts a new run at Level ${startLevel} — your score resets to 0 and current run progress is lost. ${savedText} Stars, unlocked levels and gifts are kept.`
      : `This starts a new run from Level 1 — your score resets to 0 and current run progress is lost. Use Resume to continue your saved run. ${savedText} Stars, unlocked levels and gifts are kept.`;
    if (freshRunYesBtn) freshRunYesBtn.textContent = startLevel
      ? `Start Level ${startLevel}` : "Start new run";
    freshRunConfirmAction = onConfirm;
    freshRunConfirm.classList.remove("hidden");
    if (freshRunCancelBtn && freshRunCancelBtn.focus) freshRunCancelBtn.focus();
  }
  if (freshRunCancelBtn) freshRunCancelBtn.addEventListener("click", closeFreshRunConfirm);
  if (freshRunYesBtn) freshRunYesBtn.addEventListener("click", () => {
    const action = freshRunConfirmAction;
    closeFreshRunConfirm();
    if (action) action();
  });
  if (freshRunConfirm) freshRunConfirm.addEventListener("click", (event) => {
    if (event.target === freshRunConfirm) closeFreshRunConfirm(); // backdrop tap cancels
  });

  function openPanel(badge, title, bodyHTML, actions) {
    playMenuOpen = false; // leaving/replacing Game Type menu
    if (mapOpen && mapMode === "menu") closeMap();
    panelBadge.textContent = badge;
    panelTitle.textContent = title;
    panelBody.style.maxHeight = "";
    panelBody.innerHTML = bodyHTML;
    panelActions.innerHTML = "";
    (actions || []).forEach(({ label, onClick }, actionIndex) => {
      const btn = document.createElement("button");
      btn.className = actionIndex === 0 ? "primary" : "secondary center-btn";
      btn.type = "button";
      btn.textContent = label;
      btn.addEventListener("click", onClick);
      panelActions.appendChild(btn);
    });
    if (panelClose) { panelClose.classList.remove("hidden", "primary"); panelClose.textContent = "Close"; }
    panel.classList.remove("hidden");
    panelBody.scrollTop = 0; // v108: every panel opens at the top (no retained scroll clipping the first rows)
  }
  let panelReturn = null; // e.g. Name/Editor opened from Play menu
  function closePanel() {
    playMenuOpen = false;
    if (panelReturn) { const back = panelReturn; panelReturn = null; back(); return; }
    panel.classList.add("hidden");
  }
  function forceClosePanel() { playMenuOpen = false; panelReturn = null; panel.classList.add("hidden"); }
  panelClose.addEventListener("click", closePanel);

  function openHowToPlay() {
    openPanel("HOW TO PLAY", "How to play", `
      <div class="info-body">
        <section><h3>🎮 Controls</h3>
          <ul>
            <li><b>Swipe</b> to move the paddle (or switch to <b>Tilt</b> in Settings).</li>
            <li><b>Tap</b> to launch the ball and to shoot when you have S.</li>
            <li>A glue-caught ball auto-releases after <b>5 seconds</b> — tap to release it sooner.</li>
            <li>Desktop: ← → / mouse · Space launch &amp; shoot · P pause.</li>
          </ul></section>
        <section><h3>🎯 Goal</h3>
          <p>Clear every brick to finish the level. Every 5th level is a
          <b>boss level</b> — beat the boss too (no skip letters there).
          Finish with lives to spare to earn up to ⭐⭐⭐ per level.
          Gold and portal bricks are fixtures: they never block finishing.
          The 🗺️ level map shows your journey — the path only goes
          <b>forward</b>: finish levels to advance, and tap gift chests
          on the path to claim them — each chest holds a
          <b>random surprise</b>: a life, shield, power, continue token,
          points, or a Jungle Wheel spin!</p></section>
        <section><h3>🔤 Power letters</h3>
          <p>Catch falling letters with the paddle:</p>
          <div class="info-letters">
            <span><i class="chip s">S</i><span>Shooting<small>tap to fire lasers · 18s</small></span></span>
            <span><i class="chip g">G</i><span>Glue paddle<small>ball sticks, tap to release · 20s</small></span></span>
            <span><i class="chip l">L</i><span>Extra life<small>rare! +3s in Blitz</small></span></span>
            <span><i class="chip n">N</i><span>Skip level<small>not on boss levels</small></span></span>
            <span><i class="chip p">P</i><span>Piercing ball<small>smashes through bricks · 14s</small></span></span>
            <span><i class="chip w">W</i><span>Wide paddle<small>20s</small></span></span>
            <span><i class="chip m">M</i><span>Multi-ball<small>two extra balls</small></span></span>
            <span><i class="chip b">B</i><span>Big ball<small>smashes 4 bricks · 16s</small></span></span>
            <span><i class="chip r">R</i><span>Reverse<small>controls flip 12s — catch R again to flip back</small></span></span>
            <span><i class="chip f">F</i><span>Fast<small>whole game x2 speed · 10s</small></span></span>
          </div>
          <p>✨ Catch the falling <b>E·X·T·R·A</b> letters to spell EXTRA:
          +100 each, and <b>+1,000</b> for completing the word.</p>
          <p>🔥 Break 10 bricks without the ball touching your paddle to
          trigger <b>Fever Mode</b>. Combo multiplier: bricks 1–4 score
          <b>x1</b>, 5–8 <b>x2</b>, 9–12 <b>x3</b>, 13–16 <b>x4</b>,
          17+ <b>x5</b> — any paddle touch resets the streak.</p></section>
        <section><h3>🏆 Modes</h3>
          <ul>
            <li><b>Classic</b> — 200 levels across 8 jungle worlds, boss every 5, continues allowed: one game-over wheel spin per game (prizes give <b>one more round at ❤️0</b>, no heart — except +3 LIVES; 5,000 POINTS keeps the offer open — watch an ad to continue), or watch an ad for one more round at ❤️0 (repeatable).</li>
            <li><b>Ranked</b> — same letter drops for everyone this week, no continues. Fair fight!</li>
            <li><b>Blitz 60s</b> — endless brick fields against the clock; losing the ball costs 3s.</li>
            <li><b>Daily</b> — today's seeded level, same for everyone.</li>
            <li><b>Name level</b> — spell any name in bricks and share it.</li>
            <li><b>Challenge a Friend</b> — send a link with your score to beat, same level and drops.</li>
          </ul>
          <p>Weekly leaderboards reset every Sunday; all-time boards keep your best forever. Daily missions and
          achievements unlock paddle skins and ball trails.</p></section>
        <section><h3>🔒 Privacy</h3>
          <p>No accounts, and your IP address is never stored. You choose whether
          analytics, leaderboard sharing and personalised ads are on — change it any
          time in <b>Settings → Privacy Choices</b>. Read our
          <a href="privacy.html" target="_blank" rel="noopener">Privacy Policy</a> and
          <a href="terms.html" target="_blank" rel="noopener">Terms</a>.</p></section>
        <section><h3>💡 Tips</h3>
          <ul>
            <li>Catch a fast ball on the very edge of the paddle for a <b>PERFECT SAVE +25</b>.</li>
            <li>Time slows down right before the <b>last brick</b> breaks — savor it.</li>
            <li>Where the ball hits the paddle steers its angle. Aim for the corners!</li>
            <li>Add the game to your Home Screen for true full-screen play.</li>
          </ul></section>
      </div>`);
    if (panelClose) { panelClose.textContent = "← Back"; panelClose.classList.add("primary"); }
    panelBody.scrollTop = 0;
  }
  [infoBtn, howToBtn, pauseInfoBtn].forEach((btn) => {
    if (btn) btn.addEventListener("click", openHowToPlay);
  });

  // ---------- v63: Play menu (all game types) + Settings menu ----------
  // Classic is the highlighted default in the Game Type menu.
  // v110 (Tomer): the 15s auto-start countdown on Classic is removed —
  // Classic starts only when tapped (or Enter), immediately, with no
  // countdown. The between-levels 3-2-1 countdown is unchanged.
  let playMenuOpen = false;
  function choosePlay(key) {
    playMenuOpen = false;
    if (playerNameInput && playerNameInput.value.trim() && sanitizeName(playerNameInput.value) !== playerName()) {
      setPlayerName(playerNameInput.value);
    }
    if (key === "name") { panelReturn = openPlayMenu; openNameLevel(); return; }
    if (key === "editor") { panelReturn = openPlayMenu; openEditor(); return; }
    // v64: Classic from the Play menu is a fresh run and wipes the
    // Classic save — warn when one exists (Resume preserves it).
    // Other modes have their own save slots, so no warning there.
    if (key === "classic") {
      warnBeforeFreshClassicRun(0, () => { forceClosePanel(); startGame(); });
      return;
    }
    forceClosePanel();
    startGame(key, 1);
  }
  function openPlayMenu() {
    panelReturn = null;
    const types = [
      ["classic", "🌿", "Classic", "200 levels · 8 jungle worlds"],
      ["ranked", "🏆", "Ranked", "weekly seed · fair · no continues"],
      ["blitz", "⚡", "Blitz 60s", "endless fields · beat the clock"],
      ["daily", "📅", "Daily challenge", "today's seeded level"],
      ["name", "🔤", "Name level", "spell a name in bricks"],
      ["editor", "✏️", "Level editor", "paint + share your level"]
    ];
    openPanel("PLAY", "🎮 Choose game",
      `<div class="menu-list">${types.map(([key, icon, name, sub]) => key === "classic"
        ? `<button class="secondary row-btn menu-row menu-row-primary menu-row-default" type="button" data-play="classic" aria-label="Classic, default game"><span class="row-icon" aria-hidden="true">${icon}</span><span class="row-text"><b>${name} <span class="default-badge">DEFAULT</span></b><small>${sub}</small></span><span class="row-chip">▶</span></button>`
        : `<button class="secondary row-btn menu-row" type="button" data-play="${key}"><span class="row-icon" aria-hidden="true">${icon}</span><span class="row-text"><b>${name}</b><small>${sub}</small></span><span class="row-chip">▶</span></button>`).join("")}</div>`);
    if (panelClose) { panelClose.textContent = "← Back"; panelClose.classList.add("primary"); }
    panelBody.querySelectorAll("[data-play]").forEach((btn) =>
      btn.addEventListener("click", () => choosePlay(btn.dataset.play)));
    playMenuOpen = true; // v110: no auto-start countdown — tap Classic to start
  }
  function toggleControl() {
    controlMode = controlMode === "tilt" ? "swipe" : "tilt";
    try { localStorage.setItem("letter-breaker-control-v2", controlMode); } catch (e) { /* ignore */ }
    if (controlMode === "tilt") enableTilt();
    refreshSettingsLabels();
  }
  function cycleSkin() {
    for (let i = 1; i <= SKINS.length; i++) {
      const candidate = (skinIndex + i) % SKINS.length;
      if (skinUnlocked(SKINS[candidate])) { skinIndex = candidate; break; }
    }
    try { localStorage.setItem("letter-breaker-skin", String(skinIndex)); } catch (e) { /* ignore */ }
    showMessage(`🎨 Skin: ${SKINS[skinIndex].name}`, 1.4);
    refreshSettingsLabels();
  }
  function cycleTrail() {
    for (let i = 1; i <= TRAILS.length; i++) {
      const candidate = (trailIndex + i) % TRAILS.length;
      if (trailUnlocked(TRAILS[candidate])) { trailIndex = candidate; break; }
    }
    try { localStorage.setItem("letter-breaker-trail", String(trailIndex)); } catch (e) { /* ignore */ }
    showMessage(`☄️ Trail: ${TRAILS[trailIndex].name}`, 1.4);
    refreshSettingsLabels();
  }

  // v93: Privacy/Terms readable in-app from Settings (Tomer: "Privacy
  // should also shown in the settings"). Fetches the bundled page
  // (works offline/native + service-worker cache), shows its full text
  // in a scrollable temple panel; Back returns to Settings.
  function openLegalDoc(kind) {
    const isPrivacy = kind !== "terms";
    const file = isPrivacy ? "privacy.html" : "terms.html";
    const title = isPrivacy ? "🔒 Privacy Policy" : "📜 Terms of Service";
    panelReturn = openSettings;
    openPanel(isPrivacy ? "PRIVACY" : "TERMS", title,
      `<div class="legal-doc"><p>Loading…</p></div>`);
    if (panelClose) { panelClose.textContent = "← Back"; panelClose.classList.add("primary"); }
    panelBody.scrollTop = 0;
    const fallback = `<div class="legal-doc"><p>No accounts, and your IP address is never
      stored. You choose whether analytics, leaderboard sharing and personalised ads
      are on, in <b>Settings → Privacy Choices</b>.</p>
      <p>Full text: <a href="${file}" target="_blank" rel="noopener">${isPrivacy ? "Privacy Policy" : "Terms of Service"}</a>
      · Contact: <a href="mailto:privacy@tomerr.com">privacy@tomerr.com</a></p></div>`;
    fetch(file).then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then((html) => {
        const doc = new DOMParser().parseFromString(html, "text/html");
        const main = doc.querySelector("main");
        if (!main) throw new Error("no main");
        main.querySelectorAll("footer,.badge,h1").forEach((el) => el.remove());
        main.querySelectorAll("a").forEach((a) => {
          const href = a.getAttribute("href") || "";
          if (href === "privacy.html" || href === "terms.html") {
            a.setAttribute("href", "#");
            a.addEventListener("click", (e) => { e.preventDefault(); openLegalDoc(href === "terms.html" ? "terms" : "privacy"); });
          } else if (/^https?:/.test(href)) { a.target = "_blank"; a.rel = "noopener"; }
        });
        const wrap = panelBody.querySelector(".legal-doc");
        if (wrap) { wrap.innerHTML = main.innerHTML; panelBody.scrollTop = 0; }
      })
      .catch(() => { const wrap = panelBody.querySelector(".legal-doc"); if (wrap) wrap.innerHTML = fallback; });
  }
  function openSettings() {
    panelReturn = null;
    const fsRow = isStandaloneDisplay() ? "" :
      `<button class="secondary row-btn menu-row" type="button" data-setting="fullscreen"><span class="row-icon" aria-hidden="true">⛶</span><span class="row-text"><b>Full Screen</b><small>${(document.fullscreenElement || document.webkitFullscreenElement) ? "tap to exit" : "play without browser bars"}</small></span></button>`;
    openPanel("SETTINGS", "⚙️ Settings",
      `<div class="settings-name">
        <div class="settings-name-label">👤 Player name</div>
        <div class="name-row"><input id="settingsNameInput" maxlength="14" value="${escapeHTML(playerName())}" placeholder="Your name" aria-label="Your name for the leaderboard"><button id="settingsNameDice" class="secondary dice-btn" type="button" aria-label="Random name" title="Random name">🎲</button><button id="settingsNameSave" class="secondary" type="button">Save</button></div>
        <p class="lb-sub">Shown on leaderboards and challenges.</p>
      </div>
      <div class="menu-list">
        <button class="secondary row-btn menu-row" type="button" data-setting="music"></button>
        <button class="secondary row-btn menu-row" type="button" data-setting="control"></button>
        <button class="secondary row-btn menu-row" type="button" data-setting="skin"></button>
        <button class="secondary row-btn menu-row" type="button" data-setting="trail"></button>
        <button class="secondary row-btn menu-row" type="button" data-setting="vibration"></button>
        ${fsRow}
      </div>
      <div class="settings-section-label">🔒 Privacy</div>
      <div class="menu-list">
        <button class="secondary row-btn menu-row" type="button" data-setting="privacy-policy"><span class="row-icon" aria-hidden="true">🔒</span><span class="row-text"><b>Privacy Policy</b><small>what we collect · your rights</small></span><span class="row-chip">▶</span></button>
        <button class="secondary row-btn menu-row" type="button" data-setting="privacy"><span class="row-icon" aria-hidden="true">✅</span><span class="row-text"><b>Privacy Choices</b><small>analytics · leaderboard · ads</small></span><span class="row-chip">▶</span></button>
        <button class="secondary row-btn menu-row" type="button" data-setting="terms"><span class="row-icon" aria-hidden="true">📜</span><span class="row-text"><b>Terms of Service</b><small>fair play · virtual items · ads</small></span><span class="row-chip">▶</span></button>
      </div>
      <p class="lb-sub">Name, music, control, skin, trail and vibration apply immediately and are remembered.</p>`);
    if (panelClose) { panelClose.textContent = "← Back"; panelClose.classList.add("primary"); }
    refreshSettingsLabels();
    const on = (key, fn) => {
      const btn = panelBody.querySelector(`[data-setting="${key}"]`);
      if (btn) btn.addEventListener("click", fn);
    };
    on("music", switchTrack);
    on("control", toggleControl);
    on("skin", cycleSkin);
    on("trail", cycleTrail);
    on("vibration", () => {
      vibrationOn = !vibrationOn;
      try { localStorage.setItem("letter-breaker-vibration", vibrationOn ? "1" : "0"); } catch (e) { /* ignore */ }
      refreshSettingsLabels();
      if (vibrationOn) buzz([40, 40, 80]); // feel it working
      showToast(vibrationOn ? "📳 Vibration on" : "📴 Vibration off");
    });
    on("fullscreen", () => { panelReturn = openSettings; toggleFullscreen(); });
    on("privacy", () => showConsentSheet(true));
    on("privacy-policy", () => openLegalDoc("privacy"));
    on("terms", () => openLegalDoc("terms"));
    const settingsNameInput = document.getElementById("settingsNameInput");
    const settingsNameSave = document.getElementById("settingsNameSave");
    const settingsNameDice = document.getElementById("settingsNameDice");
    if (settingsNameSave) settingsNameSave.addEventListener("click", () => {
      const name = setPlayerName(settingsNameInput ? settingsNameInput.value : "");
      showToast(`👋 Hi ${name}!`);
    });
    if (settingsNameInput) settingsNameInput.addEventListener("change", () =>
      setPlayerName(settingsNameInput.value));
    if (settingsNameDice) settingsNameDice.addEventListener("click", () => {
      const name = rerollPlayerName();
      showToast(`🎲 You're ${name} now!`);
    });
  }
  if (pauseSettingsBtn) pauseSettingsBtn.addEventListener("click", openSettings);

  // ---------- v47: jungle path level map + explorer ----------
  // Full-screen canvas map styled after Tomer's reference: winding stone
  // path, gold coin nodes (stars + check when done, NEXT glow on current,
  // gray stone + padlock when locked), palms/river/waterfalls/ruins/
  // temple/volcano scenery per world, and a cute explorer who walks the
  // path between levels. Drawn procedurally (no reference image embedded),
  // virtualized to the visible viewport, updated from the main frame loop.
  const MAP_DY = 122;            // vertical spacing between level nodes
  const MAP_TOP = 252;           // world y of level 200 (volcano above it)
  const MAP_WORLDS = [
    ["#8fd45e", "#4da63c"], ["#7cc94f", "#3f9440"], ["#79c96a", "#3d9a6b"],
    ["#a8c256", "#6b9440"], ["#4a7a5e", "#274d3d"], ["#6fb35e", "#3c7a4a"],
    ["#86d06a", "#43a05e"], ["#c9b458", "#7a9440"]
  ];
  let mapOpen = false;
  let mapMode = "menu";          // menu | transition
  let mapOrigin = "start";       // start | pause (v73: close returns here)
  let mapW = 390, mapH = 700, mapDpr = 1;
  let mapScroll = 0, mapScrollVel = 0, mapScrollTarget = null;
  let mapUnlocked = 1, mapStars = {};
  let figFloat = 1;              // explorer position in level units
  let figPhase = 0, figDir = 1, figOffsetX = 0;
  let mapWalk = null;            // {from,to,t,dur,delay,onDone}
  let mapPickup = null;          // {boss,t,dur,claimed,onDone} v60
  let mapShake = null;           // {level,t}
  let mapPopLevel = 0, mapPopAt = 0;
  let mapInfoLevel = 0, mapInfoAt = 0, mapInfoTimer = null; // v76 tap info
  let mapDrag = null;
  let mapDusk = 0;
  const mapCtx = mapCanvas.getContext("2d");
  if (typeof CanvasRenderingContext2D !== "undefined" && !CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      r = Math.min(r || 0, w / 2, h / 2);
      this.moveTo(x + r, y);
      this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r);
      this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r);
      this.closePath(); return this;
    };
  }

  function mapNode(n) {
    const amp = Math.min(mapW * 0.31, 155);
    return {
      x: mapW / 2 + Math.sin((n - 1) * 0.62) * amp,
      y: (LEVELS.length - n) * MAP_DY + MAP_TOP
    };
  }
  function mapTotalH() { return mapNode(1).y + 200; }
  function mapPosAt(f) {
    f = clamp(f, 1, LEVELS.length);
    const n = Math.min(LEVELS.length - 1, Math.floor(f));
    const t = f - n;
    const p0 = mapNode(n), p1 = mapNode(n + 1);
    const pa = mapNode(Math.max(1, n - 1)), pb = mapNode(Math.min(LEVELS.length, n + 2));
    const m0 = { x: (p1.x - pa.x) / 2, y: (p1.y - pa.y) / 2 };
    const m1 = { x: (pb.x - p0.x) / 2, y: (pb.y - p0.y) / 2 };
    const t2 = t * t, t3 = t2 * t;
    const h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t, h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
    return {
      x: h00 * p0.x + h10 * m0.x + h01 * p1.x + h11 * m1.x,
      y: h00 * p0.y + h10 * m0.y + h01 * p1.y + h11 * m1.y
    };
  }
  // v60: gift chest sits ON the path between boss and next node.
  function chestFloat(boss) { return boss >= LEVELS.length ? LEVELS.length : boss + 0.5; }
  function chestPos(boss) {
    if (boss >= LEVELS.length) {
      const p = mapNode(LEVELS.length);
      return { x: p.x + (p.x < mapW / 2 ? 62 : -62), y: p.y - 34 };
    }
    return mapPosAt(boss + 0.5);
  }
  function mapHash(a, b) {
    let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263);
    h = Math.imul(h ^ (h >> 13), 1274126177);
    return ((h ^ (h >> 16)) >>> 0) / 4294967296;
  }
  function mapCurrentLevel() {
    return mapStars[mapUnlocked] ? null : mapUnlocked; // null = all 200 done
  }
  function mapResize() {
    const rect = mapCanvas.getBoundingClientRect();
    mapW = Math.max(280, rect.width || window.innerWidth || 390);
    mapH = Math.max(420, rect.height || window.innerHeight || 700);
    mapDpr = Math.min(window.devicePixelRatio || 1, 2.5);
    mapCanvas.width = Math.round(mapW * mapDpr);
    mapCanvas.height = Math.round(mapH * mapDpr);
  }
  function mapCenterScroll(levelFloat, frac) {
    return clamp(mapPosAt(levelFloat).y - mapH * (frac || 0.55), 0, Math.max(0, mapTotalH() - mapH));
  }
  function mapRefreshData() {
    mapUnlocked = clamp(unlockedLevel(), 1, LEVELS.length);
    mapStars = starsMap();
    if (mapStarsEl) mapStarsEl.textContent = `⭐ ${totalStars()} / 600`;
    if (mapLivesEl) mapLivesEl.textContent = `❤️ ${lives} · Lv ${mapUnlocked}`;
  }
  function openMap(origin) {
    mapMode = "menu";
    mapOrigin = origin === "pause" ? "pause" : "start";
    mapRefreshData();
    // v73: from pause, explorer stands at the level being played.
    figFloat = mapOrigin === "pause" && gameMode === "normal"
      ? clamp(level, 1, mapUnlocked) : mapUnlocked;
    if (mapOrigin === "pause") pauseMenu.classList.add("hidden");
    mapWalk = null; mapPickup = null; mapShake = null; mapPopLevel = 0;
    mapInfoLevel = 0; clearTimeout(mapInfoTimer);
    mapOverlay.classList.remove("hidden");
    mapCloseBtn.classList.remove("hidden");
    mapBanner.classList.add("hidden");
    mapOpen = true;
    mapResize();
    mapScroll = mapCenterScroll(figFloat);
    mapScrollVel = 0; mapScrollTarget = null;
    // Unseen gift from an interrupted celebration: show it here (v59).
    if (validPendingScene()) showGiftScene(gifts.pendingScene);
  }
  function closeMap() {
    if (!mapOpen) return;
    mapOpen = false;
    clearTimeout(mapInfoTimer);
    mapWalk = null; mapPickup = null;
    mapOverlay.classList.add("hidden");
    if (mapMode === "transition" && (state === "transition" || state === "playing")) {
      pauseBtn.classList.remove("hidden");
    }
    // v73: map opened from pause closes back to the pause menu,
    // game still paused. (Starting a level clears mapOrigin first.)
    if (mapOrigin === "pause" && state === "paused") {
      refreshInventory();
      pauseMenu.classList.remove("hidden");
    }
    mapOrigin = "start";
    mapMode = "menu";
  }
  // Between levels, AFTER the level-complete scene (v48): the explorer
  // walks the glowing path from the finished node to the next one
  // (~1.6s incl. the check/stars pop). Tap skips the walk and starts
  // the next level right away. Returns false if the walk can't run.
  function startMapTransition(completed, next, skipped) {
    if (reducedMotion || mapOpen) return false;
    mapMode = "transition";
    mapRefreshData();
    figFloat = completed;
    mapPopLevel = skipped ? 0 : completed;
    mapPopAt = performance.now();
    mapOverlay.classList.remove("hidden");
    mapCloseBtn.classList.add("hidden");
    mapJumpBtn.classList.add("hidden");
    mapBanner.classList.remove("hidden");
    mapBanner.innerHTML = `<b>${transitionLabel}</b><span>${transitionSubLabel}</span>`;
    pauseBtn.classList.add("hidden");
    mapOpen = true;
    mapResize();
    mapScroll = mapCenterScroll(completed, 0.7);
    mapScrollVel = 0; mapScrollTarget = null;
    if (pendingChest && pendingChest.level === completed) {
      // v60: walk to the chest midway, pick it up, then walk on.
      mapWalk = { from: completed, to: chestFloat(completed), t: 0,
        dur: 0.75, delay: 0.35,
        onDone: () => startMapPickup(completed, () => {
          mapWalk = { from: chestFloat(completed), to: next, t: 0,
            dur: 0.75, delay: 0, onDone: null };
        }) };
    } else {
      // onDone null: arrival starts a 1.5s dwell on the map (v52) —
      // finishMapWalk sets the timer, expiry closes into the countdown.
      mapWalk = { from: completed, to: next, t: 0, dur: 1.25, delay: 0.35, onDone: null };
    }
    return true;
  }
  function finishMapWalk() {
    if (!mapWalk) return;
    const done = mapWalk.onDone;
    const arrived = mapWalk.to;
    figFloat = arrived;
    mapWalk = null;
    if (done) done();
    if (mapAdvancePhase && state === "transition" && !done) {
      // Arrived at next node: dwell 1.5s before the countdown (v52).
      // A gift on the way already waited for Continue (v62).
      transitionDuration = 1.5;
      transitionTimer = transitionDuration;
      mapBanner.innerHTML = `<b>Level ${arrived}</b><span>${levelStartSubLabel(arrived, gameMode)}</span>`;
      buzz(35);
    }
  }
  // v60 pickup: crouch, lift the chest overhead with sparkles, gift
  // scene opens at the lift. Claim happens at the lift — closing the
  // app before that leaves a claimable backlog chest; after it, the
  // pendingScene persistence covers re-showing. Reward exactly once.
  function startMapPickup(boss, onDone) {
    mapPickup = { boss, t: 0, dur: 1.25, claimed: false, onDone };
    figFloat = chestFloat(boss);
    buzz(30);
  }
  function claimPickupChest() {
    if (!mapPickup || mapPickup.claimed) return;
    mapPickup.claimed = true;
    const reward = claimChest(mapPickup.boss);
    if (pendingChest && pendingChest.level === mapPickup.boss) pendingChest = null;
    mapRefreshData();
    if (reward) showGiftScene(reward);
    else if (validPendingScene()) showGiftScene(gifts.pendingScene);
  }
  function finishMapPickup() {
    if (!mapPickup) return;
    claimPickupChest(); // tap-skip still opens the gift, never loses it
    const done = mapPickup.onDone;
    mapPickup = null;
    // v62: walk on only after the player clicks gift Continue.
    if (giftWaiting) giftResume = done;
    else if (done) done();
  }
  function mapTapLevel(n) {
    if (mapMode !== "menu") {
      if (mapPickup) finishMapPickup();
      else if (mapWalk) finishMapWalk();
      else if (mapAdvancePhase && state === "transition") {
        // Dwell tap skips — unless the gift scene just opened (v60).
        if (performance.now() - giftSceneShownAt > 1800)
          transitionTimer = Math.min(transitionTimer, 0.01);
      }
      return;
    }
    // v76: the map is forward-only — tapping a level never starts it
    // and never walks the explorer there. It only shows level info;
    // the only way forward is completing levels (gift chests on the
    // path stay claimable, handled in mapPointerUp before this).
    if (n > mapUnlocked) { mapShake = { level: n, t: 0 }; buzz(60); }
    mapInfoLevel = n;
    mapInfoAt = performance.now();
    const world = worldForLevel(n);
    const boss = n % 5 === 0 ? " · 🦍 Boss" : "";
    let sub;
    if (n > mapUnlocked) {
      sub = `🔒 Locked — finish Level ${mapUnlocked} to keep moving forward 🌿`;
    } else if (mapStars[n]) {
      const earned = mapStars[n];
      sub = `✅ Completed ${"⭐".repeat(earned)}${"☆".repeat(3 - earned)} — the path only goes forward 🌿`;
    } else if (n === mapCurrentLevel()) {
      sub = "📍 You're here — keep moving forward! 🌿";
    } else {
      sub = "Keep moving forward! 🌿";
    }
    mapBanner.innerHTML = `<b>Level ${n} · ${world.icon} ${world.name}${boss}</b><span>${sub}</span>`;
    mapBanner.classList.remove("hidden");
    clearTimeout(mapInfoTimer);
    mapInfoTimer = setTimeout(() => {
      if (mapMode === "menu") mapBanner.classList.add("hidden");
    }, 2800);
  }
  // --- map input: drag scroll with inertia, tap node for info / chest to claim ---
  mapCanvas.addEventListener("pointerdown", (e) => {
    mapDrag = { y: e.clientY, x: e.clientX, t: performance.now(), moved: 0, lastY: e.clientY, velY: e.clientY, velT: performance.now() };
    mapScrollVel = 0; mapScrollTarget = null;
    if (mapCanvas.setPointerCapture) { try { mapCanvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } }
  });
  mapCanvas.addEventListener("pointermove", (e) => {
    if (!mapDrag) return;
    const dy = e.clientY - mapDrag.lastY;
    mapDrag.moved += Math.abs(e.clientY - mapDrag.y) + Math.abs(e.clientX - mapDrag.x);
    if (!mapWalk && !mapPickup && mapMode === "menu") {
      mapScroll = clamp(mapScroll - dy, 0, Math.max(0, mapTotalH() - mapH));
      // velocity sampled over >=40ms windows so synthetic/instant
      // move bursts can't fling the map
      const now = performance.now();
      if (now - mapDrag.velT >= 40) {
        const dt = (now - mapDrag.velT) / 1000;
        mapScrollVel = mapScrollVel * 0.6 + clamp(-(e.clientY - mapDrag.velY) / dt, -1100, 1100) * 0.4;
        mapDrag.velY = e.clientY;
        mapDrag.velT = now;
      }
    }
    mapDrag.lastY = e.clientY;
  });
  function mapPointerUp(e) {
    if (!mapDrag) return;
    const wasTap = mapDrag.moved < 14 && performance.now() - mapDrag.t < 500;
    mapDrag = null;
    if (!wasTap) return;
    if (mapPickup) { finishMapPickup(); return; }
    if (mapWalk) { finishMapWalk(); return; }
    if (mapMode !== "menu") return;
    const rect = mapCanvas.getBoundingClientRect();
    const px = e.clientX - rect.left, py = e.clientY - rect.top + mapScroll;
    // Gift chest tap (v60): chest sits on the path between boss and
    // next node. Tapping a claimable one walks the explorer to it,
    // picks it up, opens the gift, then walks on to the next node.
    // Tapping an opened 📦 re-shows its prize (no re-grant).
    if (mapPickup) { finishMapPickup(); return; }
    for (let bossLevel = 5; bossLevel <= LEVELS.length; bossLevel += 5) {
      const cp = chestPos(bossLevel);
      if (Math.hypot(cp.x - px, cp.y - py) < 44) {
        // v78: unreached chest — info only, no walk-to-claim skipping
        // ahead. It unlocks when the boss is beaten and the path
        // moves past it.
        if (!chestClaimed(bossLevel) && !chestReached(bossLevel)) {
          mapShake = { level: bossLevel, t: 0 };
          buzz(60);
          mapBanner.innerHTML = `<b>🎁 Gift chest</b><span>🔒 Beat the Level ${bossLevel} boss to reach this gift 🌿</span>`;
          mapBanner.classList.remove("hidden");
          clearTimeout(mapInfoTimer);
          mapInfoTimer = setTimeout(() => {
            if (mapMode === "menu") mapBanner.classList.add("hidden");
          }, 2800);
          return;
        }
        mapBanner.classList.add("hidden");
        if (chestClaimed(bossLevel)) {
          const r = gifts.opened[bossLevel] ||
            { icon: "📦", text: "Gift already claimed" };
          showGiftScene({ level: bossLevel, icon: r.icon,
            text: `Already opened: ${r.text}` });
        } else if (reducedMotion) {
          const reward = claimChest(bossLevel);
          mapRefreshData();
          showGiftScene(reward);
        } else {
          const target = chestFloat(bossLevel);
          const dist = Math.abs(target - figFloat);
          const walkOn = () => {
            const next = Math.min(LEVELS.length, bossLevel + 1);
            if (Math.abs(next - figFloat) > 0.01)
              mapWalk = { from: figFloat, to: next, t: 0, dur: 0.6, delay: 0, onDone: null };
          };
          if (dist < 0.03) startMapPickup(bossLevel, walkOn);
          else mapWalk = { from: figFloat, to: target, t: 0,
            dur: clamp(0.5 + dist * 0.38, 0.7, 2.5), delay: 0,
            onDone: () => startMapPickup(bossLevel, walkOn) };
        }
        return;
      }
    }
    let best = 0, bestD = 46;
    for (let n = 1; n <= LEVELS.length; n++) {
      const p = mapNode(n);
      if (Math.abs(p.y - py) > 70) continue;
      const d = Math.hypot(p.x - px, p.y - py);
      if (d < bestD) { bestD = d; best = n; }
    }
    if (best) mapTapLevel(best);
  }
  mapCanvas.addEventListener("pointerup", mapPointerUp);
  mapCanvas.addEventListener("pointercancel", () => { mapDrag = null; });
  mapCanvas.addEventListener("wheel", (e) => {
    if (mapMode !== "menu" || mapWalk || mapPickup) return;
    mapScroll = clamp(mapScroll + e.deltaY, 0, Math.max(0, mapTotalH() - mapH));
    mapScrollTarget = null;
  }, { passive: true });
  mapCloseBtn.addEventListener("click", () => { if (mapMode === "menu") closeMap(); });
  mapJumpBtn.addEventListener("click", () => {
    mapScrollTarget = mapCenterScroll(mapUnlocked);
    if (reducedMotion) { mapScroll = mapScrollTarget; mapScrollTarget = null; }
  });
  window.addEventListener("resize", () => { if (mapOpen) mapResize(); });
  window.addEventListener("keydown", (e) => {
    if (!mapOpen) return;
    if (freshRunConfirmOpen()) return; // v64: Escape cancels the warning, not the map
    if (e.code === "Escape" && mapMode === "menu") closeMap();
    if (e.code === "ArrowUp") mapScroll = clamp(mapScroll - 140, 0, Math.max(0, mapTotalH() - mapH));
    if (e.code === "ArrowDown") mapScroll = clamp(mapScroll + 140, 0, Math.max(0, mapTotalH() - mapH));
  });

  function updateMap(dt, now) {
    if (mapShake) { mapShake.t += dt; if (mapShake.t > 0.55) mapShake = null; }
    if (mapPickup) {
      mapPickup.t += dt / mapPickup.dur;
      if (mapPickup.t >= 0.42) claimPickupChest(); // lift moment
      if (mapOpen) {
        const target = mapCenterScroll(figFloat, 0.55);
        mapScroll += (target - mapScroll) * Math.min(1, dt * 5);
      }
      if (mapPickup && mapPickup.t >= 1) finishMapPickup();
    }
    if (mapWalk) {
      if (mapWalk.delay > 0) {
        mapWalk.delay -= dt;
      } else {
        mapWalk.t += dt / mapWalk.dur;
        const t = clamp(mapWalk.t, 0, 1);
        const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const prev = figFloat;
        figFloat = mapWalk.from + (mapWalk.to - mapWalk.from) * eased;
        const moved = Math.abs(figFloat - prev) * 135;
        figPhase += moved / 9;
        const dx = mapPosAt(figFloat + 0.05).x - mapPosAt(figFloat - 0.05).x;
        if (Math.abs(dx) > 0.4) figDir = (mapWalk.to > mapWalk.from ? 1 : -1) * (dx > 0 ? 1 : -1);
        if (mapWalk.t >= 1) finishMapWalk();
      }
      if (mapOpen) { // camera follows the explorer
        const target = mapCenterScroll(figFloat, 0.55);
        mapScroll += (target - mapScroll) * Math.min(1, dt * 5);
      }
    } else if (mapMode === "menu") {
      if (mapScrollTarget != null) {
        mapScroll += (mapScrollTarget - mapScroll) * Math.min(1, dt * 6);
        if (Math.abs(mapScrollTarget - mapScroll) < 2) { mapScroll = mapScrollTarget; mapScrollTarget = null; }
      } else if (!mapDrag && Math.abs(mapScrollVel) > 8) {
        mapScroll = clamp(mapScroll + mapScrollVel * dt, 0, Math.max(0, mapTotalH() - mapH));
        mapScrollVel *= Math.exp(-4.2 * dt);
      }
    }
    // idle: stand beside the node, facing it; walking: on the path
    const nodeP = mapNode(clamp(Math.round(figFloat), 1, LEVELS.length));
    const idleOffset = (mapWalk || mapPickup) ? 0 : (nodeP.x < mapW / 2 ? 46 : -46);
    figOffsetX += (idleOffset - figOffsetX) * Math.min(1, dt * 7);
    if (!mapWalk && !mapPickup) figDir = figOffsetX > 4 ? -1 : figOffsetX < -4 ? 1 : figDir;
    const centerLevel = clamp(Math.round(LEVELS.length - (mapScroll + mapH / 2 - MAP_TOP) / MAP_DY), 1, LEVELS.length);
    const duskTarget = Math.floor((centerLevel - 1) / 25) === 4 ? 1 : 0;
    mapDusk += (duskTarget - mapDusk) * Math.min(1, dt * 2.5);
    // jump-to-current affordance
    const far = mapMode === "menu" && Math.abs(mapScroll - mapCenterScroll(mapUnlocked)) > mapH * 0.85;
    mapJumpBtn.classList.toggle("hidden", !far);
    drawMap(now / 1000);
  }

  // --- scenery pieces (all procedural, reference style) ---
  function mapPalm(c, x, y, s, flip) {
    c.save(); c.translate(x, y); c.scale(flip * s, s);
    c.strokeStyle = "#8a5a33"; c.lineWidth = 7; c.lineCap = "round";
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(6, -34, 16, -58); c.stroke();
    c.strokeStyle = "#a06a3a"; c.lineWidth = 2.5;
    for (let i = 1; i <= 4; i++) { c.beginPath(); c.moveTo(i * 3 - 3, -i * 13); c.lineTo(i * 3 + 4, -i * 13 - 3); c.stroke(); }
    c.translate(16, -58);
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI * (0.08 + i * 0.14);
      c.strokeStyle = i % 2 ? "#2e9e4f" : "#37b85c"; c.lineWidth = 5;
      c.beginPath(); c.moveTo(0, 0);
      c.quadraticCurveTo(Math.cos(a) * 30, Math.sin(a) * 30 - 8, Math.cos(a) * 48, Math.sin(a) * 48 + 14);
      c.stroke();
    }
    c.fillStyle = "#7c4a21";
    c.beginPath(); c.arc(-4, 4, 5, 0, 7); c.arc(5, 5, 5, 0, 7); c.fill();
    c.restore();
  }
  function mapBush(c, x, y, s, tone) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = tone || "#2f8f46";
    [[-16, 0, 15], [0, -9, 19], [17, 0, 15], [0, 3, 17]].forEach(([bx, by, r]) => {
      c.beginPath(); c.arc(bx, by, r, 0, 7); c.fill();
    });
    c.fillStyle = "rgba(255,255,255,.16)";
    c.beginPath(); c.arc(-6, -14, 8, 0, 7); c.fill();
    c.restore();
  }
  function mapFlowers(c, x, y, seed) {
    const cols = ["#ff5d8f", "#ffd23f", "#ff8c42", "#c77dff", "#ffffff"];
    for (let i = 0; i < 6; i++) {
      const fx = x + (mapHash(seed, i) - 0.5) * 44, fy = y + (mapHash(seed, i + 9) - 0.5) * 18;
      c.fillStyle = cols[i % cols.length];
      for (let p = 0; p < 5; p++) {
        const a = p / 5 * Math.PI * 2;
        c.beginPath(); c.arc(fx + Math.cos(a) * 3.4, fy + Math.sin(a) * 3.4, 3, 0, 7); c.fill();
      }
      c.fillStyle = "#ffdf6b"; c.beginPath(); c.arc(fx, fy, 2.2, 0, 7); c.fill();
    }
  }
  function mapRock(c, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = "#9aa3a8";
    c.beginPath(); c.moveTo(-18, 8); c.lineTo(-10, -10); c.lineTo(4, -16); c.lineTo(17, -4); c.lineTo(19, 8); c.closePath(); c.fill();
    c.fillStyle = "#c3ccd1";
    c.beginPath(); c.moveTo(-10, -10); c.lineTo(4, -16); c.lineTo(8, -2); c.lineTo(-4, 2); c.closePath(); c.fill();
    c.fillStyle = "rgba(70,160,80,.55)";
    c.beginPath(); c.ellipse(2, -13, 9, 4, -0.2, 0, 7); c.fill();
    c.restore();
  }
  function mapBamboo(c, x, y, s, seed) {
    c.save(); c.translate(x, y); c.scale(s, s);
    for (let i = 0; i < 4; i++) {
      const bx = (i - 1.5) * 11, h = 74 + mapHash(seed, i) * 36;
      c.fillStyle = i % 2 ? "#57b34c" : "#6cc75a";
      c.fillRect(bx - 4, -h, 8, h);
      c.fillStyle = "#3f9440";
      for (let j = 1; j < 5; j++) c.fillRect(bx - 4.5, -h * j / 5, 9, 3);
      c.strokeStyle = "#37b85c"; c.lineWidth = 3.5; c.lineCap = "round";
      c.beginPath(); c.moveTo(bx, -h + 4); c.quadraticCurveTo(bx + 16, -h - 6, bx + 26, -h + 8); c.stroke();
      c.beginPath(); c.moveTo(bx, -h + 14); c.quadraticCurveTo(bx - 15, -h + 4, bx - 24, -h + 16); c.stroke();
    }
    c.restore();
  }
  function mapTotem(c, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s);
    const cols = ["#c96f3b", "#3ba7a0", "#c94f4f"];
    for (let i = 0; i < 3; i++) {
      const by = -i * 30;
      c.fillStyle = cols[i];
      c.beginPath(); c.roundRect(-17, by - 30, 34, 30, 6); c.fill();
      c.fillStyle = "rgba(0,0,0,.18)"; c.fillRect(-17, by - 6, 34, 6);
      c.fillStyle = "#fff3d6";
      c.beginPath(); c.arc(-7, by - 19, 4.5, 0, 7); c.arc(7, by - 19, 4.5, 0, 7); c.fill();
      c.fillStyle = "#33241a";
      c.beginPath(); c.arc(-7, by - 19, 2.2, 0, 7); c.arc(7, by - 19, 2.2, 0, 7); c.fill();
      c.strokeStyle = "#33241a"; c.lineWidth = 2.4;
      c.beginPath(); c.arc(0, by - 9, 6, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
    }
    c.restore();
  }
  function mapArch(c, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = "#c98a52";
    c.fillRect(-34, -64, 15, 64); c.fillRect(19, -64, 15, 64);
    c.beginPath(); c.arc(0, -64, 34, Math.PI, 0); c.lineTo(34, -50); c.arc(0, -50, 20, 0, Math.PI, true); c.lineTo(-34, -64); c.fill();
    c.fillStyle = "rgba(120,70,35,.5)";
    for (let i = 0; i < 5; i++) { c.fillRect(-34, -14 - i * 13, 15, 2.5); c.fillRect(19, -14 - i * 13, 15, 2.5); }
    c.fillStyle = "#37b85c";
    c.beginPath(); c.ellipse(-24, -88, 16, 7, -0.4, 0, 7); c.ellipse(20, -92, 18, 8, 0.3, 0, 7); c.fill();
    c.restore();
  }
  function mapTemple(c, x, y, s, golden) {
    c.save(); c.translate(x, y); c.scale(s, s);
    const stone = golden ? "#d9a441" : "#c98a52", dark = golden ? "#a87820" : "#9a6535";
    c.fillStyle = stone;
    c.fillRect(-46, -16, 92, 16); c.fillRect(-38, -32, 76, 16); c.fillRect(-30, -48, 60, 16);
    c.fillRect(-22, -92, 10, 44); c.fillRect(12, -92, 10, 44);
    c.fillRect(-30, -104, 60, 13);
    c.beginPath(); c.moveTo(-34, -104); c.lineTo(0, -126); c.lineTo(34, -104); c.closePath(); c.fill();
    c.fillStyle = dark;
    c.fillRect(-46, -18, 92, 3); c.fillRect(-38, -34, 76, 3); c.fillRect(-30, -50, 60, 3);
    c.fillStyle = "#4a2f18"; c.fillRect(-9, -88, 18, 40);
    c.fillStyle = "#37b85c";
    c.beginPath(); c.ellipse(-30, -100, 15, 6, -0.5, 0, 7); c.ellipse(28, -106, 14, 6, 0.4, 0, 7); c.fill();
    if (golden) { c.fillStyle = "#ffe66d"; c.beginPath(); c.arc(0, -128, 6, 0, 7); c.fill(); }
    c.restore();
  }
  function mapVolcano(c, x, y, s, time) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = "#7a6a63";
    c.beginPath(); c.moveTo(-95, 0); c.lineTo(-30, -108); c.lineTo(30, -108); c.lineTo(95, 0); c.closePath(); c.fill();
    c.fillStyle = "#8f7d74";
    c.beginPath(); c.moveTo(-30, -108); c.lineTo(0, -108); c.lineTo(24, 0); c.lineTo(-40, 0); c.closePath(); c.fill();
    c.fillStyle = "#ff6b35";
    c.beginPath(); c.ellipse(0, -108, 30, 9, 0, 0, 7); c.fill();
    c.fillStyle = "#ffb03a";
    c.beginPath(); c.ellipse(0, -109, 18, 6, 0, 0, 7); c.fill();
    c.strokeStyle = "#ff6b35"; c.lineWidth = 7; c.lineCap = "round";
    c.beginPath(); c.moveTo(6, -104); c.quadraticCurveTo(16, -70, 10, -34); c.stroke();
    c.lineWidth = 5;
    c.beginPath(); c.moveTo(-14, -102); c.quadraticCurveTo(-26, -76, -20, -48); c.stroke();
    c.fillStyle = "rgba(90,90,90,.5)";
    for (let i = 0; i < 4; i++) {
      const puff = (time * 0.14 + i * 0.25) % 1;
      c.globalAlpha = 0.5 * (1 - puff);
      c.beginPath(); c.arc(6 + puff * 26, -122 - puff * 52, 11 + puff * 15, 0, 7); c.fill();
    }
    c.globalAlpha = 1;
    c.fillStyle = "#2f8f46";
    c.beginPath(); c.ellipse(-70, -6, 34, 12, 0, 0, 7); c.ellipse(72, -5, 36, 12, 0, 0, 7); c.fill();
    c.restore();
  }
  function mapWaterfall(c, x, y, s, time) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = "#a97a4e";
    c.beginPath(); c.moveTo(-44, 46); c.lineTo(-40, -52); c.lineTo(40, -52); c.lineTo(46, 46); c.closePath(); c.fill();
    c.fillStyle = "#c98a52";
    c.beginPath(); c.moveTo(-40, -52); c.lineTo(0, -52); c.lineTo(-4, 46); c.lineTo(-44, 46); c.closePath(); c.fill();
    const grad = c.createLinearGradient(0, -52, 0, 46);
    grad.addColorStop(0, "#bdefff"); grad.addColorStop(1, "#3fa7d6");
    c.fillStyle = grad; c.fillRect(-17, -52, 34, 98);
    c.strokeStyle = "rgba(255,255,255,.75)"; c.lineWidth = 3; c.lineCap = "round";
    for (let i = 0; i < 4; i++) {
      const off = ((time * 46 + i * 27) % 92);
      c.beginPath(); c.moveTo(-11 + i * 7.5, -48 + off); c.lineTo(-11 + i * 7.5, -34 + off); c.stroke();
    }
    c.fillStyle = "#3fa7d6";
    c.beginPath(); c.ellipse(0, 50, 42, 11, 0, 0, 7); c.fill();
    c.fillStyle = "#63c3e8";
    c.beginPath(); c.ellipse(0, 48, 32, 8, 0, 0, 7); c.fill();
    c.fillStyle = "rgba(255,255,255,.9)";
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI;
      c.beginPath(); c.arc(Math.cos(a) * 24, 46 - Math.abs(Math.sin(a)) * 5, 6.5, 0, 7); c.fill();
    }
    c.fillStyle = "#37b85c";
    c.beginPath(); c.ellipse(-30, -54, 24, 9, -0.2, 0, 7); c.ellipse(28, -56, 26, 10, 0.2, 0, 7); c.fill();
    c.restore();
  }
  function mapGorillaStatue(c, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.fillStyle = "#8d979e";
    c.beginPath(); c.ellipse(0, -34, 30, 36, 0, 0, 7); c.fill();          // body
    c.beginPath(); c.arc(0, -82, 21, 0, 7); c.fill();                     // head
    c.beginPath(); c.ellipse(-34, -30, 11, 30, 0.35, 0, 7); c.fill();     // arms
    c.beginPath(); c.ellipse(34, -30, 11, 30, -0.35, 0, 7); c.fill();
    c.fillStyle = "#aeb8be";
    c.beginPath(); c.ellipse(0, -30, 18, 24, 0, 0, 7); c.fill();          // chest
    c.beginPath(); c.ellipse(0, -76, 13, 10, 0, 0, 7); c.fill();          // muzzle
    c.fillStyle = "#5c666d";
    c.beginPath(); c.arc(-7, -86, 3, 0, 7); c.arc(7, -86, 3, 0, 7); c.fill();
    c.fillRect(-13, -94, 26, 5);                                          // brow
    c.fillStyle = "rgba(70,160,80,.6)";
    c.beginPath(); c.ellipse(-8, -100, 13, 5, -0.3, 0, 7); c.fill();      // moss
    c.restore();
  }
  function mapSignpost(c, x, y, world, flip) {
    c.save(); c.translate(x, y);
    c.fillStyle = "#7c4a21"; c.fillRect(-4, -6, 8, 40);
    const label = `${world.icon} ${world.name}`;
    c.font = "900 15px 'Luckiest Guy',system-ui";
    const w = c.measureText(label).width + 26;
    const bx = flip ? -w + 6 : -6;
    c.fillStyle = "#9a6535";
    c.beginPath(); c.roundRect(bx, -44, w, 40, 8); c.fill();
    c.fillStyle = "#b57e46";
    c.beginPath(); c.roundRect(bx + 3, -41, w - 6, 34, 6); c.fill();
    c.strokeStyle = "rgba(90,55,25,.55)"; c.lineWidth = 2;
    c.beginPath(); c.moveTo(bx + 8, -24); c.lineTo(bx + w - 8, -24); c.stroke();
    c.fillStyle = "#fff3d6"; c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText(label, bx + w / 2, -23);
    c.fillStyle = "#37b85c";
    c.beginPath(); c.ellipse(bx + 10, -46, 12, 5, -0.5, 0, 7); c.fill();
    c.restore();
  }
  function mapStar(c, x, y, r, filled) {
    c.save(); c.translate(x, y);
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const rr = i % 2 ? r * 0.48 : r;
      if (i === 0) c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    c.closePath();
    if (filled) {
      const g = c.createLinearGradient(0, -r, 0, r);
      g.addColorStop(0, "#ffe66d"); g.addColorStop(1, "#f5a623");
      c.fillStyle = g; c.fill();
      c.strokeStyle = "#b87700"; c.lineWidth = 1.6; c.stroke();
    } else {
      c.fillStyle = "rgba(60,50,30,.35)"; c.fill();
      c.strokeStyle = "rgba(255,240,200,.65)"; c.lineWidth = 1.4; c.stroke();
    }
    c.restore();
  }
  function mapPadlock(c, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s);
    c.strokeStyle = "#8a8f96"; c.lineWidth = 4;
    c.beginPath(); c.arc(0, -3, 7, Math.PI, 0); c.stroke();
    const g = c.createLinearGradient(0, -2, 0, 14);
    g.addColorStop(0, "#ffd23f"); g.addColorStop(1, "#e08a00");
    c.fillStyle = g;
    c.beginPath(); c.roundRect(-10, -3, 20, 17, 4); c.fill();
    c.fillStyle = "#7a4d00";
    c.beginPath(); c.arc(0, 4, 3, 0, 7); c.fill();
    c.fillRect(-1.6, 4, 3.2, 6);
    c.restore();
  }
  // The explorer: safari hat, backpack, walk cycle with swinging
  // arms/legs, body bob and lean; idle bounce + blink.
  function drawExplorer(c, x, y, time) {
    const walking = !!mapWalk && mapWalk.delay <= 0;
    const pickT = mapPickup ? clamp(mapPickup.t, 0, 1) : 0;
    const crouch = mapPickup ? Math.sin(Math.min(1, pickT / 0.42) * Math.PI) : 0;
    const lift = mapPickup ? clamp((pickT - 0.42) / 0.3, 0, 1) : 0;
    const bob = reducedMotion ? 0 : walking ? Math.abs(Math.sin(figPhase)) * 3.2 : Math.sin(time * 2.4) * 1.6;
    const swing = walking && !reducedMotion ? Math.sin(figPhase) : 0;
    const blink = (time % 3.4) > 3.26;
    c.save();
    c.translate(x, y);
    c.fillStyle = "rgba(30,60,30,.30)";
    c.beginPath(); c.ellipse(0, 3, 17, 5, 0, 0, 7); c.fill();
    c.scale(figDir * 1.12, 1.12);
    c.translate(0, -bob + crouch * 8);
    c.rotate(walking ? 0.07 : crouch * 0.16 + Math.sin(time * 2.4) * 0.02);
    // backpack (behind)
    c.fillStyle = "#c96f3b";
    c.beginPath(); c.roundRect(-19, -44, 13, 24, 5); c.fill();
    c.fillStyle = "#a8542a"; c.fillRect(-19, -44, 13, 7);
    c.fillStyle = "#ffd23f"; c.fillRect(-16, -30, 7, 5);
    // legs + boots
    const legSwing = swing * 11;
    [[-1, legSwing], [1, -legSwing]].forEach(([side, sw]) => {
      const hipX = side * 5, footX = side * 6 + sw, footY = -2 - Math.max(0, sw * side) * 0.22;
      c.strokeStyle = "#f2c184"; c.lineWidth = 7; c.lineCap = "round";
      c.beginPath(); c.moveTo(hipX, -22); c.lineTo((hipX + footX) / 2 + 2, -12); c.lineTo(footX, footY - 3); c.stroke();
      c.fillStyle = "#6b4423";
      c.beginPath(); c.roundRect(footX - 4, footY - 6, 13, 6.5, 3); c.fill();
    });
    // shorts + torso jacket
    c.fillStyle = "#7a8c3f";
    c.beginPath(); c.roundRect(-11, -30, 22, 12, 4); c.fill();
    const jacket = c.createLinearGradient(0, -52, 0, -28);
    jacket.addColorStop(0, "#5da24a"); jacket.addColorStop(1, "#3f7d36");
    c.fillStyle = jacket;
    c.beginPath(); c.roundRect(-12, -52, 24, 26, 7); c.fill();
    c.fillStyle = "#f7e3b0"; c.fillRect(-3, -52, 7, 24);       // shirt V
    c.fillStyle = "#8a5a33"; c.fillRect(-12, -31, 24, 4.5);    // belt
    c.fillStyle = "#ffd23f"; c.fillRect(-3, -31, 6, 4.5);
    // arms (swing opposite to legs; reach down then overhead in pickup)
    [[-1, -swing], [1, swing]].forEach(([side, sw]) => {
      const shX = side * 11;
      let handX = side * 13 + sw * 9, handY = -27 - Math.abs(sw) * 3;
      if (mapPickup) {
        handX = side * (13 - lift * 4);
        handY = -27 + crouch * 14 - lift * 62;
      }
      c.strokeStyle = "#4c8a3e"; c.lineWidth = 7.5; c.lineCap = "round";
      c.beginPath(); c.moveTo(shX, -48); c.lineTo((shX + handX) / 2 + side * 2, -38); c.stroke();
      c.strokeStyle = "#f2c184"; c.lineWidth = 6;
      c.beginPath(); c.moveTo((shX + handX) / 2 + side * 2, -38); c.lineTo(handX, handY); c.stroke();
      c.fillStyle = "#f2c184";
      c.beginPath(); c.arc(handX, handY, 4, 0, 7); c.fill();
    });
    // head
    c.fillStyle = "#f7c98d";
    c.beginPath(); c.arc(1, -61, 12.5, 0, 7); c.fill();
    c.beginPath(); c.arc(-10, -60, 4, 0, 7); c.fill();        // ear
    c.fillStyle = "#e8a86b";
    c.beginPath(); c.arc(12.5, -59, 3.2, 0, 7); c.fill();     // nose
    c.fillStyle = "rgba(255,130,120,.55)";
    c.beginPath(); c.arc(7, -55, 3.6, 0, 7); c.fill();        // cheek
    if (blink) {
      c.strokeStyle = "#33241a"; c.lineWidth = 2;
      c.beginPath(); c.moveTo(4, -62); c.lineTo(9, -62); c.stroke();
    } else {
      c.fillStyle = "#33241a";
      c.beginPath(); c.arc(6.5, -62, 2.1, 0, 7); c.fill();
      c.fillStyle = "#fff";
      c.beginPath(); c.arc(7.2, -62.8, 0.8, 0, 7); c.fill();
    }
    c.strokeStyle = "#a8542a"; c.lineWidth = 2; c.lineCap = "round";
    c.beginPath(); c.arc(6, -56.5, 4.2, 0.15 * Math.PI, 0.75 * Math.PI); c.stroke();
    // safari hat
    c.fillStyle = "#d9b36c";
    c.beginPath(); c.ellipse(0, -70, 19, 5.5, -0.06, 0, 7); c.fill();
    c.fillStyle = "#e8c87e";
    c.beginPath(); c.arc(0, -70, 11.5, Math.PI, 0); c.lineTo(11.5, -70); c.closePath(); c.fill();
    c.fillStyle = "#8a5a33"; c.fillRect(-11.5, -74, 23, 4.5);
    c.fillStyle = "#37b85c";
    c.beginPath(); c.ellipse(-13, -76, 6, 2.6, -0.7, 0, 7); c.fill(); // leaf in hat
    if (mapPickup && lift > 0) {
      // chest held overhead, sparkles bursting (v60)
      const cy = -58 - lift * 40 + Math.sin(time * 6) * 1.5;
      c.font = "34px 'Luckiest Guy',system-ui"; c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText("🎁", 0, cy);
      c.font = "15px 'Luckiest Guy',system-ui";
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * Math.PI * 2 + time * 2.4;
        const rr = 24 + Math.sin(time * 5 + i * 1.7) * 6;
        c.globalAlpha = 0.55 + 0.45 * Math.sin(time * 7 + i * 2.3);
        c.fillText("✨", Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.7);
      }
      c.globalAlpha = 1;
    }
    c.restore();
  }

  function drawMapNode(c, n, time) {
    const p = mapNode(n);
    const y = p.y - mapScroll;
    if (y < -90 || y > mapH + 90) return;
    let x = p.x;
    if (mapShake && mapShake.level === n) x += Math.sin(mapShake.t * 46) * 5 * (1 - mapShake.t / 0.55);
    const locked = n > mapUnlocked;
    const done = !!mapStars[n];
    const current = n === mapCurrentLevel();
    const bossNode = n % 5 === 0;
    const r = bossNode ? 33 : 29;
    // ground shadow + stone base ring (reference pedestal)
    c.fillStyle = "rgba(40,80,40,.35)";
    c.beginPath(); c.ellipse(x, y + r * 0.72, r * 1.18, r * 0.34, 0, 0, 7); c.fill();
    c.fillStyle = locked ? "#8d979e" : "#c97b4a";
    c.beginPath(); c.ellipse(x, y + r * 0.58, r * 1.12, r * 0.36, 0, 0, 7); c.fill();
    c.fillStyle = locked ? "#a7b0b6" : "#e09a5f";
    c.beginPath(); c.ellipse(x, y + r * 0.5, r * 1.12, r * 0.36, 0, 0, 7); c.fill();
    if (current && !reducedMotion) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 4.2);
      const glow = c.createRadialGradient(x, y, r * 0.4, x, y, r * (1.9 + pulse * 0.35));
      glow.addColorStop(0, `rgba(255,214,64,${0.5 + pulse * 0.25})`);
      glow.addColorStop(1, "rgba(255,214,64,0)");
      c.fillStyle = glow;
      c.beginPath(); c.arc(x, y, r * 2.3, 0, 7); c.fill();
    }
    if (mapInfoLevel === n && !reducedMotion) { // v76 tap info pulse
      const age = (performance.now() - mapInfoAt) / 1000;
      if (age < 1.1) {
        const t = age / 1.1;
        c.strokeStyle = `rgba(255,230,109,${0.9 * (1 - t)})`;
        c.lineWidth = 3.5;
        c.beginPath(); c.arc(x, y, r * (1.15 + t * 0.85), 0, 7); c.stroke();
      }
    }
    // coin / stone disc
    const coin = c.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.2, x, y, r * 1.05);
    if (locked) { coin.addColorStop(0, "#c9d1d6"); coin.addColorStop(0.7, "#98a2a9"); coin.addColorStop(1, "#77828a"); }
    else { coin.addColorStop(0, "#ffe98a"); coin.addColorStop(0.55, "#ffc93f"); coin.addColorStop(1, "#e08a00"); }
    c.fillStyle = coin;
    c.beginPath(); c.ellipse(x, y, r, r * 0.88, 0, 0, 7); c.fill();
    c.strokeStyle = locked ? "#66727a" : "#b87700"; c.lineWidth = 3;
    c.beginPath(); c.ellipse(x, y, r - 1.5, r * 0.88 - 1.5, 0, 0, 7); c.stroke();
    c.strokeStyle = locked ? "rgba(255,255,255,.35)" : "rgba(255,244,190,.8)"; c.lineWidth = 2;
    c.beginPath(); c.ellipse(x, y, r * 0.78, r * 0.68, 0, 0, 7); c.stroke();
    if (!locked) { // coin rim ticks
      c.strokeStyle = "rgba(184,119,0,.55)"; c.lineWidth = 2.4;
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * Math.PI * 2;
        c.beginPath();
        c.moveTo(x + Math.cos(a) * r * 0.88, y + Math.sin(a) * r * 0.78);
        c.lineTo(x + Math.cos(a) * r * 0.97, y + Math.sin(a) * r * 0.86);
        c.stroke();
      }
    }
    c.fillStyle = locked ? "#5c666d" : "#8a5200";
    c.font = `1000 ${n >= 100 ? 21 : 25}px 'Luckiest Guy',system-ui`;
    c.textAlign = "center"; c.textBaseline = "middle";
    c.fillText(String(n), x, y + 1);
    if (bossNode) {
      c.fillStyle = "rgba(255,247,224,.95)";
      c.beginPath(); c.arc(x - r * 0.88, y - r * 0.72, 14, 0, 7); c.fill();
      c.strokeStyle = "#b87700"; c.lineWidth = 2;
      c.beginPath(); c.arc(x - r * 0.88, y - r * 0.72, 14, 0, 7); c.stroke();
      c.font = "19px 'Luckiest Guy',system-ui";
      c.fillText("🦍", x - r * 0.88, y - r * 0.72 + 1);
    }
    if (done) {
      let pop = 1;
      if (mapPopLevel === n) {
        const age = (performance.now() - mapPopAt) / 1000;
        pop = age < 0.45 ? 0.3 + (age / 0.45) * 0.95 : 1.25 - Math.min(0.25, (age - 0.45) * 0.8);
      }
      const earned = mapStars[n] || 0;
      for (let i = 0; i < 3; i++) {
        mapStar(c, x + (i - 1) * 21, y - r - 13 - (i === 1 ? 5 : 0), 10.5 * pop, i < earned);
      }
      // green check badge
      c.fillStyle = "#2ecc71";
      c.beginPath(); c.arc(x + r * 0.78, y + r * 0.55, 11.5 * pop, 0, 7); c.fill();
      c.strokeStyle = "#fff"; c.lineWidth = 2.4;
      c.beginPath(); c.arc(x + r * 0.78, y + r * 0.55, 11.5 * pop, 0, 7); c.stroke();
      c.strokeStyle = "#fff"; c.lineWidth = 3.4; c.lineCap = "round"; c.lineJoin = "round";
      c.beginPath();
      c.moveTo(x + r * 0.78 - 5.5 * pop, y + r * 0.55);
      c.lineTo(x + r * 0.78 - 1.5 * pop, y + r * 0.55 + 4.5 * pop);
      c.lineTo(x + r * 0.78 + 6 * pop, y + r * 0.55 - 5 * pop);
      c.stroke();
    }
    if (locked) mapPadlock(c, x + r * 0.72, y + r * 0.5, 1.05);
    if (current) {
      const bounce = reducedMotion ? 0 : Math.sin(time * 3.6) * 3;
      const by = y - r - 34 + bounce;
      c.font = "1000 14px 'Luckiest Guy',system-ui";
      const w = c.measureText("NEXT").width + 24;
      c.fillStyle = "#fff7e0";
      c.beginPath(); c.roundRect(x - w / 2, by - 14, w, 27, 9); c.fill();
      c.strokeStyle = "#e08a00"; c.lineWidth = 2.4;
      c.beginPath(); c.roundRect(x - w / 2, by - 14, w, 27, 9); c.stroke();
      c.fillStyle = "#fff7e0";
      c.beginPath(); c.moveTo(x - 7, by + 12); c.lineTo(x + 7, by + 12); c.lineTo(x, by + 22); c.closePath(); c.fill();
      c.fillStyle = "#b87700";
      c.fillText("NEXT", x, by + 0.5);
    }
  }

  // v60: gift chest ON the path between boss node and next node.
  function drawMapChest(c, bossLevel, time) {
    if (mapPickup && mapPickup.boss === bossLevel && mapPickup.t >= 0.42) return; // held overhead
    const cp = chestPos(bossLevel);
    const y = cp.y - mapScroll;
    if (y < -70 || y > mapH + 70) return;
    const claimed = chestClaimed(bossLevel);
    const claimable = !claimed && !!mapStars[bossLevel] && (bossLevel >= LEVELS.length || mapUnlocked > bossLevel); // v78: reached = boss done AND past it
    c.save();
    // stone plinth so it sits on the path
    c.fillStyle = "rgba(40,80,40,.35)";
    c.beginPath(); c.ellipse(cp.x, y + 17, 25, 8, 0, 0, 7); c.fill();
    c.fillStyle = "#cbb083";
    c.beginPath(); c.ellipse(cp.x, y + 14, 23, 7.5, 0, 0, 7); c.fill();
    if (claimable && !reducedMotion) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 4.5);
      const glow = c.createRadialGradient(cp.x, y, 4, cp.x, y, 36 + pulse * 11);
      glow.addColorStop(0, `rgba(255,214,64,${0.55 + pulse * 0.3})`);
      glow.addColorStop(1, "rgba(255,214,64,0)");
      c.fillStyle = glow;
      c.beginPath(); c.arc(cp.x, y, 48, 0, 7); c.fill();
    }
    c.globalAlpha = claimed ? 0.4 : claimable ? 1 : 0.6;
    c.font = `${bossLevel % 25 === 0 ? 42 : 35}px 'Luckiest Guy',system-ui`;
    c.textAlign = "center"; c.textBaseline = "middle";
    const bob = claimable && !reducedMotion ? Math.sin(time * 4.5) * 3 : 0;
    const crouchDip = (mapPickup && mapPickup.boss === bossLevel)
      ? Math.sin(Math.min(1, mapPickup.t / 0.42) * Math.PI) * 3 : 0;
    c.fillText(claimed ? "📦" : "🎁", cp.x, y + bob + crouchDip);
    c.restore();
  }

  function drawMap(time) {
    const c = mapCtx;
    c.setTransform(mapDpr, 0, 0, mapDpr, 0, 0);
    const centerLevel = clamp(Math.round(LEVELS.length - (mapScroll + mapH / 2 - MAP_TOP) / MAP_DY), 1, LEVELS.length);
    const worldIdx = Math.floor((centerLevel - 1) / 25);
    const pal = MAP_WORLDS[worldIdx];
    // grass backdrop
    const bg = c.createLinearGradient(0, 0, 0, mapH);
    bg.addColorStop(0, pal[0]); bg.addColorStop(1, pal[1]);
    c.fillStyle = bg; c.fillRect(0, 0, mapW, mapH);
    // visible level range
    const topLevel = clamp(Math.ceil(LEVELS.length - (mapScroll - 160 - MAP_TOP) / MAP_DY), 1, LEVELS.length);
    const botLevel = clamp(Math.floor(LEVELS.length - (mapScroll + mapH + 160 - MAP_TOP) / MAP_DY), 1, LEVELS.length);
    // grass patches + cliff strata
    for (let n = botLevel; n <= topLevel; n++) {
      for (let k = 0; k < 3; k++) {
        const px = mapHash(n, k * 3 + 40) * mapW;
        const py = mapNode(n).y + (mapHash(n, k + 50) - 0.5) * MAP_DY - mapScroll;
        c.fillStyle = k % 2 ? "rgba(255,255,220,.10)" : "rgba(20,90,40,.14)";
        c.beginPath(); c.ellipse(px, py, 46 + mapHash(n, k + 60) * 60, 17 + mapHash(n, k + 70) * 16, mapHash(n, k) * 0.8, 0, 7); c.fill();
      }
      if (n % 4 === 0) { // cliff band on alternating side
        const side = (n / 4) % 2 === 0 ? 0 : 1;
        const cy = mapNode(n).y - mapScroll;
        c.fillStyle = "#b57e46";
        c.beginPath();
        const cx0 = side ? mapW : 0, dir = side ? -1 : 1;
        c.moveTo(cx0, cy - 58);
        c.lineTo(cx0 + dir * (44 + mapHash(n, 3) * 30), cy - 30);
        c.lineTo(cx0 + dir * (34 + mapHash(n, 4) * 26), cy + 34);
        c.lineTo(cx0, cy + 62);
        c.closePath(); c.fill();
        c.strokeStyle = "rgba(120,70,35,.5)"; c.lineWidth = 3;
        for (let i = 0; i < 3; i++) {
          c.beginPath();
          c.moveTo(cx0, cy - 26 + i * 30);
          c.lineTo(cx0 + dir * (40 + mapHash(n, i + 5) * 24), cy - 16 + i * 30);
          c.stroke();
        }
        c.fillStyle = "#57b34c";
        c.beginPath(); c.ellipse(cx0 + dir * 26, cy - 52, 34, 10, dir * 0.25, 0, 7); c.fill();
      }
    }
    // river (behind path, crosses it here and there)
    const riverX = (wy) => mapW / 2 + Math.sin(wy * 0.0019 + 1.7) * mapW * 0.42;
    c.lineCap = "round"; c.lineJoin = "round";
    for (const [width, color] of [[58, "#2e7fb8"], [48, "#3fa7d6"], [32, "#63c3e8"]]) {
      c.strokeStyle = color; c.lineWidth = width;
      c.beginPath();
      for (let sy = -60; sy <= mapH + 60; sy += 42) {
        const wx = riverX(sy + mapScroll);
        if (sy === -60) c.moveTo(wx, sy); else c.lineTo(wx, sy);
      }
      c.stroke();
    }
    c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 3;
    for (let i = 0; i < 9; i++) {
      const sy = ((i * 137 + time * 26) % (mapH + 120)) - 60;
      const wx = riverX(sy + mapScroll) + (mapHash(i, 7) - 0.5) * 34;
      c.beginPath(); c.moveTo(wx - 12, sy); c.quadraticCurveTo(wx, sy + 5, wx + 12, sy); c.stroke();
    }
    // scenery (behind path), deterministic per level, kept off the path
    for (let n = botLevel; n <= topLevel; n++) {
      const wi = Math.floor((n - 1) / 25);
      const nodeP = mapNode(n);
      for (let k = 0; k < 5; k++) {
        const h1 = mapHash(n * 7 + k, 11), h2 = mapHash(n * 7 + k, 23), h3 = mapHash(n * 7 + k, 37);
        let sx = 24 + h1 * (mapW - 48);
        const sy = nodeP.y + (h2 - 0.5) * MAP_DY * 1.15 - mapScroll;
        if (sy < -110 || sy > mapH + 110) continue;
        const pathX = mapPosAt(clamp(n + (h2 - 0.5), 1, LEVELS.length)).x;
        if (Math.abs(sx - pathX) < 82) sx = clamp(sx < pathX ? pathX - 86 - h3 * 36 : pathX + 86 + h3 * 36, 20, mapW - 20);
        if (Math.abs(sx - riverX(sy + mapScroll)) < 44) continue; // not in the river
        const s = 0.75 + h3 * 0.55;
        if (wi === 1 && k < 2) mapBamboo(c, sx, sy + 26, s, n * 7 + k);
        else if (wi === 3 && k === 0 && n % 3 === 0) mapTotem(c, sx, sy + 30, s * 0.95);
        else if (wi === 3 && k === 1 && n % 5 === 2) mapArch(c, sx, sy + 34, s * 0.8);
        else if (wi === 5 && k === 0 && n % 4 === 1) mapGorillaStatue(c, sx, sy + 34, s * 0.8);
        else if (h3 < 0.34) mapPalm(c, sx, sy + 30, s, sx < mapW / 2 ? 1 : -1);
        else if (h3 < 0.58) mapBush(c, sx, sy + 12, s, wi === 4 ? "#2c6e4a" : "#2f8f46");
        else if (h3 < 0.76) mapFlowers(c, sx, sy + 8, n * 7 + k);
        else if (h3 < 0.9) mapRock(c, sx, sy + 10, s);
        else mapBush(c, sx, sy + 12, s * 0.8, "#57b34c");
      }
      // world landmarks
      const sideX = nodeP.x < mapW / 2 ? mapW - 62 : 62;
      const ny = nodeP.y - mapScroll;
      if (n % 25 === 13 && wi !== 4) mapWaterfall(c, sideX, ny, 0.92, time);
      if (wi === 6 && n % 25 === 13) { // rainbow over the falls
        const cols = ["#ff5d5d", "#ffb03a", "#ffd23f", "#57d95e", "#3fa7d6", "#9d6bff"];
        cols.forEach((col, i) => {
          c.strokeStyle = col; c.lineWidth = 7; c.globalAlpha = 0.75;
          c.beginPath(); c.arc(sideX, ny + 34, 74 - i * 7.5, Math.PI, 0); c.stroke();
        });
        c.globalAlpha = 1;
      }
      if (wi === 7 && (n === 188 || n === 197)) mapTemple(c, sideX, ny + 30, 0.95, n === 197);
      if (wi === 3 && n % 25 === 20) mapTemple(c, sideX, ny + 30, 0.85, false);
    }
    // volcano + golden temple crown above level 200
    const topY = mapNode(200).y - mapScroll;
    if (topY > -320) {
      mapVolcano(c, mapW * 0.78, topY - 96, 0.92, time);
      mapTemple(c, mapW * 0.2, topY - 66, 0.9, true);
    }
    // wooden bridges where the path crosses the river
    for (let n = botLevel; n < topLevel; n++) {
      if (n % 9 !== 4) continue;
      const p = mapPosAt(n + 0.5);
      const y = p.y - mapScroll;
      if (y < -60 || y > mapH + 60) continue;
      const q = mapPosAt(n + 0.62);
      const ang = Math.atan2(q.y - p.y, q.x - p.x);
      c.save(); c.translate(p.x, y); c.rotate(ang);
      c.fillStyle = "#8a5a33";
      for (let i = -3; i <= 3; i++) c.fillRect(i * 15 - 6, -27, 12, 54);
      c.fillStyle = "#a06a3a";
      c.fillRect(-52, -29, 104, 6); c.fillRect(-52, 23, 104, 6);
      c.strokeStyle = "#6b4423"; c.lineWidth = 3.4;
      c.beginPath(); c.moveTo(-52, -33); c.quadraticCurveTo(0, -24, 52, -33); c.stroke();
      c.beginPath(); c.moveTo(-52, 33); c.quadraticCurveTo(0, 24, 52, 33); c.stroke();
      c.restore();
    }
    // winding stone path
    const f0 = Math.max(1, botLevel - 1), f1 = Math.min(LEVELS.length, topLevel + 1);
    const pathStroke = (width, color) => {
      c.strokeStyle = color; c.lineWidth = width;
      c.beginPath();
      for (let f = f0; f <= f1 + 0.001; f += 0.07) {
        const p = mapPosAt(f);
        if (f === f0) c.moveTo(p.x, p.y - mapScroll); else c.lineTo(p.x, p.y - mapScroll);
      }
      c.stroke();
    };
    pathStroke(52, "rgba(90,60,35,.45)");
    pathStroke(46, "#d9b98a");
    pathStroke(38, "#e8cf9f");
    // stepping stones
    for (let f = Math.ceil(f0 * 4) / 4; f <= f1; f += 0.25) {
      const p = mapPosAt(f), q = mapPosAt(Math.min(LEVELS.length, f + 0.06));
      const ang = Math.atan2(q.y - p.y, q.x - p.x);
      const off = (Math.round(f * 4) % 2 ? 7 : -7);
      const sx = p.x + Math.cos(ang + Math.PI / 2) * off;
      const sy = p.y - mapScroll + Math.sin(ang + Math.PI / 2) * off;
      c.save(); c.translate(sx, sy); c.rotate(ang);
      c.fillStyle = Math.round(f * 4) % 2 ? "#cbb083" : "#e2c491";
      c.beginPath(); c.ellipse(0, 0, 15, 10.5, 0, 0, 7); c.fill();
      c.strokeStyle = "rgba(140,105,60,.55)"; c.lineWidth = 2;
      c.beginPath(); c.ellipse(0, 0, 15, 10.5, 0, 0, 7); c.stroke();
      c.restore();
    }
    // glowing dashed guide: explorer -> destination / NEXT node
    const guideTo = mapWalk ? mapWalk.to : mapCurrentLevel();
    if (guideTo && Math.abs(guideTo - figFloat) > 0.03) {
      const a = Math.min(figFloat, guideTo), b = Math.max(figFloat, guideTo);
      c.save();
      c.strokeStyle = "rgba(255,214,64,.95)"; c.lineWidth = 5;
      c.setLineDash([2, 13]); c.lineCap = "round";
      c.lineDashOffset = reducedMotion ? 0 : -time * 46;
      c.shadowColor = "rgba(255,190,40,.9)"; c.shadowBlur = 9;
      c.beginPath();
      for (let f = a; f <= b + 0.001; f += 0.05) {
        const p = mapPosAt(f);
        if (f === a) c.moveTo(p.x, p.y - mapScroll); else c.lineTo(p.x, p.y - mapScroll);
      }
      c.stroke();
      c.restore();
    }
    // world signposts
    for (let wi = 0; wi < WORLDS.length; wi++) {
      const n = wi * 25 + 1;
      if (n < botLevel - 1 || n > topLevel + 1) continue;
      const p = mapNode(n);
      const flip = p.x > mapW / 2;
      mapSignpost(c, clamp(p.x + (flip ? -52 : 52), 58, mapW - 58), p.y - mapScroll + 26, WORLDS[wi], flip);
    }
    // nodes, then chests on the path between boss and next node (v60)
    for (let n = botLevel; n <= topLevel; n++) drawMapNode(c, n, time);
    for (let b = 5; b <= LEVELS.length; b += 5) {
      if (b >= botLevel - 1 && b <= topLevel + 1) drawMapChest(c, b, time);
    }
    // explorer
    const figP = mapPosAt(figFloat);
    drawExplorer(c, figP.x + figOffsetX, figP.y - mapScroll + 16, time);
    if (mapPickup && mapPickup.t < 0.42) {
      // chest in front of his feet while he crouches to grab it (v60)
      c.save();
      c.font = "35px 'Luckiest Guy',system-ui"; c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText("🎁", figP.x + figOffsetX, figP.y - mapScroll + 8);
      c.restore();
    }
    // dusk tint + fireflies (Firefly Hollow; faint elsewhere)
    if (mapDusk > 0.02) {
      c.fillStyle = `rgba(18,28,74,${mapDusk * 0.34})`;
      c.fillRect(0, 0, mapW, mapH);
    }
    const flyAlpha = 0.25 + mapDusk * 0.75;
    for (let i = 0; i < 26; i++) {
      const fx = (mapHash(i, 91) * mapW + Math.sin(time * 0.7 + i * 2.1) * 16 + mapW) % mapW;
      const fy = (mapHash(i, 97) * mapH + Math.cos(time * 0.55 + i * 1.7) * 13 + mapH) % mapH;
      const tw = reducedMotion ? 0.8 : 0.45 + 0.55 * Math.abs(Math.sin(time * 1.8 + i * 2.7));
      c.fillStyle = `rgba(255,240,150,${flyAlpha * tw})`;
      c.beginPath(); c.arc(fx, fy, 2.4, 0, 7); c.fill();
      c.fillStyle = `rgba(255,240,150,${flyAlpha * tw * 0.25})`;
      c.beginPath(); c.arc(fx, fy, 6.5, 0, 7); c.fill();
    }
    // foreground corner leaves (reference framing, kept off the path)
    c.fillStyle = "rgba(24,92,46,.9)";
    [[-8, -6, 0.7], [mapW + 8, -6, -0.7], [-8, mapH + 6, 2.4], [mapW + 8, mapH + 6, -2.4]].forEach(([lx, ly, rot]) => {
      c.save(); c.translate(lx, ly); c.rotate(rot);
      for (let i = 0; i < 4; i++) {
        c.save(); c.rotate(i * 0.42 - 0.6);
        c.beginPath(); c.ellipse(34, 0, 38, 11, 0, 0, 7); c.fill();
        c.restore();
      }
      c.restore();
    });
  }
  let remoteScores = [];
  let remoteBoard = "classic";
  let remotePeriod = "all";
  const BOARD_MODES = {
    classic: ["normal", "daily", "custom", "name"],
    ranked: ["ranked"],
    blitz: ["blitz"]
  };
  function countryFlag(code) {
    if (!code || !/^[A-Z]{2}$/.test(code)) return "";
    return String.fromCodePoint(...[...code].map((ch) => 0x1F1E6 + ch.charCodeAt(0) - 65)) + " ";
  }
  function leaderboardHTML(limit, board = "classic", period = "all") {
    const local = loadJSON("letter-breaker-scores", [])
      .filter((row) => BOARD_MODES[board].includes(row.mode || "normal"))
      .filter((row) => period !== "weekly" || row.week === weekKey());
    const remote = (board === remoteBoard && period === remotePeriod) ? remoteScores : [];
    const byId = new Map();
    // Remote row wins (it carries the country flag); local fills gaps.
    [...local, ...remote].forEach((row) => {
      const key = String(row.id || `${row.name}-${row.score}-${row.date || row.at || ""}`);
      const prev = byId.get(key);
      byId.set(key, prev ? { ...prev, ...row, country: row.country || prev.country } : row);
    });
    const scores = [...byId.values()].sort((a, b) => b.score - a.score);
    const medals = ["🥇", "🥈", "🥉"];
    if (!scores.length) {
      return period === "weekly"
        ? "<p>No scores this week yet — be the first! 👑</p>"
        : "<p>No scores yet — play a game!</p>";
    }
    return scores.slice(0, limit || 10).map((row, i) =>
      `<div class="lb-row${String(row.id) === String(lastScoreId) ? " me" : ""}"><span>${medals[i] || `#${i + 1}`} ${countryFlag(row.country)}${escapeHTML(sanitizeName(row.name) || "Player")}${board === "blitz" ? ` · ${escapeHTML(row.level)} fields` : ` · Lv ${escapeHTML(row.level)}`}</span><span>${Number(row.score).toLocaleString("en-US")}</span></div>`).join("");
  }
  async function refreshRemoteScores(board, period) {
    remoteBoard = board;
    remotePeriod = period;
    remoteScores = [];
    if (!API_BASE || typeof fetch !== "function") return;
    try {
      const res = await fetch(`${API_BASE}/leaderboard?mode=${board}&period=${period}&limit=20`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.scores)) remoteScores = data.scores;
      }
    } catch (e) { /* local leaderboard still works */ }
  }
  function openScores(board = "classic", period = "all", skipFetch = false) {
    const dailyBest = loadJSON("letter-breaker-daily-" + jerusalemDate(), 0);
    const boardTabs = [["classic", "🧱 Classic"], ["ranked", "🏆 Ranked"], ["blitz", "⚡ Blitz"]]
      .map(([key, label]) => `<button class="tab-btn${key === board ? " active" : ""}" data-board="${key}">${label}</button>`).join("");
    const periodTabs = [["all", "👑 All-time"], ["weekly", "📅 This week"]]
      .map(([key, label]) => `<button class="tab-btn${key === period ? " active" : ""}" data-period="${key}">${label}</button>`).join("");
    openPanel("LEADERBOARDS", "👑 Leaderboards",
      `<div class="name-row"><input id="nameInput" maxlength="14" value="${escapeHTML(playerName())}" placeholder="Your name" aria-label="Your name"><button id="nameDice2" class="secondary dice-btn" type="button" aria-label="Random name">🎲</button><button id="nameSave" class="secondary" type="button">Save</button></div>`
      + `<div class="tab-row">${boardTabs}</div><div class="tab-row">${periodTabs}</div>`
      + `<p class="lb-sub">${period === "weekly" ? "Weekly board resets Sunday 00:00 (Jerusalem)" : "All-time best scores"}</p>`
      + leaderboardHTML(10, board, period)
      + `<p>📅 Today's daily best: <strong>${dailyBest ? dailyBest.toLocaleString("en-US") : "—"}</strong></p>`);
    panelBody.querySelectorAll("[data-board]").forEach((btn) =>
      btn.addEventListener("click", () => openScores(btn.dataset.board, period)));
    panelBody.querySelectorAll("[data-period]").forEach((btn) =>
      btn.addEventListener("click", () => openScores(board, btn.dataset.period)));
    if (!skipFetch) {
      refreshRemoteScores(board, period).then(() => {
        if (!panel.classList.contains("hidden") && panelTitle.textContent.includes("Leaderboard")
            && remoteBoard === board && remotePeriod === period) {
          // Re-render once with remote rows (skipFetch stops a refresh loop).
          openScores(board, period, true);
        }
      });
    }
    const save = document.getElementById("nameSave");
    if (save) save.addEventListener("click", () => {
      const input = document.getElementById("nameInput");
      const name = setPlayerName(input.value);
      showToast(`👋 Hi ${name}!`);
      openScores(board, period);
    });
    const dice = document.getElementById("nameDice2");
    if (dice) dice.addEventListener("click", () => {
      const name = rerollPlayerName();
      showToast(`🎲 You're ${name} now!`);
      openScores(board, period);
    });
  }

  // ---- Missions & achievements panel ----
  function openMissions() {
    const state = missionState();
    const missions = missionsForDate(state.date);
    const missionRows = missions.map((mission) => {
      const progress = Math.min(state.progress[mission.metric] || 0, mission.target);
      const done = state.done.includes(mission.id);
      return `<div class="mission-row${done ? " done" : ""}">
        <div class="mission-head"><span>${mission.icon} ${escapeHTML(mission.text)}</span><span class="prog">${done ? "✓ done" : `${progress.toLocaleString("en-US")}/${mission.target.toLocaleString("en-US")}`}</span></div>
        <div class="mission-bar"><i style="width:${Math.round(progress / mission.target * 100)}%"></i></div>
      </div>`;
    }).join("");
    const unlocked = unlockedAchievements();
    const achCells = ACHIEVEMENTS.map((a) => {
      const isUnlocked = unlocked.has(a.id);
      const stats = lifetimeStats();
      return `<div class="ach-cell${isUnlocked ? " unlocked" : ""}">
        <b>${a.icon} ${escapeHTML(a.name)} ${isUnlocked ? "✓" : "🔒"}</b>
        <span>${escapeHTML(a.desc)} (${(isUnlocked ? a.target : Math.min(stats[a.stat] || 0, a.target)).toLocaleString("en-US")}/${a.target.toLocaleString("en-US")})</span>
        ${a.reward ? `<span class="reward">🎁 ${escapeHTML(a.reward)}</span>` : ""}
      </div>`;
    }).join("");
    openPanel("MISSIONS", "🎯 Daily missions",
      `<p>Three fresh missions every day — same for everyone. Resets at midnight (Jerusalem).</p>${missionRows}
       <h3 style="margin:16px 0 4px">🏅 Achievements (${unlocked.size}/${ACHIEVEMENTS.length})</h3>
       <div class="ach-grid">${achCells}</div>
       <p>Unlocked skins &amp; trails live in Settings.</p>`);
  }

  // ---- Name-level generator panel ----
  function namePreviewHTML(name) {
    const pattern = namePattern(name);
    if (!pattern) return "<p>Type 2–10 letters (A–Z) to preview your level.</p>";
    return `<div class="name-preview">${pattern.map((row) =>
      `<div class="np-row">${[...row].map((ch) => ch === "."
        ? `<span class="np-cell"></span>`
        : `<span class="np-cell on" style="background:${BRICK_COLORS[(Number(ch) - 1) % BRICK_COLORS.length]}"></span>`).join("")}</div>`).join("")}</div>`;
  }
  function openNameLevel(prefill = "") {
    openPanel("NAME LEVEL", "🔤 Spell it in bricks",
      `<p>Type a name — the bricks will spell it, each letter in its own color. Share the link and challenge them to clear their own name!</p>
       <div class="name-row"><input id="nameLevelInput" maxlength="10" value="${escapeHTML(prefill)}" placeholder="e.g. ELLA" aria-label="Name for the level" style="text-transform:uppercase"></div>
       <div id="namePreview">${namePreviewHTML(prefill)}</div>`,
      [
        { label: "▶ Play this level", onClick: () => {
            const name = cleanNameLevel(document.getElementById("nameLevelInput").value);
            if (name.length < 2) { showToast("Type at least 2 letters (A–Z)"); return; }
            forceClosePanel();
            nameLevelName = name;
            startGame("name", 1);
          } },
        { label: "🔗 Share name level", onClick: async () => {
            const name = cleanNameLevel(document.getElementById("nameLevelInput").value);
            if (name.length < 2) { showToast("Type at least 2 letters (A–Z)"); return; }
            const url = `${location.origin}${location.pathname}?v=98#name=${name}`;
            await shareText("Brick Jungle", `🔤 I made you a Brick Jungle level spelling ${name}! Clear your own name:`, url);
          } }
      ]);
    const input = document.getElementById("nameLevelInput");
    if (input) {
      input.addEventListener("input", () => {
        const preview = document.getElementById("namePreview");
        if (preview) preview.innerHTML = namePreviewHTML(input.value);
      });
      setTimeout(() => input.focus(), 60);
    }
  }

  const EDITOR_CHARS = [".", "1", "2", "3", "8", "9", "T", "O", "G", "C"];
  const EDITOR_LABELS = { ".": "·", "1": "🟥", "2": "🟧", "3": "🟨", "8": "⬜", "9": "★", "T": "💣", "O": "🌀", "G": "🧲", "C": "☠️" };
  let editorGrid = Array.from({ length: 8 }, () => Array(10).fill("."));
  function openEditor() {
    const cells = editorGrid.map((row, r) => row.map((ch, c) =>
      `<button class="editor-cell" data-r="${r}" data-c="${c}">${EDITOR_LABELS[ch]}</button>`).join("")).join("");
    openPanel("LEVEL EDITOR", "✏️ Paint your level",
      `<div class="editor-grid">${cells}</div><p>Tap cells to cycle: empty → colors → silver → gold ★ → 💣 explosive → 🌀 portal → 🧲 magnet → ☠️ curse. Gold never encloses anything if you leave a gap!</p>`,
      [
        { label: "▶ Play my level", onClick: () => {
            const pattern = editorGrid.map((row) => row.join(""));
            if (!pattern.some((row) => /[1-8TOGC]/.test(row))) { showMessage("Add some bricks first!", 1.6); return; }
            forceClosePanel();
            startGame("custom", 1, pattern);
          } },
        { label: "🔗 Copy share link", onClick: async () => {
            const encoded = editorGrid.map((row) => row.join("")).join("-");
            const url = `${location.origin}${location.pathname}#custom=${encoded}`;
            try { await navigator.clipboard.writeText(url); showMessage("🔗 Link copied!", 1.8); }
            catch (e) { prompt("Copy your level link:", url); }
          } },
        { label: "🧹 Clear", onClick: () => { editorGrid = Array.from({ length: 8 }, () => Array(10).fill(".")); openEditor(); } }
      ]);
    panelBody.querySelectorAll(".editor-cell").forEach((cell) => {
      cell.addEventListener("click", () => {
        const r = Number(cell.dataset.r);
        const c = Number(cell.dataset.c);
        const next = EDITOR_CHARS[(EDITOR_CHARS.indexOf(editorGrid[r][c]) + 1) % EDITOR_CHARS.length];
        editorGrid[r][c] = next;
        cell.textContent = EDITOR_LABELS[next];
      });
    });
  }

  if (missionsBtn) missionsBtn.addEventListener("click", openMissions);
  // v121: bottom nav tabs (main + pause share the structure)
  const homeBtn = document.getElementById("homeBtn");
  if (homeBtn) homeBtn.addEventListener("click", () => {
    // Already home: gentle pulse, nothing else (never starts/resets).
    homeBtn.classList.remove("home-pulse");
    void homeBtn.offsetWidth;
    homeBtn.classList.add("home-pulse");
  });
  const navSettingsBtn = document.getElementById("navSettingsBtn");
  if (navSettingsBtn) navSettingsBtn.addEventListener("click", () => {
    if (!overlay.classList.contains("link-intro")) openSettings();
  });
  const pauseMissionsBtn = document.getElementById("pauseMissionsBtn");
  if (pauseMissionsBtn) pauseMissionsBtn.addEventListener("click", openMissions);
  const pauseScoresBtn = document.getElementById("pauseScoresBtn");
  if (pauseScoresBtn) pauseScoresBtn.addEventListener("click", () => openScores("classic"));

  // v122: swipeable bottom menu — swipe left/right on the nav bar
  // or while a nav panel/map is open to move between tabs in order
  // (Missions, Level Map, Home, Leaders, Settings). No wrap at the
  // ends. Swipe-Home closes the panel/map back to the menu you came
  // from (tapping Home in pause still quits to the main menu).
  const NAV_ORDER = ["missions", "map", "home", "leaders", "settings"];
  let navIndex = 2, navContext = "main", navSwipeAt = 0, navInternalClick = false;
  const navBtns = {
    main: { missions: missionsBtn, map: mapBtn, home: homeBtn, leaders: scoresBtn, settings: navSettingsBtn },
    pause: { missions: pauseMissionsBtn, map: pauseMapBtn, home: mainMenuBtn, leaders: pauseScoresBtn, settings: pauseSettingsBtn }
  };
  const navDots = document.createElement("div");
  navDots.className = "nav-dots hidden";
  if (navDots.setAttribute) navDots.setAttribute("aria-hidden", "true");
  navDots.innerHTML = NAV_ORDER.map(() => "<i></i>").join("");
  const qs = (sel, root) => { try { return (root || document).querySelector(sel); } catch (e) { return null; } };
  const qsa = (sel, root) => { try { return [...(root || document).querySelectorAll(sel)]; } catch (e) { return []; } };
  if (panel && qs(".card", panel)) qs(".card", panel).appendChild(navDots);
  // v124: the down menu stays visible on every screen opened from
  // it (Missions / Level Map / Leaders / Settings panels + map).
  // A fixed clone of the main nav sits above panel/map; the menus
  // themselves keep their in-card nav (Home selected there).
  const persistentNav = document.getElementById("persistentNav");
  if (persistentNav) {
    qsa(".main-nav .nav-tab").forEach((tabBtn, i) => {
      const clone = tabBtn.cloneNode(true);
      clone.removeAttribute("id");
      clone.classList.remove("nav-selected");
      qsa("[id]", clone).forEach((n) => n.removeAttribute("id"));
      clone.addEventListener("click", () => {
        if (i === navIndex && NAV_ORDER[i] !== "home") return; // already here
        navGo(i, i > navIndex ? 1 : -1);
      });
      persistentNav.appendChild(clone);
    });
  }
  function navPersistentVisible() {
    const consent = document.getElementById("consentOverlay");
    if (consent && !consent.classList.contains("hidden")) return false;
    if (mapOpen && mapMode === "menu") return true;
    return !!(panel && !panel.classList.contains("hidden") && NAV_ORDER[navIndex] !== "home");
  }
  function navSyncPersistent() {
    const show = navPersistentVisible();
    if (persistentNav) {
      persistentNav.classList.toggle("hidden", !show);
      qsa(".nav-tab", persistentNav).forEach((t, i) =>
        t.classList.toggle("nav-selected", i === navIndex));
    }
    if (document.body) document.body.classList.toggle("nav-persistent-on", show);
    return show;
  }
  // v127: sliding plaque — one .nav-highlight per nav instance,
  // positioned by --nav-i (rest) / --nav-pos (finger drag).
  let navPrevIndex = 2, navPrevPersistent = false, navPosAnimUntil = 0;
  const navReducedMotion = () => {
    try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; }
    catch (e) { return false; }
  };
  function navSetPos(pos) {
    qsa(".menu-nav").forEach((nav) => {
      if (nav.style && nav.style.setProperty) nav.style.setProperty("--nav-pos", String(pos));
    });
  }
  function navAnimatePosTo(index) {
    if (document.body) document.body.classList.remove("nav-dragging");
    navPosAnimUntil = Date.now() + 400;
    navSetPos(index);
    setTimeout(() => {
      if (Date.now() >= navPosAnimUntil)
        qsa(".menu-nav").forEach((nav) => {
          if (nav.style && nav.style.removeProperty) nav.style.removeProperty("--nav-pos");
        });
    }, 420);
  }
  function navUpdateDots() {
    const persistent = navSyncPersistent();
    const show = !persistent && panel && !panel.classList.contains("hidden") && NAV_ORDER[navIndex] !== "home";
    navDots.classList.toggle("hidden", !show);
    [...(navDots.children||[])].forEach((d, i) => d.classList.toggle("on", i === navIndex));
    // v125: highlight follows the current screen in EVERY nav
    // instance (main, pause, persistent) — Home only bright on Home.
    qsa(".menu-nav").forEach((nav) =>
      qsa(".nav-tab", nav).forEach((t, i) =>
        t.classList.toggle("nav-selected", i === navIndex)));
    // v127: slide the plaque. When the visible bar swaps (menu nav
    // <-> persistent bar) start the newly shown bar at the previous
    // tab with no transition, then let it slide to the new tab, so
    // the highlight reads as one continuous motion.
    const dragging = document.body && document.body.classList.contains("nav-dragging");
    if (!dragging && Date.now() >= navPosAnimUntil)
      qsa(".menu-nav").forEach((nav) => {
        if (nav.style && nav.style.removeProperty) nav.style.removeProperty("--nav-pos");
      });
    const swapped = persistent !== navPrevPersistent && navPrevIndex !== navIndex
      && !navReducedMotion();
    qsa(".menu-nav").forEach((nav) => {
      if (!nav.style || !nav.style.setProperty) return;
      const isPersistent = nav === persistentNav;
      if (swapped && isPersistent === persistent) {
        nav.style.setProperty("--nav-i", String(navPrevIndex));
        const hl = qs(".nav-highlight", nav);
        if (hl) {
          hl.classList.add("nav-no-anim");
          void hl.offsetWidth;
          hl.classList.remove("nav-no-anim");
        }
      }
      nav.style.setProperty("--nav-i", String(navIndex));
    });
    navPrevIndex = navIndex;
    navPrevPersistent = persistent;
  }
  function navSlide(dir) {
    const el = (panel && !panel.classList.contains("hidden") && qs(".card", panel))
      || qs(".start-card")
      || (pauseMenu && qs(".card", pauseMenu));
    if (!el) return;
    el.classList.remove("nav-slide-left", "nav-slide-right");
    void el.offsetWidth;
    el.classList.add(dir > 0 ? "nav-slide-right" : "nav-slide-left");
  }
  function navGo(index, dir) {
    if (index < 0 || index >= NAV_ORDER.length) return false; // no wrap
    navIndex = index;
    const tab = NAV_ORDER[index];
    if (tab === "home") {
      forceClosePanel();
      if (mapOpen) closeMap();
    } else if (tab === "map") {
      forceClosePanel();
      openMap(navContext === "pause" ? "pause" : "start");
    } else {
      if (mapOpen) closeMap();
      const btn = navBtns[navContext][tab];
      if (btn) { navInternalClick = true; btn.click(); navInternalClick = false; }
    }
    navSlide(dir || 1);
    navUpdateDots();
    return true;
  }
  function navSwipe(dir) { // dir +1 = swipe left = next tab
    if (state === "playing") return;
    navGo(navIndex + dir, dir);
  }
  // Track taps so swipes start from the tab you're actually on.
  qsa(".menu-nav:not(.persistent-nav)").forEach((nav) => {
    const ctx = nav.classList.contains("pause-nav") ? "pause" : "main";
    qsa(".nav-tab", nav).forEach((tabBtn, i) => {
      tabBtn.addEventListener("click", () => {
        if (navInternalClick) return;
        navContext = ctx; navIndex = i;
        setTimeout(navUpdateDots, 0);
      }, true);
    });
  });
  if (panelClose) panelClose.addEventListener("click", () => { navIndex = 2; setTimeout(navUpdateDots, 0); });
  // v124: Settings via the top-right gear is a down-menu screen too;
  // How to Play / Game Type are not, so the bar hides there.
  if (menuBtn) menuBtn.addEventListener("click", () => {
    navContext = "main"; navIndex = 4; setTimeout(navUpdateDots, 0);
  });
  [infoBtn, pauseInfoBtn, startBtn].forEach((btn) => {
    if (btn) btn.addEventListener("click", () => { navIndex = 2; setTimeout(navUpdateDots, 0); });
  });
  // Panel/map/consent visibility changes (open, close, sub-panels)
  // re-sync the persistent bar.
  if (typeof MutationObserver !== "undefined") {
    const navObserver = new MutationObserver(() => navUpdateDots());
    [panel, document.getElementById("mapOverlay"),
     document.getElementById("consentOverlay")].forEach((el) => {
      if (el) navObserver.observe(el, { attributes: true, attributeFilter: ["class"] });
    });
  }
  qsa(".menu-nav").forEach((nav) => { // v127: sliding plaque element
    if (!nav.insertBefore || qs(".nav-highlight", nav)) return;
    const hl = document.createElement("div");
    hl.className = "nav-highlight";
    if (hl.setAttribute) hl.setAttribute("aria-hidden", "true");
    nav.insertBefore(hl, nav.firstChild || null);
  });
  navUpdateDots(); // v125: correct highlight from first paint
  const mapCloseBtnEl = document.getElementById("mapCloseBtn");
  if (mapCloseBtnEl) mapCloseBtnEl.addEventListener("click", () => { navIndex = 2; });
  // v123: swipe anywhere on the menu (not just the nav bar) moves
  // between tabs. v122 failed on iPhone: buttons had
  // touch-action:manipulation (Safari claimed the horizontal pan)
  // and the click trailing a swipe re-fired the tab/button under
  // the finger, undoing the swipe. Now: pan-y on menu surfaces so
  // horizontal moves reach JS while vertical panel scroll stays
  // native, finger-follow feedback, 40px threshold, and the
  // trailing click is swallowed in capture phase.
  document.addEventListener("click", (e) => {
    if (navInternalClick) return;
    if (Date.now() - navSwipeAt < 500) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  function navSwipeContext(el) {
    if (state === "playing" || state === "transition" || state === "continue") return null;
    if (el === persistentNav) return navContext;
    if (el === panel) return navIndex !== 2 ? navContext : null; // nav panel only
    if (el === overlay) return qs(".start-card", overlay) ? "main" : null;
    if (el === pauseMenu) return "pause";
    return navContext; // map overlay
  }
  function navFollowEl(el) {
    if (el === persistentNav) return (panel && !panel.classList.contains("hidden"))
      ? qs(".card", panel) : document.getElementById("mapOverlay");
    if (el === panel) return qs(".card", panel);
    if (el === overlay) return qs(".start-card", overlay);
    if (el === pauseMenu) return qs(".card", pauseMenu);
    return el;
  }
  function addNavSwipe(el) {
    if (!el || !el.addEventListener) return;
    let sx = 0, sy = 0, dx = 0, dy = 0, tracking = false, swiping = false, ctx = null, follow = null, startIndex = 2;
    const resetFollow = (animate) => {
      if (!follow) return;
      follow.style.transition = animate ? "transform .18s ease, opacity .18s ease" : "";
      follow.style.transform = ""; follow.style.opacity = "";
      const f = follow; follow = null;
      if (animate) setTimeout(() => { f.style.transition = ""; }, 200);
    };
    el.addEventListener("touchstart", (e) => {
      if (e.touches.length !== 1) { tracking = false; return; }
      const t = e.target;
      if (t && /INPUT|SELECT|TEXTAREA/.test(t.tagName || "")) { tracking = false; return; }
      ctx = navSwipeContext(el);
      if (!ctx) { tracking = false; return; }
      sx = e.touches[0].clientX; sy = e.touches[0].clientY;
      dx = 0; dy = 0; tracking = true; swiping = false; startIndex = navIndex;
    }, { passive: true });
    el.addEventListener("touchmove", (e) => {
      if (!tracking || e.touches.length !== 1) return;
      dx = e.touches[0].clientX - sx;
      dy = e.touches[0].clientY - sy;
      if (!swiping) {
        if (Math.abs(dy) > 24 && Math.abs(dy) >= Math.abs(dx)) { tracking = false; return; } // vertical scroll
        if (Math.abs(dx) < 14 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
        swiping = true;
        follow = navFollowEl(el);
        if (follow) follow.style.transition = "none";
      }
      if (e.cancelable) e.preventDefault(); // stop Safari scroll/back-gesture hijack
      if (follow) {
        const shift = Math.max(-90, Math.min(90, dx * 0.45));
        follow.style.transform = `translateX(${shift}px)`;
        follow.style.opacity = String(1 - Math.min(0.35, Math.abs(dx) / 500));
      }
      // v127: plaque interpolates toward the adjacent tab with
      // drag progress (swipe left = next tab), clamped at the ends.
      if (!navReducedMotion()) {
        if (document.body) document.body.classList.add("nav-dragging");
        const tabW = Math.max(60, (window.innerWidth || 390) / 5);
        const pos = Math.max(0, Math.min(NAV_ORDER.length - 1, startIndex - dx / tabW));
        navSetPos(pos);
      }
    }, { passive: false });
    const finish = (e) => {
      if (!tracking) return;
      tracking = false;
      const wasSwiping = swiping; swiping = false;
      resetFollow(true);
      if (!wasSwiping || Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.2) {
        if (wasSwiping) navAnimatePosTo(navIndex); // plaque snaps back
        return; // tap / too short
      }
      navContext = ctx;
      navSwipeAt = Date.now(); // swallow the trailing click
      navSwipe(dx < 0 ? 1 : -1);
      navAnimatePosTo(navIndex); // plaque settles on the new tab
    };
    el.addEventListener("touchend", finish, { passive: true });
    el.addEventListener("touchcancel", () => {
      tracking = false; const was = swiping; swiping = false; resetFollow(true);
      if (was) navAnimatePosTo(navIndex);
    }, { passive: true });
  }
  addNavSwipe(overlay);
  addNavSwipe(pauseMenu);
  addNavSwipe(panel);
  addNavSwipe(document.getElementById("mapOverlay"));
  addNavSwipe(persistentNav);
  if (nameDiceBtn) nameDiceBtn.addEventListener("click", () => {
    const name = rerollPlayerName();
    showToast(`🎲 You're ${name} now!`);
  });
  mapBtn.addEventListener("click", () => openMap("start"));
  scoresBtn.addEventListener("click", () => openScores("classic"));
  if (resumeSavedBtn) resumeSavedBtn.addEventListener("click", () => {
    if (playerNameInput && playerNameInput.value.trim()) setPlayerName(playerNameInput.value);
    resumeSavedGame();
  });
  // v103: Play (no-save primary) starts a Classic game directly —
  // same path as Play menu > Classic, incl. the fresh-run warning
  // if a Classic run is somehow at risk.
  if (playClassicBtn) playClassicBtn.addEventListener("click", () => {
    if (overlay.classList.contains("link-intro")) return;
    if (playerNameInput && playerNameInput.value.trim() && sanitizeName(playerNameInput.value) !== playerName()) {
      setPlayerName(playerNameInput.value);
    }
    warnBeforeFreshClassicRun(0, () => startGame());
  });
  // v104: Discard removed — Restart (bottom row) covers abandoning a run.
  refreshResumeUI();
  if (pauseMapBtn) pauseMapBtn.addEventListener("click", () => { if (state === "paused") openMap("pause"); }); // v73
  if (playerNameInput) {
    playerNameInput.value = playerName(); // generated name shown, editable
    playerNameInput.addEventListener("change", () => setPlayerName(playerNameInput.value));
  }
  if (playerNameSave) playerNameSave.addEventListener("click", () => {
    const wasChanged = nameChanged();
    const name = setPlayerName(playerNameInput ? playerNameInput.value : "");
    showMessage(!wasChanged && nameChanged()
      ? `👋 Hi ${name}! Rename anytime in ⚙️ Settings`
      : `👋 Hi ${name}!`, 1.8);
  });
  refreshStartNameRow(); // v65 renamed / v110 already played: row hidden
  // Challenge link: #challenge=1&by=Name&target=1234&level=9&seed=42&kind=level
  const incomingChallenge = parseChallenge(location.hash);
  const incomingName = (() => {
    const match = location.hash.match(/#name=([A-Za-z]{2,10})/);
    return match ? cleanNameLevel(match[1]) : "";
  })();
  if (incomingChallenge) {
    challenge = incomingChallenge;
    gameMode = "challenge";
    const badge = overlay.querySelector(".badge");
    const heading = overlay.querySelector("h2");
    const intro = document.getElementById("startIntro");
    if (badge) badge.textContent = "🎯 FRIEND CHALLENGE";
    if (heading) heading.textContent = `Beat ${challenge.by}!`;
    overlay.classList.add("link-intro");
    if (intro) { intro.classList.remove("hidden"); intro.textContent = challenge.kind === "blitz"
      ? `${challenge.by} scored ${challenge.target.toLocaleString("en-US")} in 60-second Blitz. Same bricks, same letters — you have 60 seconds. Ball drops cost 3s!`
      : `${challenge.by} scored ${challenge.target.toLocaleString("en-US")} on Level ${challenge.level}. Same bricks, same letter drops, 3 hearts + ball, no continues. Beat it!`; }
    startBtn.textContent = `🎯 Accept challenge — beat ${challenge.target.toLocaleString("en-US")}`;
    startBtn.addEventListener("click", () => startChallenge(challenge), { once: true });
  } else if (incomingName) {
    nameLevelName = incomingName;
    gameMode = "name";
    const badge = overlay.querySelector(".badge");
    const heading = overlay.querySelector("h2");
    const intro = document.getElementById("startIntro");
    if (badge) badge.textContent = "🔤 NAME LEVEL";
    if (heading) heading.textContent = `${incomingName}'s level!`;
    overlay.classList.add("link-intro");
    if (intro) { intro.classList.remove("hidden"); intro.textContent = `Someone spelled ${incomingName} in bricks for you. Clear your own name!`; }
    startBtn.textContent = `▶ Play ${incomingName}'s level`;
    startBtn.addEventListener("click", () => startGame("name", 1), { once: true });
  }

  // Opening a challenge/name link while the game is already loaded only
  // changes the hash — reload so the intro runs.
  window.addEventListener("hashchange", () => {
    if (parseChallenge(location.hash) || /#name=[A-Za-z]{2,10}/.test(location.hash)) location.reload();
  });

  // Shared custom level link: #custom=row-row-...
  if (location.hash.startsWith("#custom=")) {
    const rows = decodeURIComponent(location.hash.slice(8)).split("-")
      .map((row) => row.replace(/[^.1-9TOGC]/g, ".").padEnd(10, ".").slice(0, 10))
      .filter((row) => row.length === 10);
    if (rows.length && rows.some((row) => /[1-8TOGC]/.test(row))) {
      customPattern = rows;
      gameMode = "custom";
      overlay.classList.add("link-intro");
      const intro = document.getElementById("startIntro");
      if (intro) { intro.classList.remove("hidden"); intro.textContent = "Someone painted this level for you. Clear it!"; }
      startBtn.textContent = "▶ Play shared level";
      startBtn.addEventListener("click", () => startGame("custom", 1, rows), { once: true });
    }
  }

  startBtn.addEventListener("click", () => {
    if (playerNameInput && playerNameInput.value.trim() && sanitizeName(playerNameInput.value) !== playerName()) {
      setPlayerName(playerNameInput.value);
    }
    if (incomingChallenge || incomingName || (gameMode === "custom" && customPattern)) return;
    // v100: Play always opens the game-types (Play) menu; Restart is
    // the bottom-row button in Analytics' old slot.
    openPlayMenu();
  });
  // v101: stone gear button (top-right) opens Settings (Settings tile
  // removed; Leaderboards spans its slot). Missions/game types unmoved.
  if (menuBtn) menuBtn.addEventListener("click", () => {
    if (!overlay.classList.contains("link-intro")) openSettings();
  });
  // v100: Restart in Analytics' old bottom-row slot — same flow the
  // old main-menu Restart used: warn first when a run is at risk
  // (safe option prominent), then a fresh Classic run.
  if (menuRestartBtn) menuRestartBtn.addEventListener("click", () => {
    if (overlay.classList.contains("link-intro")) return;
    warnBeforeFreshClassicRun(0, () => startGame());
  });

  refreshFullscreenUI();
  detectEphemeralStorage(); // v112: incognito warning banner if needed
  resize();
  buildLevel(1);
  checkAchievements(); // baseline: no toast spam for old unlocks
  refreshMissionsSub();
  initConsent(); // v91: first-launch choices; records visit only if allowed
  refreshInventory(); // v66: start-screen inventory chips
  // v66: trophy scene already seen but reset flag left behind (app
  // closed on the win scene) — land the reset now. If the trophy
  // scene is still pending, Continue applies it instead.
  applyPendingDeadRun(); // v78: closed during continue offer = decline + reset
  if (!validPendingScene()) applyPendingFinishReset();
  // v59: a gift claimed but never seen (app closed mid-celebration,
  // reduced motion, tap-skip) re-shows on launch until seen. Reward
  // was granted once at claim time; this only displays it.
  if (validPendingScene()) {
    setTimeout(() => { if (validPendingScene()) showGiftScene(gifts.pendingScene); }, 700);
  }
  // Pure-function hooks for automated tests (no gameplay effect).
  window.__LB_TEST__ = {
    weekKey, jerusalemDate, generateRandomName, sanitizeName, playerName,
    setPlayerName, rerollPlayerName, nameChanged, isGeneratedName, namePattern, cleanNameLevel,
    parseChallenge, challengeLink, missionsForDate, comboMultiplier,
    hashSeed, LETTER_PATTERNS, LEVELS, POWERS, POWER_POOL,
    rayRectHitTime, clutchImminentTime,
    isStandaloneDisplay, isIOSDevice, fullscreenApiSupported, refreshFullscreenUI,
    classifyEphemeralStorage, // v112 incognito detection (pure)
    worldForLevel, nextLevelSubLabel, levelStartSubLabel, // v113/v116 world labels (pure)
    transitionState: () => ({ label: transitionLabel, subLabel: transitionSubLabel, celebrating, state }),
    loadConsent, consentAllows, saveConsent, showConsentSheet, POLICY_VERSION, // v119 defaults
    slowmoState: () => ({ active: slowmoActive, scale: slowmoScale, cooldown: slowmoCooldown }),
    rngSequence(seed, n) {
      let state = seed >>> 0;
      const out = [];
      for (let i = 0; i < n; i++) {
        state = (state + 0x6D2B79F5) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        out.push(((t ^ (t >>> 14)) >>> 0) / 4294967296);
      }
      return out;
    }
  };
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
  let last = performance.now();
  function frame(now) {
    const dt = clamp((now - last) / 1000, 0, 1 / 20);
    last = now;
    try {
      // Fast Mode: ramp game speed 1<->2 (in over 0.15s, out over
      // 0.3s on expiry) and split the doubled step into 2 substeps,
      // each no larger than a normal frame, so a 2x ball can never
      // tunnel through bricks/paddle/walls/boss. Pause freezes the
      // ramp and the F timer (update only ticks F while playing).
      if (state === "playing") {
        const target = timers.F > 0 ? 2 : 1;
        if (speedScale < target) speedScale = Math.min(target, speedScale + dt / 0.15);
        else if (speedScale > target) speedScale = Math.max(target, speedScale - dt / 0.3);
      }
      let effective = (state === "playing" || state === "transition") ? speedScale : 1;
      if (state === "playing") {
        // Predictive last-brick slow-mo: scale ramps to 0.35 only while
        // the final hit is imminent. With Fast on, net is 2 * 0.35 = 0.7x.
        effective *= updateClutchSlowmo(dt);
      } else if (state !== "paused") {
        resetClutchSlowmo(); // pause freezes it; menus/celebration clear it
      }
      const gameDt = dt * effective;
      const substeps = effective > 1.01 ? 2 : 1;
      for (let i = 0; i < substeps; i++) update(gameDt / substeps, dt / substeps);
      saveTimer += dt;
      if (saveTimer >= 1) { saveTimer = 0; saveGame(); }
      if (mapOpen) updateMap(dt, now); else render();
    } catch (err) {
      console.error("frame error (recovered):", err);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  // Verification hook: lets automated checks inspect levels/state.
  window.__bj = {
    levels: LEVELS,
    worlds: WORLDS.map((w) => w.name),
    start: (n) => startGame("normal", n),
    openMap: () => openMap(),
    mapTap: (n) => mapTapLevel(n),
    vibrationState: () => ({ on: vibrationOn, supported: !!navigator.vibrate }),
    incognitoState: () => ({ ephemeral: ephemeralStorage, dismissed: incognitoDismissed,
      bannerVisible: !!(incognitoBanner && !incognitoBanner.classList.contains("hidden")) }),
    playAutoState: () => ({ open: playMenuOpen, msLeft: 0 }), // v110: countdown removed
    openPlayMenu: () => openPlayMenu(),
    explosionState: () => ({ shards: particles.filter((p) => p.shard).length,
      particles: particles.length, booms: finalBoomCount,
      slowmo: slowmoActive, slowmoScale, state }),
    finalBrickTest: () => {
      const alive = bricks.filter((b) => b.alive && !isFixture(b));
      if (!alive.length) return null;
      const target = alive[Math.floor(alive.length / 2)];
      bricks.forEach((b) => { if (b !== target && !isFixture(b)) b.alive = false; });
      target.hp = 1;
      lastBrickAnnounced = true;
      const ball = balls[0] || { r: 0.016, trail: [] };
      ball.x = target.x + target.w / 2;
      ball.y = target.y + target.h + 0.16;
      ball.vx = 0; ball.vy = -0.62; ball.stuck = false;
      if (!balls.length) balls.push(ball);
      return { x: target.x + target.w / 2, y: target.y + target.h / 2 };
    },
    completeLevel: () => nextLevel(false),
    chestReached: (n) => chestReached(n),
    claimChest: (n) => claimChest(n),
    saveNow: () => saveGame(),
    giftState: () => ({ claimed: [...gifts.claimed], shield: gifts.shield,
      tokens: gifts.tokens, pendingPower: gifts.pendingPower,
      superShield: gifts.superShield, skipTokens: gifts.skipTokens,
      pendingBalls: gifts.pendingBalls, pendingWheel: gifts.pendingWheel,
      pendingScene: gifts.pendingScene,
      sceneVisible: !!(giftSceneEl && !giftSceneEl.classList.contains("hidden")),
      giftWaiting,
      giftContinueVisible: !!(giftContinueBtn &&
        !giftContinueBtn.classList.contains("hidden")) }),
    progress: () => ({ unlocked: unlockedLevel(), stars: totalStars(),
      claimed: [...gifts.claimed], shield: gifts.shield, tokens: gifts.tokens,
      pendingPower: gifts.pendingPower, pendingScene: gifts.pendingScene,
      endConfirmOpen, shieldFx: shieldFxTimer, continueTimer }),
    loseLife: () => loseLife(),
    catchLetter: (letter) => { applyPower(letter, paddle.x);
      return { lives, blitzTime, heartPops: heartPops.length,
        heartParticles: particles.filter((p) => p.heart).length,
        extraLifeSfx: extraLifeSfxCount, heartPulse: heartPulseTimer }; },
    heartState: () => ({ pops: heartPops.length,
      heartParticles: particles.filter((p) => p.heart).length,
      extraLifeSfx: extraLifeSfxCount, heartPulse: heartPulseTimer, lives }),
    offerContinue: () => offerContinue(),
    setContinueTimer: (s) => { continueTimer = s; continueTickSecond = -1; updateContinueTimerUI(); },
    wheelSpinEase: (t) => wheelSpinEase(t),
    chestRewardText: (n, roll) => chestReward(n, roll).text,
    wheelSegments: () => WHEEL.map((w) => ({ id: w.id, weight: w.weight, lines: w.lines, continueLines: w.continueLines })),
    forceWheelPrize: (id) => { forcedWheelPrize = id; },
    continueState: () => ({ wheelUsed: continueWheelUsed, continueUsed, lives, score, tokens: gifts.tokens, state,
      extraSpins: continueExtraSpins, pendingHearts: continuePendingHearts, pendingSkip: continuePendingSkip, endWheelNote, sadSfx: sadSfxCount,
      chainPrizes: continueChainPrizes,
      livesPill: (document.getElementById("continueWheelLives") || {}).textContent,
      tokensPill: (document.getElementById("continueWheelTokens") || {}).textContent,
      scorePill: (document.getElementById("continueWheelScore") || {}).textContent }),
    // v114: stage an EXTRA completion with the wheel already spent,
    // so checks can prove completing EXTRA doesn't reset the wheel.
    extraCompleteTest: () => { continueWheelUsed = true; continueUsed = 2;
      wordCollected = new Set(["E", "X", "T", "R"]);
      letters.push({ letter: "A", word: true, x: paddle.x, y: paddleY(), vy: 0, spin: 0 }); },
    wheelState: () => ({ spinning: wheelSpinning, angle: wheelAngle,
      giftWheelVisible: !!(giftWheelMenu && !giftWheelMenu.classList.contains("hidden")),
      giftResult: giftWheelResult ? giftWheelResult.textContent : "",
      continueVisible: !continueMenu.classList.contains("hidden"),
      continueResult: continueResult.textContent }),
    endContinueOffer: () => endContinueOffer(),
    setRun: (patch) => { if (patch.lives != null) lives = patch.lives;
      if (patch.score != null) score = patch.score;
      if (patch.level != null) level = patch.level;
      if (patch.tokens != null) gifts.tokens = patch.tokens;
      if (patch.mode) gameMode = patch.mode; },
    freshWarning: () => ({ open: freshRunConfirmOpen(),
      title: freshRunTitle ? freshRunTitle.textContent : "",
      text: freshRunText ? freshRunText.textContent : "" }),
    mapState: () => ({ open: mapOpen, mode: mapMode, fig: figFloat, scroll: mapScroll,
      walking: !!mapWalk, unlocked: mapUnlocked,
      nodeScreen: (n) => { const p = mapNode(n); return { x: p.x, y: p.y - mapScroll }; },
      chestScreen: (n) => { const p = chestPos(n); return { x: p.x, y: p.y - mapScroll }; },
      banner: () => mapBanner.innerHTML, bannerHidden: () => mapBanner.classList.contains("hidden") }),
    state: () => ({ level, state, gameMode, score, lives,
      bricksLeft: bricks.filter((b) => b.alive && !isFixture(b)).length,
      bossHp: boss ? boss.hp : null,
      ball: balls[0] ? { x: balls[0].x, y: balls[0].y, stuck: balls[0].stuck } : null,
      paddleX: paddle.x })
  };
})();
