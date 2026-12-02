// main.js — Kata Tangga: climb a word ladder, one letter at a time.
//
// Game flow: start screen (how to play) → 8 rounds → game over.
// Each round gives a start word and a target word. Every step must change
// exactly ONE letter and land on a real English word from the list. One
// letter slot is FROZEN per round and can never change; passing through the
// GOLDEN RUNG (the middle word of the shortest path) pays +50. Wrong words
// cost 5 seconds. Score rewards few steps and a fast climb.
//
// Screenshots: ?shot=start shows the how-to screen, ?shot=play a round in
// progress, ?shot=end the end of a round — all with a frozen clock, so a
// headless capture is deterministic.

import {
  ROUNDS,
  bestSteps,
  goldenRung,
  judgeStep,
  REJECT_TEXT,
} from './ladder.js';
import {
  chainRow,
  clockBar,
  feedbackLine,
  scoreLines,
  targetTiles,
  wordTiles,
} from './render.js';
import { wireInput } from './input.js';
import {
  playBad,
  playClick,
  playGood,
  playTick,
  playWin,
  toggleMute,
  unlockAudio,
} from './audio.js';

const $ = (id) => document.getElementById(id);

const state = {
  screen: 'start', // 'start' | 'play' | 'roundEnd' | 'gameOver'
  roundIndex: 0,
  current: '',
  chain: [], // words climbed so far, start word first
  steps: 0,
  timeLeft: 0,
  timeTotal: 0,
  timerId: null,
  lastTickSecond: -1,
  score: 0,
  roundScore: 0,
  streak: 0, // rounds in a row finished in the best step count
  golden: null,
  goldenHit: false,
  frozen: -1,
  feedback: '',
  feedbackKind: '',
  demo: false, // ?shot= mode: frozen clock, staged state
};

function showScreen(name) {
  state.screen = name;
  for (const s of ['start', 'play', 'roundEnd', 'gameOver']) {
    $(`screen-${s}`).classList.toggle('hidden', s !== name);
  }
}

function stopTimer() {
  if (state.timerId !== null) {
    clearInterval(state.timerId);
    state.timerId = null;
  }
}

function startTimer() {
  stopTimer();
  state.lastTickSecond = -1;
  state.timerId = setInterval(() => {
    state.timeLeft = Math.max(0, state.timeLeft - 0.25);
    renderClock();
    const whole = Math.ceil(state.timeLeft);
    if (whole <= 5 && whole !== state.lastTickSecond && whole > 0) {
      state.lastTickSecond = whole;
      playTick();
    }
    if (state.timeLeft <= 0) {
      stopTimer();
      endRound(false);
    }
  }, 250);
}

function renderClock() {
  $('clock-wrap').innerHTML = clockBar(
    state.timeTotal ? state.timeLeft / state.timeTotal : 0,
    state.timeLeft,
  );
}

function renderPlay() {
  const round = ROUNDS[state.roundIndex];
  $('round-label').textContent = `ROUND ${state.roundIndex + 1} OF ${ROUNDS.length}`;
  $('current-word').innerHTML = wordTiles(state.current, state.frozen);
  $('target-word').innerHTML = targetTiles(round.target);
  $('golden-hint').textContent = state.goldenHit
    ? '★ Golden rung found! +50'
    : `Golden rung: a word on the shortest path pays +50 — find it!`;
  $('chain-list').innerHTML = state.chain
    .map((w, i) =>
      chainRow(w, i, i === 0 ? 'start' : w === state.golden ? 'gold' : ''),
    )
    .join('');
  $('score-now').textContent = `SCORE ${state.score}`;
  $('steps-now').textContent = `STEPS ${state.steps} · BEST ${bestSteps(round)}`;
  $('frozen-note').textContent =
    state.frozen >= 0
      ? `🔒 Letter ${state.frozen + 1} is FROZEN — it cannot change this round.`
      : '';
  $('feedback-wrap').innerHTML = state.feedback
    ? feedbackLine(state.feedbackKind, state.feedback)
    : '';
  renderClock();
}

function startRound(index) {
  const round = ROUNDS[index];
  state.roundIndex = index;
  state.current = round.start;
  state.chain = [round.start];
  state.steps = 0;
  state.timeTotal = round.seconds;
  state.timeLeft = round.seconds;
  state.golden = goldenRung(round);
  state.goldenHit = false;
  state.frozen = round.frozen;
  state.feedback = `Climb from ${round.start.toUpperCase()} to ${round.target.toUpperCase()} — change one letter at a time.`;
  state.feedbackKind = 'good';
  showScreen('play');
  renderPlay();
  if (!state.demo) {
    startTimer();
    inputApi.focus();
  }
}

function submitGuess(word) {
  if (state.screen !== 'play') return;
  const round = ROUNDS[state.roundIndex];
  const verdict = judgeStep(state.current, word, state.frozen);
  if (!verdict.ok) {
    state.timeLeft = Math.max(0, state.timeLeft - 5);
    state.feedback = `✗ ${REJECT_TEXT[verdict.reason]} (−5s)`;
    state.feedbackKind = 'bad';
    playBad();
    renderPlay();
    return;
  }
  state.current = word;
  state.chain.push(word);
  state.steps += 1;
  if (word === state.golden && !state.goldenHit) {
    state.goldenHit = true;
    state.feedback = `★ GOLDEN RUNG! ${word.toUpperCase()} pays +50.`;
  } else {
    state.feedback = `✓ ${word.toUpperCase()} — good step!`;
  }
  state.feedbackKind = 'good';
  playGood();
  renderPlay();
  if (word === round.target) {
    stopTimer();
    endRound(true);
  }
}

