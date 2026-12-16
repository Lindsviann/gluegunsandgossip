(() => {
  'use strict';
  const API='https://tsr-live-auctions.lindsviann.chatgpt.site';
  const $=id=>document.getElementById(id),money=cents=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(cents/100);
  const linkOptions = new URLSearchParams(window.location.search);
  const freeChoice = linkOptions.get('free');
  const freeEntry = freeChoice !== null;
  const giftNotice = $('raffle-entry-gift');
  function updateEntryGift() {
    if (!giftNotice) return;
    const now = Date.now();
    const active = now >= Date.parse(giftNotice.dataset.starts) && now < Date.parse(giftNotice.dataset.ends);
    giftNotice.hidden = freeEntry || !active;
  }
  updateEntryGift();
  if (freeEntry) {
    document.title = 'Free Staff Drawing Entry | Glue Guns & Gossip';
    $('entry-eyebrow').textContent = 'Tiffany Springs Rehab';
    $('entry-heading').textContent = 'Enter free staff drawings';
    $('entry-intro').textContent = 'Choose any combination of open drawings and tell us how to reach you if you win.';
    $('entry-prizes-link').href = 'current-drawings.html#free-drawings';
    $('entry-prizes-link').textContent = 'View free prizes';
    $('entry-alternative-link').href = 'enter.html';
    $('entry-alternative-link').textContent = 'Get raffle tickets';
    $('raffle-ticket-section').hidden = true;
    $('early-entry-section').hidden = true;
    $('payment-choice-fields').hidden = true;
    $('verification-note').hidden = true;
    $('free-opt-in-control').hidden = true;
    $('free-opt-in').value = 'yes';
    $('free-entry-heading').textContent = '1. Choose free drawings';
    $('entry-details-heading').textContent = '2. Your details';
    $('checkout-total-label').textContent = 'Entry cost:';
  }
  let catalog,attempt=null,busy=false,finished=false,rows=[];
  const open=item=>item.open && (!item.closeAt||Date.now()<Date.parse(item.closeAt)); 
  const checks=[];
  const selectedLetters=()=>checks.filter(c=>c.input.checked&&open(c.item)).map(c=>c.item.letter);
  $('free-all').addEventListener('change',()=>{
    for(const {input,item} of checks) input.checked=open(item)&&$('free-all').checked;
    refresh();
  });
  const promotion=()=>catalog?.promotion && Date.now()>=Date.parse(catalog.promotion.startsAt)&&Date.now()<Date.parse(catalog.promotion.endsAt)?catalog.promotion:null;
  function selectOptions(select,items,label){const selected=select.value;select.replaceChildren(new Option(label,''));for(const item of items)select.add(new Option(item.label,String(item.value)));select.value=selected;}
  const spreadCount=(n,q)=>{const t=Math.max(n,q);return catalog?.pricing!=='winter26three' && t%15===14?t+1:t;};
  const ticketCost=q=>catalog?.pricing==='winter26three' ? 500*Math.floor(q/3)+200*(q%3) : 1000*Math.floor(q/15)+500*Math.floor((q%15)/7)+100*((q%15)%7);
  function selection(){return rows.filter(({raffle,input})=>open(raffle)&&Number(input.value)>0).map(({raffle,input})=>({number:raffle.number,quantity:Number(input.value)}));}
  function totals(){
    let count=0;
    for(const item of selection()){
      if(!Number.isSafeInteger(item.quantity)||item.quantity<1||item.quantity>100)throw Error('Use whole ticket quantities.');
      count+=item.quantity;
    }
    const rest=count%15, advance=count>0&&$('advance-opt-in').checked&&catalog.earlyBird?1:0;
    const cents=ticketCost(count);
    return {cents:cents+(advance?catalog.earlyBird.priceCents:0),count,advance,bonus:0};
  }
  function refresh(){
    updateEntryGift();
    if(!catalog||finished)return; 
    const offer=catalog.earlyBird;
    const dates=offer?.categories.filter(c=>c.id.startsWith('stocking-')&&Date.now()<Date.parse(c.closeAt))||[];
    if(!dates.length){catalog.earlyBird=null;$('advance-opt-in').checked=false;}
    if($('advance-category').options.length!==dates.length+1 || !$('advance-category').options[0]?.text){
      selectOptions($('advance-category'),dates.map(c=>({value:c.id,label:c.label})),'Choose a date');
    }
    $('advance-category').disabled=!dates.length;
    let result;try{result=totals();}catch(error){$('entry-message').textContent=error.message;$('entry-submit').disabled=true;return;}
    let expired=false;for(const row of rows){if(!open(row.raffle)&&!row.input.disabled){expired ||= Number(row.input.value)>0;row.input.value='0';row.input.disabled=true;row.element.classList.add('closed');row.detail.textContent='Entries closed';}}
    if(expired){$('entry-message').textContent='A drawing has closed. Its tickets were removed; please review your choices.';result=totals();}
    $('entry-total').textContent=money(result.cents);$('checkout-total').textContent=money(result.cents);$('ticket-summary').textContent=result.count+' raffle ticket'+(result.count===1?'':'s')+(result.advance?' + 1 Mystery Stocking entry':'')+'.';
    $('early-entry-section').hidden=freeEntry||!catalog.earlyBird;$('advance-opt-in').disabled=!result.count;
    if(!result.count){$('advance-opt-in').checked=false;$('advance-category').value='';}
    const advanceVisible=Boolean(result.count&&$('advance-opt-in').checked&&catalog.earlyBird);$('advance-choice-fields').hidden=!advanceVisible;$('advance-category').required=advanceVisible;
    if(!advanceVisible)$('advance-category').value='';
    $('advance-summary').textContent=advanceVisible?'$1 added for one Mystery Stocking entry. Order total: '+money(result.cents)+'.':(result.count?'Choose from ':'Select a raffle ticket above to choose from ')+dates.map(c=>c.label.split(' · ').pop()).join(', ')+'.';
    const bonusVisible=Boolean(promotion()&&result.count);$('promotion-section').hidden=!bonusVisible;$('bonus-basket').required=bonusVisible;
    if(!bonusVisible)$('bonus-basket').value='';
    else{const p=promotion(),end=new Date(p.endsAt);end.setMinutes(end.getMinutes()-1);$('promotion-copy').textContent='One free bonus entry per paid ticket. Ends '+new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}).format(end)+' Central. Bonus entries are confirmed after payment. A paid Mystery Stocking entry counts toward this promotion too.';$('bonus-summary').textContent=result.bonus+' bonus entr'+(result.bonus===1?'y':'ies')+' in the basket you choose.';}
    const yes=$('free-opt-in').value==='yes';$('free-choice-fields').hidden=!yes;$('staff-confirmation').required=yes;
    $('payment-choice-fields').hidden=!result.count;$('entry-submit').textContent=result.count?'Save choices & continue to payment':'Save my free entries';$('verification-note').hidden=!result.count;
    const active=rows.filter(row=>open(row.raffle));
    if($('spread')){
      const n=active.length,q=result.count,target=spreadCount(n,q);
      $('spread').disabled=!n;
      $('spread-help').textContent=n?'Distribute '+target+' tickets across '+n+' raffles for '+money(ticketCost(target))+'. This replaces your quantities.':'No paid raffles are open.';
      $('spread').onclick=()=>{
        const list=active.slice(),first=list.findIndex(row=>Number(row.input.value)>0);
        if(first>0)list.unshift(...list.splice(first,1));
        list.forEach((row,i)=>row.input.value=String(Math.floor(target/n)+Number(i<target%n)));
        refresh();
      };
      $('clear-picks').hidden=!q;
      $('clear-picks').onclick=()=>{rows.forEach(row=>row.input.value='0');refresh();};
      const oneExtra=n>0&&q===n+1&&active.every(row=>Number(row.input.value)>=1);
      $('extra-field').hidden=!oneExtra;
      if(oneExtra){
        const pick=$('extra-pick');
        if(pick.options.length!==n)pick.replaceChildren(...active.map(({raffle:r})=>new Option('#'+r.number+' · '+r.title,String(r.number))));
        pick.value=String(active.find(row=>Number(row.input.value)===2).raffle.number);
        pick.onchange=()=>{for(const row of active)row.input.value=String(row.raffle.number)===pick.value?'2':'1';refresh();};
      }
    }
    const offerHint = catalog.pricing==='winter26three' && result.count%3===2 ? ' · Add one more ticket for $1' : '';
    $('allocation').textContent=result.count+' selected · Total '+money(result.cents)+offerHint;
    $('entry-submit').disabled=busy;
    for(const option of $('bonus-basket').options){if(option.value)option.disabled=!catalog.raffles.some(r=>r.number===Number(option.value)&&open(r));}
    for(const {item,input} of checks){
      input.disabled=!open(item);
      if(input.disabled) input.checked=false;
    }
    const available=checks.filter(c=>!c.input.disabled).length;
    const count=selectedLetters().length;
    $('free-all').disabled=!available;
    $('free-all').checked=available>0&&count===available;
    $('free-all').indeterminate=count>0&&count<available;




  }
  function makeRows(){for(const raffle of freeEntry ? [] : catalog.raffles.filter(open)){const element=document.createElement('div');element.className='raffle-choice';const label=document.createElement('label');label.htmlFor='quantity-'+raffle.number;label.textContent='#'+raffle.number+' · '+raffle.title;const detail=document.createElement('small');detail.textContent=money(raffle.cents)+' per ticket';label.append(detail);const input=document.createElement('input');Object.assign(input,{id:label.htmlFor,type:'number',min:'0',max:'100',step:'1',value:'0'});input.setAttribute('aria-label','Tickets for raffle '+raffle.number+': '+raffle.title);input.inputMode='numeric';input.addEventListener('input',refresh);element.append(label,input);$('raffle-choices').append(element);rows.push({raffle,input,element,detail});if(!open(raffle)){input.disabled=true;element.classList.add('closed');detail.textContent='Entries closed';}}
    selectOptions($('bonus-basket'),catalog.raffles.filter(open).map(r=>({value:r.number,label:'#'+r.number+' · '+r.title})),'Choose a basket');
    for(const item of catalog.freeDrawings.filter(open)){
      const label=document.createElement('label'),input=document.createElement('input');
      label.className='check';input.type='checkbox';input.value=item.letter;
      label.append(input,document.createTextNode(item.letter+' · '+item.title));
      $('free-letter').append(label);checks.push({item,input});
    }
    if (freeEntry) {
      const requested = freeChoice.toUpperCase();
      const drawing = catalog.freeDrawings.find(item => item.letter === requested);
      for(const {input,item} of checks) input.checked=requested==='ALL'||requested===item.letter;

      if (drawing && !open(drawing)) {
        $('entry-message').textContent = 'That drawing has closed. You can choose an open drawing above.';
      }
    }
  }
  function showReceipt(data){finished=true;$('shared-entry-form').hidden=true;$('entry-receipt').hidden=false;$('receipt-heading').textContent=data.reference;$('receipt-copy').textContent=data.totalCents?'Your choices are saved. Complete one payment below; paid tickets and bonus entries remain pending until verified.':'Your free entries are saved. No payment is needed.';$('receipt-payment').hidden=!data.totalCents;$('receipt-total').textContent=money(data.totalCents);$('payment-note').value=data.paymentNote;$('receipt-free').textContent=data.freeLetter?'Free drawings entered: '+data.freeLetter+'. One entry per staff member per drawing. Existing entries stay valid.':'';$('receipt-bonus').textContent=data.bonusCount?data.bonusCount+' bonus entr'+(data.bonusCount===1?'y':'ies')+' for basket #'+data.bonusBasket+', pending payment verification.':'';$('receipt-advance').textContent=data.advanceEntry?data.advanceEntry.label+' · 1 entry ($1), pending payment verification.':'';$('entry-receipt').focus();$('entry-receipt').scrollIntoView({block:'start'});}
  $('shared-entry-form').addEventListener('submit',async event=>{
    event.preventDefault();if(busy||!catalog)return;refresh();if(!$('shared-entry-form').reportValidity())return;
    try{
      const t=totals(),yes=$('free-opt-in').value==='yes',details={name:$('entry-name').value.trim(),email:$('entry-email').value.trim(),phone:$('entry-phone').value.trim(),items:selection(),expectedCents:t.cents,bonusBasket:t.bonus?Number($('bonus-basket').value):null,staff:yes&&$('staff-confirmation').checked,paymentMethod:t.count?$('payment-method').value:'free',advanceCategory:t.advance?$('advance-category').value:null,website:$('entry-website').value};
      if(!details.email&&!details.phone)throw Error('Please enter an email or phone number.');if(!t.count&&!yes)throw Error('Choose raffle tickets or select Yes for a free drawing.');
      const letters=yes?selectedLetters():[null];
      if(yes&&!letters.length) throw Error('Please choose an open free drawing.');
      busy=true;
      $('entry-submit').disabled=true;
      $('shared-entry-form').inert=true;
      const saved=[];
      let receipt;
      try {
        // The service accepts one drawing per request. Submit paid items only once, last.
        for(const [i,freeLetter] of letters.entries()){
          const last=i===letters.length-1;
          const request=last?{...details,freeLetter}:{...details,freeLetter,items:[],expectedCents:0,bonusBasket:null,advanceCategory:null,paymentMethod:'free'};
          const key=JSON.stringify(request);
          if(!attempt) attempt=new Map();
          if(!attempt.has(key)) attempt.set(key,{id:crypto.randomUUID()});
          const step=attempt.get(key);
          $('entry-message').textContent='Saving choices '+(i+1)+' of '+letters.length+'…';
          if(!step.data){
            const response=await fetch(API+'/api/entries',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...request,requestId:step.id})});
            const data=await response.json();
            if(!response.ok) throw Error(data.error||'Please retry before paying.');
            if(freeLetter && data.freeLetter!==freeLetter) throw Error('Could not confirm drawing '+freeLetter+'. Please retry before paying.');
            step.data=data;
          }
          receipt=step.data;
          if(freeLetter) saved.push(freeLetter);
        }
      } catch(error) {
        throw Error((saved.length?'Saved '+saved.join(', ')+'. ':'')+'Unable to confirm '+(letters[saved.length]?'drawing '+letters[saved.length]:'your order')+'. '+error.message);
      } finally { $('shared-entry-form').inert=false; }
      showReceipt({...receipt,freeLetter:saved.join(', ')});

    }catch(error){$('entry-message').textContent=error.message||'Could not save your choices. Please retry before paying.';}finally{busy=false;if(!finished)refresh();}
  });
  $('copy-payment-note').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('payment-note').value);$('copy-status').textContent='Payment note copied.';}catch{$('payment-note').focus();$('payment-note').select();$('copy-status').textContent='Select and copy the payment note above.';}});
  ['free-opt-in','free-letter','bonus-basket','advance-opt-in','advance-category'].forEach(id=>$(id).addEventListener('change',refresh));
  (async () => {
    try {
      const response = await fetch(API + '/api/entry-options', { cache: 'no-store' });
      if (!response.ok) throw Error();
      catalog = await response.json();
      if(!['holiday26','winter26three'].includes(catalog.pricing))throw Error();
      if(!freeEntry && catalog.pricing==='winter26three')$('entry-intro').textContent='$2 each · 3 for $5. Mix and match across open paid raffles. Previously purchased tickets still count.';
      makeRows();

      const linkedNumber = linkOptions.get('raffle');
      const linkedRaffle = rows.find(({ raffle }) => String(raffle.number) === linkedNumber && open(raffle));
      if (linkedRaffle) {
        linkedRaffle.input.value = '1';
        $('raffle-choices').prepend(linkedRaffle.element);
      } else if (linkedNumber && !freeEntry) {
        $('entry-message').textContent = 'That raffle is unavailable. Choose from the open raffles above.';
      }

      $('entry-loading').hidden = true;
      $('shared-entry-form').hidden = false;
      refresh();
      setInterval(refresh, 15000);
    } catch {
      $('entry-loading').textContent = 'Current entry options could not load. Please refresh, or see Lindsey or Pricilla at the 100 or 200 Unit office.';
    }
  })();
})();
