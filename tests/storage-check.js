'use strict';
(async () => {
  const output = document.getElementById('result');
  const check = (name, ok) => {
    console.log((ok ? 'PASS ' : 'FAIL ') + name);
    if (!ok) throw new Error(name);
  };
  try {
    if (localStorage.getItem('lawha:v2')) throw new Error('Fresh browser required. Existing data will not be touched.');
    const original = '{"v":2,"groups":invalid-original-record';
    localStorage.setItem('lawha:v2', original);
    const frame = document.createElement('iframe');
    frame.title = 'Actual Lawha studio';
    frame.style.cssText = 'width:100%;height:900px;border:0';
    frame.src = '../index.html';
    const ready = new Promise(resolve => frame.addEventListener('load', resolve, { once: true }));
    document.body.appendChild(frame);
    await ready;
    const w = frame.contentWindow;
    const d = w.document;
    check('Unreadable original bytes remain untouched on load', localStorage.getItem('lawha:v2') === original);
    check('Protected data is clearly reported', d.getElementById('save-status').textContent === 'Original data protected');
    const input = d.getElementById('edit-name');
    input.value = 'Temporary unsaved edit';
    input.dispatchEvent(new w.Event('input', { bubbles: true }));
    await new Promise(resolve => setTimeout(resolve, 700));
    check('Autosave never overwrites unreadable existing data', localStorage.getItem('lawha:v2') === original);
    check('The editor requests a backup instead of claiming saved', /backup/i.test(d.getElementById('studio-save-label').textContent));
    d.querySelector('.appearance-trigger').click();
    d.querySelector('button[data-appearance="dark"]').click();
    check('Theme changes preserve protected records', localStorage.getItem('lawha:v2') === original);
    output.textContent = '5 protected-storage checks passed. Test fixture only; do not use this page in a browser with real designs.';
    document.body.dataset.complete = 'true';
  } catch (error) {
    console.error(error.stack || error.message);
    output.textContent = error.message;
    document.body.dataset.complete = 'failed';
  }
})();
