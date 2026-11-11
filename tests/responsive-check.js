'use strict';
const frame = document.querySelector('iframe');
frame.addEventListener('load', async () => {
  const w = frame.contentWindow;
  const d = w.document;
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const widths = [320, 360, 390, 600, 760, 768, 820, 1024, 1100, 1280, 1440, 1600];
  let count = 0;
  const check = (name, ok) => {
    console.log((ok ? 'PASS ' : 'FAIL ') + name);
    if (!ok) throw new Error(name);
    count++;
  };
  try {
    await Promise.race([d.fonts.ready, wait(12000)]);
    for (const width of widths) {
      frame.style.width = width + 'px';
      await wait(160);
      if(d.documentElement.scrollWidth>w.innerWidth+1){console.log('OVERFLOW '+d.documentElement.scrollWidth+' vs '+w.innerWidth);Array.from(d.querySelectorAll('body *')).filter(el=>{const r=el.getBoundingClientRect();return r.width>0&&(r.right>w.innerWidth+1||r.left<0);}).slice(0,18).forEach(el=>console.log(el.tagName+'.'+el.className+' '+JSON.stringify(el.getBoundingClientRect().toJSON())));}
      check(width + 'px has no page overflow', d.documentElement.scrollWidth <= w.innerWidth + 1);
      const actions = d.querySelector('.header-actions').getBoundingClientRect();
      check(width + 'px header actions stay inside viewport', actions.left >= 0 && actions.right <= w.innerWidth + 1);
      const rail = d.querySelector('.rail-tools').getBoundingClientRect();
      const help = d.getElementById('help').getBoundingClientRect();
      check(width + 'px workflow does not overlap Help', rail.right <= help.left + 1);
      if (width <= 760) {
        const paper = d.getElementById('paper-wrap').getBoundingClientRect();
        const stage = d.getElementById('stage').getBoundingClientRect();
        check(width + 'px fitted paper stays within the stage', paper.left >= stage.left && paper.right <= stage.right + 1);
      }
    }
    frame.style.width = '320px';
    await wait(200);
    document.getElementById('result').textContent = count + ' responsive checks passed across 12 widths (320–1600px).';
    document.body.dataset.complete = 'true';
  } catch (error) {
    console.error(error.stack || error.message);
    document.getElementById('result').textContent = error.message;
    document.body.dataset.complete = 'failed';
  }
}, { once: true });
