const $ = (selector) => document.querySelector(selector);
const state = { places: [], markers: new Map(), map: null, cluster: null, activeId: null, selectedForestry: null, previousForestry: null };

function safeText(value, fallback = '') { return value == null || value === '' ? fallback : String(value); }
function escapeHtml(value) { return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]); }
function label(place) {
  const bits = [place.forestry && `${place.forestry} лесничество`, place.quarter && `квартал ${place.quarter}`, place.compartments && `выдел ${place.compartments}`].filter(Boolean);
  if (!place.quarter && !place.compartments) bits.push(place.nearestSettlement || `${place.lat.toFixed(4)}, ${place.lon.toFixed(4)}`);
  return escapeHtml(bits.join(' · ') || place.source);
}
function routeLinks(place) {
  const dest = `${place.lat},${place.lon}`;
  return {
    yandexCar: `https://yandex.ru/maps/?rtext=~${dest}&rtt=auto`,
    yandexTransit: `https://yandex.ru/maps/?rtext=~${dest}&rtt=mt`,
    yandexWalk: `https://yandex.ru/maps/?rtext=~${dest}&rtt=pd`,
    twoGisCar: `https://2gis.ru/routeSearch/rsType/car/to/${place.lon},${place.lat}`,
    twoGisTransit: `https://2gis.ru/routeSearch/rsType/bus/to/${place.lon},${place.lat}`,
    twoGisWalk: `https://2gis.ru/routeSearch/rsType/pedestrian/to/${place.lon},${place.lat}`
  };
}
const routeIcons = {
  car: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 11 1.6-4.2A2 2 0 0 1 8.5 5.5h7a2 2 0 0 1 1.9 1.3L19 11l1.5 1.5v5h-2v-2H5.5v2h-2v-5L5 11Zm1.3 0h11.4l-1.2-3.2H7.5L6.3 11ZM7 13.2a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4Zm10 0a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4Z" fill="currentColor"/></svg>',
  yandex: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#e44332" d="M12 1.8a8.2 8.2 0 0 0-8.2 8.2c0 5.7 8.2 12.2 8.2 12.2S20.2 15.7 20.2 10A8.2 8.2 0 0 0 12 1.8Z"/><circle cx="12" cy="10" r="3.1" fill="#fff"/><path d="M11.6 8.1h1.1v4h-1.1zm0 4.8h1.1V14h-1.1z" fill="#e44332"/></svg>',
  twoGis: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="6" fill="#2ca66f"/><path d="M7 9.2c.2-2.1 1.6-3.4 3.8-3.4 2.1 0 3.5 1.2 3.5 3.1 0 1.5-.8 2.5-2.4 4l-2.7 2.5h5.4v2.4H5.8v-2.1l4.5-4.2c1.1-1 1.7-1.6 1.7-2.5 0-.8-.5-1.3-1.3-1.3-.9 0-1.4.6-1.5 1.7L7 9.2Z" fill="#fff"/></svg>',
  transit: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="3" width="16" height="15" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7 18l-2 3m12-3 2 3M7 8h10M8 13h.01M16 13h.01" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  walk: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="14.5" cy="4.5" r="2.2" fill="currentColor"/><path d="m12.8 8-3.1 4.1 3.4 2.1 1.5 6.3m-4.6-8.4-3.8 3.3-2.2 4.1m8.7-7.4 3.9 2.8 2.7.4M12 8l3.5 1.1 2.2 3.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
};
function setMobileSheetOpen(open) {
  if (!window.matchMedia('(max-width: 760px)').matches) return;
  $('#panel').classList.toggle('open', open);
  $('#sheet-toggle').setAttribute('aria-expanded', String(open));
  $('#sheet-toggle-label').textContent = open ? 'Свернуть список' : 'Развернуть список';
  window.setTimeout(() => window.dispatchEvent(new Event('resize')), 320);
}
function fitMapToPlaces(places) {
  if (!state.map || !places.length) return;
  if (places.length === 1) {
    state.map.setCenter([places[0].lat, places[0].lon], 11, { duration: 250 });
    return;
  }
  const lats = places.map(place => place.lat);
  const lons = places.map(place => place.lon);
  state.map.setBounds([[Math.min(...lats), Math.min(...lons)], [Math.max(...lats), Math.max(...lons)]], { checkZoomRange: true, zoomMargin: 60, duration: 250 });
}
function renderPlaces() {
  $('#panel').classList.toggle('showing-detail', Boolean(state.activeId));
  $('#places').hidden = Boolean(state.activeId);
  $('.results-heading').hidden = Boolean(state.activeId);
  const visible = state.places.filter(place => !state.selectedForestry || place.forestry === state.selectedForestry);
  const byForestry = new Map();
  for (const place of visible) byForestry.set(place.forestry, [...(byForestry.get(place.forestry) || []), place]);

  if (state.selectedForestry) {
    $('#panel-eyebrow').textContent = 'Выбранное лесничество';
    $('#panel-title').textContent = `${state.selectedForestry} лесничество`;
    $('#panel-subtitle').textContent = 'Выберите точку, чтобы открыть сведения и маршруты.';
    $('#forestry-actions').hidden = false;
    $('#back-forestries').hidden = false;
    $('#list-heading').textContent = 'Участки';
    $('#result-count').textContent = visible.length;
    $('#places').innerHTML = visible.length ? visible.map(place => `<button type="button" class="place ${state.activeId === place.id ? 'active' : ''}" data-id="${escapeHtml(place.id)}"><span class="place-top"><span class="place-name">${label(place)}</span><span class="place-distance" aria-hidden="true">↗</span></span><span class="place-meta">${escapeHtml(safeText(place.district, 'Ленинградская область'))}</span>${place.nearestSettlement ? `<span class="place-settlement">Рядом: ${escapeHtml(place.nearestSettlement)}</span>` : ''}</button>`).join('') : '<div class="empty">В этом лесничестве нет точек.</div>';
  } else {
    const foresties = [...byForestry.entries()].sort(([a], [b]) => a.localeCompare(b, 'ru'));
    $('#panel-eyebrow').textContent = 'Выбор на карте';
    $('#panel-title').textContent = 'Лесничества';
    $('#panel-subtitle').textContent = 'Выберите лесничество, чтобы увидеть его участки.';
    $('#forestry-actions').hidden = true;
    $('#back-forestries').hidden = true;
    $('#list-heading').textContent = 'Лесничества';
    $('#result-count').textContent = foresties.length;
    $('#places').innerHTML = foresties.length ? foresties.map(([forestry, places]) => `<button type="button" class="place forestry-place" data-forestry="${escapeHtml(forestry)}"><span class="place-top"><span class="place-name">${escapeHtml(forestry)} лесничество</span><span class="place-count">${places.length} ${places.length === 1 ? 'точка' : 'точек'}</span></span><span class="place-meta">Показать все точки на карте</span></button>`).join('') : '<div class="empty">Нет лесничеств с координатами.</div>';
  }

  $('#count-label').textContent = `${state.places.length} мест · ${new Set(state.places.map(place => place.forestry)).size} лесничеств`;
  $('#fit-forestry').hidden = !state.selectedForestry;
  $('#fit-forestry-label').textContent = state.selectedForestry ? `${state.selectedForestry} лесничество` : 'Все точки';
  $('#fit-forestry').setAttribute('aria-label', state.selectedForestry ? `Показать все точки: ${state.selectedForestry} лесничество` : 'Показать все точки выбранного лесничества');
  for (const [id, marker] of state.markers) marker.options.set('visible', visible.some(place => place.id === id));
  document.querySelectorAll('.forestry-place').forEach(el => el.addEventListener('click', () => selectForestry(el.dataset.forestry)));
  document.querySelectorAll('.place[data-id]').forEach(el => el.addEventListener('click', () => selectPlace(el.dataset.id, true)));
}
function selectForestry(forestry) {
  state.selectedForestry = forestry;
  state.activeId = null;
  $('#detail').hidden = true;
  renderPlaces();
  fitMapToPlaces(state.places.filter(place => place.forestry === forestry));
  setMobileSheetOpen(true);
}
function showAllForestries() {
  state.selectedForestry = null;
  state.activeId = null;
  $('#detail').hidden = true;
  renderPlaces();
  fitMapToPlaces(state.places);
}
function showAllForestryPoints() {
  if (!state.selectedForestry) return;
  const forestryPlaces = state.places.filter(place => place.forestry === state.selectedForestry);
  state.activeId = null;
  $('#detail').hidden = true;
  renderPlaces();
  fitMapToPlaces(forestryPlaces);
  setMobileSheetOpen(true);
}
function selectPlace(id, pan = false) {
  const place = state.places.find(p => p.id === id);
  if (!place) return;
  state.previousForestry = state.selectedForestry;
  if (!state.selectedForestry) state.selectedForestry = place.forestry;
  state.activeId = id;
  const links = routeLinks(place);
  $('#detail').hidden = false;
  $('#detail').innerHTML = `<button type="button" class="detail-close" aria-label="Закрыть карточку места">×</button><div class="eyebrow">${escapeHtml(safeText(place.forestry, 'Ленинградская область'))}</div><h2>${label(place)}</h2>${place.nearestSettlement ? `<p>Ближайший населённый пункт по схеме: ${escapeHtml(place.nearestSettlement)}</p>` : ''}<p class="coords">${place.lat.toFixed(6)}, ${place.lon.toFixed(6)}</p><p>${escapeHtml(safeText(place.note, ''))}</p><nav class="route-grid" aria-label="Варианты маршрута"><span class="route-provider" role="img" aria-label="Яндекс Карты">${routeIcons.yandex}</span><a class="route route-icon" aria-label="На машине · Яндекс Карты" title="На машине · Яндекс Карты" target="_blank" rel="noopener" href="${links.yandexCar}">${routeIcons.car}</a><a class="route route-icon" aria-label="Общественный транспорт · Яндекс Карты" title="Общественный транспорт · Яндекс Карты" target="_blank" rel="noopener" href="${links.yandexTransit}">${routeIcons.transit}</a><a class="route route-icon" aria-label="Пешком · Яндекс Карты" title="Пешком · Яндекс Карты" target="_blank" rel="noopener" href="${links.yandexWalk}">${routeIcons.walk}</a><span class="route-provider" role="img" aria-label="2ГИС">${routeIcons.twoGis}</span><a class="route route-icon" aria-label="На машине · 2ГИС" title="На машине · 2ГИС" target="_blank" rel="noopener" href="${links.twoGisCar}">${routeIcons.car}</a><a class="route route-icon" aria-label="Общественный транспорт · 2ГИС" title="Общественный транспорт · 2ГИС" target="_blank" rel="noopener" href="${links.twoGisTransit}">${routeIcons.transit}</a><a class="route route-icon" aria-label="Пешком · 2ГИС" title="Пешком · 2ГИС" target="_blank" rel="noopener" href="${links.twoGisWalk}">${routeIcons.walk}</a></nav>`;
  $('#detail .detail-close').addEventListener('click', () => {
    $('#detail').hidden = true;
    state.activeId = null;
    state.selectedForestry = state.previousForestry;
    state.previousForestry = null;
    renderPlaces();
    const returnTarget = state.selectedForestry
      ? [...document.querySelectorAll('#places [data-id]')].find(button => button.dataset.id === id)
      : [...document.querySelectorAll('#places [data-forestry]')].find(button => button.dataset.forestry === place.forestry);
    returnTarget?.focus();
    fitMapToPlaces(state.selectedForestry ? state.places.filter(item => item.forestry === state.selectedForestry) : state.places);
  });
  if (state.map && pan) state.map.setCenter([place.lat, place.lon], 12, { duration: 250 });
  renderPlaces();
  setMobileSheetOpen(true);
}
async function loadData() {
  const [placesRes, linksRes] = await Promise.all([fetch('data/locations.json'), fetch('data/official-links.json')]);
  if (!placesRes.ok || !linksRes.ok) throw new Error('Не удалось загрузить справочные данные.');
  state.places = await placesRes.json();
  const links = await linksRes.json();
  $('#official-links').innerHTML = links.map(link => `<a class="official-link" href="${escapeHtml(link.url)}" target="_blank" rel="noopener">${escapeHtml(link.title)} ↗</a>`).join('');
  renderPlaces();
}
function showMapMessage(title, message) {
  $('#map-message').hidden = true;
  const element = $('#map-error');
  element.hidden = false;
  element.innerHTML = `<strong>${escapeHtml(title)}</strong><span>${escapeHtml(message)}</span>`;
}
function initMap() {
  const key = window.TREE_MAP_CONFIG?.yandexApiKey;
  if (!key || key.includes('__YANDEX') || key.includes('YOUR_YANDEX')) { showMapMessage('Карта ждёт API-ключ', 'Добавьте ключ JavaScript API Яндекс.Карт в конфигурацию сайта.'); return; }
  const script = document.createElement('script');
  script.src = `https://api-maps.yandex.ru/2.1/?apikey=${encodeURIComponent(key)}&lang=ru_RU`;
  const loadingTimeout = window.setTimeout(() => showMapMessage('Карта не загрузилась', 'Проверьте подключение к интернету, API-ключ и его ограничения по домену.'), 15000);
  script.onload = () => window.ymaps.ready(() => {
    window.clearTimeout(loadingTimeout);
    $('#map-message').hidden = true;
    $('#map-error').hidden = true;
    state.map = new window.ymaps.Map('map', { center: [59.8, 31.0], zoom: 7, controls: ['zoomControl', 'typeSelector', 'fullscreenControl'] }, { suppressMapOpenBlock: false });
    const cluster = new window.ymaps.Clusterer({ preset: 'islands#darkGreenClusterIcons', groupByCoordinates: false, clusterDisableClickZoom: false });
    state.cluster = cluster;
    for (const place of state.places) {
      const marker = new window.ymaps.Placemark([place.lat, place.lon], { balloonContentHeader: label(place), balloonContentBody: `${place.nearestSettlement || ''}<br>${place.lat.toFixed(6)}, ${place.lon.toFixed(6)}`, hintContent: label(place) }, { preset: 'islands#darkGreenCircleDotIcon', iconColor: '#ca8541' });
      marker.events.add('click', () => selectPlace(place.id));
      state.markers.set(place.id, marker);
      cluster.add(marker);
    }
    state.map.geoObjects.add(cluster);
    fitMapToPlaces(state.places);
  });
  script.onerror = () => { window.clearTimeout(loadingTimeout); showMapMessage('Не удалось загрузить Яндекс.Карты', 'Проверьте API-ключ, ограничения по домену и настройки JavaScript API.'); };
  document.head.append(script);
}
$('#back-forestries').addEventListener('click', showAllForestries);
$('#fit-forestry').addEventListener('click', showAllForestryPoints);
$('#sheet-toggle').addEventListener('click', () => {
  const open = $('#panel').classList.toggle('open');
  setMobileSheetOpen(open);
});
$('#help-open').addEventListener('click', () => $('#help-dialog').showModal());
$('#help-close').addEventListener('click', () => $('#help-dialog').close());
$('#help-dialog').addEventListener('click', event => { if (event.target === $('#help-dialog')) $('#help-dialog').close(); });
loadData().then(initMap).catch(error => showMapMessage('Не удалось загрузить данные', error.message));
