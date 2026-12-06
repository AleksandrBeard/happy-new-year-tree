import { routeLinks, distanceKm, readLocationFromUrl, writeLocationToUrl, formatPlaceLabel } from './core.mjs?v=20261206routes1';

const $ = selector => document.querySelector(selector);
const state = { places: [], markers: new Map(), map: null, cluster: null, userMarker: null, activeId: null, selectedForestry: null, previousForestry: null, userLocation: null, toastTimer: null, helpReturnTarget: null, detailMargin: null, toolsMargin: null, typeSelector: null, fullscreenControl: null, mobileMapControls: null, demoMode: ['localhost', '127.0.0.1', '::1'].includes(location.hostname) || window.TREE_MAP_CONFIG?.demoMode === true };
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
const districtFolders = ['Бокситогорское', 'Волосовское', 'Волховское', 'Всеволожское', 'Гатчинское', 'Кингисеппское', 'Киришское', 'Кировское', 'Лодейнопольское', 'Ломоносовское', 'Лужское', 'Любанское', 'Подпорожское', 'Приозерское', 'Рощинское', 'Северо-Западное', 'Сланцевское', 'Тихвинское', 'Учебно-опытное'];
function districtFolderUrl(name) {
  const url = new URL(`/d/Wkt-8C6U_SEGHg/${encodeURIComponent(name)}`, 'https://disk.yandex.ru');
  url.searchParams.set('path', `/${name}`);
  return url.href;
}
const icon = {
  car: '<img class="route-glyph" src="assets/directions_car.svg" alt="" aria-hidden="true">',
  car2gis: '<img class="route-glyph" src="assets/directions_car.svg" alt="" aria-hidden="true">',
  yandex: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#e44332" d="M12 1.8a8.2 8.2 0 0 0-8.2 8.2c0 5.7 8.2 12.2 8.2 12.2S20.2 15.7 20.2 10A8.2 8.2 0 0 0 12 1.8Z"/><circle cx="12" cy="10" r="3.1" fill="#fff"/></svg>',
  twoGis: '<img src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAAAgVBMVEVHcEz////////////////////////////////39Nj/14z/vzj/twH/tAD/uRj/////yFv////s9vMAowAApgMZqh5mwGeGzIix3bHV7tL8/vOkxP9Kj/wBc/oNqRRCtUUAZfoAbPp1pf3N3v/M7qm254WU3UJ+1gJ31QCC1xNs0QCATcKSAAAAEnRSTlMANpjU8v+aBsj///////+b/55A9di0AAABhElEQVR4AZWTB2KDMBAERdDF1CQWooNAdPL/B+Z07kofd89Kiw3HDM6Ty8GCu88OO3Hw/CCMYosoDHzvQJ4HcfTyBVEccJPwgvjlG+LAw34f/bcJ32Gv/ltoKk1LhM0hPt1tcWSuAADfD97QBD4g/l1n6DKeyDTLi7ICqKBu2rapoQovm0ScQZKmSkqZdFD3um1brfsa3s6tMZgAIau6b89gAio/CMK7gCzE2VNCFNgqMHYNJNWgbwE9VAnWqi67VUD7AKQGlVwCKoP+3veQqRT5R+DrCgx8f5BWQBZjr/VZ634spBVQHYhx6Kl/GAV0ygqkCk8IjBrXj1DkmbSPgU6Iqmqt68q8S+0AITPQGmg1oZQVSCU0DRhP51d2WW4HxDCIxKjTuQIfGJfX/XBRWdfidPH407ys28aZ2ynaT9EiY8qTWtd13xeXHXOVXRSaHQ0pYp1fmQOorov2RzYfx8+b342yHfnZo9GbN7I26zbzw3l4TYHFusw0vITz/NX4P9H4fwD0qFKK7k25KgAAAABJRU5ErkJggg==" alt="" aria-hidden="true">',
  transit: '<img class="route-glyph" src="assets/directions_transit.svg" alt="" aria-hidden="true">',
  transit2gis: '<img class="route-glyph" src="assets/directions_transit.svg" alt="" aria-hidden="true">',
  walk: '<img class="route-glyph" src="assets/directions_walk.svg" alt="" aria-hidden="true">',
  walkYandex: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M14.836 15.133a.7.7 0 0 1 .11.217l1.4 4.734a.716.716 0 0 1-.516.889.76.76 0 0 1-.909-.447l-1.672-4.413-2.815-2.707a1.01 1.01 0 0 1-.29-.93l.6-3.292-1.352.385-1.191 2.664a.635.635 0 0 1-.82.32.593.593 0 0 1-.34-.766L8.242 8.78a.63.63 0 0 1 .308-.332l.077-.037 3.008-1.478.021-.008.015-.005a.94.94 0 0 1 .6-.089c.269.05.5.199.615.425s.154.641.154.641c.046.256.062.508.078.76q.01.168.024.337c.024.364.023.724.015 1.084-.021.718-.07 1.433-.17 2.14l-.053.418 1.833 2.407z"/></svg>',
  copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>',
  share: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.7 10.7 6.6-4.4m-6.6 7 6.6 4.1"/></svg>'
};

