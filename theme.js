'use strict';
// 在畫面出現前套用深色／淺色，避免一打開先閃白。預設深色，使用者切換後記住。
(() => {
  let t = 'dark';
  try { t = localStorage.getItem('pb-theme') || 'dark'; } catch (e) { /* 無痕模式等情況讀不到就用預設 */ }
  document.documentElement.dataset.theme = t === 'light' ? 'light' : 'dark';
})();
