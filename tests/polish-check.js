'use strict';
const frame = document.querySelector('iframe');
frame.addEventListener('load', async () => {
  const results = [];
  let w = frame.contentWindow;
  let d = w.document;
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  function check(name, ok) {
    results.push((ok ? 'PASS ' : 'FAIL ') + name);
    console.log(results[results.length - 1]);
    if (!ok) throw new Error(name);
  }
  function choose(value) {
    d.querySelector('.appearance-trigger').click();
    d.querySelector('button[data-appearance="' + value + '"]').click();
  }
  function paperColors() {
    return JSON.stringify(Array.from(d.querySelectorAll('#paper, #paper *')).map(element => {
      const style = w.getComputedStyle(element);
      return [style.color, style.backgroundColor];
    }));
  }
  try {
    if (w.localStorage.getItem('lawha:v2')) throw new Error('A fresh browser is required. Existing designs are not touched.');
    await Promise.race([d.fonts.ready, wait(12000)]);
    check('System is the default appearance', d.documentElement.dataset.appearance === 'system');
    check('System resolves to OS preference', d.documentElement.dataset.uiTheme === (w.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
    choose('light');
    const paperBefore = paperColors();
    choose('dark');
    check('Dark applies and persists', d.documentElement.dataset.uiTheme === 'dark' && w.localStorage.getItem('lawha:appearance') === 'dark');
    check('Dark theme leaves every paper color unchanged', paperColors() === paperBefore);
    check('Appearance does not create or change design records', !w.localStorage.getItem('lawha:v2'));
    check('Dark dropdown is accessible and selected', d.querySelector('button[data-appearance="dark"]').getAttribute('aria-pressed') === 'true');
    d.querySelector('.appearance-trigger').click();
    d.querySelector('button[data-appearance="dark"]').dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    check('Appearance supports keyboard navigation', d.activeElement.dataset.appearance === 'system');
    d.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    check('Escape closes appearance and restores focus', d.getElementById('appearance-menu').hidden && d.activeElement.classList.contains('appearance-trigger'));
    choose('light');
    check('Explicit light theme applies', d.documentElement.dataset.uiTheme === 'light');
    choose('system');
    check('Returning to System resolves immediately', d.documentElement.dataset.uiTheme === (w.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
    w.localStorage.setItem('lawha:appearance', 'dark');
    w.dispatchEvent(new w.StorageEvent('storage', { key: 'lawha:appearance', newValue: 'dark' }));
    check('Cross-tab appearance updates are applied', d.documentElement.dataset.uiTheme === 'dark');
    const name = d.getElementById('edit-name');
    name.value = 'Release verification';
    name.dispatchEvent(new w.Event('input', { bubbles: true }));
    await wait(650);
    const record = w.localStorage.getItem('lawha:v2');
    check('Existing design key and autosave still work', JSON.parse(record).name === 'Release verification');
    check('Save feedback is visible in the workflow', d.getElementById('studio-save-label').textContent === 'Saved in this browser');
    choose('light');
    check('Changing appearance does not modify a saved design', w.localStorage.getItem('lawha:v2') === record);
    choose('dark');
    const reload = new Promise(resolve => frame.addEventListener('load', resolve, { once: true }));
    w.location.reload();
    await reload;
    w = frame.contentWindow;
    d = w.document;
    await Promise.race([d.fonts.ready, wait(12000)]);
    check('Appearance and design survive reload', d.documentElement.dataset.uiTheme === 'dark' && d.getElementById('edit-name').value === 'Release verification');
    d.querySelector('[data-panel="templates"]').click();
    d.querySelector('[data-template="clinic"]').click();
    check('Loaded designs receive replacement confirmation', d.getElementById('confirm-dialog').open);
    d.getElementById('confirm-cancel').click();
    check('Cancel keeps the original saved record', w.localStorage.getItem('lawha:v2') === record);
    const search = d.getElementById('template-search');
    search.value = 'nothing-matches-this';
    search.dispatchEvent(new w.Event('input', { bubbles: true }));
    await wait(30);
    check('Search has an accurate empty-state count', d.getElementById('template-count').textContent === '0 templates');
    d.getElementById('clear-search').click();
    await wait(30);
    check('Clear search restores templates and focus', d.querySelectorAll('[data-template]').length === 7 && d.activeElement === search);
    d.querySelector('[data-filter="community"]').click();
    check('Community briefs are filterable', d.querySelectorAll('[data-template]').length === 2);
    d.querySelector('[data-filter="all"]').click();
    d.querySelector('[data-panel="content"]').click();
    const time = d.querySelector('[data-slot-field="from"]');
    time.value = '26:90';
    time.dispatchEvent(new w.Event('input', { bubbles: true }));
    d.getElementById('print').click();
    check('Invalid unsaved time blocks the proof and receives focus', !d.getElementById('print-dialog').open && d.activeElement === time);
    time.value = '09:00';
    time.dispatchEvent(new w.Event('input', { bubbles: true }));
    time.blur();
    await wait(650);
    d.getElementById('print').click();
    check('Correcting the time allows the print proof', d.getElementById('print-dialog').open);
    check('Dialogs have accessible names', Array.from(d.querySelectorAll('dialog')).every(dialog => d.getElementById(dialog.getAttribute('aria-labelledby'))));
    d.getElementById('close-print').click();
    if (w.innerWidth <= 1100) {
      d.getElementById('mobile-settings').click();
      await wait(30);
      check('Print desk exposes its open state', d.getElementById('mobile-settings').getAttribute('aria-expanded') === 'true');
      d.getElementById('close-inspector').click();
      await wait(20);
      check('Print desk closes and restores focus', !d.getElementById('inspector').classList.contains('open') && d.activeElement.id === 'mobile-settings');
    }
    check('No horizontal page overflow', d.documentElement.scrollWidth <= w.innerWidth + 1);
    check('Uploaded logo loads successfully', d.querySelector('.brand-mark').complete && d.querySelector('.brand-mark').naturalWidth > 0);
    if (document.body.dataset.view === 'proof') d.getElementById('print').click();
    if (document.body.dataset.view === 'appearance') d.querySelector('.appearance-trigger').click();
    await wait(3700);
    d.querySelector('.workspace').scrollTop = 0;
    w.scrollTo({ top: 0, behavior: 'instant' });
    console.log('FINAL VIEW '+document.body.dataset.view+'; proof open: '+d.getElementById('print-dialog').open+'; appearance open: '+!d.getElementById('appearance-menu').hidden);
    console.log('ALL RELEASE POLISH CHECKS PASSED');
    document.getElementById('result').textContent = results.length + ' release checks passed · Dark appearance';
    document.body.dataset.complete = 'true';
  } catch (error) {
    document.getElementById('result').textContent = results.join('\n') + '\nERROR ' + error.message;
    console.error(error.stack || error.message);
    document.body.dataset.complete = 'failed';
  }
}, { once: true });
