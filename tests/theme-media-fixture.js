'use strict';
window.testAppearanceMedia = new EventTarget();
window.testAppearanceMedia.matches = false;
const originalMatchMedia = window.matchMedia.bind(window);
window.matchMedia = query => query === '(prefers-color-scheme: dark)' ? window.testAppearanceMedia : originalMatchMedia(query);
