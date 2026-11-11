'use strict';
(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const scrollTo = element => element.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
  const saveLabel = document.getElementById('studio-save-label');
  const saveStatus = document.getElementById('save-status');
  const localNote = document.querySelector('.mobile-editor-nav > span');
  function updateSaveStatus() {
    const status = saveStatus.textContent;
    const backup = /backup|protected/i.test(status);
    const label = status === 'All changes saved' ? 'Saved in this browser' : status;
    saveLabel.textContent = label;
    saveLabel.parentElement.classList.toggle('needs-backup', backup);
    localNote.textContent = label;
  }
  new MutationObserver(updateSaveStatus).observe(saveStatus, { childList: true, characterData: true, subtree: true });
  updateSaveStatus();
  function updateSearch() {
    const count = document.querySelectorAll('#templates [data-template]').length;
    document.getElementById('template-count').textContent = count + (count === 1 ? ' template' : ' templates');
    document.getElementById('clear-search').hidden = !document.getElementById('template-search').value;
    document.querySelectorAll('[data-filter]').forEach(button => button.setAttribute('aria-pressed', String(button.classList.contains('selected'))));
  }
  new MutationObserver(updateSearch).observe(document.getElementById('templates'), { childList: true });
  updateSearch();
  document.getElementById('clear-search').addEventListener('click', () => {
    const search = document.getElementById('template-search');
    search.value = '';
    search.dispatchEvent(new Event('input', { bubbles: true }));
    search.focus();
  });
  document.querySelector('.skip-link').addEventListener('click', event => {
    event.preventDefault();
    selectPanel('content', false);
    const editor = document.getElementById('content-fields');
    editor.focus({ preventScroll: true });
    scrollTo(document.querySelector('.library-panel'));
  });
  const jump = document.getElementById('jump-to-editor');
  document.querySelectorAll('[data-panel]').forEach(button => button.addEventListener('click', () => {
    const names = { templates: 'Choose a purpose', content: 'Edit your words', style: 'Refine the typesetting', page: 'Choose your paper' };
    jump.firstChild.textContent = names[button.dataset.panel] + ' ';
  }));
  jump.addEventListener('click', () => {
    const panel = document.querySelector('.panel-view:not([hidden])');
    panel.setAttribute('tabindex', '-1');
    panel.focus({ preventScroll: true });
    scrollTo(document.querySelector('.library-panel'));
  });
  const back = document.getElementById('back-to-proof');
  back.addEventListener('click', () => {
    const workspace = document.getElementById('workspace');
    workspace.focus({ preventScroll: true });
    scrollTo(workspace);
  });
  let scrollPending = false;
  function syncBackButton() {
    const inEditor = document.querySelector('.library-panel').getBoundingClientRect().top < 180;
    back.classList.toggle('visible', innerWidth <= 760 && inEditor && !document.querySelector('dialog[open]'));
    scrollPending = false;
  }
  window.addEventListener('scroll', () => {
    if (!scrollPending) {
      scrollPending = true;
      requestAnimationFrame(syncBackButton);
    }
  }, { passive: true });
  window.addEventListener('resize', syncBackButton);
  syncBackButton();
  const inspector = document.getElementById('inspector');
  const deskTrigger = document.getElementById('mobile-settings');
  deskTrigger.setAttribute('aria-controls', 'inspector');
  deskTrigger.setAttribute('aria-expanded', 'false');
  new MutationObserver(() => {
    deskTrigger.setAttribute('aria-expanded', String(inspector.classList.contains('open')));
  }).observe(inspector, { attributes: true, attributeFilter: ['class'] });
  document.getElementById('close-inspector').addEventListener('click', () => {
    inspector.classList.remove('open');
    deskTrigger.focus({ preventScroll: true });
  });
  deskTrigger.addEventListener('click', () => {
    if (inspector.classList.contains('open')) document.getElementById('close-inspector').focus({ preventScroll: true });
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && deskTrigger.getAttribute('aria-expanded') === 'true') deskTrigger.focus({ preventScroll: true });
  });
  const labels = { name: 'Name or business', sub: 'Specialty or tagline', badge: 'Announcement badge', title: 'Main headline', note: 'A few more words', freeform: 'Extra details', footer: 'Closing line', eyebrow: 'Eyebrow' };
  function labelPaper() {
    document.querySelectorAll('#paper-content [data-edit]').forEach(element => {
      const field = element.dataset.edit.split(':')[0];
      element.setAttribute('aria-label', labels[field] || (field === 'group' ? 'Schedule group name' : field === 'slot' ? 'Schedule note' : 'Contact detail'));
      if (element.isContentEditable) {
        element.setAttribute('role', 'textbox');
        element.setAttribute('aria-multiline', 'true');
      }
    });
  }
  new MutationObserver(labelPaper).observe(document.getElementById('paper-content'), { childList: true });
  labelPaper();
  document.getElementById('content-fields').addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    let target;
    if (button.dataset.action === 'add-group') target = Array.from(document.querySelectorAll('[data-group-label]')).pop();
    if (button.dataset.action === 'add-slot') target = Array.from(document.querySelectorAll('[data-slot-field="from"]')).filter(input => input.dataset.group === button.dataset.group).pop();
    if (button.dataset.action === 'add-contact') target = Array.from(document.querySelectorAll('[data-contact-value]')).pop();
    if (target) target.focus({ preventScroll: true });
  });
  window.addEventListener('beforeunload', event => {
    if (dirty && (storageBlocked || readBlocked)) {
      event.preventDefault();
      event.returnValue = '';
    }
  });
})();
