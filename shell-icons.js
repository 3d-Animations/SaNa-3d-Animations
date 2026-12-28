(() => {
  const lockMarkup = "<svg viewBox=\"0 0 32 32\" aria-hidden=\"true\"><rect x=\"8\" y=\"14\" width=\"16\" height=\"13\" rx=\"3\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\"/><path class=\"lock-open\" d=\"M12 14V9a5 5 0 0 1 10 0\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\" stroke-linecap=\"round\"/><path class=\"lock-closed\" d=\"M11 14V9a5 5 0 0 1 10 0v5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\" stroke-linecap=\"round\"/><circle cx=\"16\" cy=\"20\" r=\"2\" fill=\"currentColor\"/></svg>";
  window.SaNaShellIcons = Object.freeze({"home":"<svg viewBox=\"0 0 32 32\" aria-hidden=\"true\"><path d=\"M4 15L16 5L28 15M8 13V27H24V13M13 27V19H19V27\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/></svg>","sound":"<svg viewBox=\"0 0 32 32\" aria-hidden=\"true\"><path d=\"M5 12H11L18 6V26L11 20H5Z\" fill=\"currentColor\"/><path d=\"M22 11Q28 16 22 21M26 7Q35 16 26 25\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.3\" stroke-linecap=\"round\"/></svg>","vibration":"<svg viewBox=\"0 0 32 32\" aria-hidden=\"true\"><rect x=\"10\" y=\"5\" width=\"12\" height=\"22\" rx=\"2.5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\"/><path d=\"M14.5 23H17.5M6.7 10Q3.5 16 6.7 22M25.3 10Q28.5 16 25.3 22M3.4 7Q-1 16 3.4 25M28.6 7Q33 16 28.6 25\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linecap=\"round\"/></svg>","playroom-fit":"<svg viewBox=\"0 0 32 32\" aria-hidden=\"true\"><path d=\"M4 11V4H11M21 4H28V11M28 21V28H21M11 28H4V21\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><rect x=\"10\" y=\"10\" width=\"12\" height=\"12\" rx=\"1.5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.6\"/></svg>","exit-fullscreen":"<svg viewBox=\"0 0 32 32\" aria-hidden=\"true\"><path d=\"M11 4V11H4M28 11H21V4M21 28V21H28M4 21H11V28\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>","back":"<svg viewBox=\"0 0 32 32\" aria-hidden=\"true\"><path d=\"M18 6L8 16L18 26M8 16H28\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>","music":"<svg aria-hidden=\"true\" viewBox=\"0 0 32 32\"><path fill=\"currentColor\" d=\"M13 7v17a5 5 0 1 1-2.6-4.4V10l15-4v14a5 5 0 1 1-2.6-4.4V3Z\"/></svg>","print":"<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.8\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M6 9V3h12v6M6 18H3V9h18v9h-3\"/><path d=\"M6 14h12v7H6zM17 11.5h1\"/></svg>","update":"<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M20 7V3M20 7H16M20 7A8 8 0 1 0 21 14\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>","unlocked":"<svg viewBox=\"0 0 32 32\" aria-hidden=\"true\"><rect x=\"8\" y=\"14\" width=\"16\" height=\"13\" rx=\"3\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\"/><path class=\"lock-open\" d=\"M12 14V9a5 5 0 0 1 10 0\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\" stroke-linecap=\"round\"/><circle cx=\"16\" cy=\"20\" r=\"2\" fill=\"currentColor\"/></svg>","locked":"<svg viewBox=\"0 0 32 32\" aria-hidden=\"true\"><rect x=\"8\" y=\"14\" width=\"16\" height=\"13\" rx=\"3\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\"/><path class=\"lock-closed\" d=\"M11 14V9a5 5 0 0 1 10 0v5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\" stroke-linecap=\"round\"/><circle cx=\"16\" cy=\"20\" r=\"2\" fill=\"currentColor\"/></svg>","front":"<svg viewBox=\"0 0 32 32\" aria-hidden=\"true\"><g transform=\"translate(32 0) scale(-1 1)\"><path d=\"M18 6L8 16L18 26M8 16H28\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></g></svg>","demo":"<svg viewBox=\"0 0 32 32\" aria-hidden=\"true\"><path d=\"M11 17V7Q11 3 15 4Q17 4 17 7V16L20 13L26 16Q29 18 27 24L23 29H14L6 20Q4 16 7 15Z\" fill=\"currentColor\" opacity=\".85\"/></svg>","reset":"<svg viewBox=\"0 0 32 32\" aria-hidden=\"true\"><path d=\"M8 10A11 11 0 1 1 5 20M8 3V11H16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>"});
  // Shared hold gesture and visual countdown for both lock controls.
  window.SaNaHoldLock = function mountHoldLock(button,{holdMs,canStart=()=>true,onComplete}) {
    button.classList.add('sana-hold-lock');
    button.innerHTML = lockMarkup;
    const holdFeedback = document.createElement('span');
    holdFeedback.className = 'lock-hold-feedback';
    holdFeedback.setAttribute('aria-hidden', 'true');
    holdFeedback.innerHTML = '<span class="lock-wave"></span><span class="lock-wave"></span><span class="lock-countdown"></span>';
    const countdown = holdFeedback.querySelector('.lock-countdown');
    button.append(holdFeedback);
    let hold = null;
    let lockPointer = null;
    let suppressLockClick = false;
    let holdTimer = 0;
    let frame = 0;

    function stopHold() {
      clearTimeout(holdTimer);
      cancelAnimationFrame(frame);
      hold = null;
      button.style.removeProperty('--hold-progress');
      countdown.textContent = '';
      button.removeAttribute('data-holding');
    }

    function startHold(event, pointerId) {
      if (hold || !canStart() || document.querySelector('dialog[open]')) return;
      event.preventDefault();
      hold = {pointerId, x:event.clientX, y:event.clientY, start:performance.now(), tolerance:event.pointerType === 'touch' ? 24 : 16};
      button.setAttribute('data-holding', '');
      function progress() {
        if (!hold) return;
        const elapsed = performance.now() - hold.start;
        button.style.setProperty('--hold-progress', Math.min(1, elapsed/holdMs) + 'turn');
        const remaining = Math.max(1, Math.ceil((holdMs-elapsed)/1000));
        const label = 'Hold ' + remaining + 's';
        if (countdown.textContent !== label) countdown.textContent = label;
        frame = requestAnimationFrame(progress);
      }
      progress();
      holdTimer = setTimeout(() => {
        const complete = hold && !document.hidden && canStart();
        stopHold();
        if (complete) onComplete();
      }, holdMs);
    }

    window.addEventListener('pointerdown', event => {
      if (!event.isPrimary) return;
      lockPointer = null;
      suppressLockClick = false;
    }, true);
    button.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      lockPointer = event.pointerId;
      button.setPointerCapture(event.pointerId);
      startHold(event, event.pointerId);
    });
    button.addEventListener('pointermove', event => {
      if (hold?.pointerId !== event.pointerId) return;
      if (Math.hypot(event.clientX-hold.x, event.clientY-hold.y) > hold.tolerance) stopHold();
    });
    // Fitting the room can move the lock under a stationary finger. Consume
    // that gesture's release and any browser-generated click at the old spot.
    for (const type of ['pointerup', 'pointercancel']) {
      window.addEventListener(type, event => {
        if (event.pointerId !== lockPointer) return;
        lockPointer = null;
        suppressLockClick = true;
        stopHold();
        event.preventDefault();
        event.stopImmediatePropagation();
      }, true);
    }
    button.addEventListener('lostpointercapture', event => {
      if (hold?.pointerId === event.pointerId) stopHold();
    });
    window.addEventListener('click', event => {
      if (!suppressLockClick || !event.isTrusted || event.detail === 0) return;
      suppressLockClick = false;
      event.preventDefault();
      event.stopImmediatePropagation();
    }, true);
    button.addEventListener('keydown', event => {
      if (![' ', 'Enter'].includes(event.key)) return;
      event.preventDefault();
      if (!event.repeat) startHold(event, 'keyboard');
    });
    button.addEventListener('keyup', event => {
      if ([' ', 'Enter'].includes(event.key) && hold?.pointerId === 'keyboard') stopHold();
    });
    button.addEventListener('blur', stopHold);
    button.addEventListener('click', event => {event.preventDefault();event.stopPropagation();});

    window.addEventListener('blur', stopHold);
    document.addEventListener('visibilitychange', stopHold);
    return stopHold;
  };

})();
