// Typing Club – interactive trainer with lessons, keyboard visualizer, progress chart, advice, and sounds

// ---------- Data ----------
const lessons = [
  { id: "home-row-1", title: "Home Row Basics", text: "fff jjj fff jjj fjfj jfjf fffj jjjf fjjf jffj" },
  { id: "home-row-2", title: "Home Row Words", text: "ask dad fell hall jill; all adds; as; had; salad; fj fjj ffj jjf" },
  { id: "top-row", title: "Top Row", text: "qwe rty uio p qwert yuiop type your way up top" },
  { id: "bottom-row", title: "Bottom Row", text: "zxc vbn m zxcv bnm practice bottom row moves" },
  { id: "punctuation", title: "Punctuation + Numbers", text: "123 456 7890 ,.;:'! ? () [] {} # $ % & *" },
  { id: "pangram", title: "Pangrams", text: "the quick brown fox jumps over the lazy dog. pack my box with five dozen liquor jugs." },
  { id: "sentences", title: "Short Sentences", text: "typing is a marathon not a sprint. focus on accuracy first, speed second." }
];

const encouragements = [
  "Great flow! Keep it up.",
  "You're improving every keystroke.",
  "Nice rhythm!", 
  "Focus and breathe—you're doing great.",
  "Accuracy first, speed follows!",
  "Awesome consistency!"
];

// ---------- State ----------
let currentLessonIndex = 0;
let targetChars = [];
let typedIndex = 0;
let correctCount = 0;
let typedCount = 0;
let errorCount = 0;
let streak = 0;
let startedAtMs = 0;
let finished = false;
let soundsEnabled = true;

const STORAGE_KEYS = {
  theme: "typingclub:theme",
  sounds: "typingclub:sounds",
  progress: "typingclub:progress"
};

/** @typedef {{ wpm:number, accuracy:number, ts:number, lessonId:string }} Session */
/** @type {Session[]} */
let progressSessions = [];

// ---------- DOM ----------
const el = {
  lessonsList: document.getElementById("lessonsList"),
  lessonTitle: document.getElementById("lessonTitle"),
  targetText: document.getElementById("targetText"),
  hiddenInput: document.getElementById("hiddenInput"),
  nextKeyHint: document.getElementById("nextKeyHint"),
  restartBtn: document.getElementById("restartBtn"),
  wpmValue: document.getElementById("wpmValue"),
  accuracyValue: document.getElementById("accuracyValue"),
  timeValue: document.getElementById("timeValue"),
  streakValue: document.getElementById("streakValue"),
  themeToggle: document.getElementById("themeToggle"),
  soundToggle: document.getElementById("soundToggle"),
  adviceBox: document.getElementById("adviceBox"),
  encourageBox: document.getElementById("encourageBox"),
  keyboard: document.getElementById("keyboard"),
  progressChart: document.getElementById("progressChart"),
  resetProgressBtn: document.getElementById("resetProgressBtn")
};

// ---------- Theme & Settings ----------
function loadSettings() {
  const storedTheme = localStorage.getItem(STORAGE_KEYS.theme);
  const storedSounds = localStorage.getItem(STORAGE_KEYS.sounds);
  if (storedTheme) {
    document.documentElement.setAttribute("data-theme", storedTheme);
    el.themeToggle.checked = storedTheme === "dark";
  }
  if (storedSounds) {
    soundsEnabled = storedSounds === "on";
    el.soundToggle.checked = soundsEnabled;
  }
}

function saveTheme(isDark) {
  const theme = isDark ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", theme);
  localStorage.setItem(STORAGE_KEYS.theme, theme);
}

function saveSounds(enabled) {
  soundsEnabled = enabled;
  localStorage.setItem(STORAGE_KEYS.sounds, enabled ? "on" : "off");
}

