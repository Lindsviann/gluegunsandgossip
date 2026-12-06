(() => {
  'use strict';
  const API='https://tsr-live-auctions.lindsviann.chatgpt.site';
  const $=id=>document.getElementById(id),money=cents=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(cents/100);
  let catalog,attempt=null,busy=false,finished=false,rows=[];
  const open=item=>item.open && (!item.closeAt||Date.now()<Date.parse(item.closeAt));
  const promotion=()=>catalog?.promotion && Date.now()>=Date.parse(catalog.promotion.startsAt)&&Date.now()<Date.parse(catalog.promotion.endsAt)?catalog.promotion:null;
  function selectOptions(select,items,label){const selected=select.value;select.replaceChildren(new Option(label,''));for(const item of items)select.add(new Option(item.label,String(item.value)));select.value=selected;}
  function selection(){return rows.filter(({raffle,input})=>open(raffle)&&Number(input.value)>0).map(({raffle,input})=>({number:raffle.number,quantity:Number(input.value)}));}
  function totals(){let pairs=0,cents=0,count=0;for(const item of selection()){const r=catalog.raffles.find(r=>r.number===item.number);if(!Number.isSafeInteger(item.quantity)||item.quantity<1||item.quantity>100)throw Error('Use whole ticket quantities from 0 to 100.');count+=item.quantity;if(r.cents===300)pairs+=item.quantity;else cents+=r.cents*item.quantity;}return {cents:cents+Math.floor(pairs/2)*500+(pairs%2)*300,count,bonus:promotion()?count*promotion().bonusPerPaidTicket:0};}
  function refresh(){
    if(!catalog||finished)return;
    let result;try{result=totals();}catch(error){$('entry-message').textContent=error.message;$('entry-submit').disabled=true;return;}
    let expired=false;for(const row of rows){if(!open(row.raffle)&&!row.input.disabled){expired ||= Number(row.input.value)>0;row.input.value='0';row.input.disabled=true;row.element.classList.add('closed');row.detail.textContent='Entries closed';}}
    if(expired){$('entry-message').textContent='A drawing has closed. Its tickets were removed; please review your choices.';result=totals();}
    $('entry-total').textContent=money(result.cents);$('ticket-summary').textContent=result.count+' paid ticket'+(result.count===1?'':'s')+' · $3 tickets mix and match at 2 for $5.';
    const bonusVisible=Boolean(promotion()&&result.count);$('promotion-section').hidden=!bonusVisible;$('bonus-basket').required=bonusVisible;
    if(!bonusVisible)$('bonus-basket').value='';
    else{const p=promotion(),end=new Date(p.endsAt);end.setMinutes(end.getMinutes()-1);$('promotion-copy').textContent='One free bonus entry per paid ticket. Ends '+new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}).format(end)+' Central. Bonus entries are confirmed after payment.';$('bonus-summary').textContent=result.bonus+' bonus entr'+(result.bonus===1?'y':'ies')+' in the basket you choose.';}
    const yes=$('free-opt-in').value==='yes';$('free-choice-fields').hidden=!yes;$('free-letter').required=yes;$('staff-confirmation').required=yes;
    $('payment-choice-fields').hidden=!result.count;$('entry-submit').textContent=result.count?'Save choices & continue to payment':'Save my free drawing entry';$('verification-note').hidden=!result.count;
    $('entry-submit').disabled=busy;
    for(const option of $('bonus-basket').options){if(option.value)option.disabled=!catalog.raffles.some(r=>r.number===Number(option.value)&&open(r));}
    for(const option of $('free-letter').options){if(option.value)option.disabled=!catalog.freeDrawings.some(r=>r.letter===option.value&&open(r));}
  }
  function makeRows(){for(const raffle of catalog.raffles){const element=document.createElement('div');element.className='raffle-choice';const label=document.createElement('label');label.htmlFor='quantity-'+raffle.number;label.textContent='#'+raffle.number+' · '+raffle.title;const detail=document.createElement('small');detail.textContent=raffle.cents===300?'$3 each · any two $3 tickets for $5':money(raffle.cents)+' per ticket';label.append(detail);const input=document.createElement('input');Object.assign(input,{id:label.htmlFor,type:'number',min:'0',max:'100',step:'1',value:'0'});input.setAttribute('aria-label','Tickets for raffle '+raffle.number+': '+raffle.title);input.inputMode='numeric';input.addEventListener('input',refresh);element.append(label,input);$('raffle-choices').append(element);rows.push({raffle,input,element,detail});if(!open(raffle)){input.disabled=true;element.classList.add('closed');detail.textContent='Entries closed';}}
    selectOptions($('bonus-basket'),catalog.raffles.filter(open).map(r=>({value:r.number,label:'#'+r.number+' · '+r.title})),'Choose a basket');selectOptions($('free-letter'),catalog.freeDrawings.filter(open).map(f=>({value:f.letter,label:f.letter+' · '+f.title})),'Choose A, B…');
  }
  function showReceipt(data){finished=true;$('shared-entry-form').hidden=true;$('entry-receipt').hidden=false;$('receipt-heading').textContent=data.reference;$('receipt-copy').textContent=data.totalCents?'Your choices are saved. Complete one payment below; paid tickets and bonus entries remain pending until verified.':'Your free drawing entry is recorded. No payment is needed.';$('receipt-payment').hidden=!data.totalCents;$('receipt-total').textContent=money(data.totalCents);$('payment-note').value=data.paymentNote;$('receipt-free').textContent=data.freeLetter?'Free drawing '+data.freeLetter+': your entry is recorded. One entry per staff member per drawing; existing entries stay valid.':'';$('receipt-bonus').textContent=data.bonusCount?data.bonusCount+' bonus entr'+(data.bonusCount===1?'y':'ies')+' for basket #'+data.bonusBasket+', pending payment verification.':'';$('entry-receipt').focus();$('entry-receipt').scrollIntoView({block:'start'});}
  $('shared-entry-form').addEventListener('submit',async event=>{
    event.preventDefault();if(busy||!catalog)return;refresh();if(!$('shared-entry-form').reportValidity())return;
    try{
      const t=totals(),yes=$('free-opt-in').value==='yes',details={name:$('entry-name').value.trim(),email:$('entry-email').value.trim(),phone:$('entry-phone').value.trim(),items:selection(),bonusBasket:t.bonus?Number($('bonus-basket').value):null,freeLetter:yes?$('free-letter').value:null,staff:yes&&$('staff-confirmation').checked,paymentMethod:t.count?$('payment-method').value:'free',website:$('entry-website').value};
      if(!details.email&&!details.phone)throw Error('Please enter an email or phone number.');if(!t.count&&!details.freeLetter)throw Error('Choose raffle tickets or select Yes for a free drawing.');
      const signature=JSON.stringify(details);if(!attempt||attempt.signature!==signature)attempt={signature,id:crypto.randomUUID()};busy=true;$('entry-submit').disabled=true;$('entry-message').textContent='Saving your choices…';
      const response=await fetch(API+'/api/entries',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...details,requestId:attempt.id})});const data=await response.json();if(!response.ok)throw Error(data.error||'Your entries could not be confirmed. Retry before paying.');showReceipt(data);
    }catch(error){$('entry-message').textContent=error.message||'Could not save your choices. Please retry before paying.';}finally{busy=false;if(!finished)refresh();}
  });
  $('copy-payment-note').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('payment-note').value);$('copy-status').textContent='Payment note copied.';}catch{$('payment-note').focus();$('payment-note').select();$('copy-status').textContent='Select and copy the payment note above.';}});
  ['free-opt-in','free-letter','bonus-basket'].forEach(id=>$(id).addEventListener('change',refresh));
  (async()=>{try{const response=await fetch(API+'/api/entry-options',{cache:'no-store'});if(!response.ok)throw Error();catalog=await response.json();makeRows();$('entry-loading').hidden=true;$('shared-entry-form').hidden=false;refresh();setInterval(refresh,15000);}catch{$('entry-loading').textContent='Current entry options could not load. Please refresh, or see Lindsey or Pricilla at the 100 or 200 Unit office.';}})();
})();
