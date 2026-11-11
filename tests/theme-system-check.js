'use strict';
(() => {
  const output = document.getElementById('result');
  let count = 0;
  const check = (name, ok) => {
    console.log((ok ? 'PASS ' : 'FAIL ') + name);
    if (!ok) throw new Error(name);
    count++;
  };
  const os = dark => {
    window.testAppearanceMedia.matches = dark;
    window.testAppearanceMedia.dispatchEvent(new Event('change'));
  };
  const preference = value => window.dispatchEvent(new StorageEvent('storage', { key: 'lawha:appearance', newValue: value }));
  const theme = () => document.documentElement.dataset.uiTheme;
  try {
    preference('system');
    check('System initially follows the light OS fixture', theme() === 'light');
    os(true);
    check('Live OS change switches System to dark', theme() === 'dark');
    os(false);
    check('Live OS change switches System back to light', theme() === 'light');
    preference('light');
    os(true);
    check('Explicit Light ignores an OS dark change', theme() === 'light');
    preference('dark');
    os(false);
    check('Explicit Dark ignores an OS light change', theme() === 'dark');
    preference('system');
    check('System rejoins the current OS setting', theme() === 'light');
    preference('invalid-value');
    os(true);
    check('Unknown preference safely falls back to System', theme() === 'dark');
    output.textContent = count + ' system-event checks passed against the real theme script and a controlled media-query fixture.';
    document.body.dataset.complete = 'true';
  } catch (error) {
    console.error(error.stack || error.message);
    output.textContent = error.message;
    document.body.dataset.complete = 'failed';
  }
})();
