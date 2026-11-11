'use strict';
(() => {
  const key = 'lawha:appearance';
  const choices = ['system', 'light', 'dark'];
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  let preference = 'system';
  try {
    const saved = localStorage.getItem(key);
    if (choices.includes(saved)) preference = saved;
  } catch (error) {}
  function applyTheme() {
    const effective = preference === 'system' ? (media.matches ? 'dark' : 'light') : preference;
    document.documentElement.dataset.appearance = preference;
    document.documentElement.dataset.uiTheme = effective;
    document.documentElement.style.colorScheme = effective;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = effective === 'dark' ? '#22231f' : '#faf9f4';
    document.querySelectorAll('button[data-appearance]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.appearance === preference)));
    document.querySelectorAll('.appearance-trigger').forEach(button => {
      const label = preference[0].toUpperCase() + preference.slice(1);
      button.setAttribute('aria-label', 'Appearance: ' + label);
      const text = button.querySelector('.appearance-label');
      if (text) text.textContent = label;
    });
  }
  applyTheme();
  if (media.addEventListener) media.addEventListener('change', applyTheme);
  else media.addListener(applyTheme);
  window.addEventListener('storage', event => {
    if (event.key !== key) return;
    preference = choices.includes(event.newValue) ? event.newValue : 'system';
    applyTheme();
  });
  document.addEventListener('DOMContentLoaded', () => {
    applyTheme();
    const trigger = document.querySelector('.appearance-trigger');
    const menu = document.getElementById('appearance-menu');
    if (!trigger || !menu) return;
    const close = (restore = false) => {
      menu.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
      if (restore) trigger.focus();
    };
    trigger.addEventListener('click', () => {
      const open = menu.hidden;
      menu.hidden = !open;
      trigger.setAttribute('aria-expanded', String(open));
      if (open) menu.querySelector('[aria-pressed="true"]').focus();
    });
    menu.addEventListener('click', event => {
      const button = event.target.closest('[data-appearance]');
      if (!button) return;
      preference = button.dataset.appearance;
      try { localStorage.setItem(key, preference); }
      catch (error) {
        const note = menu.querySelector('p');
        if (note) note.textContent = 'Applied for this visit. Browser storage is unavailable.';
      }
      applyTheme();
      close(true);
    });
    menu.addEventListener('keydown', event => {
      const buttons = Array.from(menu.querySelectorAll('button[data-appearance]'));
      const index = buttons.indexOf(document.activeElement);
      if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
        event.preventDefault();
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length;
        buttons[next].focus();
      }
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !menu.hidden) {
        event.preventDefault();
        close(true);
      }
    });
    document.addEventListener('pointerdown', event => {
      if (!event.target.closest('.appearance-control')) close();
    });
    document.addEventListener('focusin', event => {
      if (!event.target.closest('.appearance-control')) close();
    });
  });
})();
