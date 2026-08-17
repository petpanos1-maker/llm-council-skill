/* ═══════════════════════════════════════════════════════════════
   Ο ΘΗΣΑΥΡΟΣ ΤΟΥ ΝΕΡΟΥ — μηχανή διαδραστικού βίντεο
   -----------------------------------------------------------------
   Ο κώδικας ΔΕΝ ξέρει τίποτα για την «Εξάτμιση». Όλο το περιεχόμενο
   έρχεται από το JSON του σταθμού (data/stationN.json), ώστε οι
   σταθμοί 2-4 να προστεθούν χωρίς αλλαγή κώδικα.
   ═══════════════════════════════════════════════════════════════ */

const STORAGE_KEY = 'water-treasure/v1';
const DEFAULT_STATION = 1;
const RING_CIRCUMFERENCE = 2 * Math.PI * 52;   // r = 52 στο SVG του timer

const $ = (id) => document.getElementById(id);

/* ── Κατάσταση παιχνιδιού ───────────────────────────────────── */

const emptyState = () => ({
  stationId: DEFAULT_STATION,
  stepIndex: 0,
  answers: {},
  unlockedPieces: [],
  inventory: [],
  soundOn: true,
});

let state = emptyState();
let station = null;      // το JSON του τρέχοντος σταθμού
let manifest = null;     // data/stations.json
let flow = [];           // τα βήματα της ροής
let clipTimer = null;    // χρονόμετρο για τα placeholder «βίντεο»
let questTimer = null;
let audioCtx = null;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) state = { ...emptyState(), ...JSON.parse(raw) };
  } catch {
    /* Σε ιδιωτική περιήγηση ή κλειδωμένο storage συνεχίζουμε in-memory. */
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* Αν δεν γράφεται, το παιχνίδι δουλεύει κανονικά — απλά δεν συνεχίζει μετά. */
  }
}

function clearState() {
  state = emptyState();
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* ό,τι και να γίνει, συνεχίζουμε */ }
}

/* ── Ήχος: μικρά μοτίβα με WebAudio (χωρίς αρχεία ήχου) ─────── */

function ensureAudio() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function tone(freq, duration = 0.18, type = 'sine', delay = 0, gain = 0.16) {
  const ctx = ensureAudio();
  if (!ctx || !state.soundOn) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  const t0 = ctx.currentTime + delay;
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.02);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

const sfx = {
  tap:      () => tone(520, 0.1, 'triangle'),
  correct:  () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'sine', i * 0.11)),
  gentle:   () => [440, 554].forEach((f, i) => tone(f, 0.24, 'sine', i * 0.13)),
  tick:     () => tone(880, 0.07, 'square', 0, 0.08),
  finish:   () => [659, 880].forEach((f, i) => tone(f, 0.3, 'triangle', i * 0.15)),
  unlock:   () => [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, 'sine', i * 0.12)),
};

/* ── Αφήγηση κειμένων (για παιδιά που δεν διαβάζουν ακόμα) ──── */