// ---------- Lessons UI ----------
function renderLessons() {
  el.lessonsList.innerHTML = "";
  lessons.forEach((lsn, idx) => {
    const li = document.createElement("li");
    if (idx === currentLessonIndex) li.classList.add("active");
    const title = document.createElement("div");
    title.textContent = lsn.title;
    const meta = document.createElement("div");
    meta.className = "lesson-meta";
    meta.textContent = `${lsn.text.length} chars`;
    const pick = document.createElement("button");
    pick.className = "btn subtle";
    pick.textContent = idx === currentLessonIndex ? "Selected" : "Start";
    pick.addEventListener("click", () => selectLesson(idx));

    li.appendChild(title);
    li.appendChild(pick);
    li.appendChild(meta);
    el.lessonsList.appendChild(li);
  });
}

function selectLesson(index) {
  currentLessonIndex = index;
  el.lessonTitle.textContent = lessons[index].title;
  targetChars = [...lessons[index].text];
  resetRun(true);
  renderLessons();
  highlightTargetKey();
}

// ---------- Typing Logic ----------
function resetRun(keepFocus) {
  typedIndex = 0;
  correctCount = 0;
  typedCount = 0;
  errorCount = 0;
  streak = 0;
  finished = false;
  startedAtMs = 0;
  el.wpmValue.textContent = "0";
  el.accuracyValue.textContent = "100%";
  el.timeValue.textContent = "00:00";
  el.streakValue.textContent = "0";
  el.nextKeyHint.textContent = "Press any key to start";
  renderTarget();
  clearActiveKeys();
  if (!keepFocus) el.hiddenInput.focus();
}

function renderTarget() {
  const frag = document.createDocumentFragment();
  targetChars.forEach((ch, idx) => {
    const span = document.createElement("span");
    span.textContent = ch;
    if (idx < typedIndex) {
      span.className = "done";
    } else if (idx === typedIndex) {
      span.className = "current";
    }
    frag.appendChild(span);
  });
  el.targetText.innerHTML = "";
  el.targetText.appendChild(frag);
}

function formatTime(ms) {
  const s = Math.floor(ms / 1000);
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

function computeMetrics(nowMs) {
  const elapsedMs = Math.max(1, (startedAtMs ? nowMs - startedAtMs : 0));
  const minutes = elapsedMs / 60000;
  const words = correctCount / 5;
  const wpm = Math.round(words / Math.max(0.001, minutes));
  const acc = typedCount === 0 ? 100 : Math.max(0, Math.round(((typedCount - errorCount) / typedCount) * 100));
  return { wpm, acc, elapsedMs };
}

function updateMetricsUI(nowMs) {
  const { wpm, acc, elapsedMs } = computeMetrics(nowMs);
  el.wpmValue.textContent = String(wpm);
  el.accuracyValue.textContent = `${acc}%`;
  el.timeValue.textContent = formatTime(elapsedMs);
  el.streakValue.textContent = String(streak);
  updateAdvice(wpm, acc);
  rotateEncouragement();
  drawProgressPreview(wpm, acc); // lightweight visual feedback
}

// ---------- Keyboard Visualizer ----------
const KEY_LAYOUT = [
  ["esc","f1","f2","f3","f4","f5","f6","f7","f8","f9","f10","f11","f12"],
  ["`","1","2","3","4","5","6","7","8","9","0","-","=","backspace"],
  ["tab","q","w","e","r","t","y","u","i","o","p","[","]","\\"],
  ["caps","a","s","d","f","g","h","j","k","l",";","'","enter"],
  ["shift","z","x","c","v","b","n","m",",",".","/","shift"],
  ["ctrl","win","alt","space","alt","win","menu","ctrl"]
];

/** @type {Map<string,HTMLElement>} */
const keyToEl = new Map();

function renderKeyboard() {
  el.keyboard.innerHTML = "";
  KEY_LAYOUT.forEach(row => {
    const rowEl = document.createElement("div");
    rowEl.className = "row";
    row.forEach(key => {
      const k = document.createElement("div");
      k.className = "key";
      k.textContent = key;
      if (["backspace","enter","shift","space","tab","caps"].includes(key)) k.classList.add("wide");
      if (key === "space") k.classList.add("space");
      rowEl.appendChild(k);
      keyToEl.set(key, k);
    });
    el.keyboard.appendChild(rowEl);
  });
}

function clearActiveKeys() {
  keyToEl.forEach(k => k.classList.remove("active","error","target"));
}

function normKey(evt) {
  const key = evt.key;
  if (key === " ") return "space";
  if (key === "Enter") return "enter";
  if (key === "Backspace") return "backspace";
  if (key === "Tab") return "tab";
  if (key === "CapsLock") return "caps";
  if (key === "Shift") return "shift";
  if (key.length === 1) return key.toLowerCase();
  return key.toLowerCase();
}

function highlightTargetKey() {
  clearActiveKeys();
  const next = targetChars[typedIndex] || "";
  const key = next === " " ? "space" : next.toLowerCase();
  const elKey = keyToEl.get(key);
  if (elKey) elKey.classList.add("target");
  el.nextKeyHint.textContent = next ? `Next: "${next}"` : "Lesson complete!";
}

function flashKey(key, isError) {
  const k = keyToEl.get(key);
  if (!k) return;
  k.classList.add("active");
  if (isError) k.classList.add("error");
  setTimeout(() => { k.classList.remove("active","error"); }, 110);
}

// ---------- Sounds (WebAudio) ----------
let audioCtx;
function playTone(freq, durationMs, type = "sine", gain = 0.03) {
  if (!soundsEnabled) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.value = gain;
    osc.connect(g).connect(audioCtx.destination);
    const now = audioCtx.currentTime;
    osc.start(now);
    osc.stop(now + durationMs / 1000);
  } catch {}
}
function playCorrect() { playTone(880, 70, "triangle", 0.04); }
function playError() { playTone(180, 120, "sawtooth", 0.05); }
function playFinish() { playTone(523.25, 90, "square", 0.04); setTimeout(()=>playTone(659.25, 100, "square", 0.04), 100); }

