/* =========================================================
   把位练习 · Classical guitar fretboard trainer
   Vanilla JS, no external dependencies.
   ========================================================= */

(() => {
  "use strict";

  /* ---------- Music data ---------- */

  // Written pitches of the open strings (guitar notation sounds an octave lower).
  const STRINGS = [
    { number: 1, openMidi: 76, tuning: "E", tuningLabel: "高音 E" },
    { number: 2, openMidi: 71, tuning: "B", tuningLabel: "B" },
    { number: 3, openMidi: 67, tuning: "G", tuningLabel: "G" },
    { number: 4, openMidi: 62, tuning: "D", tuningLabel: "D" },
    { number: 5, openMidi: 57, tuning: "A", tuningLabel: "A" },
    { number: 6, openMidi: 52, tuning: "E", tuningLabel: "低音 E" },
  ];

  const PITCH_CLASSES = [
    { letter: "C", accidental: "", solfege: "do", black: false },
    { letter: "C", accidental: "♯", solfege: "do", black: true },
    { letter: "D", accidental: "", solfege: "re", black: false },
    { letter: "D", accidental: "♯", solfege: "re", black: true },
    { letter: "E", accidental: "", solfege: "mi", black: false },
    { letter: "F", accidental: "", solfege: "fa", black: false },
    { letter: "F", accidental: "♯", solfege: "fa", black: true },
    { letter: "G", accidental: "", solfege: "sol", black: false },
    { letter: "G", accidental: "♯", solfege: "sol", black: true },
    { letter: "A", accidental: "", solfege: "la", black: false },
    { letter: "A", accidental: "♯", solfege: "la", black: true },
    { letter: "B", accidental: "", solfege: "si", black: false },
  ];

  const LETTER_INDEX = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
  const BLACK_PITCH_CLASSES = new Set([1, 3, 6, 8, 10]);
  const MAX_FRET = 12;
  const STORAGE_KEY = "classical-guitar-fretboard-v1";

  const STAFF = {
    left: 66,
    right: 604,
    top: 86,
    bottom: 158,
    middle: 122,
    spacing: 18,
    noteX: 430,
  };

  const FB = {
    left: 104,
    right: 1094,
    top: 80,
    bottom: 260,
    gap: 36,
    frets: 12,
    neckX: 96,
    neckY: 56,
    neckW: 1006,
    neckH: 252,
    openX: 68,
  };

  const SLOT_RADIUS = 12.5;
  const RING_RADIUS = 14.5;

  /* ---------- Element lookup ---------- */

  const $ = (id) => document.getElementById(id);

  const els = {
    staffSvg: $("staff-svg"),
    fretboardSvg: $("fretboard-svg"),
    staffPromptText: $("staff-prompt-text"),
    questionNumber: $("question-number"),
    rangeLabel: $("range-label"),
    hintButton: $("hint-button"),
    hintButtonLabel: $("hint-button-label"),
    hintCard: $("hint-card"),
    hintEmpty: $("hint-empty"),
    hintContent: $("hint-content"),
    hintNoteName: $("hint-note-name"),
    hintSolfege: $("hint-solfege"),
    hintSounding: $("hint-sounding"),
    hintPosition: $("hint-position"),
    hintString: $("hint-string"),
    hintFret: $("hint-fret"),
    hintLesson: $("hint-lesson"),
    altList: $("alt-list"),
    playButton: $("play-button"),
    nextButton: $("next-button"),
    nextButtonLabel: $("next-button-label"),
    statSolved: $("stat-solved"),
    statStreak: $("stat-streak"),
    statRate: $("stat-rate"),
    rangeControl: $("range-control"),
    accidentalsToggle: $("accidentals-toggle"),
    namesToggle: $("names-toggle"),
    statusBar: $("status-bar"),
    statusBadge: $("status-badge"),
    statusText: $("status-text"),
    statusDetail: $("status-detail"),
    liveRegion: $("live-region"),
  };

  /* ---------- State ---------- */

  const state = {
    maxFret: 5,
    accidentals: false,
    showNames: false,
    pool: [],
    deck: [],
    lastMidi: null,
    current: null,
    questionIndex: 0,
    solved: false,
    hintShown: false,
    firstTry: true,
    wrongSlot: null,
    stats: {
      solved: 0,
      firstTryCorrect: 0,
      streak: 0,
      bestStreak: 0,
    },
  };

  const slotMap = new Map();
  let wrongTimer = null;
  let audioContext = null;
  let playTimer = null;

  /* ---------- Pitch helpers ---------- */

  function midiToPitch(midi) {
    const pc = ((midi % 12) + 12) % 12;
    const base = PITCH_CLASSES[pc];
    return {
      midi,
      letter: base.letter,
      accidental: base.accidental,
      solfege: base.solfege,
      black: base.black,
      octave: Math.floor(midi / 12) - 1,
      diatonicIndex: (Math.floor(midi / 12) - 1) * 7 + LETTER_INDEX[base.letter],
      label: `${base.letter}${base.accidental}${Math.floor(midi / 12) - 1}`,
    };
  }

  function noteHtml(pitch) {
    return `${pitch.letter}${pitch.accidental}<sup>${pitch.octave}</sup>`;
  }

  function fretWording(fret) {
    return fret === 0 ? "空弦" : `${fret} 品`;
  }

  function positionWording(pos) {
    return `第 ${pos.string} 弦 · ${fretWording(pos.fret)}`;
  }

  function shortPositionWording(pos) {
    return `${pos.string} 弦 ${fretWording(pos.fret)}`;
  }

  function stringTuningLabel(stringNumber) {
    const string = STRINGS.find((item) => item.number === stringNumber);
    return string ? string.tuningLabel : "";
  }

  function positionsForMidi(midi) {
    const positions = [];
    STRINGS.forEach((string) => {
      const fret = midi - string.openMidi;
      if (fret >= 0 && fret <= MAX_FRET) {
        positions.push({
          string: string.number,
          fret,
          midi,
        });
      }
    });
    return positions.sort((a, b) => a.fret - b.fret || a.string - b.string);
  }

  /* ---------- Settings ---------- */

  function loadSettings() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if ([3, 5, 12].includes(saved.maxFret)) state.maxFret = saved.maxFret;
      if (typeof saved.accidentals === "boolean") state.accidentals = saved.accidentals;
      if (typeof saved.showNames === "boolean") state.showNames = saved.showNames;
    } catch (error) {
      // Private mode or a file:// origin can deny storage; the app still works.
    }
  }

  function saveSettings() {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          maxFret: state.maxFret,
          accidentals: state.accidentals,
          showNames: state.showNames,
        })
      );
    } catch (error) {
      // Non-critical.
    }
  }

  function rangeWording() {
    return `0–${state.maxFret} 品 · ${state.accidentals ? "含升号" : "自然音"}`;
  }

  /* ---------- Question pool ---------- */

  function buildPool() {
    const midis = new Set();
    STRINGS.forEach((string) => {
      for (let fret = 0; fret <= state.maxFret; fret += 1) {
        const midi = string.openMidi + fret;
        if (!state.accidentals && BLACK_PITCH_CLASSES.has(midi % 12)) continue;
        midis.add(midi);
      }
    });

    state.pool = Array.from(midis).sort((a, b) => a - b);
    state.deck = [];
    state.lastMidi = null;
  }

  function shuffle(items) {
    const copy = items.slice();
    for (let index = copy.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
    }
    return copy;
  }

  function drawMidi() {
    if (!state.pool.length) return null;

    if (!state.deck.length) {
      const withoutLast = state.pool.filter((midi) => midi !== state.lastMidi);
      state.deck = shuffle(withoutLast.length ? withoutLast : state.pool);
    }

    const midi = state.deck.pop();
    state.lastMidi = midi;
    return midi;
  }

  /* ---------- Staff drawing ---------- */

  function staffY(diatonicIndex) {
    return STAFF.bottom - ((diatonicIndex - 30) * STAFF.spacing) / 2;
  }

  function ledgerLines(y) {
    const lines = [];
    if (y > STAFF.bottom) {
      for (let lineY = STAFF.bottom + STAFF.spacing; lineY <= y; lineY += STAFF.spacing) {
        lines.push(lineY);
      }
    } else if (y < STAFF.top) {
      for (let lineY = STAFF.top - STAFF.spacing; lineY >= y; lineY -= STAFF.spacing) {
        lines.push(lineY);
      }
    }

    return lines
      .map(
        (lineY) =>
          `<line class="ledger-line" x1="${STAFF.noteX - 24}" x2="${STAFF.noteX + 24}" y1="${lineY}" y2="${lineY}"></line>`
      )
      .join("");
  }

  function renderStaff() {
    const pitch = state.current.pitch;
    const y = staffY(pitch.diatonicIndex);
    const stemUp = y > STAFF.middle;
    const stemX = STAFF.noteX + (stemUp ? 8.8 : -8.8);
    const stemEnd = y + (stemUp ? -56 : 56);
    const staffLines = [0, 1, 2, 3, 4]
      .map((index) => STAFF.top + index * STAFF.spacing)
      .map(
        (lineY) =>
          `<line class="staff-line" x1="${STAFF.left}" x2="${STAFF.right}" y1="${lineY}" y2="${lineY}"></line>`
      )
      .join("");

    const accidental = pitch.accidental
      ? `<text class="accidental" x="${STAFF.noteX - 37}" y="${y + 8}" text-anchor="middle">${pitch.accidental}</text>`
      : "";

    els.staffSvg.innerHTML = `
      <text class="staff-caption" x="${STAFF.left}" y="24">高音谱号 · TREBLE CLEF</text>
      <text class="staff-caption" x="${STAFF.right}" y="24" text-anchor="end">记谱音高</text>
      <g aria-hidden="true">
        ${staffLines}
        <text class="clef-glyph" x="83" y="${STAFF.bottom + 27}">𝄞</text>
      </g>
      <g class="staff-note-group">
        ${ledgerLines(y)}
        <circle class="note-glow" cx="${STAFF.noteX}" cy="${y}" r="30"></circle>
        <ellipse class="note-head" cx="${STAFF.noteX}" cy="${y}" rx="11" ry="7.8" transform="rotate(-18 ${STAFF.noteX} ${y})"></ellipse>
        <line class="note-stem" x1="${stemX}" y1="${y - (stemUp ? 2 : -2)}" x2="${stemX}" y2="${stemEnd}"></line>
        ${accidental}
      </g>
      <text class="staff-caption" x="${STAFF.right}" y="266" text-anchor="end" opacity=".62">GUITAR · 8VA</text>
    `;

    els.staffSvg.setAttribute(
      "aria-label",
      `高音谱表上的一个音符，第 ${state.questionIndex} 题。请在指板上找到它，或点击看提示。`
    );
  }

  /* ---------- Fretboard drawing ---------- */

  function stringY(number) {
    return FB.top + (number - 1) * FB.gap;
  }

  function fretLineX(index) {
    return FB.left + index * ((FB.right - FB.left) / FB.frets);
  }

  function fretCenterX(fret) {
    if (fret === 0) return FB.openX;
    return FB.left + (fret - 0.5) * ((FB.right - FB.left) / FB.frets);
  }

  function renderFretboard() {
    const fretWidth = (FB.right - FB.left) / FB.frets;
    const stringWidths = [1.2, 1.55, 1.9, 2.25, 2.75, 3.3];

    const stringLines = STRINGS.map((string) => {
      const y = stringY(string.number);
      const width = stringWidths[string.number - 1];
      return `<line x1="${FB.left}" y1="${y}" x2="${FB.right}" y2="${y}" stroke="#d7cbb3" stroke-width="${width}" stroke-linecap="round"></line>`;
    }).join("");

    const stringLabels = STRINGS.map((string) => {
      const y = stringY(string.number);
      return `
        <text x="20" y="${y + 4}" fill="#3f4d45" font-family="Georgia, serif" font-size="12.5" text-anchor="middle">${string.number}</text>
        <text x="35" y="${y + 3}" fill="#7d8174" font-family="'Cascadia Mono', Consolas, monospace" font-size="8.5" text-anchor="middle">${string.tuning}</text>
      `;
    }).join("");

    const fretLines = Array.from({ length: FB.frets }, (_, index) => {
      const x = fretLineX(index + 1);
      return `<line x1="${x}" y1="${FB.top - 8}" x2="${x}" y2="${FB.bottom + 8}" stroke="#e4d5b8" stroke-width="1.2" opacity=".72"></line>`;
    }).join("");

    const fretNumbers = Array.from({ length: FB.frets }, (_, index) => {
      const fret = index + 1;
      return `<text x="${fretCenterX(fret)}" y="43" fill="#f0dfbf" opacity=".7" font-family="'Cascadia Mono', Consolas, monospace" font-size="9.5" text-anchor="middle">${fret}</text>`;
    }).join("");

    const inlays = [3, 5, 7, 9]
      .map((fret) => {
        const x = fretCenterX(fret);
        return `<circle cx="${x}" cy="170" r="3.1" fill="#e3c78d" opacity=".38"></circle>`;
      })
      .join("") +
      `<circle cx="${fretCenterX(12)}" cy="134" r="3.1" fill="#e3c78d" opacity=".38"></circle>
       <circle cx="${fretCenterX(12)}" cy="206" r="3.1" fill="#e3c78d" opacity=".38"></circle>`;

    const slots = [];

    STRINGS.forEach((string) => {
      const y = stringY(string.number);
      for (let fret = 0; fret <= MAX_FRET; fret += 1) {
        const x = fretCenterX(fret);
        const midi = string.openMidi + fret;
        const note = midiToPitch(midi);
        const isOpen = fret === 0;
        const hitWidth = isOpen ? 34 : fretWidth - 5;
        const hitHeight = isOpen ? 30 : 33;
        const radius = isOpen ? 11 : SLOT_RADIUS;
        const ringRadius = isOpen ? 13 : RING_RADIUS;

        slots.push(`
          <g class="fret-slot" data-string="${string.number}" data-fret="${fret}" data-midi="${midi}" tabindex="-1">
            <rect class="slot-hit" x="${x - hitWidth / 2}" y="${y - hitHeight / 2}" width="${hitWidth}" height="${hitHeight}" rx="8"></rect>
            <circle class="slot-hover-dot" cx="${x}" cy="${y}" r="${radius}"></circle>
            <circle class="target-ring" cx="${x}" cy="${y}" r="${ringRadius}"></circle>
            <circle class="slot-center" cx="${x}" cy="${y}" r="4.2"></circle>
            <text class="slot-note-label" x="${x}" y="${y + 3}" aria-hidden="true">${note.label}</text>
            <title>第 ${string.number} 弦 · ${isOpen ? "空弦" : `${fret} 品`}</title>
          </g>
        `);
      }
    });

    els.fretboardSvg.innerHTML = `
      <defs>
        <linearGradient id="neckGradient" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#704936"></stop>
          <stop offset="45%" stop-color="#5a392a"></stop>
          <stop offset="100%" stop-color="#4a2d22"></stop>
        </linearGradient>
        <linearGradient id="nutGradient" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#f3e4c8"></stop>
          <stop offset="100%" stop-color="#cfb992"></stop>
        </linearGradient>
        <filter id="neckShadow" x="-5%" y="-5%" width="115%" height="120%">
          <feDropShadow dx="0" dy="8" stdDeviation="8" flood-color="#3d291d" flood-opacity=".22"></feDropShadow>
        </filter>
      </defs>

      <text x="${FB.openX}" y="43" fill="#6f786d" font-family="'Cascadia Mono', Consolas, monospace" font-size="9.5" text-anchor="middle">0</text>

      <rect x="${FB.neckX}" y="${FB.neckY}" width="${FB.neckW}" height="${FB.neckH}" rx="10" fill="url(#neckGradient)" filter="url(#neckShadow)"></rect>
      <rect x="${FB.neckX}" y="${FB.neckY}" width="${FB.neckW}" height="${FB.neckH}" rx="10" fill="none" stroke="#3d251b" stroke-opacity=".38"></rect>

      <g aria-hidden="true">
        <path d="M150 82 C 330 76, 515 88, 690 82 S 980 78, 1085 84" fill="none" stroke="#8c5e45" stroke-width=".7" opacity=".24"></path>
        <path d="M150 310 C 360 316, 560 302, 760 310 S 1000 314, 1085 306" fill="none" stroke="#8c5e45" stroke-width=".7" opacity=".2"></path>
      </g>

      <g aria-hidden="true">${fretNumbers}${inlays}</g>
      ${fretLines}

      <rect x="${FB.left - 3.5}" y="${FB.top - 11}" width="7" height="${FB.bottom - FB.top + 22}" rx="2.5" fill="url(#nutGradient)"></rect>
      <line x1="${FB.left}" y1="${FB.top - 11}" x2="${FB.left}" y2="${FB.bottom + 11}" stroke="#f2e2c4" stroke-width="1" opacity=".65"></line>

      ${stringLines}
      <g class="string-labels">${stringLabels}</g>
      <g class="slot-layer">${slots.join("")}</g>
    `;

    slotMap.clear();
    els.fretboardSvg.querySelectorAll(".fret-slot").forEach((slot) => {
      slotMap.set(`${slot.dataset.string}-${slot.dataset.fret}`, slot);
    });

    els.fretboardSvg.classList.toggle("show-names", state.showNames);
  }

  function clearMarks() {
    if (wrongTimer) {
      window.clearTimeout(wrongTimer);
      wrongTimer = null;
    }
    els.fretboardSvg
      .querySelectorAll(".fret-slot")
      .forEach((slot) =>
        slot.classList.remove("is-match", "is-hint-target", "is-alt-match", "is-correct", "is-wrong")
      );
  }

  function markHint() {
    clearMarks();
    state.current.positions.forEach((position, index) => {
      const slot = slotMap.get(`${position.string}-${position.fret}`);
      if (!slot) return;
      slot.classList.add(index === 0 ? "is-hint-target" : "is-alt-match");
    });
  }

  function markAnswer(clicked) {
    clearMarks();
    state.current.positions.forEach((position) => {
      const slot = slotMap.get(`${position.string}-${position.fret}`);
      if (slot) slot.classList.add("is-match");
    });
    if (clicked) {
      const slot = slotMap.get(`${clicked.string}-${clicked.fret}`);
      if (slot) slot.classList.add("is-correct");
    }
  }

  function markWrong(stringNumber, fret) {
    const slot = slotMap.get(`${stringNumber}-${fret}`);
    if (!slot) return;
    slot.classList.add("is-wrong");
    if (wrongTimer) window.clearTimeout(wrongTimer);
    wrongTimer = window.setTimeout(() => {
      slot.classList.remove("is-wrong");
      wrongTimer = null;
    }, 850);
  }

  function scrollFretboardTo(position) {
    const scroller = els.fretboardSvg.closest(".fretboard-scroll");
    if (!scroller || !position) return;
    if (scroller.scrollWidth <= scroller.clientWidth + 4) return;

    const scale = els.fretboardSvg.getBoundingClientRect().width / 1180;
    const targetX = fretCenterX(position.fret) * scale;
    const maxScroll = scroller.scrollWidth - scroller.clientWidth;
    const left = Math.max(0, Math.min(maxScroll, targetX - scroller.clientWidth / 2));
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    scroller.scrollTo({
      left,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }

  function resetFretboardScroll() {
    const scroller = els.fretboardSvg.closest(".fretboard-scroll");
    if (!scroller) return;
    scroller.scrollLeft = 0;
  }

  /* ---------- UI updates ---------- */

  function setStatus(tone, badge, text, detail) {
    els.statusBar.dataset.tone = tone;
    els.statusBadge.textContent = badge;
    els.statusText.textContent = text;
    els.statusDetail.textContent = detail;
  }

  function announce(message) {
    els.liveRegion.textContent = "";
    window.setTimeout(() => {
      els.liveRegion.textContent = message;
    }, 30);
  }

  function updateStats() {
    const { solved, firstTryCorrect, streak } = state.stats;
    els.statSolved.textContent = String(solved);
    els.statStreak.textContent = String(streak);
    els.statRate.textContent = solved ? `${Math.round((firstTryCorrect / solved) * 100)}%` : "—";

    const statRate = els.statRate.closest(".stat");
    if (statRate) {
      statRate.title = solved
        ? `${firstTryCorrect} / ${solved} 题在没有提示、没有点错的情况下一次找对`
        : "完成题目后开始统计";
    }
  }

  function setPrompt(text) {
    els.staffPromptText.textContent = text;
  }

  function setNextMode(isSolved) {
    els.nextButtonLabel.textContent = isSolved ? "下一题" : "换一题";
    els.nextButton.classList.toggle("is-next", isSolved);
  }

  /* ---------- Hint panel ---------- */

  function hintLessonText(primary, pitch) {
    const sentences = [];

    if (state.current.positions.length > 1) {
      sentences.push("同一个音可以落在不同的弦上：越往低音弦找，品位数字通常越大。");
    } else {
      sentences.push("这个音在 12 品以内只有这一处按法。");
    }

    if (primary.fret === 0) {
      sentences.push("空弦也是一个正式的把位，不要只盯着按品。");
    }

    if (pitch.accidental) {
      sentences.push("谱面音符左侧有升号，按弦时别漏掉它。");
    }

    return sentences.join(" ");
  }

  function fillHint() {
    const pitch = state.current.pitch;
    const positions = state.current.positions;
    const primary = positions[0];

    els.hintNoteName.innerHTML = noteHtml(pitch);
    els.hintSolfege.textContent = pitch.accidental ? `升 ${pitch.solfege}` : pitch.solfege;
    els.hintSounding.textContent = midiToPitch(pitch.midi - 12).label;
    els.hintPosition.textContent = positionWording(primary);
    els.hintString.textContent = `第 ${primary.string} 弦（${stringTuningLabel(primary.string)} 弦）`;
    els.hintFret.textContent = primary.fret === 0 ? "空弦 · 左手不按品" : `左手第 ${primary.fret} 品`;
    els.hintLesson.textContent = hintLessonText(primary, pitch);

    const alternatives = positions.slice(1);
    if (!alternatives.length) {
      els.altList.innerHTML = `<span class="alt-empty">12 品内没有其他按法</span>`;
    } else {
      els.altList.innerHTML = alternatives
        .map(
          (position) =>
            `<button type="button" class="alt-chip" data-string="${position.string}" data-fret="${position.fret}" title="在指板上高亮这个位置">${shortPositionWording(position)}</button>`
        )
        .join("");
    }
  }

  function showHint() {
    if (!state.current) return;

    const wasShown = state.hintShown;

    if (!wasShown && !state.solved) {
      state.hintShown = true;
      state.firstTry = false;
      state.stats.streak = 0;
      updateStats();
    }

    fillHint();
    els.hintEmpty.hidden = true;
    els.hintContent.hidden = false;
    els.hintButton.setAttribute("aria-expanded", "true");
    markHint();

    if (!state.solved) {
      els.hintButtonLabel.textContent = "提示已展开";
      setPrompt("提示已展开。对照金圈，在指板上把音按出来。");
      setStatus(
        "hint",
        "?",
        `提示已展开：推荐从${positionWording(state.current.positions[0])}开始。`,
        "金圈标出的是这个音在 12 品内的全部位置。"
      );
      announce(
        `提示：${state.current.pitch.label}，推荐第 ${state.current.positions[0].string} 弦 ${fretWording(
          state.current.positions[0].fret
        )}。`
      );

      if (window.matchMedia("(max-width: 900px)").matches) {
        window.setTimeout(() => {
          els.hintCard.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 80);
        window.setTimeout(() => {
          scrollFretboardTo(state.current.positions[0]);
        }, 180);
      }
    } else {
      els.hintButtonLabel.textContent = "答案回顾";
    }
  }

  /* ---------- Question flow ---------- */

  function resetForQuestion() {
    state.solved = false;
    state.hintShown = false;
    state.firstTry = true;
    state.wrongSlot = null;

    clearMarks();
    els.hintEmpty.hidden = false;
    els.hintContent.hidden = true;
    els.hintButton.setAttribute("aria-expanded", "false");
    els.hintButtonLabel.textContent = "看提示";
    els.hintButton.disabled = false;
    els.nextButton.classList.remove("is-next");
    setNextMode(false);
    setPrompt("在下方指板上，点出这个音的位置。");
    setStatus(
      "neutral",
      "i",
      "先看谱面，再在指板上点击你认为正确的位置。",
      "不记得也没关系，点「看提示」。"
    );
  }

  function nextQuestion(options = {}) {
    const midi = drawMidi();
    if (midi === null) {
      setStatus("wrong", "!", "题库为空。", "请换一个练习范围。");
      return;
    }

    state.questionIndex += 1;
    const pitch = midiToPitch(midi);
    state.current = {
      midi,
      pitch,
      positions: positionsForMidi(midi),
    };

    resetForQuestion();
    resetFretboardScroll();
    els.questionNumber.textContent = `第 ${state.questionIndex} 题`;
    els.rangeLabel.textContent = rangeWording();
    renderStaff();
    updateStats();

    if (!options.silent) {
      announce(`第 ${state.questionIndex} 题，请读谱并在指板上找音。`);
    }
  }

  /* ---------- Answer handling ---------- */

  function handleSlot(rawStringNumber, rawFret) {
    if (!state.current) return;

    const stringNumber = Number(rawStringNumber);
    const fret = Number(rawFret);
    const string = STRINGS.find((item) => item.number === stringNumber);
    if (!string) return;

    const clickedMidi = string.openMidi + fret;
    const clickedPitch = midiToPitch(clickedMidi);
    const position = { string: stringNumber, fret };

    if (clickedMidi === state.current.midi) {
      if (state.solved) {
        markAnswer(position);
        setStatus(
          "correct",
          "✓",
          `这也是同一个音：${shortPositionWording(position)}。`,
          "同一个音可以有多处按法，顺手比较一下弦与品的关系。"
        );
        announce(`正确，这也是 ${state.current.pitch.label}。`);
        return;
      }

      state.solved = true;
      state.stats.solved += 1;

      if (state.firstTry) {
        state.stats.firstTryCorrect += 1;
        state.stats.streak += 1;
        state.stats.bestStreak = Math.max(state.stats.bestStreak, state.stats.streak);
      } else {
        state.stats.streak = 0;
      }

      markAnswer(position);
      updateStats();
      setNextMode(true);
      els.hintButtonLabel.textContent = state.hintShown ? "提示已展开" : "答案回顾";

      const usedHelp = !state.firstTry;
      setStatus(
        "correct",
        "✓",
        `答对了：${shortPositionWording(position)} 就是这个音。`,
        state.current.positions.length > 1
          ? `金圈标出了它在 12 品内的其他 ${state.current.positions.length - 1} 处按法。${
              usedHelp ? "这题使用了提示或点错过，不计入无提示连对。" : "一次找对，继续保持。"
            }`
          : usedHelp
            ? "这题使用了提示或点错过，不计入无提示连对。"
            : "一次找对，这个音在 12 品内只有这一处按法。"
      );
      setPrompt("找到了。金圈是同一音的其他按法，看完可以进入下一题。");
      announce(`答对了，第 ${position.string} 弦 ${fretWording(position.fret)}，${state.current.pitch.label}。`);

      playMidi(state.current.midi, { soft: true });
      return;
    }

    if (state.solved) {
      markWrong(stringNumber, fret);
      setStatus(
        "neutral",
        "i",
        `这个位置对应谱面音 ${clickedPitch.label}（实音 ${midiToPitch(clickedMidi - 12).label}）。`,
        "本题答案已经找到，可以继续下一题，或点金圈看看同音位置。"
      );
      return;
    }

    state.firstTry = false;
    state.stats.streak = 0;
    updateStats();
    markWrong(stringNumber, fret);

    setStatus(
      "wrong",
      "×",
      `这里对应谱面音 ${clickedPitch.label}（实音 ${midiToPitch(clickedMidi - 12).label}），不是目标音。`,
      "再试一次；卡住了就点「看提示」。"
    );
    announce(`这里是 ${clickedPitch.label}，再试一次。`);
  }

  /* ---------- Audio ---------- */

  function getAudioContext() {
    if (!audioContext) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return null;
      audioContext = new AudioCtor();
    }
    if (audioContext.state === "suspended") {
      audioContext.resume().catch(() => {});
    }
    return audioContext;
  }

  function playMidi(writtenMidi, options = {}) {
    const ctx = getAudioContext();
    if (!ctx) return;

    // The guitar sounds one octave below the written pitch.
    const soundingMidi = writtenMidi - 12;
    const frequency = 440 * Math.pow(2, (soundingMidi - 69) / 12);
    const now = ctx.currentTime;
    const duration = options.soft ? 1.25 : 1.5;

    const master = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const fundamental = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const harmonicGain = ctx.createGain();

    filter.type = "lowpass";
    filter.Q.value = 0.7;
    filter.frequency.setValueAtTime(3200, now);
    filter.frequency.exponentialRampToValueAtTime(1100, now + duration);

    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(options.soft ? 0.075 : 0.15, now + 0.012);
    master.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    fundamental.type = "triangle";
    fundamental.frequency.setValueAtTime(frequency, now);

    harmonic.type = "sine";
    harmonic.frequency.setValueAtTime(frequency * 2, now);
    harmonicGain.gain.setValueAtTime(0.22, now);

    fundamental.connect(filter);
    harmonic.connect(harmonicGain);
    harmonicGain.connect(filter);
    filter.connect(master);
    master.connect(ctx.destination);

    fundamental.start(now);
    harmonic.start(now);
    fundamental.stop(now + duration + 0.05);
    harmonic.stop(now + duration + 0.05);

    if (options.animateButton) {
      if (playTimer) window.clearTimeout(playTimer);
      els.playButton.classList.add("is-playing");
      playTimer = window.setTimeout(() => {
        els.playButton.classList.remove("is-playing");
        playTimer = null;
      }, 700);
    }
  }

  /* ---------- Events ---------- */

  function handleRangeChange(maxFret) {
    if (state.maxFret === maxFret) return;
    state.maxFret = maxFret;
    state.questionIndex = 0;
    saveSettings();
    buildPool();
    updateRangeButtons();
    nextQuestion();
  }

  function updateRangeButtons() {
    els.rangeControl.querySelectorAll(".seg-btn").forEach((button) => {
      const active = Number(button.dataset.max) === state.maxFret;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }

  function bindEvents() {
    els.rangeControl.addEventListener("click", (event) => {
      const button = event.target.closest(".seg-btn");
      if (!button) return;
      handleRangeChange(Number(button.dataset.max));
    });

    els.accidentalsToggle.addEventListener("change", () => {
      state.accidentals = els.accidentalsToggle.checked;
      state.questionIndex = 0;
      saveSettings();
      buildPool();
      nextQuestion();
    });

    els.namesToggle.addEventListener("change", () => {
      state.showNames = els.namesToggle.checked;
      els.fretboardSvg.classList.toggle("show-names", state.showNames);
      saveSettings();
    });

    els.hintButton.addEventListener("click", showHint);

    els.playButton.addEventListener("click", () => {
      if (!state.current) return;
      playMidi(state.current.midi, { animateButton: true });
    });

    els.nextButton.addEventListener("click", () => nextQuestion());

    els.fretboardSvg.addEventListener("click", (event) => {
      const slot = event.target.closest(".fret-slot");
      if (!slot) return;
      handleSlot(slot.dataset.string, slot.dataset.fret);
    });

    els.altList.addEventListener("click", (event) => {
      const chip = event.target.closest(".alt-chip");
      if (!chip) return;
      const slot = slotMap.get(`${chip.dataset.string}-${chip.dataset.fret}`);
      if (!slot) return;

      slot.classList.remove("is-alt-match");
      slot.classList.add("is-hint-target");
      window.setTimeout(() => {
        if (!state.solved) {
          slot.classList.remove("is-hint-target");
          slot.classList.add("is-alt-match");
        }
      }, 1500);
      scrollFretboardTo({ fret: Number(chip.dataset.fret) });

      chip.classList.add("is-flash");
      window.setTimeout(() => chip.classList.remove("is-flash"), 700);
      playMidi(state.current.midi, { soft: true });
      if (!state.solved) {
        setStatus(
          "hint",
          "?",
          `已高亮第 ${chip.dataset.string} 弦 ${fretWording(Number(chip.dataset.fret))}。`,
          "同一个音可以有多处按法，先确认弦，再数品。"
        );
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const tag = event.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (event.key === "h" || event.key === "H") {
        event.preventDefault();
        showHint();
        return;
      }

      if (event.key === "p" || event.key === "P") {
        event.preventDefault();
        if (state.current) playMidi(state.current.midi, { animateButton: true });
        return;
      }

      if (event.code === "Space") {
        if (event.target.closest("button, a, [role='button']")) return;
        event.preventDefault();
        nextQuestion();
      }
    });
  }

  /* ---------- Init ---------- */

  function init() {
    loadSettings();
    els.accidentalsToggle.checked = state.accidentals;
    els.namesToggle.checked = state.showNames;
    updateRangeButtons();
    buildPool();
    renderFretboard();
    bindEvents();
    nextQuestion({ silent: true });
  }

  init();
})();
