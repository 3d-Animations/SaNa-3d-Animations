(() => {
  'use strict';

  const icons = window.SaNaShellIcons;
  const puppy = new URL('assets/puppy.png',document.currentScript.src).href;
  const sounds = (icons.sound || '') + (icons.vibration || '');
  const chip = (label,color,art='') => '<span class="guide-chip" data-color="'+color+'">'+art+'<span>'+label+'</span></span>';
  const rows = [
    ['Back, Games and Front',chip('Back','yellow',icons.back)+chip('Games','yellow',icons.home)+chip('Front','yellow',icons.front),'Books open at Age 2. Front turns through Ages 3, 4 and 5, then opens the next book at Age 2. Back reverses the order. The age buttons jump straight to that page. Games opens the shelf.'],
    ['Play settings',chip('Sound &amp; vibration','peach',sounds),'Open all three sound and touch settings.'],
    ['Game sound',chip('Sound','green',icons.sound),'Turn game sounds and the Demo voice on or off.'],
    ['Background music',chip('Music','pink',icons.music),'Turn background music on or off independently.'],
    ['Touch feedback',chip('Touch feedback','peach',icons.vibration),'Visual touch waves. Haptic vibration on supported devices.'],
    ['Fit playroom and Normal view',chip('Fit playroom','violet',icons['playroom-fit'])+chip('Normal view','violet',icons['exit-fullscreen']),'Keep the game tools in a larger play area. Normal view restores all controls.'],
    ['Play Lock',chip('Unlocked','darkgreen',icons.unlocked)+chip('Locked','red',icons.locked),'Play Lock. Hold 3s to show only the play area and Unlock. Hold again to return to the previous view. Golden waves work with Touch Feedback on or off. Unlocks after 15 minutes idle.'],
    ['How to Play',chip('How to Play ▾','pink'),'See the instructions for the current book.'],
    ['Demo',chip('Demo ▾','peach',icons.demo || '👆'),'Watch a practice round. Tap the game to stop.'],
    ['New',chip('New','mint',icons.reset || '↺'),'Start a fresh round in the current game.'],
    ['Print / Save',chip('Print / Save','mint',icons.print),'Print the playroom or save an image or PDF.'],
    ['Return to Welcome',chip('Welcome','mint','<img src="'+puppy+'" alt="">'),'Return to Welcome to change the optional Addition Lock.'],
    ['Age 2, 3, 4 and 5',chip('2','teal')+chip('3','blue')+chip('4','pink')+chip('5','mint'),'Choose an age. Changing age starts a fresh round.'],
    ['Update app',chip('Update','brown',icons.update),'Check for a newer version of SaNa 3D Animations.']
  ];

  function open({countdown=false,opener=null,closeLabel='Go to Book Shelves'}={}) {
    if (document.querySelector('#common-controls[open]')) return;
    const dialog = document.createElement('dialog');
    dialog.id = 'common-controls';
    dialog.setAttribute('aria-labelledby','common-controls-title');
    dialog.innerHTML =
      '<header><h2 id="common-controls-title">Common Game Controls</h2><p>The common buttons used throughout the books.</p></header>' +
      '<div class="common-controls-scroll" tabindex="0" aria-label="Common game control guide"><ul class="guide-list">' +
      rows.map(([title,tools,description])=>'<li class="guide-row"><div class="guide-visuals" aria-hidden="true">'+tools+
        '</div><div class="guide-copy"><h3>'+title+'</h3><p>'+description+'</p></div></li>').join('') +
      '</ul></div><footer><div><p id="common-controls-timer" role="status"></p><p id="common-controls-note"></p></div>' +
      '<button type="button" id="common-controls-go">'+closeLabel+' <span aria-hidden="true">→</span></button></footer>';

    document.body.append(dialog);
    const go = dialog.querySelector('#common-controls-go');
    const timer = dialog.querySelector('#common-controls-timer');
    const note = dialog.querySelector('#common-controls-note');
    let deadline;
    let tick;
    let finishTimer;
    let heldPointer = null;
    let finished = false;

    function finish() {
      if (finished) return;
      finished = true;
      clearTimeout(finishTimer);
      clearInterval(tick);
      dialog.close();
      dialog.remove();
      (opener || document.querySelector('#pages .activity-card a,#pages a'))?.focus({preventScroll:true});
    }

    function update() {
      const label = 'Opening book shelves in ' + Math.max(1,Math.ceil((deadline-performance.now())/1000)) + 's';
      if (timer.textContent !== label) timer.textContent = label;
    }

    if (countdown) {
      note.textContent = 'Hold the button to keep reading. Release to go to the book shelves.';
      deadline = performance.now() + 5000;
      update();
      finishTimer = setTimeout(finish,5000);
      tick = setInterval(update,100);
      go.addEventListener('pointerdown',event=>{
        if (!event.isPrimary || event.button !== 0) return;
        event.preventDefault();
        heldPointer = event.pointerId;
        go.setPointerCapture(event.pointerId);
        clearTimeout(finishTimer);
        clearInterval(tick);
        go.setAttribute('data-held','');
        timer.textContent = 'Paused · keep holding to read';
      });
      for (const type of ['pointerup','pointercancel']) {
        go.addEventListener(type,event=>{
          if (heldPointer !== event.pointerId) return;
          event.preventDefault();
          setTimeout(finish,0);
        });
      }
    }

    dialog.addEventListener('cancel',event=>{ event.preventDefault(); finish(); });
    go.addEventListener('click',finish);
    dialog.showModal();
    go.focus();
  }

  window.SaNaControlsGuide = {open};
})();
