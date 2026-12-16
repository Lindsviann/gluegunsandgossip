(() => {
  'use strict';
  const main = document.querySelector('main.shell');
  const oldNavigation = document.querySelector('.staff-hub-tiles');
  const sourceRaffles = document.getElementById('next-up');
  const sourceDrawings = document.getElementById('staff-drawings');
  const winners = document.getElementById('winners');
  const calendar = document.getElementById('december-calendar');
  const info = document.getElementById('important-info');
  if (!main || !oldNavigation || !sourceRaffles || !sourceDrawings || !winners || !calendar || !info || !window.HTMLDialogElement) return;
  const schedule = JSON.parse(document.getElementById('prize-party-fallback').textContent);
  const entryGift = schedule.raffleEntryGift;
  const timeZone = 'America/Chicago';
  const weeks = [
    {id:'1', title:'Week 1', subtitle:'Dec 1–7'},
    {id:'2', title:'Week 2', subtitle:'Dec 8–14'},
    {id:'3', title:'Week 3', subtitle:'Dec 15–21'},
    {id:'4', title:'Week 4', subtitle:'Dec 22–31'},
    {id:'coming', title:'Dates Pending', subtitle:'Entries open'},
    {id:'all', title:'All Prizes', subtitle:'Every week'}
  ];
  const dateParts = value => Object.fromEntries(new Intl.DateTimeFormat('en-US', {timeZone,year:'numeric',month:'numeric',day:'numeric'}).formatToParts(new Date(value)).filter(p => p.type !== 'literal').map(p => [p.type, Number(p.value)]));
  function weekForDate(value) {
    if (!value || !Number.isFinite(Date.parse(value))) return 'coming';
    const parts = dateParts(value);
    if (parts.year !== 2026 || parts.month !== 12) return 'coming';
    return String(Math.min(4, Math.ceil(parts.day / 7)));
  }
  const state = {week:'all',kind:'raffle',query:''};
  function make(tag, attributes = {}, text) {
    const element = document.createElement(tag);
    for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
    if (text !== undefined) element.textContent = text;
    return element;
  }
  const normalize = text => text.normalize('NFKC').toLocaleLowerCase().trim();
  const collection = [
    ...Array.from(document.querySelectorAll('.active-raffle')).map(card => ({card,kind:'raffle'})),
    ...Array.from(document.querySelectorAll('#auction article.bundle-preview')).map(card => ({card,kind:'auction'})),
    ...Array.from(document.querySelectorAll('#free-drawings > article')).map(card => ({card,kind:'free'}))
  ];
  if (!collection.length) return;
  const root = make('section', {id:'prize-browser',class:'prize-browser','aria-labelledby':'prize-browser-heading','data-hub-view':'browse'});
  const heading = make('div', {class:'prize-browser-heading'});
  const headingCopy = make('div');
  headingCopy.append(make('h2', {id:'prize-browser-heading'}, 'Choose your December prizes'), make('p', {}, 'Raffles are open now! Browse every prize or choose a featured week, then use Enter & Pay.'));
  heading.append(headingCopy,make('a',{class:'button button-gold',href:'enter.html'},'Enter & Pay'));root.append(heading);
  const giftNotice = make('p', {id:'raffle-entry-gift',class:'prize-browser-note',hidden:''});
  if (entryGift) {
    giftNotice.append(make('strong', {}, entryGift.title + '. '), entryGift.detail + ' ' + entryGift.note);
  }
  root.append(giftNotice);
  const tabList = make('div', {class:'prize-week-tabs',role:'tablist','aria-label':'Choose a December drawing week'});
  const weekButtons = new Map();
  weeks.forEach(week => {
    const button = make('button', {type:'button',class:'prize-week-tab',role:'tab',id:'prize-week-'+week.id,'data-prize-week':week.id,'aria-controls':'prize-week-panel','aria-selected':'false',tabindex:'-1'});
    button.append(make('strong', {}, week.title),make('span', {}, week.subtitle));
    button.addEventListener('click', () => {state.week = week.id;render();});
    button.addEventListener('keydown', event => {
      const index = weeks.indexOf(week);
      const next = event.key === 'ArrowRight' ? (index+1)%weeks.length : event.key === 'ArrowLeft' ? (index+weeks.length-1)%weeks.length : event.key === 'Home' ? 0 : event.key === 'End' ? weeks.length-1 : -1;
      if (next < 0) return;
      event.preventDefault();state.week=weeks[next].id;render();weekButtons.get(state.week).focus();
    });
    weekButtons.set(week.id,button);tabList.append(button);
  });
  const options = make('details',{class:'prize-browse-options'});
  options.append(make('summary',{},'Browse by week or see all prizes'),tabList,make('a',{href:'#all-prizes'},'See all raffles, drawings and auctions'));
  const panel = make('div', {id:'prize-week-panel',role:'tabpanel','aria-labelledby':'prize-week-'+state.week,tabindex:'0'});
  const tools = make('div', {class:'prize-tools'});
  const filters = make('div', {class:'prize-type-filters',role:'group','aria-label':'Filter prize type'});
  const filterButtons = new Map();
  const kindLabels={all:'Everything',raffle:'Raffles',auction:'Auctions',free:'Free Drawings'};
  [['all','Everything','All'],['raffle','Raffles','Raffles'],['auction','Auctions','Auctions'],['free','Free Drawings','Free']].forEach(([kind,title,short]) => {
    const button=make('button',{type:'button',class:'prize-filter','aria-label':title,'aria-pressed':'false','data-prize-kind':kind});
    button.append(make('span',{class:'prize-label'},title),make('span',{class:'prize-short','aria-hidden':'true'},short));
    button.addEventListener('click',()=>{state.kind=kind;history.replaceState(null,'','#'+({all:'all-prizes',raffle:'raffles',auction:'auction',free:'free-drawings'}[kind]));render();});
    filters.append(button);filterButtons.set(kind,button);
  });
  const searchWrap=make('div',{class:'prize-search'});
  const searchLabel=make('label',{for:'prize-search',class:'sr-only'},'Search prizes');
  const search=make('input',{id:'prize-search',type:'search',placeholder:'Search prizes…',autocomplete:'off',maxlength:'100'});
  const clear=make('button',{type:'button',class:'prize-clear-search','aria-label':'Clear prize search',hidden:''},'×');
  search.addEventListener('input',()=>{state.query=normalize(search.value);clear.hidden=!search.value;render();});
  clear.addEventListener('click',()=>{search.value='';state.query='';clear.hidden=true;render();search.focus();});
  searchWrap.append(searchLabel,search,clear);tools.append(filters,searchWrap);panel.append(tools);
  const summary=make('p',{class:'prize-result-summary',role:'status','aria-live':'polite'});
  const grid=make('ul',{class:'prize-card-grid','aria-label':'Choose a prize'});
  const empty=make('div',{class:'prize-empty',hidden:''});
  const emptyTitle=make('h3');const emptyCopy=make('p');
  const emptyButton=make('button',{type:'button',class:'button'},'Browse all prizes');
  emptyButton.addEventListener('click',()=>{state.week='all';state.kind='all';state.query='';search.value='';clear.hidden=true;render();});
  empty.append(emptyTitle,emptyCopy,emptyButton);panel.append(summary,grid,empty);root.append(panel,options);
  const detailStore=make('div',{id:'prize-detail-store'});
  let openItem=null;
  let activeView='browse';
  function dateLabel(item) {
    if (!item.date && item.kind!=='auction') return item.id==='holiday-stock-up'?'Blue Palmer’s set excluded':'';
    if (!item.date) return item.card.dataset.pendingDraw || (item.kind==='auction' ? 'No end date set' : 'Drawing date to be announced');
    const date=new Date(item.date);
    return new Intl.DateTimeFormat('en-US',{timeZone,weekday:'short',month:'short',day:'numeric'}).format(date)+' · '+new Intl.DateTimeFormat('en-US',{timeZone,hour:'numeric',minute:'2-digit'}).format(date)+' Central';
  }
  const items=collection.map(({card,kind})=>{
    const number=card.dataset.raffleNumber;
    const saved=[...(schedule.raffles||[]),...(schedule.freeDrawings||[])].find(prize=>prize.id===card.id);
    const date=card.dataset.close || card.querySelector('.timed-entry[data-close]')?.dataset.close || card.querySelector('time[datetime]')?.getAttribute('datetime') || saved?.drawAt || null;
    const title=card.querySelector('h3').textContent.trim().replace(/^#\d+\s*·\s*/,'').replace(/^🎤\s*/, '').replace(/^[A-Z]\s*·\s*/, '');
    const typeLabel=kind==='raffle'?'Raffle #'+number:kind==='auction'?'Silent auction':'Free drawing '+(card.dataset.freeLetter||'')+' · Staff only';
    const li=make('li');
    const trigger=make('button',{type:'button',class:'prize-tile','data-kind':kind,'data-prize-id':card.id,'aria-label':'View '+typeLabel+': '+title,'aria-haspopup':'dialog'});
    const photo=make('span',{class:'prize-thumb','aria-hidden':'true'});
    const originalPhoto=card.querySelector('.raffle-prize-photo');
    if(originalPhoto) {
      const imageBox = originalPhoto.cloneNode(true);
      imageBox.querySelectorAll('a').forEach(a=>a.replaceWith(...a.childNodes));
      photo.append(imageBox);
    }
    else if(card.querySelector('img')) {
      const img=card.querySelector('img').cloneNode();img.className='prize-simple-photo';img.removeAttribute('width');img.removeAttribute('height');photo.append(img);
    } else {
      const icons = {A:'🎤', B:'🎡', C:'🎄', D:'🧹', E:'🧗'};
      const symbol = kind === 'free' ? icons[card.dataset.freeLetter] : null;
      photo.classList.add('prize-thumb-fallback');
      const caption = make('strong',{},title);
      caption.style.cssText = 'display:block;max-width:95%;text-align:center;text-wrap:balance;line-height:1.15;overflow-wrap:anywhere';
      photo.append(make('span',{class:'prize-emoji'},symbol || '🎁'),caption);
    }
    const copy=make('span',{class:'prize-tile-copy'});
    const badge=make('span',{class:'prize-badge'},typeLabel);
    const price=make('span',{class:'prize-tile-price'},kind==='free'?'Free entry · No purchase required':card.querySelector('.bundle-status')?.textContent.trim()||'See prize details');
    const dateText=make('span',{class:'prize-tile-date'});
    const action=make('span',{class:'prize-tile-action'},kind==='auction'?'View prize & bid':kind==='free'?'View free drawing':'View prize & enter');
    copy.append(badge,make('span',{class:'prize-tile-title'},title),price,dateText,action);trigger.append(photo,copy);li.append(trigger);grid.append(li);
    const titleElement=card.querySelector('h3');if(!titleElement.id)titleElement.id='prize-heading-'+card.id;
    const dialog=make('dialog',{class:'prize-details','aria-labelledby':titleElement.id,'data-prize-dialog':card.id});
    const toolbar=make('div',{class:'prize-dialog-toolbar'});
    const close=make('button',{type:'button',class:'prize-dialog-close','aria-label':'Close prize details'},'Close');
    toolbar.append(make('strong',{},typeLabel),close);dialog.append(toolbar,card);detailStore.append(dialog);
    const item={id:card.id,card,kind,number,title,date,week:['1','2','3','4'].includes(String(saved?.displayWeek))?String(saved.displayWeek):weekForDate(date),typeLabel,li,trigger,dialog,badge,price,dateText,action,search:normalize(title+' '+card.textContent+' '+typeLabel)};
    dateText.textContent=dateLabel(item);dateText.hidden=!dateText.textContent;
    trigger.addEventListener('click',()=>openPrize(item));
    close.addEventListener('click',()=>dialog.close());
    dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
    dialog.addEventListener('close',()=>{
      if(openItem===item)openItem=null;
      const hash=decodeHash();
      if(hash===item.id || card.querySelector('[id="'+CSS.escape(hash)+'"]')) history.replaceState(null,'','#prize-browser');
      if(activeView==='browse' && !li.hidden)trigger.focus({preventScroll:true});
    });
    return item;
  }).sort((a,b)=>(a.date?Date.parse(a.date):Infinity)-(b.date?Date.parse(b.date):Infinity) || (Number(a.number)||100)-(Number(b.number)||100) || a.title.localeCompare(b.title));
  items.forEach(item=>grid.append(item.li));
  main.insertBefore(root,sourceDrawings);main.append(detailStore);
  main.insertBefore(winners,root.nextSibling);
  const staffOffers=make('section',{class:'prize-staff-offers','aria-labelledby':'prize-staff-offers-heading'});
  staffOffers.append(make('h3',{id:'prize-staff-offers-heading'},'Staff offers & upcoming items'));
  const offerGrid=make('div',{class:'bundle-preview-grid'});
  ['staff-fidget-sale','fresh-start-stock-up','grinch-grams'].forEach(id=>{const offer=document.getElementById(id);if(offer)offerGrid.append(offer);});
  staffOffers.append(offerGrid);info.append(staffOffers);
  const views={browse:root,winners,calendar,info};
  const navItems=[['raffles','Raffles','#raffles'],['auctions','Auctions','#auction'],['free','Free Drawings','#free-drawings'],['winners','Winners','#winners'],['calendar','Calendar','#december-calendar'],['info','Info & Offers','#important-info']];
  const navLinks=new Map();oldNavigation.replaceChildren();
  navItems.forEach(([view,label,href])=>{const link=make('a',{class:'staff-hub-tile',href,'aria-label':label,'data-prize-view':view});link.append(make('span',{class:'prize-label'},label),make('span',{class:'prize-short','aria-hidden':'true'},view==='free'?'Free Drawings':view==='info'?'Info':label));oldNavigation.append(link);navLinks.set(view,link);});
  function updateNavigation() {
    const key=activeView==='browse'?(state.kind==='auction'?'auctions':state.kind==='free'?'free':state.kind==='raffle'?'raffles':''):activeView;
    navLinks.forEach((link,item)=>{if(item===key)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');});
  }
  function showView(view) {
    if(openItem)openItem.dialog.close();
    activeView=view;
    for(const [key,element] of Object.entries(views)){element.hidden=key!==view;element.dataset.hubView=key;}
    updateNavigation();
  }
  function render() {
    updateNavigation();
    const now = Date.now();
    const giftActive = entryGift && now >= Date.parse(entryGift.startsAt) && now < Date.parse(entryGift.endsAt);
    giftNotice.hidden = !giftActive || (state.kind !== 'raffle' && state.kind !== 'all');
    weekButtons.forEach((button,key)=>{const selected=key===state.week;button.setAttribute('aria-selected',String(selected));button.tabIndex=selected?0:-1;});
    filterButtons.forEach((button,key)=>button.setAttribute('aria-pressed',String(key===state.kind)));
    panel.setAttribute('aria-labelledby','prize-week-'+state.week);
    let count=0;
    items.forEach(item=>{const visible=(state.week==='all'||item.week===state.week)&&(state.kind==='all'||item.kind===state.kind)&&(!state.query||item.search.includes(state.query));item.li.hidden=!visible;if(visible)count++;});
    const week=weeks.find(week=>week.id===state.week);
    const noun = {raffle:'raffle',free:'free staff drawing',auction:'auction',all:'prize'}[state.kind];
    summary.textContent=count+' '+noun+(count===1?'':'s')+(state.week==='all'?'':' · '+week.title)+(state.query?' · Search results':'');
    empty.hidden=count>0;grid.hidden=count===0;
    const noScheduled=state.week!=='all'&&state.week!=='coming'&&!items.some(item=>item.week===state.week);
    emptyTitle.textContent=noScheduled?'No drawings announced for this week yet':'No prizes match these choices';
    emptyCopy.textContent=noScheduled?'More dates will appear here when they are confirmed. You can still browse the prizes with dates to come.':'Try another week or prize type, or clear your search to see more choices.';
  }
  function openPrize(item,hash=item.id,updateHistory=true) {
    if(openItem && openItem!==item)openItem.dialog.close();
    activeView='browse';
    for(const [view,element] of Object.entries(views))element.hidden=view!=='browse';
    if (item.li.hidden) {
      state.week='all';state.kind=item.kind;state.query='';search.value='';clear.hidden=true;
    }
    render();
    openItem=item;
    if(updateHistory)history.pushState(null,'','#'+hash);
    if(!item.dialog.open)item.dialog.showModal();
    if(hash!==item.id){const target=item.card.querySelector('[id="'+CSS.escape(hash)+'"]');target?.querySelector('input')?.focus();}
  }
  function decodeHash(){try{return decodeURIComponent(location.hash.slice(1));}catch{return '';}}
  function route(hash,updateHistory=false) {
    if(hash==='kc-family-memory-maker')hash='kc-wheel-pennway-putt';
    const item=items.find(item=>item.id===hash || (hash && item.card.querySelector('[id="'+CSS.escape(hash)+'"]')));
    if(item){openPrize(item,hash,updateHistory);return true;}
    const view=['winners','winner-search'].includes(hash)?'winners':hash==='december-calendar'||calendar.querySelector('[id="'+CSS.escape(hash||'no-target')+'"]')?'calendar':hash==='important-info'||info.querySelector('[id="'+CSS.escape(hash||'no-target')+'"]')?'info':'browse';
    const known=['','prize-browser','raffles','all-prizes','staff-drawings','next-up','auction','free-drawings','countdown','winners','winner-search','december-calendar','important-info'].includes(hash)||view!=='browse';
    if(!known)return false;
    if(view==='browse'){
      state.kind=hash==='auction'?'auction':hash==='free-drawings'?'free':hash==='all-prizes'?'all':'raffle';
      state.week='all';state.query='';search.value='';clear.hidden=true;
    }
    showView(view);
    if(view==='browse')render();
    if(updateHistory)history.pushState(null,'','#'+(hash||'prize-browser'));
    if(view!=='browse'&&hash){const target=document.getElementById(hash);target?.scrollIntoView({block:'start',behavior:'instant'});}
    return true;
  }
  document.addEventListener('click',event=>{
    const link=event.target.closest('a[href^="#"]');
    if(!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)return;
    const hash=link.getAttribute('href').slice(1);
    if(route(hash,true)){event.preventDefault();if(activeView==='browse'&&!openItem)root.scrollIntoView({block:'start',behavior:'instant'});}
  });
  window.addEventListener('popstate',()=>route(decodeHash()));
  window.addEventListener('hashchange',()=>route(decodeHash()));
  function syncStates() {
    items.forEach(item=>{
      const ended=item.card.hasAttribute('data-closed') || (item.date && Date.now()>=Date.parse(item.date)) || (item.kind==='auction'&&/bidding closed/i.test(item.card.querySelector('.tag')?.textContent||''));
      item.trigger.toggleAttribute('data-ended',Boolean(ended));
      item.badge.textContent=item.typeLabel+(ended?' · Closed':item.kind==='auction'?' · Bidding open':' · Entries open');
      item.action.textContent=ended?'View prize details':item.kind==='auction'?'View prize & bid':item.kind==='free'?'View free drawing':'View prize & enter';
      if(item.kind==='auction'){
        const minimum=item.card.querySelector('[data-next]')?.textContent.trim();
        if(minimum?.startsWith('$'))item.price.textContent='Next minimum bid '+minimum;
      }
    });
  }
  sourceDrawings.hidden=true;sourceRaffles.hidden=true;
  document.documentElement.classList.add('prize-layout');
  showView('browse');render();route(decodeHash());syncStates();setInterval(syncStates,5000);
})();
