(() => {
  'use strict';

  const find = id => document.getElementById(id);
  const top = find('top');
  const tips = find('say');
  const mascot = find('sana');
  const fit = find('full');
  const friends = find('friends');
  const robot = Boolean(friends);
  const game = robot ? 'Super Robots' : '3D Aqua Pool';
  const back = find('goback');
  const front = find('gofront');
  const nativeNew = find('new');
  const sound = find('sound');
  const sounds = find('sounds');
  const settings = window.SaNa3DSettings;
  const icons = window.SaNaShellIcons;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');

  function element(tag,cls,markup='') {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (markup) node.innerHTML = markup;
    return node;
  }
  const label = (icon,text) => (icons[icon] || '') + '<span>' + text + '</span>';

  const home = robot ? top.querySelector('.round') : find('home');
  const background = find('bgbtn').closest('.drop');
  const how = find('howbtn').closest('.drop');
  const update = find('update');
  const live = top.querySelector('.livev');
  const demo = find('demo');
  const nativeToolbar = find('tools');
  const playTools = robot ? [...nativeToolbar.children].filter(item=>!item.contains(sound)) : [find('pace'),find('ring'),find('ring-all')];
  const all = find('all');
  for (const control of top.querySelectorAll('[style]')) control.style.removeProperty('order');
  home.classList.add('three-home');
  home.innerHTML = icons.home;
  home.setAttribute('aria-label','Home · Games');
  update.prepend(element('span','three-update-icon',icons.update));
  update.dataset.label = 'Update';
  update.querySelector('.lbl').textContent = 'Update';
  update.setAttribute('aria-label','Update');

  const header = element('div','three-header');
  const start = element('div','three-header-start');
  const brand = element('a','three-brand','<img src="../assets/puppy.png" alt=""><span><b>SaNa</b><small>3D ANIMATIONS · <span data-brand-online>LIVE</span></small></span>');
  brand.href = '../index.html';
  brand.setAttribute('aria-label','SaNa welcome');
  const brandStatus = brand.querySelector('[data-brand-online]');
  function syncStatus() {
    brandStatus.textContent = live.classList.contains('off') ? 'OFFLINE' : 'LIVE';
    brand.title = live.textContent;
  }
  new MutationObserver(syncStatus).observe(live,{attributes:true,childList:true,subtree:true});
  syncStatus();
  start.append(home,brand,live,update,how);
  const title = element('h1','three-book-title');
  const originalPageTitle = document.title;
  title.textContent = game;
  const ages = element('div','three-ages','<span>Age:</span>');
  ages.setAttribute('role','radiogroup');
  ages.setAttribute('aria-label','Choose age');
  const ageOptions = [2,3,4,5].map(age=>{
    const button = element('button','three-age');
    button.type = 'button';
    button.dataset.age = String(age);
    button.setAttribute('role','radio');
    button.textContent = String(age);
    ages.append(button);
    return button;
  });
  function paintAge() {
    let saved;
    try { saved = localStorage.getItem('sana3dAge'); } catch {}
    const selected = ageOptions.some(button=>button.dataset.age===saved) ? saved : '5';
    const room = robot ? {'3':'Dino Robots','4':'Space Rovers','5':'Bird-Bots'}[selected]
      : selected==='3' ? 'Freshwater Aquarium' : null;
    title.textContent = room || game;
    document.title = room || originalPageTitle;
    for (const button of ageOptions) {
      const active = button.dataset.age === selected;
      button.setAttribute('aria-checked',String(active));
      button.tabIndex = active ? 0 : -1;
    }
    if (friends) friends.dispatchEvent(new CustomEvent('robot-age-change',{detail:selected}));
    else {
      document.body.dataset.aquaAge = selected;
      document.dispatchEvent(new CustomEvent('aqua-age-change',{detail:selected}));
    }
  }
  function pickAge(button) {
    if (button.getAttribute('aria-checked') === 'true') return;
    try { localStorage.setItem('sana3dAge',button.dataset.age); } catch { return; }
    paintAge();
    if (!robot) nativeNew.click();
  }
  for (const button of ageOptions) button.addEventListener('click',()=>pickAge(button));
  ages.addEventListener('keydown',event=>{
    const directions = {ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1};
    const step = directions[event.key];
    if (!step) return;
    const current = ageOptions.indexOf(event.target);
    if (current < 0) return;
    event.preventDefault();
    const next = ageOptions[(current+step+ageOptions.length)%ageOptions.length];
    pickAge(next);
    next.focus();
  });
  addEventListener('pageshow',paintAge);
  header.append(start,title,ages);

  const companion = element('div','three-companion');
  const round = element('div','three-round');
  function showDemoButton() {
    if(demo.querySelector('svg')) return;
    const text = demo.querySelector('b') || element('b','');
    text.textContent = demo.getAttribute('aria-pressed') === 'true' ? 'Stop demo' : 'Demo';
    demo.replaceChildren(element('span','three-action-icon',icons.demo),text);
  }
  showDemoButton();
  new MutationObserver(showDemoButton).observe(demo,{childList:true});
  nativeNew.innerHTML = label('reset','New');
  round.append(demo,nativeNew);
  companion.append(mascot,tips,round);
  const toolbox = element('div','three-tools');
  toolbox.append(background);
  if (all && friends) toolbox.append(all,friends);
  if (robot) {
    // Keep the two controls that manage a selected friend together when the toolbar wraps.
    const friendActions = element('div','three-friend-actions');
    const clone = find('clone');
    const remove = find('remove');
    friendActions.append(clone,remove);
    toolbox.append(...playTools.filter(tool=>tool!==clone && tool!==remove),friendActions);
  } else {
    toolbox.append(...playTools);
  }
  top.replaceChildren(header,companion,toolbox);

  const footer = element('nav','three-footer');
  footer.setAttribute('aria-label','Playroom controls');
  const middle = element('div','three-footer-mid');
  const games = element('a','three-control three-games',label('home','Games'));
  games.href = '../index.html#books';
  games.setAttribute('aria-label','Games');
  back.setAttribute('aria-label','Back');
  front.setAttribute('aria-label','Front');
  back.innerHTML = label('back','Back');
  front.innerHTML = '<span>Front</span>' + (icons.front || '→');
  back.classList.add('three-control');
  front.classList.add('three-control');
  fit.classList.add('three-control');

  const soundHost = element('div','three-sound-host');
  // The game handlers continue to update their original sound and music buttons.
  sound.querySelector('i').classList.add('three-hidden-sound-icon');
  sound.querySelector('b').innerHTML = (icons.sound || '') + (icons.vibration || '') + '<span>Sound &amp; vibration</span>';
  sound.setAttribute('aria-label','Sound & vibration');
  sound.classList.add('three-control');
  soundHost.append(sound,sounds);
  const touchButton = element('button','three-touch',label('vibration','Touch feedback'));
  touchButton.type = 'button';
  touchButton.id = 'book-touch';
  sounds.prepend(sounds.querySelector('#steps'));
  sounds.append(touchButton);
  let touch = settings.read('touch');

  function showTouch() {
    touchButton.setAttribute('aria-pressed',String(touch));
  }
  showTouch();
  touchButton.addEventListener('click',()=>{
    touch = !touch;
    settings.set('touch',touch);
    showTouch();
  });
  for (const [id,name,icon,text] of [['steps','sound','sound','Sound'],['music','music','music','Music']]) {
    const button = sounds.querySelector('#'+id);
    button.innerHTML = label(icon,text);
    button.addEventListener('click',()=>settings.set(name,button.getAttribute('aria-pressed') === 'true'));
  }
  addEventListener('pageshow',()=>{ touch = settings.read('touch'); showTouch(); });

  function closeSound() {
    if (!sounds.hidden) sound.click();
  }
  document.addEventListener('pointerdown',event=>{
    if (!soundHost.contains(event.target)) closeSound();
  });
  document.addEventListener('keydown',event=>{
    if (event.key === 'Escape' && !sounds.hidden) {
      closeSound();
      sound.focus();
    }
  });

  const exportButton = element('button','three-control three-print',label('print','Print / Save'));
  exportButton.type = 'button';
  exportButton.setAttribute('aria-label','Print / Save');
  middle.append(games,fit,soundHost,exportButton);
  footer.append(back,middle,front);

  const lock = element('button','three-lock');
  lock.id = 'book-play-lock';
  lock.type = 'button';
  const notice = element('p','');
  notice.id = 'book-shell-status';
  notice.setAttribute('role','status');
  notice.hidden = true;

  const printView = element('section','');
  printView.id = 'book-print-view';
  const printTitle = element('h1','');
  printTitle.textContent = game;
  const printArt = new Image();
  printArt.alt = game + ' play area';
  printView.append(printTitle,printArt);

  const exportDialog = element('dialog','','<h2 id="book-export-title">Print / Save</h2><img alt="Playroom preview"><div><a>Download PNG</a><button type="button" id="book-print">Print / Save PDF</button><form method="dialog"><button type="submit">Close</button></form></div>');
  exportDialog.id = 'book-export-dialog';
  exportDialog.setAttribute('aria-labelledby','book-export-title');
  const exportPreview = exportDialog.querySelector('img');
  const exportDownload = exportDialog.querySelector('a');
  exportDownload.download = game.replaceAll(' ','-') + '.png';
  document.body.append(footer,lock,notice,printView,exportDialog);
  document.body.classList.add('book-shell-ready');
  const placeLock = () => document.body.style.setProperty('--three-footer-height',footer.offsetHeight+'px');
  new ResizeObserver(placeLock).observe(footer);
  placeLock();
  paintAge();

  let locked = false;
  let fitMode = false;
  let ownsFullscreen = false;
  let idleTimer;
  let noticeTimer;
  function tell(message) {
    clearTimeout(noticeTimer);
    notice.textContent = message;
    notice.hidden = false;
    noticeTimer = setTimeout(()=>{ notice.hidden = true; },2400);
  }
  function refreshIdle() {
    if (!locked) return;
    clearTimeout(idleTimer);
    idleTimer = setTimeout(()=>setLock(false),15*60*1000);
  }
  function closePlayroomMenus() {
    closeSound();
    for (const id of ['howbtn','bgbtn']) {
      const control = find(id);
      if (control.getAttribute('aria-expanded') === 'true') control.click();
    }
  }

  function fitPlayroom(on) {
    if (locked) return;
    closePlayroomMenus();
    fitMode = on;
    document.body.classList.toggle('playroom-fit',on);
    fit.setAttribute('aria-pressed',String(on));
    window.pool?.fit();
  }

  function leaveFullscreen() {
    const element = document.fullscreenElement || document.webkitFullscreenElement;
    const exit = document.exitFullscreen || document.webkitExitFullscreen;
    if (ownsFullscreen && element === document.documentElement && exit) {
      Promise.resolve(exit.call(document)).catch(()=>{});
    }
    ownsFullscreen = false;
  }

  function enterFullscreen() {
    const root = document.documentElement;
    const request = root.requestFullscreen || root.webkitRequestFullscreen;
    if (!request || document.fullscreenElement || document.webkitFullscreenElement) return;
    ownsFullscreen = true;
    try {
      Promise.resolve(request.call(root)).then(()=>{
        if (!locked) leaveFullscreen();
      }).catch(()=>{ ownsFullscreen = false; });
    } catch {
      ownsFullscreen = false;
    }
  }

  function setLock(on) {
    closePlayroomMenus();
    locked = on;
    top.inert = footer.inert = on;
    document.body.classList.toggle('full',on);
    document.body.toggleAttribute('data-book-locked',on);
    lock.setAttribute('aria-pressed',String(on));
    lock.setAttribute('aria-label',(on ? 'Unlock playroom' : 'Lock playroom')+' · Hold 3 seconds');
    lock.title = lock.getAttribute('aria-label');
    clearTimeout(idleTimer);
    window.pool?.fit();
    if (on) {
      refreshIdle();
      enterFullscreen();
    } else {
      leaveFullscreen();
    }
  }
  window.SaNaHoldLock(lock,{holdMs:3000,onComplete:()=>{
    setLock(!locked);
    tell(locked ? 'Play controls locked' : 'Play controls unlocked');
  }});
  setLock(false);

  const canvas = document.querySelector('canvas');
  let lastWave = -Infinity;
  for (const event of ['pointerdown','pointermove','pointerup','keydown']) {
    document.addEventListener(event,refreshIdle,{capture:true,passive:true});
  }
  canvas.addEventListener('pointerdown',event=>{
    if (!touch && !locked) return;
    if (touch && event.pointerType !== 'mouse') navigator.vibrate?.(16);
    if (motion.matches || performance.now()-lastWave<90) return;
    lastWave = performance.now();
    const wave = element('i','book-touch-wave');
    wave.style.left = event.clientX+'px';
    wave.style.top = event.clientY+'px';
    document.body.append(wave);
    wave.addEventListener('animationend',()=>wave.remove(),{once:true});
  },{passive:true});

  function syncTips() {
    const open = !tips.classList.contains('quiet');
    mascot.setAttribute('aria-pressed',String(open));
    mascot.setAttribute('aria-controls','say');
    mascot.setAttribute('aria-label',(open?'Hide':'Show')+' SaNa tips');
    tips.setAttribute('aria-live',tips.classList.contains('demoing')?'polite':'off');
  }
  new MutationObserver(syncTips).observe(tips,{attributes:true,attributeFilter:['class']});
  syncTips();

  const demoText = find('words');
  let narration;
  let spoken = '';
  function narrateDemo() {
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
    const active = demo.getAttribute('aria-pressed') === 'true' && settings.read('sound');
    const words = demoText.textContent.replace(/\p{Extended_Pictographic}|\uFE0F/gu,'').trim();
    if (!active || !words) {
      if (narration) speechSynthesis.cancel();
      narration = null;
      spoken = '';
      return;
    }
    if (words === spoken) return;
    if (narration) speechSynthesis.cancel();
    spoken = words;
    const cue = new SpeechSynthesisUtterance(words);
    cue.lang = 'en-US';
    cue.rate = .92;
    narration = cue;
    cue.onend = cue.onerror = ()=>{ if (narration === cue) narration = null; };
    speechSynthesis.speak(cue);
  }
  const voiceObserver = new MutationObserver(narrateDemo);
  voiceObserver.observe(demo,{attributes:true,attributeFilter:['aria-pressed']});
  voiceObserver.observe(demoText,{childList:true,characterData:true,subtree:true});

  function syncFit() {
    const expanded = fit.getAttribute('aria-pressed') === 'true';
    const name = expanded ? 'Normal view' : 'Fit playroom';
    fit.innerHTML = label(expanded?'exit-fullscreen':'playroom-fit',name);
    fit.setAttribute('aria-label',name);
    fit.title = name;
  }
  fit.addEventListener('click',()=>fitPlayroom(!fitMode));
  document.addEventListener('keydown',event=>{
    if (event.key === 'Escape' && fitMode && !locked && !event.defaultPrevented && !exportDialog.open) {
      fitPlayroom(false);
      fit.focus({preventScroll:true});
    }
  });
  new MutationObserver(syncFit).observe(fit,{attributes:true,attributeFilter:['aria-pressed']});
  syncFit();

  const helpLink = element('button','three-common-help','Common Game Controls');
  helpLink.type = 'button';
  const helpRow = element('li','');
  helpRow.append(helpLink);
  find('how').append(helpRow);
  helpLink.addEventListener('click',()=>window.SaNaControlsGuide.open({opener:helpLink,closeLabel:'Back to play'}));

  async function snapshot() {
    await new Promise(resolve => requestAnimationFrame(resolve));
    const image = document.createElement('canvas');
    const background = robot ? document.body : find('scene');
    const tank = !robot && window.pool?.aquarium;
    const sceneBox = tank ? background.getBoundingClientRect() : null;
    const waterBox = tank ? canvas.getBoundingClientRect() : null;
    const density = tank ? canvas.width / waterBox.width : 1;
    image.width = tank ? Math.round(sceneBox.width * density) : canvas.width;
    image.height = tank ? Math.round(sceneBox.height * density) : canvas.height;
    const painter = image.getContext('2d');
    const style = getComputedStyle(background);
    painter.fillStyle = tank ? '#d9e1d9' : robot ? '#a8cbd9' : '#4f9da7';
    painter.fillRect(0, 0, image.width, image.height);
    const url = style.backgroundImage.match(/^url\(["']?(.*?)["']?\)$/);
    if (!background.hidden && url) {
      const backdrop = new Image();
      backdrop.src = url[1];
      if (tank && !backdrop.complete) await backdrop.decode().catch(()=>{});
      if (backdrop.complete && backdrop.naturalWidth) {
        const scale = Math.max(image.width / backdrop.naturalWidth, image.height / backdrop.naturalHeight);
        const width = backdrop.naturalWidth * scale;
        const height = backdrop.naturalHeight * scale;
        painter.drawImage(backdrop, (image.width - width) / 2, (image.height - height) / 2, width, height);
      }
    }
    if (tank) {
      const photo = find('aqua-tank-art');
      if (!photo.complete) await photo.decode().catch(()=>{});
      if (photo.naturalWidth) {
        const rect = photo.getBoundingClientRect();
        painter.drawImage(photo,(rect.left-sceneBox.left)*density,(rect.top-sceneBox.top)*density,rect.width*density,rect.height*density);
      }
      painter.drawImage(canvas,(waterBox.left-sceneBox.left)*density,(waterBox.top-sceneBox.top)*density);
    } else painter.drawImage(canvas, 0, 0);
    return image.toDataURL('image/png');
  }


  exportButton.addEventListener('click',async()=>{
    const activeTitle = title.textContent;
    printTitle.textContent = activeTitle;
    printArt.alt = activeTitle + ' play area';
    exportDownload.download = activeTitle.replaceAll(' ','-') + '.png';
    try {
      const data = await snapshot();
      exportPreview.src = data;
      exportDownload.href = data;
      exportDialog.showModal();
    } catch {
      tell('The playroom image could not be saved. Please try again.');
    }
  });
  find('book-print').addEventListener('click',async()=>{
    printArt.src = exportPreview.src;
    await printArt.decode();
    exportDialog.close();
    window.print();
  });
  dispatchEvent(new Event('resize'));
})();