function endRound(finished) {
  stopTimer();
  const round = ROUNDS[state.roundIndex];
  const best = bestSteps(round);
  const lines = [];
  let roundScore = 0;
  if (finished) {
    const base = 100;
    const extra = Math.max(0, state.steps - best);
    const stepPenalty = -10 * extra;
    const timeBonus = Math.round(state.timeLeft);
    const goldenBonus = state.goldenHit ? 50 : 0;
    const perfect = state.steps === best;
    const streakBonus = perfect ? 25 * state.streak : 0;
    roundScore = base + stepPenalty + timeBonus + goldenBonus + streakBonus;
    lines.push(['Finished the ladder', base]);
    if (extra > 0) lines.push([`${extra} extra step${extra > 1 ? 's' : ''} over best`, stepPenalty]);
    lines.push(['Time left bonus', timeBonus]);
    if (goldenBonus) lines.push(['Golden rung', goldenBonus]);
    if (streakBonus) lines.push([`Perfect-streak bonus (×${state.streak})`, streakBonus]);
    state.streak = perfect ? state.streak + 1 : 0;
  } else {
    lines.push(['Time ran out — ladder unfinished', 0]);
    state.streak = 0;
  }
  state.roundScore = roundScore;
  state.score += roundScore;
  $('end-title').textContent = finished
    ? `🎉 You reached ${round.target.toUpperCase()}!`
    : `⏱ Time up! The target was ${round.target.toUpperCase()}.`;
  $('end-stats').innerHTML =
    `<p class="end-line">Steps used <b>${state.steps}</b> · best possible <b>${best}</b> · time left <b>${Math.ceil(
      state.timeLeft,
    )}s</b></p>` +
    `<p class="end-line">Your climb: <b>${state.chain
      .map((w) => w.toUpperCase())
      .join(' → ')}</b></p>` +
    scoreLines(lines) +
    `<p class="end-total">Round score <b>+${roundScore}</b> · Total score <b>${state.score}</b></p>`;
  $('next-btn').textContent =
    state.roundIndex + 1 >= ROUNDS.length ? 'SEE FINAL SCORE →' : 'NEXT ROUND →';
  if (finished) playWin();
  showScreen('roundEnd');
}

function showGameOver() {
  stopTimer();
  const bestTotal = ROUNDS.length * 100;
  $('final-score').textContent = `${state.score}`;
  $('final-note').textContent =
    state.score >= bestTotal
      ? 'A flawless climb — every ladder in the best steps!'
      : state.score >= Math.round(bestTotal * 0.7)
        ? 'A strong climb! A few rungs to polish.'
        : 'You made it to the top! Play again and beat your score.';
  showScreen('gameOver');
}

function startGame() {
  unlockAudio();
  playClick();
  state.score = 0;
  state.streak = 0;
  startRound(0);
}

const inputApi = wireInput({
  onGuess: (w) => submitGuess(w),
  onStart: () => startGame(),
  onNext: () => {
    playClick();
    if (state.roundIndex + 1 >= ROUNDS.length) showGameOver();
    else startRound(state.roundIndex + 1);
  },
  onRestart: () => {
    playClick();
    state.score = 0;
    state.streak = 0;
    startRound(0);
  },
  onHint: () => {
    unlockAudio();
    if (state.screen !== 'play') return;
    const round = ROUNDS[state.roundIndex];
    const path = state.golden
      ? `The golden rung is ${state.golden.toUpperCase()}.`
      : '';
    state.feedback = `Hint: aim for ${round.target.toUpperCase()}. ${path} (−5s)`;
    state.feedbackKind = 'good';
    state.timeLeft = Math.max(0, state.timeLeft - 5);
    playClick();
    renderPlay();
  },
  onHowto: () => {
    playClick();
    showScreen('start');
  },
  onBack: () => {
    playClick();
    if (state.chain.length > 1 || state.roundIndex > 0) {
      showScreen('play');
    } else {
      showScreen('start');
    }
  },
  onMute: () => {
    unlockAudio();
    const muted = toggleMute();
    $('mute-btn').textContent = muted ? '🔇 Sound off' : '🔊 Sound on';
  },
});

document.addEventListener('pointerdown', unlockAudio, { once: true });

// ---- deterministic screenshot states (?shot=start|play|end) ----
function applyShot(shot) {
  state.demo = true;
  stopTimer();
  if (shot === 'play') {
    // Round 1 mid-climb: two good steps already on the chain (BOLD, then
    // the golden rung BOND), one live guess typed in, feedback showing.
    startRound(0);
    state.current = 'bond';
    state.chain = ['cold', 'bold', 'bond'];
    state.steps = 2;
    state.timeLeft = 58;
    state.goldenHit = true;
    state.feedback = '★ GOLDEN RUNG! BOND pays +50.';
    state.feedbackKind = 'good';
    inputApi.setValue('band');
    renderPlay();
  } else if (shot === 'end') {
    startRound(0);
    state.current = 'sand';
    state.chain = ['cold', 'bold', 'bond', 'band', 'sand'];
    state.steps = 4;
    state.timeLeft = 41;
    state.goldenHit = true;
    state.score = 0;
    state.streak = 1;
    endRound(true);
  } else {
    showScreen('start');
  }
}

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) applyShot(shot);
else showScreen('start');