// ---------- Advice & Encouragement ----------
let lastEncourageAt = 0;
function updateAdvice(wpm, acc) {
  let tip = "Focus on accuracy first. Speed will follow.";
  if (acc < 85) tip = "Slow down a bit and watch for common mistakes.";
  else if (acc < 95) tip = "Great effort. Aim for 95%+ by watching tricky keys.";
  else if (wpm < 35) tip = "You're accurate! Now push pace gently—small bursts of speed.";
  else tip = "Excellent! Try a harder lesson to challenge yourself.";
  el.adviceBox.textContent = tip;
}
function rotateEncouragement() {
  const now = Date.now();
  if (now - lastEncourageAt < 2000) return;
  lastEncourageAt = now;
  const msg = encouragements[Math.floor(Math.random() * encouragements.length)];
  el.encourageBox.textContent = msg;
}

// ---------- Progress Storage & Chart ----------
function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.progress);
    progressSessions = raw ? JSON.parse(raw) : [];
  } catch { progressSessions = []; }
}
function saveProgress() {
  localStorage.setItem(STORAGE_KEYS.progress, JSON.stringify(progressSessions.slice(-100)));
}

function addSession(wpm, accuracy) {
  const sess = { wpm, accuracy, ts: Date.now(), lessonId: lessons[currentLessonIndex].id };
  progressSessions.push(sess);
  saveProgress();
  drawProgressChart();
}

function drawAxes(ctx, w, h) {
  ctx.strokeStyle = "rgba(255,255,255,.25)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(28, 10); ctx.lineTo(28, h - 24); ctx.lineTo(w - 8, h - 24);
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,.5)";
  ctx.font = "10px system-ui, -apple-system, Segoe UI, Roboto";
  ctx.fillText("0", 10, h - 24);
  ctx.fillText("WPM", 6, 18);
}