function placeLabel(place) { return escapeHtml(formatPlaceLabel(place)); }
function currentVisiblePlaces() { return state.places.filter(place => !state.selectedForestry || place.forestry === state.selectedForestry); }
function announce(message) {
  const toast = $('#toast'); toast.textContent = message; toast.hidden = false;
  clearTimeout(state.toastTimer); state.toastTimer = setTimeout(() => { toast.hidden = true; }, 2600);
}
function setSheet(next) {
  if (!matchMedia('(max-width: 900px)').matches) return;
  const panel = $('#panel'); panel.dataset.sheet = next;
  const expanded = next === 'expanded';
  $('#sheet-toggle').setAttribute('aria-expanded', String(expanded));
  $('#sheet-toggle').setAttribute('aria-label', expanded ? 'Свернуть список' : 'Развернуть список');
  $('#collapse-panel').classList.toggle('is-collapsed', next === 'collapsed');
  $('#collapse-panel').setAttribute('aria-label', next === 'collapsed' ? 'Развернуть список' : 'Свернуть список');
  requestAnimationFrame(() => state.map?.container.fitToViewport());
}
function fitMap(places) {
  if (!state.map || !places.length) return;
  const useMapMargin = !matchMedia('(max-width: 900px)').matches && !$('#detail').hidden;
  if (places.length === 1) { state.map.setCenter([places[0].lat, places[0].lon], 12, { duration: 250, useMapMargin }); return; }
  const lats = places.map(p => p.lat), lons = places.map(p => p.lon);
  state.map.setBounds([[Math.min(...lats), Math.min(...lons)], [Math.max(...lats), Math.max(...lons)]], { checkZoomRange: true, useMapMargin, zoomMargin: [70, 55, 90, matchMedia('(max-width: 900px)').matches ? 50 : 440], duration: 280 });
}
function defaultMapView() {
  return matchMedia('(max-width: 900px)').matches
    ? { center: [58.8, 34], zoom: 5 }
    : { center: [60.3, 35], zoom: 6 };
}
function syncOverlayMargin(key, element, enabled) {
  if (!enabled || !element || element.hidden) {
    state[key]?.remove();
    state[key] = null;
    return;
  }
  const mapRect = $('#map').getBoundingClientRect();
  const rect = element.getBoundingClientRect();
  const left = Math.max(0, rect.left - mapRect.left);
  const top = Math.max(0, rect.top - mapRect.top);
  const area = {
    left,
    top,
    width: Math.max(0, Math.min(rect.right, mapRect.right) - (mapRect.left + left)),
    height: Math.max(0, Math.min(rect.bottom, mapRect.bottom) - (mapRect.top + top))
  };
  if (!area.width || !area.height) {
    state[key]?.remove();
    state[key] = null;
    return;
  }
  if (state[key]) state[key].setArea(area);
  else state[key] = state.map.margin.addArea(area);
}
function syncMapOverlayMargins() {
  if (!state.map) return;
  const desktop = !matchMedia('(max-width: 900px)').matches;
  syncOverlayMargin('detailMargin', $('#detail'), desktop && !$('#detail').hidden);
  syncOverlayMargin('toolsMargin', $('.map-tools'), desktop);
}
function centerPlaceOnMap(place, zoom, duration) {
  syncMapOverlayMargins();
  state.map?.setCenter([place.lat, place.lon], zoom, {
    duration,
    useMapMargin: !matchMedia('(max-width: 900px)').matches
  });
}
function syncMapControls() {
  if (!state.map || !state.typeSelector || !state.fullscreenControl) return;
  const mobile = matchMedia('(max-width: 900px)').matches;
  if (state.mobileMapControls === mobile) return;
  if (mobile) {
    state.map.controls.remove(state.typeSelector);
    state.map.controls.remove(state.fullscreenControl);
  } else {
    state.map.controls.add(state.typeSelector);
    state.map.controls.add(state.fullscreenControl);
  }
  state.mobileMapControls = mobile;
}
function setUrl() {
  const url = writeLocationToUrl({ forestry: state.selectedForestry, placeId: state.activeId });
  history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
}
function renderPlaces() {
  const matches = currentVisiblePlaces();
  const panel = $('#panel');
  panel.classList.toggle('has-selection', Boolean(state.activeId));
  panel.classList.toggle('forestry-selected', Boolean(state.selectedForestry));
  $('#back-forestries').hidden = !state.selectedForestry;
  const groups = new Map();
  matches.forEach(p => groups.set(p.forestry, [...(groups.get(p.forestry) || []), p]));
  if (state.selectedForestry) {
    $('#panel-eyebrow').textContent = 'Выбранное лесничество';
    $('#panel-title').textContent = `${state.selectedForestry} лесничество`;
    $('#panel-subtitle').textContent = 'Выберите точку, чтобы посмотреть сведения и маршрут.';
    $('#result-count').textContent = matches.length;
    $('#result-count').setAttribute('aria-label', `${matches.length} участков`);
    $('#places').innerHTML = matches.length ? matches.map(place => `<div class="place-card ${state.activeId === place.id ? 'active' : ''}"><button type="button" class="place" data-id="${escapeHtml(place.id)}" aria-current="${state.activeId === place.id ? 'true' : 'false'}"><span class="place-top"><span class="place-name">${placeLabel(place)}</span><span class="place-count" aria-hidden="true">↗</span></span>${place.district ? `<span class="place-meta">${escapeHtml(place.district)}</span>` : ''}${place.nearestSettlement ? `<span class="place-settlement">Рядом: ${escapeHtml(place.nearestSettlement)}</span>` : ''}</button>${districtFolders.includes(place.forestry) ? `<a class="place-folder-link" href="${escapeHtml(districtFolderUrl(place.forestry))}" target="_blank" rel="noopener">Схемы лесничества ↗</a>` : ''}</div>`).join('') : '<div class="empty">В этом лесничестве пока нет точек.</div>';
  } else {
    const foresties = [...groups.entries()].sort(([a], [b]) => a.localeCompare(b, 'ru'));
    $('#panel-eyebrow').textContent = 'Выбор на карте'; $('#panel-title').textContent = 'Лесничества';
    $('#panel-subtitle').textContent = 'Выберите лесничество, чтобы увидеть его точки.';
    $('#result-count').textContent = foresties.length;
    $('#result-count').setAttribute('aria-label', `${foresties.length} лесничеств`);
    $('#places').innerHTML = foresties.length ? foresties.map(([forestry, places]) => `<button type="button" class="place forestry-place" data-forestry="${escapeHtml(forestry)}"><span class="place-top"><span class="place-name">${escapeHtml(forestry)} лесничество</span><span class="place-count">${places.length} ${places.length === 1 ? 'точка' : places.length < 5 ? 'точки' : 'точек'}</span></span><span class="place-meta">Показать точки на карте</span></button>`).join('') : '<div class="empty">По запросу ничего не найдено. Попробуйте другое название или координату.</div>';
  }
  $('#count-label').textContent = `${state.places.length} мест · ${new Set(state.places.map(p => p.forestry)).size} лесничеств`;
  const ids = new Set(matches.map(p => p.id));
  for (const [id, marker] of state.markers) {
    marker.options.set('visible', ids.has(id));
    marker.options.set('iconColor', id === state.activeId ? '#173b32' : '#c48646');
    marker.options.set('zIndex', id === state.activeId ? 100 : 1);
  }
  $('#places').querySelectorAll('[data-forestry]').forEach(el => el.addEventListener('click', () => selectForestry(el.dataset.forestry)));
  $('#places').querySelectorAll('[data-id]').forEach(el => el.addEventListener('click', () => selectPlace(el.dataset.id, true)));
}
function selectForestry(name) {
  state.previousForestry = state.selectedForestry; state.selectedForestry = name; state.activeId = null;
  state.detailMargin?.remove(); state.detailMargin = null;
  state.map?.setType('yandex#map');
  $('#detail').hidden = true; renderPlaces(); fitMap(state.places.filter(p => p.forestry === name)); setUrl(); setSheet('expanded');
}
function showAllForestries() {
  state.selectedForestry = null; state.activeId = null; $('#detail').hidden = true;
  state.detailMargin?.remove(); state.detailMargin = null;
  state.map?.setType('yandex#map');
  renderPlaces(); fitMap(state.places); setUrl(); setSheet('expanded');
}
function routeGrid(links) {
  const link = (href, label, symbol) => `<a class="route-icon" href="${href}" target="_blank" rel="noopener" aria-label="${label}" title="${label}">${icon[symbol]}</a>`;
  return `<nav class="route-grid" aria-label="Маршруты"><div class="route-row" role="group" aria-label="Яндекс Карты"><span class="route-provider" aria-hidden="true">${icon.yandex}</span>${link(links.yandexCar,'На машине · Яндекс Карты','car')}${link(links.yandexTransit,'Общественный транспорт · Яндекс Карты','transit')}${link(links.yandexWalk,'Пешком · Яндекс Карты','walk')}</div><div class="route-row" role="group" aria-label="2ГИС"><span class="route-provider" aria-hidden="true">${icon.twoGis}</span>${link(links.twoGisCar,'На машине · 2ГИС','car2gis')}${link(links.twoGisTransit,'Общественный транспорт · 2ГИС','transit2gis')}${link(links.twoGisWalk,'Пешком · 2ГИС','walk')}</div></nav>`;
}
function selectPlace(id, pan = false, { writeHistory = true } = {}) {
  const place = state.places.find(p => p.id === id); if (!place) return;
  if (!state.activeId) state.previousForestry = state.selectedForestry;
  if (!state.selectedForestry) state.selectedForestry = place.forestry;
  state.activeId = id;
  state.map?.setType('yandex#satellite');
  const route = routeLinks(place);
  const formattedPlace = formatPlaceLabel(place);
  const forestryLabel = `${place.forestry} лесничество`;
  const detailTitle = formattedPlace.startsWith(forestryLabel) ? formattedPlace.slice(forestryLabel.length).replace(/^\s*·\s*/, '') : formattedPlace;
  const readableDetailTitle = place.quarter || place.compartments || place.nearestSettlement
    ? detailTitle
    : 'Место заготовки ели';
  const detailNote = 'Место вырубки можно проверить в официальном хранилище схем выбранного района по ссылке ниже.';
  const schemeFolder = districtFolders.includes(place.forestry) ? `<a class="source-link detail-scheme-link" href="${escapeHtml(districtFolderUrl(place.forestry))}" target="_blank" rel="noopener">Схемы лесничества «${escapeHtml(place.forestry)}» ↗</a>` : '';
  const distance = state.userLocation ? `<p class="distance">До точки по прямой: ${distanceKm(state.userLocation, place).toFixed(1)} км</p>` : '';
  $('#detail').innerHTML = `
    <div class="detail-summary">
      <div class="eyebrow">${escapeHtml(place.forestry)} лесничество</div>
      <div class="detail-title-row"><h2>${escapeHtml(readableDetailTitle)}</h2></div>
      <div class="detail-summary-actions">
        <button type="button" class="detail-back" aria-label="Назад к списку" title="Назад к списку"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m7 7-7-7 7-7"/></svg></button>
        <button type="button" class="detail-close icon-button" aria-label="Закрыть карточку места" title="Закрыть карточку места"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
        <button type="button" class="detail-action-icon icon-button share-place" aria-label="Поделиться местом" title="Поделиться">${icon.share}</button>
        <button class="detail-help icon-button" type="button" aria-label="Справка и источники" title="Справка и источники"><span class="help-icon" aria-hidden="true">i</span><span><strong>Справка и источники</strong><small>Схемы, правила и точность координат</small></span><span aria-hidden="true">↗</span></button>
        <button type="button" class="detail-expand icon-button" aria-label="Развернуть карточку места" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>
      </div>
    </div>
    <div class="detail-body">
      ${place.nearestSettlement ? `<p class="nearest-settlement"><span>Ближайший населённый пункт по схеме:</span> <span class="settlement-name">${escapeHtml(place.nearestSettlement)}</span></p>` : ''}
      <div class="coords-row"><p class="coords">${Number(place.lat).toFixed(6)}, ${Number(place.lon).toFixed(6)}</p><button class="detail-action-icon icon-button copy-coords" type="button" aria-label="Скопировать координаты" title="Скопировать координаты">${icon.copy}</button></div>
      ${distance}${routeGrid(route)}
      <p>${escapeHtml(detailNote)}</p>
      ${schemeFolder}
      <a class="source-link" href="https://leslenobl.ru/documents/ofitsialnoe-elektronnoe-opublikovanie/poryadok-oformleniya-dogovorov-kupli-prodazhi-novogodnikh-eley-v-2026-godu/" target="_blank" rel="noopener">Официальные правила заготовки ↗</a>
    </div>`;
  $('#detail').hidden = false;
  $('#detail').classList.remove('detail-expanded');
  $('#detail .detail-back').addEventListener('click', closePlace);
  $('#detail .detail-close').addEventListener('click', closePlace);
  $('#detail .detail-expand').addEventListener('click', () => {
    const expanded = $('#detail').classList.toggle('detail-expanded');
    $('#detail .detail-expand').setAttribute('aria-expanded', String(expanded));
    $('#detail .detail-expand').setAttribute('aria-label', expanded ? 'Свернуть карточку места' : 'Развернуть карточку места');
    requestAnimationFrame(() => {
      const selected = state.places.find(item => item.id === state.activeId);
      if (selected && !matchMedia('(max-width: 900px)').matches) centerPlaceOnMap(selected, state.map?.getZoom() || 13, 180);
    });
  });
  $('#detail .detail-help').addEventListener('click', openHelp);
  $('#detail .copy-coords').addEventListener('click', async () => { try { await navigator.clipboard.writeText(`${Number(place.lat).toFixed(6)}, ${Number(place.lon).toFixed(6)}`); announce('Координаты скопированы'); } catch { announce('Копирование недоступно в этом браузере'); } });
  $('#detail .share-place').addEventListener('click', async () => {
    const url = writeLocationToUrl({ forestry: place.forestry, placeId: place.id }).href;
    const coordinates = `${Number(place.lat).toFixed(6)}, ${Number(place.lon).toFixed(6)}`;
    const shareText = [
      formatPlaceLabel(place),
      `Координаты: ${coordinates}`,
      place.nearestSettlement ? `Ближайший населённый пункт по схеме: ${place.nearestSettlement}` : null,
      districtFolders.includes(place.forestry) ? `Место вырубки и схему для района «${place.forestry}» смотрите в официальном хранилище: ${districtFolderUrl(place.forestry)}` : null
    ].filter(Boolean).join('\n');
    try {
      if (navigator.share) await navigator.share({ title: `Еловый маршрут — ${formatPlaceLabel(place)}`, text: shareText, url });
      else { await navigator.clipboard.writeText(`${shareText}\n\n${url}`); announce('Описание и ссылка скопированы'); }
    } catch (error) { if (error.name !== 'AbortError') announce('Не удалось поделиться местом'); }
  });
  if (state.map && pan) centerPlaceOnMap(place, 13, 300);
  renderPlaces(); if (writeHistory) { const url=writeLocationToUrl({ forestry:state.selectedForestry, placeId:state.activeId }); history.pushState({ forestry:place.forestry, placeId:place.id }, '', `${url.pathname}${url.search}${url.hash}`); }
}
function closePlace() {
  const closedId = state.activeId; const closedPlace = state.places.find(p => p.id === closedId);
  state.activeId = null; $('#detail').hidden = true;
  state.detailMargin?.remove(); state.detailMargin = null;
  state.map?.setType('yandex#map');
  state.selectedForestry = state.previousForestry; state.previousForestry = null;
  renderPlaces(); fitMap(state.selectedForestry ? state.places.filter(p => p.forestry === state.selectedForestry) : state.places); setUrl();
  const returnTarget = state.selectedForestry
    ? $('#places').querySelector(`[data-id="${CSS.escape(closedId)}"]`)
    : $('#places').querySelector(`[data-forestry="${CSS.escape(closedPlace?.forestry || '')}"]`);
  returnTarget?.focus();
  setSheet('expanded');
}
function restoreUrlState() {
  state.detailMargin?.remove(); state.detailMargin = null;
  const { forestry, placeId } = readLocationFromUrl();
  state.selectedForestry = state.places.some(p => p.forestry === forestry) ? forestry : null;
  renderPlaces();
  if (placeId && state.places.some(p => p.id === placeId)) selectPlace(placeId, false, { writeHistory: false });
  else {
    state.map?.setType('yandex#map');
    if (state.selectedForestry) fitMap(state.places.filter(p => p.forestry === state.selectedForestry));
  }
}
async function loadData() {
  const [placesResponse, linksResponse] = await Promise.all([fetch('data/locations.json?v=20261206note4'), fetch('data/official-links.json')]);
  if (!placesResponse.ok || !linksResponse.ok) throw new Error('Не удалось загрузить список мест. Проверьте подключение и обновите страницу.');
  state.places = await placesResponse.json(); const links = await linksResponse.json();
  $('#official-links').innerHTML = links.map(item => `<a class="official-link" href="${escapeHtml(item.url)}" target="_blank" rel="noopener">${escapeHtml(item.title)} ↗</a>`).join('');
  $('#district-folders').innerHTML = districtFolders.map(name => `<a class="source-link" href="${escapeHtml(districtFolderUrl(name))}" target="_blank" rel="noopener">${escapeHtml(name)} ↗</a>`).join('');
  renderPlaces(); restoreUrlState();
  window.addEventListener('online', () => announce('Соединение восстановлено'));
  window.addEventListener('offline', () => announce('Нет подключения к интернету. Карта может быть недоступна.'));
}
function showMapError(title, message, canRetry = false) {
  $('#map-message').hidden = true; $('#map-error').hidden = false;
  $('.map-area').classList.add('has-map-error');
  $('#panel').inert = true; $('#panel').classList.add('map-unavailable');
  $('#map-error').innerHTML = `<strong>${escapeHtml(title)}</strong><span>${escapeHtml(message)}</span>${canRetry ? '<button class="retry-button" id="retry-map" type="button">Повторить загрузку карты</button>' : ''}`;
  $('#retry-map')?.addEventListener('click', () => { $('#map-error').hidden=true; $('.map-area').classList.remove('has-map-error'); $('#map-message').hidden=false; $('#panel').inert=false; $('#panel').classList.remove('map-unavailable'); initMap(); });
}
function showDemoMapState() {
  $('.map-area').classList.add('demo-map');
  $('.map-area').classList.remove('has-map-error');
  $('#map-message').hidden = true; $('#map-error').hidden = true;
  $('#panel').inert = false; $('#panel').classList.remove('map-unavailable');
}
function initMap() {
  const key = window.TREE_MAP_CONFIG?.yandexApiKey;
  if (!key || key.includes('__YANDEX') || key.includes('YOUR_YANDEX')) {
    if (state.demoMode) showDemoMapState();
    else showMapError('Карта ждёт API-ключ', 'Добавьте ключ JavaScript API Яндекс.Карт в конфигурацию сайта. Список мест доступен без карты.');
    return;
  }
  const script = document.createElement('script'); script.src = `https://api-maps.yandex.ru/2.1/?apikey=${encodeURIComponent(key)}&lang=ru_RU`;
  const mapFailure = (title, message) => state.demoMode ? showDemoMapState() : showMapError(title, message, true);
  const regionHint = 'Если включён VPN или прокси с другим регионом, попробуйте отключить его или добавить сайт в исключения.';
  const timer = setTimeout(() => mapFailure('Карта загружается дольше обычного', `Проверьте интернет и ограничения API-ключа. ${regionHint} Список мест доступен без карты.`), 18000);
  script.onerror = () => { clearTimeout(timer); mapFailure('Не удалось загрузить карту', `Проверьте подключение, API-ключ и разрешённые для него домены. ${regionHint} Список мест остаётся доступен.`); };
  script.onload = () => window.ymaps.ready(async () => {
    clearTimeout(timer);
    try {
      $('.map-area').classList.remove('has-map-error','demo-map');
      const initialView = defaultMapView();
      state.map = new window.ymaps.Map('map', { center:initialView.center, zoom:initialView.zoom, type:'yandex#map', controls:['zoomControl'] }, { suppressMapOpenBlock:false });
      state.typeSelector = new window.ymaps.control.TypeSelector({ options:{ adjustMapMargin:true } });
      state.fullscreenControl = new window.ymaps.control.FullscreenControl({ options:{ adjustMapMargin:true } });
      state.map.controls.add(state.typeSelector);
      state.map.controls.add(state.fullscreenControl);
      state.mobileMapControls = false;
      syncMapControls();
      await loadData();
      state.cluster = new window.ymaps.Clusterer({ preset:'islands#darkGreenClusterIcons', groupByCoordinates:false, clusterDisableClickZoom:false });
      for (const place of state.places) {
        const marker = new window.ymaps.Placemark([place.lat,place.lon], { hintContent:placeLabel(place) }, { preset:'islands#circleDotIcon', iconColor:'#c48646', zIndex:1, openBalloonOnClick:false });
        marker.events.add('click', event => { event.preventDefault(); selectPlace(place.id, true); }); state.markers.set(place.id,marker); state.cluster.add(marker);
      }
      state.map.geoObjects.add(state.cluster);
      renderPlaces();
      const start = readLocationFromUrl();
      if (start.placeId && state.places.some(p=>p.id===start.placeId)) { const place=state.places.find(p=>p.id===start.placeId); centerPlaceOnMap(place,12,0); }
      else if (state.selectedForestry) fitMap(state.places.filter(p=>p.forestry===state.selectedForestry));
      else state.map.setCenter(initialView.center, initialView.zoom);
      setTimeout(()=>state.map?.container.fitToViewport(),100);
      $('#map-message').hidden = true; $('#map-error').hidden = true; $('#panel').inert=false; $('#panel').classList.remove('map-unavailable');
      $('#startup-loader').hidden = true; document.body.classList.remove('map-booting');
    } catch (error) {
      showMapError('Не удалось загрузить карту', error.message || 'Не удалось подготовить точки на карте.', true);
    }
  });
  document.head.append(script);
}
function locateUser() {
  if (!navigator.geolocation) { announce('Геолокация не поддерживается. Выберите место в списке.'); return; }
  $('#locate').disabled = true; $('#locate').setAttribute('aria-busy','true');
  navigator.geolocation.getCurrentPosition(position => {
    state.userLocation = { lat:position.coords.latitude, lon:position.coords.longitude };
    if (state.map && window.ymaps) {
      if (state.userMarker) state.map.geoObjects.remove(state.userMarker);
      state.userMarker = new window.ymaps.Placemark([state.userLocation.lat,state.userLocation.lon], { iconCaption:'Вы здесь' }, { preset:'islands#blueCircleDotIcon', iconColor:'#2670c8' });
      state.map.geoObjects.add(state.userMarker);
    }
    state.map?.setCenter([state.userLocation.lat,state.userLocation.lon],11,{duration:250});
    const selected = state.places.find(p=>p.id===state.activeId); if (selected) selectPlace(selected.id,false,{writeHistory:false});
    announce('Показано ваше местоположение'); $('#locate').disabled=false; $('#locate').removeAttribute('aria-busy');
  }, error => {
    const message = error.code === 1 ? 'Доступ к геолокации отклонён. Можно выбрать место вручную.' : error.code === 3 ? 'Не удалось определить местоположение. Попробуйте ещё раз.' : 'Местоположение недоступно. Проверьте разрешения браузера.';
    announce(message); $('#locate').disabled=false; $('#locate').removeAttribute('aria-busy');
  }, { enableHighAccuracy:false, timeout:10000, maximumAge:60000 });
}

