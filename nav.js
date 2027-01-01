// Page order follows the shelves, then age and the games listed for that age.
(() => {
  const root = new URL('./', document.currentScript.src);
  const ages = ['2','3','4','5'];
  const pages = BOOKS.flatMap(book => ages.flatMap(age => book.games
    .filter(game => !game.ages || game.ages.map(String).includes(age))
    .map(game => ({age, book:book.name, url:new URL(game.url, root)}))));
  const routeOf = url => url.pathname.replace(/\/index\.html$/,"/");
  const routePages = pages.filter(page => routeOf(page.url) === routeOf(location));
  const ends = [
    ['goback','← Back',-1,'No more books before this one. Tap Games to choose a book.'],
    ['gofront','Front →',1,'No more games yet. Tap Games to choose another book.']
  ];
  function make(id,text) {
    const link = document.createElement('a');
    link.className = 'turn';
    link.id = id;
    link.textContent = text;
    document.body.append(link);
    return link;
  }
  function pageUrl(page) {
    const url = new URL(page.url);
    url.searchParams.set('age',page.age);
    return url;
  }
  if (!document.body.dataset.playing && !document.getElementById('friends')) {
    const back = make('goback','← Back');
    back.href = pageUrl(pages[pages.length-1]).href;
    const show = () => { back.hidden = location.hash !== '#soon'; };
    addEventListener('hashchange',show);
    show();
    return;
  }
  if (!routePages.length) return;
  const fromUrl = () => {
    const age = new URL(location.href).searchParams.get('age');
    return routePages.find(page => page.age === age) || routePages[0];
  };
  let current = fromUrl();
  let onAge = () => {};
  let onEnd = () => {};
  const turns = ends.map(([id,text,step,notice]) => {
    const link = make(id,text);
    function follow(event) {
      const target = neighbor(step);
      if (!target) {
        event.preventDefault();
        onEnd(notice);
      } else if (routeOf(target.url) === routeOf(current.url) &&
        !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey) {
        event.preventDefault();
        goToAge(target.age);
      }
    }
    link.addEventListener('click',follow);
    link.addEventListener('keydown',event => {
      if (!link.hasAttribute('href') && (event.key === 'Enter' || event.key === ' ')) follow(event);
    });
    return {link,step,notice};
  });
  function neighbor(step) { return pages[pages.indexOf(current)+step]; }
  function sync() {
    for (const {link,step,notice} of turns) {
      const target = neighbor(step);
      link.title = target ? target.book+' · Age '+target.age : notice;
      link.setAttribute('aria-description',link.title);
      if (target) {
        link.href = pageUrl(target).href;
        link.removeAttribute('role');
        link.removeAttribute('tabindex');
        link.removeAttribute('aria-disabled');
      } else {
        link.removeAttribute('href');
        link.setAttribute('role','button');
        link.tabIndex = 0;
        link.setAttribute('aria-disabled','true');
      }
    }
  }
  function goToAge(age) {
    const selected = routePages.find(page => page.age === age);
    if (!selected || selected === current) return;
    current = selected;
    const url = new URL(location.href);
    url.searchParams.set('age',age);
    try { history.replaceState(history.state,'',url); } catch {}
    sync();
    onAge(current.age);
  }
  addEventListener('popstate',() => {
    const selected = fromUrl();
    if (selected === current) return;
    current = selected;
    sync();
    onAge(current.age);
  });
  sync();
  window.SaNaBookNavigation = {
    ages:routePages.map(page => page.age),
    get age() { return current.age; },
    goToAge,
    connect(paint,notify) { onAge = paint; onEnd = notify; }
  };
})();