function speak(text) {
  if (!state.soundOn || !text || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'el-GR';
  utterance.rate = 0.92;
  utterance.pitch = 1.05;
  window.speechSynthesis.speak(utterance);
}

function stopSpeaking() {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
}

function announce(text) {
  $('live-region').textContent = text;
}

/* ── Φόρτωση δεδομένων ──────────────────────────────────────── */

async function loadJson(path) {
  const response = await fetch(path, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`Δεν φορτώθηκε το ${path} (${response.status})`);
  return response.json();
}

function normalizeClip(clip, index) {
  const base = typeof clip === 'string' ? { src: clip } : { ...clip };
  return {
    src: base.src || '',
    label: base.label || `Σκηνή ${index + 1}`,
    subtitle: base.subtitle || '',
    palette: base.palette || 'sea',
    placeholderSeconds: base.placeholderSeconds || 18,
    lines: Array.isArray(base.lines) ? base.lines : [],
  };
}

/* Η προεπιλεγμένη ροή: κλιπ → quiz → κλιπ → σωματικό → κλιπ →
   ανταμοιβή → μετάβαση. Ένα JSON μπορεί να ορίσει δικό του `flow`. */
function buildFlow(cfg) {
  const clips = (cfg.videoClips || []).map(normalizeClip);

  if (Array.isArray(cfg.flow) && cfg.flow.length) {
    return cfg.flow
      .map((step) => (step.type === 'video'
        ? { ...step, clip: clips[step.clipIndex ?? 0] }
        : { ...step }))
      .filter((step) => step.type !== 'video' || step.clip);
  }

  const steps = [];
  if (clips[0]) steps.push({ type: 'video', clip: clips[0], label: 'Ιστορία' });
  if (cfg.quiz) steps.push({ type: 'quiz', label: 'Ερώτηση' });
  if (clips[1]) steps.push({ type: 'video', clip: clips[1], label: 'Αποκάλυψη' });
  if (cfg.bodyQuest) steps.push({ type: 'bodyQuest', label: 'Παιχνίδι' });
  if (clips[2]) steps.push({ type: 'video', clip: clips[2], label: 'Ανταμοιβή' });
  if (cfg.reward) steps.push({ type: 'reward', label: 'Χάρτης' });
  steps.push({ type: 'transition', label: 'Συνέχεια' });

  // Τυχόν επιπλέον κλιπ (σταθμοί με περισσότερες σκηνές) μπαίνουν πριν την ανταμοιβή.
  clips.slice(3).forEach((clip, i) => {
    const rewardIndex = steps.findIndex((s) => s.type === 'reward');
    const at = rewardIndex === -1 ? steps.length : rewardIndex;
    steps.splice(at + i, 0, { type: 'video', clip, label: 'Ιστορία' });
  });

  return steps;
}

/* ── Οθόνες ─────────────────────────────────────────────────── */

const SCREENS = ['screen-start', 'screen-video', 'screen-reward', 'screen-transition'];

function showScreen(id) {
  SCREENS.forEach((screenId) => { $(screenId).hidden = screenId !== id; });
}

function renderSteps() {
  const list = $('steps');
  list.innerHTML = '';
  flow.forEach((step, index) => {
    const li = document.createElement('li');
    li.className = index < state.stepIndex ? 'is-done'
      : index === state.stepIndex ? 'is-current' : '';
    li.title = step.label || '';
    list.appendChild(li);
  });
}

function renderBag() {
  const list = $('bag-items');
  list.innerHTML = '';
  state.inventory.forEach((item) => {
    const li = document.createElement('li');
    const img = document.createElement('img');
    img.src = item.image;
    img.alt = item.label || '';
    li.appendChild(img);
    list.appendChild(li);
  });
  if (!state.inventory.length) {
    const li = document.createElement('li');
    li.setAttribute('aria-hidden', 'true');
    list.appendChild(li);
  }
}

/* ── Ροή ────────────────────────────────────────────────────── */

function goToStep(index) {
  stopClip();
  stopQuest();
  stopSpeaking();

  state.stepIndex = Math.max(0, Math.min(index, flow.length - 1));
  saveState();
  renderSteps();

  const step = flow[state.stepIndex];
  hideOverlays();

  switch (step.type) {
    case 'video':      playClip(step.clip); break;
    case 'quiz':       showQuiz(); break;
    case 'bodyQuest':  showQuest(); break;
    case 'reward':     showReward(); break;
    case 'transition': showTransition(); break;
    default:           nextStep();
  }
}

function nextStep() {
  if (state.stepIndex >= flow.length - 1) {
    showTransition();
    return;
  }
  goToStep(state.stepIndex + 1);
}

function hideOverlays() {
  $('overlay-quiz').hidden = true;
  $('overlay-quest').hidden = true;
  $('videostage').classList.remove('is-overlaid');
}

/* ── Βίντεο & placeholder καρέ ──────────────────────────────── */

function stopClip() {
  clearInterval(clipTimer);
  clipTimer = null;
  const video = $('video');
  video.pause();
  video.onended = null;
  video.onerror = null;
  video.ontimeupdate = null;
}

function setProgress(ratio) {
  $('video-progress').style.width = `${Math.min(100, Math.max(0, ratio * 100))}%`;
}

function playClip(clip) {
  showScreen('screen-video');
  const video = $('video');
  const placeholder = $('placeholder');
  setProgress(0);

  const runPlaceholder = () => {
    stopClip();
    video.hidden = true;
    placeholder.hidden = false;
    placeholder.dataset.palette = clip.palette;
    $('placeholder-label').textContent = clip.label;
    $('placeholder-subtitle').textContent = clip.subtitle;

    const lines = clip.lines.length ? clip.lines : [clip.subtitle || '…'];
    const total = clip.placeholderSeconds;
    const perLine = total / lines.length;
    let elapsed = 0;
    let lineIndex = -1;

    const advanceLine = () => {
      lineIndex += 1;
      if (lineIndex >= lines.length) return;
      $('placeholder-line').textContent = lines[lineIndex];
      speak(lines[lineIndex].replace(/^[Α-ΩΪΫA-Z\s-]+:\s*/, ''));
    };
    advanceLine();

    clipTimer = setInterval(() => {
      elapsed += 0.25;
      setProgress(elapsed / total);
      if (Math.floor(elapsed / perLine) > lineIndex) advanceLine();
      if (elapsed >= total) { stopClip(); onClipEnd(); }
    }, 250);
  };

  if (!clip.src) { runPlaceholder(); return; }

  // Πραγματικό βίντεο· αν λείπει το αρχείο, πέφτουμε στο placeholder καρέ.
  placeholder.hidden = true;
  video.hidden = false;
  video.src = clip.src;
  video.onerror = runPlaceholder;
  video.onended = onClipEnd;
  video.ontimeupdate = () => {
    if (video.duration) setProgress(video.currentTime / video.duration);
  };
  video.play().catch(runPlaceholder);
}

function onClipEnd() {
  setProgress(1);
  nextStep();
}

function replayClip() {
  const step = flow[state.stepIndex];
  if (step && step.type === 'video') playClip(step.clip);
}

/* ── Interactive Point A — Quiz ─────────────────────────────── */

function showQuiz() {
  const quiz = station.quiz;
  showScreen('screen-video');
  $('videostage').classList.add('is-overlaid');
  $('overlay-quiz').hidden = false;

  $('quiz-question').textContent = quiz.question;
  $('quiz-helper').textContent = quiz.helper || '';
  $('quiz-feedback').hidden = true;

  const container = $('quiz-options');
  container.className = 'options';
  container.innerHTML = '';

  quiz.options.forEach((option, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'option';
    button.dataset.index = String(index);

    if (option.icon) {
      const img = document.createElement('img');
      img.src = option.icon;
      img.alt = '';
      button.appendChild(img);
    }
    const span = document.createElement('span');
    span.textContent = option.text;
    button.appendChild(span);

    button.addEventListener('click', () => answerQuiz(index));
    container.appendChild(button);
  });

  speak(`${quiz.question} ${quiz.options.map((o) => o.text).join('. ')}`);
  announce(quiz.question);
}

function answerQuiz(index) {
  const quiz = station.quiz;
  const container = $('quiz-options');
  if (container.classList.contains('is-answered')) return;
  container.classList.add('is-answered');

  const chosen = quiz.options[index];
  state.answers.quiz = index;
  saveState();

  // Καμία απάντηση δεν μπλοκάρει: δείχνουμε τη σωστή και ενθαρρύνουμε.
  Array.from(container.children).forEach((button, i) => {
    if (i === index) button.classList.add('is-chosen');
    if (quiz.options[i].correct) button.classList.add('is-correct');
    else if (i !== index) button.classList.add('is-dimmed');
  });

  const message = chosen.feedback
    || (chosen.correct ? 'Μπράβο!' : 'Ωραία σκέψη! Ας δούμε τι λέει ο καπετάνιος.');
  $('quiz-feedback-text').textContent = message;
  $('quiz-feedback').hidden = false;
  $('btn-quiz-continue').textContent = quiz.continueLabel || 'Συνέχεια';
  $('btn-quiz-continue').focus();

  if (chosen.correct) sfx.correct(); else sfx.gentle();
  speak(message);
  announce(message);
}

/* ── Interactive Point B — Σωματικό παιχνίδι ────────────────── */

function stopQuest() {
  clearInterval(questTimer);
  questTimer = null;
}

function showQuest() {
  const quest = station.bodyQuest;
  showScreen('screen-video');
  $('videostage').classList.add('is-overlaid');
  $('overlay-quest').hidden = false;

  $('quest-title').textContent = quest.title || quest.instruction;
  $('quest-hint').textContent = quest.adultHint || '';
  $('btn-quest-done').textContent = quest.doneLabel || 'Το κάναμε!';
  $('btn-quest-done').classList.remove('is-pulsing');
  $('timer').classList.remove('is-finished');

  const steps = $('quest-steps');
  steps.innerHTML = '';
  (quest.steps && quest.steps.length ? quest.steps : [quest.instruction]).forEach((text) => {
    const li = document.createElement('li');
    li.textContent = text;
    steps.appendChild(li);
  });

  const total = quest.durationSeconds || 25;
  let remaining = total;
  $('timer-fill').style.strokeDasharray = String(RING_CIRCUMFERENCE);
  $('timer-fill').style.strokeDashoffset = '0';
  $('timer-count').textContent = String(remaining);

  speak([quest.instruction, ...(quest.steps || [])].join('. '));
  announce(quest.instruction);

  stopQuest();
  questTimer = setInterval(() => {
    remaining -= 1;
    $('timer-count').textContent = String(Math.max(0, remaining));
    $('timer-fill').style.strokeDashoffset =
      String(RING_CIRCUMFERENCE * (1 - remaining / total));

    if (remaining <= 5 && remaining > 0) sfx.tick();
    if (remaining <= 0) {
      stopQuest();
      $('timer').classList.add('is-finished');
      $('btn-quest-done').classList.add('is-pulsing');
      $('timer-sr').textContent = 'Ο χρόνος τελείωσε. Πατήστε «Το κάναμε!».';
      sfx.finish();
    }
  }, 1000);
}

/* ── Ανταμοιβή: ξεκλείδωμα χάρτη + αντικείμενο ──────────────── */

async function renderMap(currentPieceId) {
  const holder = $('mapholder');
  holder.innerHTML = '';

  try {
    const response = await fetch('assets/map/map.svg', { cache: 'no-cache' });
    if (!response.ok) throw new Error('map');
    holder.innerHTML = await response.text();
  } catch {
    // Άνοιγμα με διπλό κλικ (file://): το fetch μπλοκάρεται — δείχνουμε απλή εικόνα.
    const img = document.createElement('img');
    img.src = 'assets/map/map.svg';
    img.alt = 'Ο χάρτης του θησαυρού';
    img.style.width = '100%';
    holder.appendChild(img);
    return;
  }

  state.unlockedPieces.forEach((id) => {
    const piece = holder.querySelector(`#${CSS.escape(id)}`);
    if (piece) piece.classList.add('is-unlocked');
  });

  const current = currentPieceId && holder.querySelector(`#${CSS.escape(currentPieceId)}`);
  if (current) {
    current.classList.add('is-unlocked');
    // Επανεκκίνηση της animation ώστε να «γεμίσει» μπροστά στα παιδιά.
    current.classList.remove('is-revealing');
    void current.getBoundingClientRect();
    current.classList.add('is-revealing');
  }
}

function showReward() {
  const reward = station.reward;
  showScreen('screen-reward');

  const pieceId = reward.mapPieceId || `piece-${station.station}`;
  if (!state.unlockedPieces.includes(pieceId)) state.unlockedPieces.push(pieceId);

  if (reward.inventoryItem
      && !state.inventory.some((item) => item.image === reward.inventoryItem)) {
    state.inventory.push({
      image: reward.inventoryItem,
      label: reward.inventoryItemLabel || 'Στοιχείο',
    });
  }
  saveState();

  $('reward-title').textContent = reward.title || 'Ξεκλειδώσατε ένα κομμάτι του χάρτη!';
  $('piece-image').src = reward.mapPieceImage || '';
  $('piece-image').alt = reward.mapPieceLabel || '';
  $('piece-label').textContent = reward.mapPieceLabel || '';
  $('item-image').src = reward.inventoryItem || '';
  $('item-image').alt = reward.inventoryItemLabel || '';
  $('item-label').textContent = reward.inventoryItemLabel || '';
  $('btn-reward-continue').textContent = reward.continueLabel || 'Συνεχίζουμε!';

  renderBag();
  renderMap(pieceId);
  sfx.unlock();
  speak(reward.title || '');
  announce(reward.title || '');
}

/* ── Μετάβαση στον επόμενο σταθμό ───────────────────────────── */

function showTransition() {
  showScreen('screen-transition');
  state.stepIndex = flow.length - 1;
  saveState();
  renderSteps();

  const nextId = station.nextStation;
  const next = manifest && manifest.stations.find((s) => s.station === nextId);
  const button = $('btn-next-station');

  if (next) {
    $('transition-title').textContent = `Συνέχεια στον Σταθμό ${next.station}: ${next.title}`;
    if (next.available) {
      $('transition-text').textContent = 'Ο ατμός ανεβαίνει ψηλά... Πάμε να δούμε τι θα συμβεί εκεί!';
      button.disabled = false;
      button.textContent = `Πάμε στον Σταθμό ${next.station}!`;
    } else {
      $('transition-text').textContent =
        `Ο Σταθμός ${next.station} («${next.title}») ετοιμάζεται. Μέχρι τότε, μπορείτε να ξαναπαίξετε τον Σταθμό ${station.station}.`;
      button.disabled = true;
      button.textContent = 'Σύντομα κοντά σας';
    }
  } else {
    $('transition-title').textContent = 'Τέλος του ταξιδιού!';
    $('transition-text').textContent = 'Βρήκατε όλα τα κομμάτια του χάρτη!';
    button.disabled = true;
  }

  speak($('transition-title').textContent);
}

/* ── Έναρξη σταθμού ─────────────────────────────────────────── */

async function startStation(stationId, { fromStart = true } = {}) {
  const entry = manifest.stations.find((s) => s.station === stationId)
    || manifest.stations[0];

  station = await loadJson(entry.data);
  flow = buildFlow(station);
  state.stationId = station.station;

  $('topbar-station').textContent = `Σταθμός ${station.station}`;
  $('topbar-name').textContent = station.title;
  document.title = `Ο Θησαυρός του Νερού — Σταθμός ${station.station}: ${station.title}`;

  renderBag();
  goToStep(fromStart ? 0 : state.stepIndex);
}

function showStartScreen() {
  showScreen('screen-start');
  const intro = station ? station.intro : null;
  if (intro) {
    $('start-text').textContent = intro.text || '';
    $('btn-start').textContent = intro.startLabel || 'Ξεκινάμε!';
    if (intro.headline) $('start-title').textContent = intro.headline;
  }
  const canResume = state.stepIndex > 0 && state.stepIndex < flow.length;
  $('btn-resume').hidden = !canResume;
  renderSteps();
  renderBag();
}

/* ── Χειριστές κουμπιών ─────────────────────────────────────── */

function wireEvents() {
  $('btn-start').addEventListener('click', () => {
    ensureAudio();
    sfx.tap();
    goToStep(0);
  });

  $('btn-resume').addEventListener('click', () => {
    ensureAudio();
    sfx.tap();
    goToStep(state.stepIndex);
  });

  $('btn-skip').addEventListener('click', () => { sfx.tap(); stopClip(); nextStep(); });
  $('btn-replay').addEventListener('click', () => { sfx.tap(); replayClip(); });
  $('btn-quiz-continue').addEventListener('click', () => { sfx.tap(); nextStep(); });
  $('btn-quest-done').addEventListener('click', () => { sfx.tap(); stopQuest(); nextStep(); });
  $('btn-reward-continue').addEventListener('click', () => { sfx.tap(); nextStep(); });

  $('btn-replay-station').addEventListener('click', () => {
    sfx.tap();
    startStation(state.stationId, { fromStart: true });
  });

  $('btn-next-station').addEventListener('click', async () => {
    sfx.tap();
    const nextId = station.nextStation;
    const next = manifest.stations.find((s) => s.station === nextId);
    if (next && next.available) {
      state.stepIndex = 0;
      await startStation(nextId, { fromStart: true });
    }
  });

  $('btn-sound').addEventListener('click', (event) => {
    state.soundOn = !state.soundOn;
    event.currentTarget.setAttribute('aria-pressed', String(state.soundOn));
    if (!state.soundOn) stopSpeaking(); else sfx.tap();
    saveState();
  });

  // «Νέα ομάδα»: καθαρίζει τον χάρτη και την τσάντα για το επόμενο τμήμα.
  $('btn-restart').addEventListener('click', async () => {
    const ok = window.confirm(
      'Νέα ομάδα παιδιών;\n\nΟ χάρτης και η τσάντα αδειάζουν και ξεκινάμε από την αρχή.'
    );
    if (!ok) return;
    const sound = state.soundOn;
    clearState();
    state.soundOn = sound;
    saveState();
    await startStation(DEFAULT_STATION, { fromStart: true });
    showStartScreen();
  });

  // Κενό/Enter σε οθόνη βίντεο = παύση/συνέχεια για τον ενήλικα.
  document.addEventListener('keydown', (event) => {
    if (event.code !== 'Space' || $('screen-video').hidden) return;
    if (document.activeElement && document.activeElement.tagName === 'BUTTON') return;
    event.preventDefault();
    const video = $('video');
    if (video.hidden) return;
    if (video.paused) video.play(); else video.pause();
  });

  window.addEventListener('beforeunload', saveState);
}

/* ── Εκκίνηση ───────────────────────────────────────────────── */

async function boot() {
  loadState();
  $('btn-sound').setAttribute('aria-pressed', String(state.soundOn));
  wireEvents();

  // ?station=2 φορτώνει οποιονδήποτε σταθμό για δοκιμή, ακόμα κι αν δεν
  // έχει «ανοίξει» για τα παιδιά (χρήσιμο για έλεγχο νέων σεναρίων).
  const requested = parseInt(new URLSearchParams(location.search).get('station'), 10);

  try {
    manifest = await loadJson('data/stations.json');
    if (Number.isInteger(requested)) {
      await startStation(requested, { fromStart: true });
    } else {
      await startStation(state.stationId || DEFAULT_STATION, { fromStart: false });
    }
  } catch (error) {
    $('start-text').textContent =
      'Δεν φορτώθηκαν τα δεδομένα. Ανοίξτε την εφαρμογή μέσω τοπικού server '
      + '(π.χ. python3 -m http.server) και όχι με διπλό κλικ στο αρχείο.';
    console.error(error);
  }

  showStartScreen();
}

boot();
