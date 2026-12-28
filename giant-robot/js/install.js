// "Install app": puts the robot on the home screen
const installBtn = document.getElementById('install') || document.createElement('button'), tip = document.getElementById('tip');
const installLabel = installBtn.querySelector('[data-install-label]') || installBtn;
let offer = null;
if(matchMedia('(display-mode: standalone)').matches || navigator.standalone) { installLabel.textContent = '\u2714 Installed'; installBtn.disabled = true; }
addEventListener('beforeinstallprompt',e=>{ e.preventDefault(); offer = e; });
addEventListener('appinstalled',()=>{ installLabel.textContent = '\u2714 Installed'; installBtn.disabled = true; tip.hidden = true; });
installBtn.onclick = async ()=>{
  if(offer){ offer.prompt(); await offer.userChoice; offer = null; return; }
  const apple = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);
  tip.textContent = !location.protocol.startsWith('http') ? 'To install, a grown-up needs to put this book on a secure (https) website and open it from there.'
    : apple ? 'Tap the Share button, then "Add to Home Screen".'
    : 'Open the browser menu, then choose "Install app" or "Add to Home screen".';
  tip.hidden = !tip.hidden;
};
tip.onclick = ()=>tip.hidden = true;
