// Back and Front at the bottom corners, to move between the books. The order comes from books.js,
// so a new book joins the chain by itself. Before the first: the welcome page. After the last: coming soon.
(()=>{
const soon = location.hash==='#soon', atHome = !document.body.dataset.playing && !document.getElementById('friends');
const list = BOOKS.map(b=>b.games[0].url);
function make(id,text,to){
  const a = document.createElement('a'); a.className = 'turn'; a.id = id; a.innerHTML = text; a.href = to;
  document.body.append(a); return a;
}
if(!atHome){
  const n = list.findIndex(url=>location.pathname.includes('/'+url.split('/')[0]+'/'));
  make('goback','&#8592; Back',n>0 ? '../'+list[n-1] : '../index.html');
  if(n<list.length-1) make('gofront','Front &#8594;','../'+list[n+1]);
  else make('gofront','Front &#8594;','../index.html#soon');
}else{ // the coming soon page: only a way back to the last book
  const back = make('goback','&#8592; Back',list[list.length-1]);
  const show = ()=>back.hidden = location.hash!=='#soon';
  addEventListener('hashchange',show); show();
}
})();
