// "Install app": puts the robot on the home screen
const installBtn = document.getElementById('install'), tip = document.getElementById('tip');
let offer = null;
if(matchMedia('(display-mode: standalone)').matches || navigator.standalone) { installBtn.textContent = '\u2714 Installed'; installBtn.disabled = true; installBtn.hidden = !!document.getElementById('friends'); }
addEventListener('beforeinstallprompt',e=>{ e.preventDefault(); offer = e; });
addEventListener('appinstalled',()=>{ installBtn.textContent = '\u2714 Installed'; installBtn.disabled = true; tip.hidden = true; });
installBtn.onclick = async ()=>{
  if(offer){ offer.prompt(); await offer.userChoice; offer = null; return; }
  const apple = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);
  tip.textContent = !location.protocol.startsWith('http') ? 'To install, a grown-up needs to put this book on a secure (https) website and open it from there.'
    : apple ? 'Tap the Share button, then "Add to Home Screen".'
    : 'Open the browser menu, then choose "Install app" or "Add to Home screen".';
  tip.hidden = !tip.hidden;
};
tip.onclick = ()=>tip.hidden = true;
