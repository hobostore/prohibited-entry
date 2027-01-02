/* Theme choice stays on this device. No network requests or tracking. */
(function () {
  'use strict';
  const key = 'prohibited-entry-theme';
  const themes = ['red', 'blue', 'pink', 'white', 'green'];
  function normalise(value) { return themes.includes(value) ? value : 'red'; }
  let choice = 'red';
  try { choice = normalise(localStorage.getItem(key)); } catch (_) {}
  const root = document.documentElement;
  function paint(value) {
    choice = normalise(value);
    root.setAttribute('data-theme', choice);
  }
  paint(choice);
  function initialise() {
    const select = document.getElementById('site-theme');
    if (!select) return;
    select.value = choice;
    select.addEventListener('change', function () {
      paint(select.value);
      select.value = choice;
      try { localStorage.setItem(key, choice); } catch (_) {}
    });
    window.addEventListener('storage', function (event) {
      if (event.key === key || event.key === null) {
        paint(event.newValue);
        select.value = choice;
      }
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialise, { once: true });
  } else { initialise(); }
})();
