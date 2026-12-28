(() => {
  'use strict';

  const settings = {
    sound: {key:'sana3dSound',fallback:true,gameKeys:['robotSound','aquaSound']},
    music: {key:'sana3dMusic',fallback:true,gameKeys:['robotMusic','aquaMusic']},
    touch: {key:'sana3dTouchFeedback',fallback:false,gameKeys:[]}
  };

  function stored(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }

  function read(name) {
    const {key,fallback,gameKeys} = settings[name];
    const saved = stored(key) ?? gameKeys.map(stored).find(value => value !== null);
    return saved == null ? fallback : saved === 'on';
  }

  function set(name,on) {
    const {key,gameKeys} = settings[name];
    const state = on ? 'on' : 'off';
    try {
      for (const preference of [key,...gameKeys]) localStorage.setItem(preference,state);
    } catch {}
  }

  const buttons = [...document.querySelectorAll('[data-book-setting]')];
  function paint() {
    for (const button of buttons) {
      const on = read(button.dataset.bookSetting);
      button.setAttribute('aria-pressed',String(on));
    }
  }

  for (const button of buttons) {
    button.addEventListener('click',() => {
      const name = button.dataset.bookSetting;
      set(name,!read(name));
      paint();
    });
  }
  addEventListener('pageshow',paint);
  addEventListener('storage',paint);
  window.SaNa3DSettings = {read,set,paint};
})();
