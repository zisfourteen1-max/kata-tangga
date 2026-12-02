// input.js — keyboard and mouse input for Kata Tangga.
//
// One job: turn key presses and button clicks into game actions. It owns no
// game state; it calls the callbacks the main game hands it.

/**
 * Wire the guess input and buttons.
 * `handlers` is { onGuess(word), onNext(), onRestart(), onStart(), onHint() }.
 * Returns a small API the game uses to read and clear the input.
 */
export function wireInput(handlers) {
  const input = document.getElementById('guess-input');
  const goBtn = document.getElementById('guess-btn');

  function submit() {
    const word = (input.value || '').trim().toLowerCase();
    if (!word) return;
    handlers.onGuess(word);
    input.value = '';
    input.focus();
  }

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submit();
    }
  });
  // Letters only: keep the box clean of digits and punctuation.
  input.addEventListener('input', () => {
    input.value = input.value.replace(/[^a-zA-Z]/g, '').slice(0, 4);
  });
  goBtn.addEventListener('click', submit);

  const bind = (id, fn) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', fn);
  };
  bind('start-btn', handlers.onStart);
  bind('next-btn', handlers.onNext);
  bind('again-btn', handlers.onRestart);
  bind('play-again-btn', handlers.onRestart);
  bind('hint-btn', handlers.onHint);
  bind('howto-btn', handlers.onHowto);
  bind('back-btn', handlers.onBack);
  bind('mute-btn', handlers.onMute);

  // Typing anywhere on the play screen goes straight into the guess box.
  document.addEventListener('keydown', (e) => {
    const playVisible = !document
      .getElementById('screen-play')
      .classList.contains('hidden');
    if (!playVisible) return;
    if (/^[a-zA-Z]$/.test(e.key) && document.activeElement !== input) {
      input.focus();
    }
  });

  return {
    focus() {
      input.focus();
    },
    clear() {
      input.value = '';
    },
    setValue(v) {
      input.value = v;
    },
  };
}
