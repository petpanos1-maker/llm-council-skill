/* ═══════════════════════════════════════════════════════════════
   ΚΙΝΟΥΜΕΝΕΣ ΣΚΗΝΕΣ — το «βίντεο» της εφαρμογής
   -----------------------------------------------------------------
   Παίζει κάθε σκηνή ως καρτούν: κατάστρωμα, θάλασσα με κύματα, ήλιος,
   δύο πειρατές που μιλάνε, χειρονομούν και ανοιγοκλείνουν τα μάτια.
   Οδηγείται από τα `beats` του JSON — μία ατάκα, ένας ομιλητής, μία
   χειρονομία, ένα εφέ. Αντικαθίσταται από πραγματικό βίντεο μόλις
   μπει αρχείο .mp4 στο assets/video/.
   ═══════════════════════════════════════════════════════════════ */

const CHARACTERS = {
  nikolas: { name: 'ΜΠΑΡΜΠΑ-ΝΙΚΟΛΑΣ', side: 'left', voicePitch: 0.72, voiceRate: 0.86 },
  pirogos: { name: 'ΠΙΡΟΓΟΣ', side: 'right', voicePitch: 1.32, voiceRate: 1.0 },
};

/* Ένας πειρατής: κεφάλι, μάτια, στόμα, δύο χέρια — όλα με δικά τους ids
   ώστε να κινούνται ανεξάρτητα. `x` = θέση στη σκηνή, `flip` = κοιτάει αριστερά. */
function pirate(id, x, flip) {
  const isNikolas = id === 'nikolas';
  const skin = isNikolas ? '#e8b98d' : '#f0c69b';
  const coat = isNikolas ? '#8c2f39' : '#2f6d8c';
  const sleeve = isNikolas ? '#722630' : '#255875';   // πιο σκούρο, για να ξεχωρίζει το χέρι
  const shirt = isNikolas ? '#e8d9b0' : '#e8e2d0';
  const brow = isNikolas ? '#cfcfcf' : '#5a4632';

  // Ο Μπαρμπα-Νικόλας φοράει τρίκοχο με κρανίο· ο Πιρόγος κόκκινη μπαντάνα.
  const hat = isNikolas
    ? `<g class="ct-hat">
         <path d="M -104 -452 q 26 -86 104 -86 q 78 0 104 86 z" fill="#2b2b33"/>
         <path d="M -164 -440 q 164 -54 328 0 q -60 44 -164 44 q -104 0 -164 -44 z" fill="#3a3a45"/>
         <path d="M -164 -440 q 164 30 328 0 q -164 40 -328 0 z" fill="#22222a"/>
         <circle cx="0" cy="-486" r="17" fill="#e8c33a"/>
         <path d="M -26 -486 h 52 M 0 -512 v 52" stroke="#2b2b33" stroke-width="8" stroke-linecap="round"/>
       </g>`
    : `<g class="ct-hat">
         <path d="M -108 -430 q 20 -66 108 -66 q 88 0 108 66 q -108 34 -216 0 z" fill="#c8402f"/>
         <path d="M 100 -434 q 46 4 62 44 q -38 -14 -66 -20 z" fill="#b3392a"/>
         <g fill="#fff" opacity=".9">
           <circle cx="-56" cy="-452" r="7"/><circle cx="4" cy="-470" r="7"/><circle cx="64" cy="-450" r="7"/>
         </g>
       </g>`;

  const beard = isNikolas
    ? `<path d="M -100 -344 q -26 140 100 172 q 126 -32 100 -172 q -44 48 -100 48 q -56 0 -100 -48 z"
             fill="#dcdcdc"/>
       <path d="M -56 -218 q 56 36 112 0 q -16 58 -56 58 q -40 0 -56 -58 z" fill="#c8c8c8"/>`
    : '';

  // Μουστάκι πάνω από το στόμα — μπαίνει μετά το γένι, πριν το στόμα.
  const moustache = isNikolas
    ? `<path d="M -66 -336 q 34 -20 66 -8 q 32 -12 66 8 q -30 30 -66 16 q -36 14 -66 -16 z" fill="#e6e6e6"/>`
    : `<path d="M -40 -300 q 40 20 80 0 q -12 24 -40 24 q -28 0 -40 -24 z" fill="#4a3524" opacity=".85"/>`;

  const mouthY = isNikolas ? -292 : -282;

  return `
  <g class="ct-char ct-char--${id}" id="ct-${id}"
     transform="translate(${x} 902) scale(${flip ? -0.84 : 0.84} 0.84)">
    <g class="ct-body">
      <!-- σώμα -->
      <path d="M -150 40 q 6 -196 60 -252 q 40 -30 90 -30 q 50 0 90 30 q 54 56 60 252 z" fill="${coat}"/>
      <path d="M -36 -244 q 36 40 72 0 l 26 284 h -124 z" fill="${shirt}" opacity=".95"/>
      <path d="M -150 4 h 300 l 4 36 h -308 z" fill="#3a2a1c"/>
      <rect x="-34" y="-4" width="68" height="46" rx="8" fill="#e8c33a"/>

      <!-- κεφάλι -->
      <g class="ct-head">
        <path d="M -16 -286 h 32 v 50 h -32 z" fill="${skin}"/>
        <ellipse cx="0" cy="-372" rx="98" ry="106" fill="${skin}"/>
        <ellipse cx="-96" cy="-362" rx="16" ry="21" fill="${skin}"/>
        <ellipse cx="96" cy="-362" rx="16" ry="21" fill="${skin}"/>
        <circle cx="99" cy="-344" r="13" fill="none" stroke="#e8c33a" stroke-width="6"/>

        <g class="ct-eyes">
          <ellipse cx="-38" cy="-392" rx="18" ry="20" fill="#fff"/>
          <ellipse cx="38" cy="-392" rx="18" ry="20" fill="#fff"/>
          <circle class="ct-pupil" cx="-34" cy="-390" r="9" fill="#22303a"/>
          <circle class="ct-pupil" cx="42" cy="-390" r="9" fill="#22303a"/>
        </g>
        <g class="ct-brows" stroke="${brow}" stroke-width="10" stroke-linecap="round">
          <line x1="-58" y1="-422" x2="-20" y2="-428"/>
          <line x1="20" y1="-428" x2="58" y2="-422"/>
        </g>
        <path d="M 0 -380 q 16 24 -2 32" fill="none" stroke="#c98f61" stroke-width="8" stroke-linecap="round"/>

        ${beard}
        ${moustache}
        <g class="ct-mouth-wrap">
          <ellipse class="ct-mouth" cx="0" cy="${mouthY}" rx="27" ry="15" fill="#5c2020"/>
          <path class="ct-tongue" d="M -15 ${mouthY + 5} q 15 15 30 0 z" fill="#b8555a"/>
        </g>
        ${hat}
      </g>

      <!-- χέρια: μπαίνουν τελευταία ώστε οι χειρονομίες να φαίνονται
           μπροστά από το σώμα και το κεφάλι -->
      <g class="ct-arm ct-arm--back">
        <path d="M 100 -244 q 70 26 84 118 q 8 42 -24 50 q -30 8 -40 -32 q -14 -66 -42 -94 z" fill="${sleeve}"/>
        <circle cx="158" cy="-62" r="28" fill="${skin}"/>
      </g>
      <g class="ct-arm ct-arm--front">
        <path d="M -100 -244 q -70 26 -84 118 q -8 42 24 50 q 30 8 40 -32 q 14 -66 42 -94 z" fill="${sleeve}"/>
        <circle cx="-158" cy="-62" r="28" fill="${skin}"/>
      </g>
    </g>
  </g>`;
}

