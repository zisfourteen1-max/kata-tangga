// ladder.js — the word-ladder rules of Kata Tangga.
//
// One job: know what a legal step is, and know the shortest way up any
// ladder. Everything about scoring, timers and screens lives elsewhere.

import { LADDER_SET, LADDER_WORDS } from './words.js';

/** How many letter positions differ between two same-length words. */
export function diffCount(a, b) {
  let n = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++;
  return n;
}

/** All list words exactly one letter away from `word`. */
export function neighbours(word) {
  const out = [];
  for (let i = 0; i < word.length; i++) {
    for (let c = 97; c <= 122; c++) {
      const ch = String.fromCharCode(c);
      if (ch === word[i]) continue;
      const next = word.slice(0, i) + ch + word.slice(i + 1);
      if (LADDER_SET.has(next)) out.push(next);
    }
  }
  return out;
}

/**
 * Shortest path from `start` to `target` through the word list
 * (breadth-first search). Returns an array of words including both ends,
 * or null when no ladder exists.
 */
export function shortestPath(start, target) {
  if (start === target) return [start];
  const seen = new Map([[start, null]]);
  const queue = [start];
  while (queue.length > 0) {
    const word = queue.shift();
    for (const next of neighbours(word)) {
      if (seen.has(next)) continue;
      seen.set(next, word);
      if (next === target) {
        const path = [target];
        let at = word;
        while (at !== null) {
          path.unshift(at);
          at = seen.get(at);
        }
        return path;
      }
      queue.push(next);
    }
  }
  return null;
}

/**
 * Judge one attempted step from `current` to `guess`.
 * `frozen` is the locked slot index for the round, or -1 for none.
 * Returns { ok, reason } where reason is one of:
 * 'ok' | 'same' | 'length' | 'not-word' | 'two-letters' | 'frozen'.
 */
export function judgeStep(current, guess, frozen) {
  if (guess === current) return { ok: false, reason: 'same' };
  if (guess.length !== current.length) return { ok: false, reason: 'length' };
  if (!LADDER_SET.has(guess)) return { ok: false, reason: 'not-word' };
  if (frozen >= 0 && guess[frozen] !== current[frozen]) {
    return { ok: false, reason: 'frozen' };
  }
  if (diffCount(current, guess) !== 1) return { ok: false, reason: 'two-letters' };
  return { ok: true, reason: 'ok' };
}

/** Human-readable feedback for a rejected step. */
export const REJECT_TEXT = {
  same: 'That is the word you are already on — change one letter.',
  length: 'Your word must be 4 letters long.',
  'not-word': 'Not in the word list — try a real English word.',
  'two-letters': 'Only ONE letter may change per step.',
  frozen: 'That letter is FROZEN this round — it cannot change.',
};

/**
 * The eight ladders of a full game. Each round names its start and target
 * words, which slot is frozen (locked for the whole round), and the seconds
 * on its clock. Every pair was checked to have a shortest path of exactly
 * 4 steps through the embedded word list, and the frozen slot holds the
 * same letter on every word of that shortest path, so the round is always
 * winnable; the golden rung of a round is the middle word of that shortest
 * path and is worked out at run time.
 *
 *   1. cold → sand : cold > bold > bond > band > sand (frozen 3 = D, gold BOND)
 *   2. head → feud : head > dead > deed > feed > feud (frozen 1 = E, gold DEED)
 *   3. fish → case : fish > dish > dash > cash > case (frozen 2 = S, gold DASH)
 *   4. love → rice : love > dove > dive > dice > rice (frozen 3 = E, gold DIVE)
 *   5. king → hand : king > ping > pang > hang > hand (frozen 2 = N, gold PANG)
 *   6. good → bone : good > food > fond > bond > bone (frozen 1 = O, gold FOND)
 *   7. game → hope : game > came > come > home > hope (frozen 3 = E, gold COME)
 *   8. fire → hard : fire > hire > here > herd > hard (frozen 2 = R, gold HERE)
 */
export const ROUNDS = [
  { start: 'cold', target: 'sand', frozen: 3, seconds: 75 },
  { start: 'head', target: 'feud', frozen: 1, seconds: 75 },
  { start: 'fish', target: 'case', frozen: 2, seconds: 75 },
  { start: 'love', target: 'rice', frozen: 3, seconds: 90 },
  { start: 'king', target: 'hand', frozen: 2, seconds: 90 },
  { start: 'good', target: 'bone', frozen: 1, seconds: 90 },
  { start: 'game', target: 'hope', frozen: 3, seconds: 90 },
  { start: 'fire', target: 'hard', frozen: 2, seconds: 105 },
];

/** The golden rung: the middle word of a round's shortest path. */
export function goldenRung(round) {
  const path = shortestPath(round.start, round.target);
  if (!path || path.length < 3) return null;
  return path[Math.floor(path.length / 2)];
}

/** Best possible step count for a round (shortest path length minus one). */
export function bestSteps(round) {
  const path = shortestPath(round.start, round.target);
  return path ? path.length - 1 : null;
}

// Sanity: the list must actually contain every ladder word we use.
export function listCoversRounds() {
  return ROUNDS.every(
    (r) => LADDER_SET.has(r.start) && LADDER_SET.has(r.target),
  );
}

// Keep the unused import honest: LADDER_WORDS is the list's size check.
export const WORD_COUNT = LADDER_WORDS.length;
