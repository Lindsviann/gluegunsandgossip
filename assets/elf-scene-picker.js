(() => {
  const builder = document.getElementById('build-your-own');
  if (!builder) return;

  const employeeOffer = new URLSearchParams(window.location.search).get('offer') === 'tsr';
  const saleStarts = Date.parse('2026-11-30T00:00:00-06:00');
  const saleEnds = Date.parse(employeeOffer ? '2026-12-07T00:00:00-06:00' : '2026-12-01T00:00:00-06:00');
  const deluxeSaleEnds = Date.parse('2026-12-06T00:00:00-06:00');
  const offerName = employeeOffer ? 'TSR employee offer' : 'Cyber Monday';
  const offerDeadline = employeeOffer ? 'December 6, 2026 at 11:59 pm Central' : 'November 30, 2026 at 11:59 pm Central';
  const deluxeOfferName = 'Holiday Deluxe offer for everyone';
  const deluxeDeadline = 'December 5, 2026 at 11:59 pm Central';
  const orderForm = 'https://form.jotform.com/263188443651058';
  const summary = document.getElementById('scene-selection-summary');
  const status = document.getElementById('scene-selection-status');
  const selectedList = document.getElementById('selected-scene-names');
  const selectedDetails = document.getElementById('scene-selected-details');
  const requestLink = document.getElementById('scene-kit-request');
  const bundleOptions = Array.from(document.querySelectorAll('[name="scene-bundle-size"]'));
  const selectedScenes = new Set();
  const scenes = [];
  let saleIsActive = false;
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

  if (employeeOffer) {
    document.querySelector('.scene-deal-banner strong').textContent = 'Deluxe Elf Kit $36 for everyone · through Saturday, December 5';
    builder.querySelector('.scene-deal-copy').textContent = 'TSR employee offer · Pick 3 scenes for $12 or 5 scenes for $20.';
    document.getElementById('scene-offer-instructions').textContent = `Choose your kit size, then add your favorite scenes below. TSR employee requests close ${offerDeadline}. Need a larger kit? Ask for a quote in your order Notes.`;
    document.querySelector('.scene-bundle-options legend').textContent = 'Choose your TSR employee scene kit';
  }

  document.querySelectorAll('.photo-card').forEach(card => {
    const title = card.querySelector('h3').textContent.trim();
    const copy = card.querySelector('.photo-copy');
    if (card.id === 'scene-elf-grabber') {
      const note = document.createElement('p');
      note.className = 'scene-picker-note';
      note.textContent = 'Assembled grabber available separately for $10.';
      copy.append(note);
      return;
    }

    const label = document.createElement('label');
    label.className = 'scene-select';
    label.hidden = true;
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.name = 'cyber-scene';
    input.value = card.id;
    input.setAttribute('aria-label', `Choose ${title}`);
    const labelText = document.createElement('span');
    labelText.textContent = 'Add to my scene kit';
    label.append(input, labelText);
    copy.append(label);
    scenes.push({ id: card.id, title, input, label });

    input.addEventListener('change', () => {
      if (input.checked) selectedScenes.add(card.id);
      else selectedScenes.delete(card.id);
      updateSelection();
    });
  });

  function updateSelection() {
    const bundleSize = Number(bundleOptions.find(option => option.checked).value);
    const count = selectedScenes.size;
    const selected = scenes.filter(scene => selectedScenes.has(scene.id));
    const remaining = bundleSize - count;
    const exactCount = remaining === 0;
    const price = bundleSize === 3 ? 12 : 20;

    scenes.forEach(scene => {
      scene.input.checked = selectedScenes.has(scene.id);
      scene.input.disabled = !saleIsActive || (count >= bundleSize && !scene.input.checked);
    });

    if (remaining < 0) status.textContent = `${count} selected. Remove ${-remaining} to request ${bundleSize} scenes.`;
    else if (exactCount) status.textContent = `${count} of ${bundleSize} selected. Your scene kit is ready to request.`;
    else status.textContent = `${count} of ${bundleSize} selected. Choose ${remaining} more.`;

    selectedList.replaceChildren();
    selected.forEach(scene => {
      const item = document.createElement('li');
      item.textContent = scene.title;
      selectedList.append(item);
    });
    selectedDetails.hidden = count === 0;
    document.getElementById('scene-clear').disabled = count === 0;

    requestLink.setAttribute('aria-disabled', String(!saleIsActive || !exactCount));
    requestLink.textContent = exactCount ? `Request ${bundleSize} scenes · $${price}` : 'Choose your scenes first';
    requestLink.removeAttribute('href');
    requestLink.setAttribute('tabindex', '-1');
    if (!saleIsActive || !exactCount) return;

    const notes = [
      `Build Your Own Elf Scene Kit - ${offerName} request`,
      `Bundle quantity 1. ${bundleSize} distinct scenes for $${price} total before fulfillment and applicable tax.`,
      ...selected.map((scene, index) => `${index + 1}. ${scene.title}`),
      `${offerName} requests close ${offerDeadline}.`,
      'Liberty pickup by arrangement. Local delivery $10 or shipping $10.',
      'Please confirm employee eligibility when applicable, stock, included pieces, timing, and full total before payment.'
    ].join('\n');
    const url = new URL(orderForm);
    url.searchParams.set('q5_radio3', 'Individual craft or custom gift');
    url.searchParams.set('q6_number4', '1');
    url.searchParams.set('q8_textarea6', notes);
    requestLink.href = url.toString().replace(/\+/g, '%20');
    requestLink.removeAttribute('tabindex');
  }

  function updatePromotion() {
    const now = Date.now();
    saleIsActive = now >= saleStarts && now < saleEnds;
    deluxeSaleIsActive = now >= saleStarts && now < deluxeSaleEnds;
    document.querySelectorAll('[data-deluxe-active]').forEach(element => {
      element.hidden = !deluxeSaleIsActive;
    });
    document.querySelectorAll('[data-cyber-active]').forEach(element => {
      element.hidden = !saleIsActive;
    });
    document.querySelectorAll('[data-cyber-fallback]').forEach(element => {
      element.hidden = saleIsActive;
    });
    document.querySelectorAll('[data-tsr-active]').forEach(element => {
      element.hidden = !employeeOffer || !saleIsActive;
    });
    deluxePrices.forEach(price => { price.element.textContent = deluxeSaleIsActive ? '$36' : price.regularText; });
    document.querySelectorAll('[data-deluxe-payment]').forEach(link => {
      const url = new URL(link.dataset.paymentBase);
      if (deluxeSaleIsActive) url.searchParams.set('prefilled_promo_code', 'ELF36');
      link.href = url.toString();
    });
    document.querySelectorAll('[data-deluxe-total]').forEach(total => {
      const fee = Number(total.dataset.deluxeTotal);
      total.textContent = '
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
      const notes = [
        originalNotes,
        `12-Day Deluxe Elf Adventures & Accessories - ${deluxeOfferName} request`,
        `Bundle quantity 1. ${discount} before fulfillment and applicable tax.`,
        `${deluxeOfferName} requests close ${deluxeDeadline}.`,
        'Local delivery $10 or shipping $10.',
        'Please confirm employee eligibility when applicable, stock, timing, and full total before payment.'
      ].filter(Boolean).join('\n');
      url.searchParams.set('q6_number4', '1');
      url.searchParams.set('q8_textarea6', notes);
      request.link.href = url.toString().replace(/\+/g, '%20');
      request.link.textContent = request.text.replace('$45', '$36');
    });
    summary.hidden = !saleIsActive;
    scenes.forEach(scene => { scene.label.hidden = !saleIsActive; });
    updateSelection();
  }

  bundleOptions.forEach(option => option.addEventListener('change', updateSelection));
  document.getElementById('scene-clear').addEventListener('click', () => {
    selectedScenes.clear();
    updateSelection();
  });
  requestLink.addEventListener('click', event => {
    updatePromotion();
    if (requestLink.getAttribute('aria-disabled') === 'true') event.preventDefault();
  });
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

  updatePromotion();
  window.setInterval(updatePromotion, 30000);
})();
 + ((deluxeSaleIsActive ? 36 : 45) + fee);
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
      const notes = [
        originalNotes,
        `12-Day Deluxe Elf Adventures & Accessories - ${deluxeOfferName} request`,
        `Bundle quantity 1. ${discount} before fulfillment and applicable tax.`,
        `${deluxeOfferName} requests close ${deluxeDeadline}.`,
        'Local delivery $10 or shipping $10.',
        'Please confirm employee eligibility when applicable, stock, timing, and full total before payment.'
      ].filter(Boolean).join('\n');
      url.searchParams.set('q6_number4', '1');
      url.searchParams.set('q8_textarea6', notes);
      request.link.href = url.toString().replace(/\+/g, '%20');
      request.link.textContent = request.text.replace('$45', '$36');
    });
    summary.hidden = !saleIsActive;
    scenes.forEach(scene => { scene.label.hidden = !saleIsActive; });
    updateSelection();
  }

  bundleOptions.forEach(option => option.addEventListener('change', updateSelection));
  document.getElementById('scene-clear').addEventListener('click', () => {
    selectedScenes.clear();
    updateSelection();
  });
  requestLink.addEventListener('click', event => {
    updatePromotion();
    if (requestLink.getAttribute('aria-disabled') === 'true') event.preventDefault();
  });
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

  updatePromotion();
  window.setInterval(updatePromotion, 30000);
})();
