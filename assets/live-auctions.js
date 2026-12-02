(() => {
  'use strict';
  const endpoint='https://tsr-live-auctions.lindsviann.chatgpt.site/api/auctions';
  const panels=Array.from(document.querySelectorAll('[data-auction-id]'));
  const money=cents=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(cents/100);
  let busy=false;
  async function refresh(){
    if(busy||document.hidden)return;busy=true;
    try{
      const response=await fetch(endpoint,{cache:'no-store',signal:AbortSignal.timeout(10000)});
      if(!response.ok)throw new Error('Live bids unavailable');
      const data=await response.json();
      if(!Array.isArray(data.auctions)||!Number.isFinite(Date.parse(data.checkedAt)))throw new Error('Invalid bid update');
      const checked=new Intl.DateTimeFormat('en-US',{hour:'numeric',minute:'2-digit',second:'2-digit',timeZone:'America/Chicago'}).format(new Date(data.checkedAt));
      for(const panel of panels){
        const state=data.auctions.find(item=>item.id===panel.dataset.auctionId);
        if(!state||typeof state.closed!=='boolean'||!(state.highestBid===null||Number.isSafeInteger(state.highestBid))||!(state.nextMinimumBid===null||Number.isSafeInteger(state.nextMinimumBid)))throw new Error('Missing bid update');
        panel.removeAttribute('data-error');
        panel.querySelector('[data-highest]').textContent=state.highestBid===null?'No bids yet':money(state.highestBid);
        panel.querySelector('[data-next]').textContent=state.closed?'Closed':money(state.nextMinimumBid);
        panel.querySelector('[data-bid-status]').textContent=state.closed?'Bidding closed. The Who Crew will confirm the winner.':`Checked ${checked} Central · Updates every 5 seconds.`;
        const card=panel.closest('article');
        const link=card.querySelector('.timed-entry');
        const tag=card.querySelector('.tag');
        if(link)link.hidden=state.closed;
        if(tag)tag.textContent=state.closed?'Silent auction · Bidding closed':'Silent auction · Bidding open';
      }
    }catch{
      for(const panel of panels){panel.setAttribute('data-error','');panel.querySelector('[data-highest]').textContent='Unavailable';panel.querySelector('[data-next]').textContent='Check live bidding';panel.querySelector('[data-bid-status]').textContent='Could not refresh. Tap the bidding button for the latest amounts.';}
    }finally{busy=false;}
  }
  refresh();setInterval(refresh,5000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
})();