function sceneSvg() {
  return `
<svg class="ct-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <linearGradient id="ct-sky" x1="0" y1="0" x2="0" y2="1">
      <stop class="ct-sky-top" offset="0%" stop-color="#7fd4f0"/>
      <stop class="ct-sky-bottom" offset="100%" stop-color="#d8f2fb"/>
    </linearGradient>
    <radialGradient id="ct-sunfill" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#fff3b0"/><stop offset="70%" stop-color="#ffd24a"/>
      <stop offset="100%" stop-color="#ffb703"/>
    </radialGradient>
    <linearGradient id="ct-deck" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#a9762f"/><stop offset="100%" stop-color="#7a5320"/>
    </linearGradient>
  </defs>

  <rect x="0" y="0" width="1600" height="640" fill="url(#ct-sky)"/>

  <!-- ήλιος -->
  <g class="ct-sun" transform="translate(1310 148)">
    <g class="ct-sunrays">
      ${Array.from({ length: 12 }, (_, i) =>
        `<rect x="-7" y="-190" width="14" height="52" rx="7" fill="#ffd24a" opacity=".85"
               transform="rotate(${i * 30})"/>`).join('')}
    </g>
    <circle class="ct-sundisc" r="92" fill="url(#ct-sunfill)"/>
    <g class="ct-sunface">
      <circle cx="-30" cy="-14" r="8" fill="#a5711a"/>
      <circle cx="30" cy="-14" r="8" fill="#a5711a"/>
      <path d="M -34 18 q 34 30 68 0" fill="none" stroke="#a5711a" stroke-width="8" stroke-linecap="round"/>
    </g>
  </g>

  <!-- σύννεφα -->
  <g class="ct-clouds" fill="#ffffff" opacity=".9">
    <g class="ct-cloud ct-cloud--1">
      <ellipse cx="240" cy="150" rx="96" ry="46"/><ellipse cx="316" cy="164" rx="66" ry="34"/>
      <ellipse cx="170" cy="166" rx="58" ry="30"/>
    </g>
    <g class="ct-cloud ct-cloud--2">
      <ellipse cx="820" cy="96" rx="74" ry="34"/><ellipse cx="880" cy="108" rx="52" ry="26"/>
    </g>
  </g>

  <!-- θάλασσα -->
  <g class="ct-sea">
    <rect x="0" y="470" width="1600" height="220" fill="#2a9dd6"/>
    <g class="ct-wave ct-wave--back">
      <path d="M 0 470 q 100 -26 200 0 t 200 0 t 200 0 t 200 0 t 200 0 t 200 0 t 200 0 t 200 0 t 200 0
               V 700 H 0 Z" fill="#37abe0"/>
    </g>
    <g class="ct-wave ct-wave--mid">
      <path d="M 0 512 q 120 -30 240 0 t 240 0 t 240 0 t 240 0 t 240 0 t 240 0 t 240 0
               V 700 H 0 Z" fill="#1c7fb5"/>
    </g>
    <g class="ct-wave ct-wave--front">
      <path d="M 0 566 q 140 -26 280 0 t 280 0 t 280 0 t 280 0 t 280 0 t 280 0
               V 700 H 0 Z" fill="#13699a"/>
    </g>
    <g class="ct-sparkles" fill="#fff" opacity=".75">
      <ellipse cx="300" cy="536" rx="26" ry="5"/><ellipse cx="700" cy="576" rx="34" ry="5"/>
      <ellipse cx="1150" cy="546" rx="28" ry="5"/><ellipse cx="1420" cy="592" rx="24" ry="5"/>
    </g>
  </g>

  <!-- ατμός που ανεβαίνει από τη θάλασσα -->
  <g class="ct-steam" stroke="#ffffff" stroke-width="13" stroke-linecap="round" fill="none" opacity="0">
    <path class="ct-wisp ct-wisp--1" d="M 250 560 C 210 480 300 440 258 356"/>
    <path class="ct-wisp ct-wisp--2" d="M 690 580 C 650 496 740 456 698 366"/>
    <path class="ct-wisp ct-wisp--3" d="M 1130 566 C 1090 486 1180 446 1138 358"/>
    <path class="ct-wisp ct-wisp--4" d="M 1440 588 C 1400 508 1490 468 1448 380"/>
  </g>

  <!-- κατάστρωμα -->
  <g class="ct-ship">
    <path d="M 0 700 h 1600 v 200 H 0 Z" fill="url(#ct-deck)"/>
    <g stroke="#5e3f18" stroke-width="4" opacity=".55">
      <line x1="0" y1="742" x2="1600" y2="742"/><line x1="0" y1="800" x2="1600" y2="800"/>
      <line x1="0" y1="858" x2="1600" y2="858"/>
      <line x1="380" y1="700" x2="380" y2="900"/><line x1="900" y1="700" x2="900" y2="900"/>
      <line x1="1320" y1="700" x2="1320" y2="900"/>
    </g>
    <rect x="0" y="686" width="1600" height="22" fill="#8a5a2b"/>
    <!-- χαμηλή κουπαστή, πίσω από τους πειρατές -->
    <g fill="#8a5a2b">
      <rect x="60" y="648" width="18" height="52" rx="6"/><rect x="1522" y="648" width="18" height="52" rx="6"/>
      <rect x="760" y="648" width="18" height="52" rx="6"/>
      <rect x="40" y="636" width="1520" height="18" rx="9"/>
    </g>
  </g>

  <!-- βαρέλι με τον χάρτη -->
  <g class="ct-barrel" transform="translate(150 640)">
    <path d="M -78 0 q -14 90 0 180 q 78 22 156 0 q 14 -90 0 -180 q -78 -22 -156 0 z" fill="#9c6b2f"/>
    <g stroke="#5e3f18" stroke-width="9" fill="none">
      <path d="M -80 46 q 80 20 160 0"/><path d="M -80 128 q 80 20 160 0"/>
    </g>
    <g class="ct-map">
      <path d="M -92 -14 q 92 -34 184 0 q -92 30 -184 0 z" fill="#f4e3ba" stroke="#8a6b3b" stroke-width="4"/>
      <g class="ct-map-mark" fill="#a3402a">
        <path d="M 24 -22 l 18 18 M 42 -22 l -18 18" stroke="#a3402a" stroke-width="7" stroke-linecap="round"/>
      </g>
      <g class="ct-map-glow" opacity="0">
        <path d="M -92 -14 q 92 -34 184 0 q -92 30 -184 0 z" fill="#ffe066"/>
      </g>
    </g>
  </g>

  ${pirate('nikolas', 560, false)}
  ${pirate('pirogos', 1080, true)}
</svg>`;
}

