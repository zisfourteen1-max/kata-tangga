// render.js — everything Kata Tangga draws on screen.
//
// The game is plain DOM (no canvas): letter tiles, the ladder chain, the
// clock bar and the score. This file only turns game state into HTML; it
// never decides rules — that is ladder.js — and never owns the timer.

/** Build one letter tile. `frozen` marks the locked slot of the round. */
export function tile(letter, frozen = false, golden = false) {
  const cls = ['tile'];
  if (frozen) cls.push('frozen');
  if (golden) cls.push('golden');
  return `<span class="${cls.join(' ')}">${letter.toUpperCase()}${frozen ? '<i class="lock">🔒</i>' : ''}</span>`;
}

/** A word shown as four tiles, with the frozen slot locked. */
export function wordTiles(word, frozen = -1) {
  return `<div class="word-row">${[...word]
    .map((ch, i) => tile(ch, i === frozen))
    .join('')}</div>`;
}

/** The target word, shown as a goal the player climbs toward. */
export function targetTiles(word) {
  return `<div class="word-row target">${[...word]
    .map((ch) => `<span class="tile target-tile">${ch.toUpperCase()}</span>`)
    .join('')}</div>`;
}

/**
 * One rung of the ladder chain: the word, its step number, and a badge.
 * `note` is '' for a plain step, 'gold' for the golden rung, 'start' for
 * the first word.
 */
export function chainRow(word, step, note) {
  const badge =
    note === 'gold'
      ? '<span class="badge gold">★ GOLDEN RUNG +50</span>'
      : note === 'start'
        ? '<span class="badge start">START</span>'
        : `<span class="badge step">STEP ${step}</span>`;
  return `<li class="chain-row ${note}"><span class="chain-word">${word.toUpperCase()}</span>${badge}</li>`;
}

/** Feedback line under the input: good steps green, rejections red. */
export function feedbackLine(kind, text) {
  return `<p class="feedback ${kind}" role="status">${text}</p>`;
}

/** The clock bar: width is the fraction of time left. */
export function clockBar(fraction, secondsLeft) {
  const low = fraction <= 0.25 ? ' low' : '';
  return `<div class="clock${low}"><div class="clock-fill" style="width:${Math.max(
    0,
    Math.min(100, fraction * 100),
  ).toFixed(1)}%"></div><span class="clock-text">⏱ ${Math.ceil(
    secondsLeft,
  )}s</span></div>`;
}

/** Score breakdown shown at the end of a round. */
export function scoreLines(lines) {
  return `<ul class="score-list">${lines
    .map(
      ([label, value]) =>
        `<li><span>${label}</span><b>${value > 0 ? '+' : ''}${value}</b></li>`,
    )
    .join('')}</ul>`;
}