function drawSeries(ctx, data, color, maxVal, w, h) {
  if (data.length === 0) return;
  const left = 28, right = w - 8, bottom = h - 24, top = 10;
  const spanX = Math.max(1, data.length - 1);
  ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.beginPath();
  data.forEach((v, i) => {
    const x = left + ((right - left) * (i / spanX));
    const y = bottom - ((bottom - top) * (v / Math.max(1, maxVal)));
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.stroke();
}

function drawProgressChart() {
  const c = el.progressChart; const ctx = c.getContext("2d");
  const w = c.width, h = c.height;
  ctx.clearRect(0,0,w,h);
  drawAxes(ctx, w, h);
  const last = progressSessions.slice(-30);
  const wpm = last.map(s => s.wpm);
  const acc = last.map(s => s.accuracy);
  const maxWpm = Math.max(40, ...wpm, 1);
  drawSeries(ctx, wpm, "#00d4ff", maxWpm, w, h);
  drawSeries(ctx, acc, "#ff7bbf", 100, w, h);
}

function drawProgressPreview(wpm, acc) {
  // Small effect: draw last point faintly while typing
  const c = el.progressChart; const ctx = c.getContext("2d");
  const w = c.width, h = c.height;
  const left = 28, bottom = h - 24, top = 10;
  const x = w - 12;
  ctx.fillStyle = "rgba(0,212,255,.25)";
  const yW = bottom - ((bottom - top) * (wpm / 60));
  ctx.fillRect(x, yW, 3, 3);
  ctx.fillStyle = "rgba(255,123,191,.25)";
  const yA = bottom - ((bottom - top) * (acc / 100));
  ctx.fillRect(x-4, yA, 3, 3);
}

// ---------- Event Handlers ----------
function onKeyDown(evt) {
  if (finished) return;
  if (!startedAtMs) { startedAtMs = Date.now(); }
  const key = normKey(evt);
  const expected = targetChars[typedIndex] || "";
  const expectedKey = expected === " " ? "space" : expected.toLowerCase();

  // Allow backspace to go back one char for correction, but count as typed
  if (key === "backspace") {
    evt.preventDefault();
    if (typedIndex > 0) {
      typedIndex -= 1; renderTarget(); highlightTargetKey();
    }
    return;
  }

  // Filter out keys we don't type (shift, ctrl, etc.)
  if (key.length > 1 && key !== "space" && key !== "enter" && key !== "tab") return;

  typedCount += 1;
  const isCorrect = (key === expectedKey) || (key === expected && key.length === 1);
  if (isCorrect) {
    correctCount += 1;
    typedIndex += 1;
    streak += 1;
    playCorrect();
  } else {
    errorCount += 1;
    streak = 0;
    playError();
  }

  renderTarget();
  highlightTargetKey();
  flashKey(key, !isCorrect);
  updateMetricsUI(Date.now());

  if (typedIndex >= targetChars.length) {
    finished = true;
    const { wpm, acc } = computeMetrics(Date.now());
    addSession(wpm, acc);
    playFinish();
    el.nextKeyHint.textContent = `Lesson complete! WPM ${wpm}, Accuracy ${acc}%`;
  }
}

function onFocusPractice() { el.hiddenInput.focus(); }

// ---------- Bootstrap ----------
function buildUI() {
  loadSettings();
  loadProgress();
  renderLessons();
  renderKeyboard();
  selectLesson(0);
  drawProgressChart();

  // Events
  window.addEventListener("keydown", onKeyDown);
  el.targetText.addEventListener("click", onFocusPractice);
  el.restartBtn.addEventListener("click", () => resetRun(false));
  el.themeToggle.addEventListener("change", (e) => saveTheme(e.target.checked));
  el.soundToggle.addEventListener("change", (e) => saveSounds(e.target.checked));
  el.resetProgressBtn.addEventListener("click", () => { progressSessions = []; saveProgress(); drawProgressChart(); });

  // Accessibility helpers
  el.hiddenInput.setAttribute("aria-hidden", "true");
  el.hiddenInput.setAttribute("tabindex", "-1");
}

document.addEventListener("DOMContentLoaded", buildUI);