/* ── Ο αναπαραγωγέας σκηνών ─────────────────────────────────── */

export function createCartoon(host, { speak, stopSpeaking, isSoundOn }) {
  host.innerHTML = `
    <div class="ct-stage" id="ct-stage">
      ${sceneSvg()}
      <div class="ct-bubble" id="ct-bubble" hidden>
        <span class="ct-bubble__who" id="ct-who"></span>
        <p class="ct-bubble__text" id="ct-text"></p>
      </div>
      <p class="ct-caption" id="ct-caption" aria-live="polite"></p>
    </div>`;

  const stage = host.querySelector('#ct-stage');
  const bubble = host.querySelector('#ct-bubble');
  const whoEl = host.querySelector('#ct-who');
  const textEl = host.querySelector('#ct-text');
  const captionEl = host.querySelector('#ct-caption');
  const chars = {
    nikolas: host.querySelector('#ct-nikolas'),
    pirogos: host.querySelector('#ct-pirogos'),
  };

  let timers = [];
  let typing = null;
  let finished = null;

  const clearTimers = () => {
    timers.forEach(clearTimeout);
    timers = [];
    clearInterval(typing);
    typing = null;
  };
  const later = (fn, ms) => { timers.push(setTimeout(fn, ms)); };

  /* Ατάκες σαν «ΠΙΡΟΓΟΣ: κείμενο» μετατρέπονται σε beats αυτόματα,
     ώστε να παίζει και ένα JSON που έχει μόνο `lines`. */
  function toBeats(clip) {
    if (Array.isArray(clip.beats) && clip.beats.length) return clip.beats;
    return (clip.lines || []).map((line) => {
      const match = /^([Α-ΩΪΫA-Z\s-]+):\s*(.*)$/.exec(line);
      const label = (match ? match[1] : '').trim();
      const speaker = label.startsWith('ΠΙΡΟΓΟΣ') ? 'pirogos'
        : label ? 'nikolas' : 'narrator';
      return { speaker, text: match ? match[2] : line };
    });
  }

  function resetActors() {
    Object.values(chars).forEach((el) => {
      el.classList.remove('is-talking', 'is-active');
      el.dataset.gesture = '';
    });
    stage.dataset.focus = 'wide';
    stage.dataset.fx = '';
  }

  function playBeat(beat, index, beats, onDone) {
    const speaker = chars[beat.speaker] ? beat.speaker : null;
    resetActors();

    if (speaker) {
      const actor = chars[speaker];
      actor.classList.add('is-active', 'is-talking');
      actor.dataset.gesture = beat.gesture || '';
      stage.dataset.focus = CHARACTERS[speaker].side;
      whoEl.textContent = CHARACTERS[speaker].name;
      bubble.dataset.side = CHARACTERS[speaker].side;
      bubble.hidden = false;
    } else {
      bubble.hidden = true;
    }
    if (beat.fx) stage.dataset.fx = beat.fx;

    captionEl.textContent = beat.text;

    // Γράψιμο του κειμένου γράμμα-γράμμα, όσο «μιλάει» ο χαρακτήρας.
    textEl.textContent = '';
    let i = 0;
    typing = setInterval(() => {
      i += 1;
      textEl.textContent = beat.text.slice(0, i);
      if (i >= beat.text.length) { clearInterval(typing); typing = null; }
    }, 28);

    const words = beat.text.split(/\s+/).length;
    const hold = beat.durationMs || Math.max(2600, 620 + words * 400);

    if (isSoundOn()) {
      speak(beat.text, {
        pitch: speaker ? CHARACTERS[speaker].voicePitch : 1,
        rate: speaker ? CHARACTERS[speaker].voiceRate : 0.95,
      });
    }

    later(() => {
      chars[speaker]?.classList.remove('is-talking');
      onDone();
    }, hold);
  }

  function play(clip, { onEnd, onProgress } = {}) {
    stop();
    finished = onEnd;
    const beats = toBeats(clip);
    stage.dataset.palette = clip.palette || 'sea';

    if (!beats.length) { later(() => onEnd && onEnd(), 800); return; }

    const step = (index) => {
      if (index >= beats.length) {
        resetActors();
        bubble.hidden = true;
        onProgress && onProgress(1);
        later(() => finished && finished(), 700);
        return;
      }
      onProgress && onProgress(index / beats.length);
      playBeat(beats[index], index, beats, () => later(() => step(index + 1), 320));
    };

    later(() => step(0), 500);
  }

  function stop() {
    clearTimers();
    stopSpeaking();
    resetActors();
    bubble.hidden = true;
    captionEl.textContent = '';
    finished = null;
  }

  return { play, stop, element: stage };
}
