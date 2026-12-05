(() => {
  const builder = document.getElementById('build-your-own');
  if (!builder) return;

  // A single-scene price must be supplied by the maker; never infer it from bundles.
  const singleScenePrice = 6;
  const threeScenePrice = 15;
  const orderForm = 'https://form.jotform.com/263188443651058';
  const saleStarts = Date.parse('2026-11-30T00:00:00-06:00');
  const deluxeSaleEnds = Date.parse('2026-12-06T00:00:00-06:00');
  const deluxeOfferName = 'Holiday Deluxe offer for everyone';
  const deluxeDeadline = 'December 5, 2026 at 11:59 pm Central';
  const summary = document.getElementById('scene-selection-summary');
  const status = document.getElementById('scene-selection-status');
  const selectedList = document.getElementById('selected-scene-names');
  const selectedDetails = document.getElementById('scene-selected-details');
  const requestLink = document.getElementById('scene-kit-request');
  const bundleOptions = Array.from(document.querySelectorAll('[name="scene-bundle-size"]'));
  const selectedScenes = new Set();
  const scenes = Array.from(document.querySelectorAll('.photo-card')).map(card => ({
    id: card.id,
    title: card.querySelector('h3').textContent.trim(),
    description: card.querySelector('.photo-copy > p').textContent.trim(),
    input: card.querySelector('[name="elf-scene"]'),
    label: card.querySelector('.scene-select'),
    orderLink: card.querySelector('.scene-individual-order')
  }));
  let deluxeSaleIsActive = false;

  const deluxeRequests = Array.from(document.querySelectorAll(`a[href^="${orderForm}"]`))
    .filter(link => new URL(link.href).searchParams.get('q5_radio3')?.startsWith('12-Day Deluxe'))
    .map(link => ({ link, href: link.getAttribute('href'), text: link.textContent }));
  const deluxePrices = Array.from(document.querySelectorAll('[data-deluxe-price], #deluxe-elf-kit .offer-price'))
    .map(element => ({ element, regularText: element.textContent }));
  const deluxeOfferLabel = document.querySelector('[data-deluxe-offer-label]');
  const regularOfferLabel = deluxeOfferLabel.textContent;
  const deluxeOfferDeadline = document.querySelector('[data-deluxe-offer-deadline]');
  const regularOfferDeadline = deluxeOfferDeadline.textContent;

  function orderUrl(selected, mode) {
    const individual = mode === 'individual';
    const price = individual ? (singleScenePrice === null ? null : selected.length * singleScenePrice) : threeScenePrice;
    const notes = [
      individual ? 'Individual Elf Scene order request' : `Build Your Own Elf Scene Bundle - pick ${mode}`,
      `Order quantity 1. ${selected.length} distinct scene${selected.length === 1 ? '' : 's'}.`,
      price === null ? 'Please quote individual scene prices and the full total before payment.' : `Scene subtotal $${price} before fulfillment and applicable tax.`,
      ...selected.map((scene, index) => `${index + 1}. ${scene.title}${selected.length <= 5 ? ` — ${scene.description}` : ''}`),
      'Elf doll and household staging items are not included.',
      'Liberty pickup by arrangement. Special elf delivery or public meet-up $5 per order; standard local delivery $10 or shipping $10. Add your requested date and delivery or public meet-up preference in Notes. Lindsey confirms availability, time, and location before payment.',
      'Please confirm stock, included pieces, timing, and full total before payment.'
    ].join('\n');
    const url = new URL(orderForm);
    url.searchParams.set('q5_radio3', 'Individual craft or custom gift');
    url.searchParams.set('q6_number4', '1');
    url.searchParams.set('q8_textarea6', notes);
    return url.toString().replace(/\+/g, '%20');
  }

  function updateSelection() {
    const mode = bundleOptions.find(option => option.checked).value;
    const individual = mode === 'individual';
    const bundleSize = individual ? null : Number(mode);
    const count = selectedScenes.size;
    const selected = scenes.filter(scene => selectedScenes.has(scene.id));
    const ready = individual ? count > 0 : count === bundleSize;
    const price = individual ? (singleScenePrice === null ? null : count * singleScenePrice) : threeScenePrice;

    scenes.forEach(scene => {
      scene.input.checked = selectedScenes.has(scene.id);
      scene.input.disabled = !individual && count >= bundleSize && !scene.input.checked;
      scene.label.querySelector('span').textContent = scene.input.checked ? 'Added to my order' : 'Add to my order';
    });
    if (individual) {
      status.textContent = count === 0 ? 'Choose at least 1 scene.' : `${count} scene${count === 1 ? '' : 's'} selected${price === null ? ' · price confirmed before payment.' : ` · $${price} before fulfillment and tax.`}`;
    } else if (count > bundleSize) {
      status.textContent = `${count} selected. Remove ${count - bundleSize} to request the ${bundleSize}-scene bundle.`;
    } else if (ready) {
      status.textContent = `${count} of ${bundleSize} selected · $${price} before fulfillment and tax.`;
    } else {
      status.textContent = `${count} of ${bundleSize} selected. Choose ${bundleSize - count} more.`;
    }

    selectedList.replaceChildren();
    selected.forEach(scene => {
      const item = document.createElement('li');
      item.textContent = scene.title;
      selectedList.append(item);
    });
    selectedDetails.hidden = count === 0;
    document.getElementById('scene-clear').disabled = count === 0;
    document.getElementById('scene-select-all').hidden = !individual;
    requestLink.setAttribute('aria-disabled', String(!ready));
    requestLink.textContent = !ready ? 'Choose your scenes first' : `Request ${count} scene${count === 1 ? '' : 's'}${price === null ? '' : ` · $${price}`}`;
    requestLink.removeAttribute('href');
    requestLink.setAttribute('tabindex', '-1');
    if (ready) {
      requestLink.href = orderUrl(selected, mode);
      requestLink.removeAttribute('tabindex');
    }
  }

  scenes.forEach(scene => {
    scene.label.hidden = false;
    scene.orderLink.href = orderUrl([scene], 'individual');
    if (singleScenePrice !== null) scene.orderLink.textContent = `Order this scene · $${singleScenePrice}`;
    scene.input.addEventListener('change', () => {
      if (scene.input.checked) selectedScenes.add(scene.id);
      else selectedScenes.delete(scene.id);
      updateSelection();
    });
  });
  if (singleScenePrice !== null) {
    document.getElementById('individual-scene-pricing').textContent = `Individual scenes $${singleScenePrice} each. Pick 3 different scenes for ${threeScenePrice}. Prices are before fulfillment and applicable tax.`;
    bundleOptions.find(option => option.value === 'individual').parentElement.lastChild.textContent = `Individual scenes · $${singleScenePrice} each`;
  }
  summary.hidden = false;
  bundleOptions.forEach(option => option.addEventListener('change', updateSelection));
  document.getElementById('scene-clear').addEventListener('click', () => {
    selectedScenes.clear();
    updateSelection();
  });
  document.getElementById('scene-select-all').addEventListener('click', () => {
    if (!bundleOptions.find(option => option.value === 'individual').checked) return;
    scenes.forEach(scene => selectedScenes.add(scene.id));
    updateSelection();
  });
  requestLink.addEventListener('click', event => {
    updateSelection();
    if (requestLink.getAttribute('aria-disabled') === 'true') event.preventDefault();
  });

  // Only the Deluxe promotion expires; individual scenes and custom bundles stay open.
  function updatePromotion() {
    const now = Date.now();
    deluxeSaleIsActive = now >= saleStarts && now < deluxeSaleEnds;
    document.querySelectorAll('[data-deluxe-active]').forEach(element => { element.hidden = !deluxeSaleIsActive; });
    const bannerTitle = document.querySelector('.scene-deal-banner strong');
    if (bannerTitle) bannerTitle.textContent = 'Deluxe Elf Kit $36 for everyone · through Saturday, December 5';
    deluxePrices.forEach(price => { price.element.textContent = deluxeSaleIsActive ? '$36' : price.regularText; });
    document.querySelectorAll('[data-deluxe-payment]').forEach(link => {
      const url = new URL(link.dataset.paymentBase);
      if (deluxeSaleIsActive) url.searchParams.set('prefilled_promo_code', 'ELF36');
      link.href = url.toString();
    });
    document.querySelectorAll('[data-deluxe-total]').forEach(total => {
      const fee = Number(total.dataset.deluxeTotal);
      total.textContent = '$' + ((deluxeSaleIsActive ? 36 : 45) + fee);
    });
    const paymentOffer = document.getElementById('deluxe-payment-offer');
    if (paymentOffer) paymentOffer.textContent = deluxeSaleIsActive
      ? 'Deluxe kit: $36 for everyone through Saturday, December 5 at 11:59 p.m. Central. The ELF36 discount is applied in checkout.'
      : 'Deluxe kit: regular price $45. The $36 offer has ended.';

    document.querySelectorAll('[data-deluxe-regular]').forEach(element => { element.hidden = !deluxeSaleIsActive; });
    deluxeOfferLabel.textContent = deluxeSaleIsActive ? `${deluxeOfferName} · Save $9 on the Deluxe kit` : regularOfferLabel;
    deluxeOfferDeadline.textContent = deluxeSaleIsActive ? `Deluxe offer requests close ${deluxeDeadline}. Confirmed total includes any fulfillment charge and applicable tax.` : regularOfferDeadline;
    deluxeRequests.forEach(request => {
      request.link.setAttribute('href', request.href);
      request.link.textContent = request.text;
      if (!deluxeSaleIsActive) return;
      const url = new URL(request.href);
      const originalNotes = url.searchParams.get('q8_textarea6');
      const discount = 'Regular Deluxe price $45. Holiday Deluxe item subtotal $36 for everyone';
      const notes = [originalNotes, `12-Day Deluxe Elf Adventures & Accessories - ${deluxeOfferName} request`, `Bundle quantity 1. ${discount} before fulfillment and applicable tax.`, `${deluxeOfferName} requests close ${deluxeDeadline}.`, 'Liberty pickup by arrangement. Special elf delivery or public meet-up $5 per order; standard local delivery $10 or shipping $10. Add your requested date and delivery or public meet-up preference in Notes. Lindsey confirms availability, time, and location before payment.', 'Please confirm employee eligibility when applicable, stock, timing, and full total before payment.'].filter(Boolean).join('\n');
      url.searchParams.set('q6_number4', '1');
      url.searchParams.set('q8_textarea6', notes);
      request.link.href = url.toString().replace(/\+/g, '%20');
      request.link.textContent = request.text.replace('$45', '$36');
    });
  }
  deluxeRequests.forEach(request => request.link.addEventListener('click', event => {
    const offerWasActive = deluxeSaleIsActive;
    updatePromotion();
    if (offerWasActive && !deluxeSaleIsActive) event.preventDefault();
  }));
  const header = document.querySelector('header');
  function updateSummaryPosition() {
    summary.style.setProperty('--scene-cart-top', `${Math.ceil(header.getBoundingClientRect().height) + 12}px`);
  }
  updateSummaryPosition();
  if ('ResizeObserver' in window) new ResizeObserver(updateSummaryPosition).observe(header);
  else window.addEventListener('resize', updateSummaryPosition);
  updateSelection();
  updatePromotion();
  window.setInterval(updatePromotion, 30000);
})();
