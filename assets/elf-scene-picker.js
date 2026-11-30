(() => {
  const builder = document.getElementById('build-your-own');
  if (!builder) return;

  const saleStarts = Date.parse('2026-11-30T00:00:00-06:00');
  const saleEnds = Date.parse('2026-12-01T00:00:00-06:00');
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
      'Build Your Own Elf Scene Kit - Cyber Monday request',
      `Bundle quantity 1. ${bundleSize} distinct scenes for $${price} total before fulfillment and applicable tax.`,
      ...selected.map((scene, index) => `${index + 1}. ${scene.title}`),
      'Cyber Monday requests close November 30, 2026 at 11:59 pm Central.',
      'Liberty pickup by arrangement. Local delivery $10 or shipping $10.',
      'Please confirm stock, included pieces, timing, and full total before payment.'
    ].join('\n');
    const url = new URL(orderForm);
    url.searchParams.set('q5_radio3', 'Individual craft or custom gift');
    url.searchParams.set('q6_number4', '1');
    url.searchParams.set('q8_textarea6', notes);
    requestLink.href = url.toString();
    requestLink.removeAttribute('tabindex');
  }

  function updatePromotion() {
    const now = Date.now();
    saleIsActive = now >= saleStarts && now < saleEnds;
    document.querySelectorAll('[data-cyber-active]').forEach(element => {
      element.hidden = !saleIsActive;
    });
    document.querySelectorAll('[data-cyber-fallback]').forEach(element => {
      element.hidden = saleIsActive;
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