$('#back-forestries').addEventListener('click', showAllForestries);
$('#fit-all').addEventListener('click', () => fitMap(state.selectedForestry ? state.places.filter(p=>p.forestry===state.selectedForestry) : state.places));
$('#locate').addEventListener('click', locateUser);
$('#sheet-toggle').addEventListener('click', () => setSheet($('#panel').dataset.sheet==='expanded' ? 'peek' : 'expanded'));
$('#collapse-panel').addEventListener('click', () => {
  if (matchMedia('(min-width: 901px)').matches) {
    const workspace=$('.workspace'); workspace.classList.add('panel-collapsed');
    $('#expand-panel').focus();
  } else setSheet($('#panel').dataset.sheet === 'collapsed' ? 'expanded' : 'collapsed');
});
$('#expand-panel').addEventListener('click', () => {
  $('.workspace').classList.remove('panel-collapsed');
  requestAnimationFrame(() => { state.map?.container.fitToViewport(); $('#collapse-panel').focus(); });
});
function openHelp(event) {
  state.helpReturnTarget = event.currentTarget;
  const place = state.places.find(item => item.id === state.activeId);
  const folder = place && districtFolders.includes(place.forestry) ? place.forestry : null;
  $('#selected-scheme-section').hidden = !folder;
  if (folder) {
    $('#selected-scheme-description').textContent = `Исходные схемы для лесничества «${folder}». Сверьте номер квартала и выдела с документом.`;
    $('#selected-scheme-link').href = districtFolderUrl(folder);
    $('#selected-scheme-link').textContent = `Открыть папку «${folder}» ↗`;
  }
  $('#help-dialog').showModal();
}
$('#help-open-mobile').addEventListener('click', openHelp);
$('#help-close').addEventListener('click', () => $('#help-dialog').close());
$('#help-dialog').addEventListener('click', event => { if (event.target === $('#help-dialog')) $('#help-dialog').close(); });
$('#help-dialog').addEventListener('close', () => (state.helpReturnTarget?.isConnected ? state.helpReturnTarget : $('#help-open-mobile')).focus());
let pointerStart = null;
$('#sheet-handle').addEventListener('pointerdown', event => { pointerStart={y:event.clientY,time:Date.now()}; event.currentTarget.setPointerCapture(event.pointerId); });
$('#sheet-handle').addEventListener('pointerup', event => {
  if (!pointerStart) return; const delta=event.clientY-pointerStart.y; const speed=Math.abs(delta)/(Date.now()-pointerStart.time+1); pointerStart=null;
  if (Math.abs(delta)<10) return;
  const current=$('#panel').dataset.sheet; const states=['collapsed','peek','expanded']; let index=states.indexOf(current);
  if (Math.abs(delta)>28 || speed>.45) index=Math.max(0,Math.min(2,index+(delta<0?1:-1)));
  else index=(index+1)%3;
  setSheet(states[index]);
});
if (matchMedia('(max-width: 900px)').matches) setSheet('expanded');
window.addEventListener('resize', () => {
  syncMapControls();
  if (window.matchMedia('(min-width: 901px)').matches) $('#panel').dataset.sheet='peek';
  else $('.workspace').classList.remove('panel-collapsed');
  requestAnimationFrame(() => {
    state.map?.container.fitToViewport();
    syncMapOverlayMargins();
    const place = state.places.find(item => item.id === state.activeId);
    if (place && !matchMedia('(max-width: 900px)').matches) centerPlaceOnMap(place, state.map.getZoom(), 180);
  });
});
window.addEventListener('popstate', () => { state.activeId=null; $('#detail').hidden=true; restoreUrlState(); });
initMap();
