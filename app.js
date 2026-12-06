const $ = (selector) => document.querySelector(selector);
const state = { places: [], markers: new Map(), map: null, cluster: null, activeId: null, selectedForestry: null };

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
    twoGis: `https://2gis.ru/routeSearch/rsType/car/to/${place.lon},${place.lat}`
  };
}
function matchesQuery(place, query) {
  return !query || `${place.forestry || ''} ${label(place)} ${place.nearestSettlement || ''} ${place.source || ''}`.toLocaleLowerCase('ru').includes(query);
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
  const query = $('#search').value.trim().toLocaleLowerCase('ru');
  const visible = state.places.filter(place => (!state.selectedForestry || place.forestry === state.selectedForestry) && matchesQuery(place, query));
  const byForestry = new Map();
  for (const place of visible) byForestry.set(place.forestry, [...(byForestry.get(place.forestry) || []), place]);

  if (state.selectedForestry) {
    $('#panel-eyebrow').textContent = 'Выбранное лесничество';
    $('#panel-title').textContent = `${state.selectedForestry} лесничество`;
    $('#panel-subtitle').textContent = 'Выберите точку, чтобы открыть сведения и маршруты.';
    $('#back-forestries').hidden = false;
    $('#list-heading').textContent = 'Участки';
    $('#result-count').textContent = visible.length;
    $('#places').innerHTML = visible.length ? visible.map(place => `<button class="place ${state.activeId === place.id ? 'active' : ''}" data-id="${escapeHtml(place.id)}"><span class="place-top"><span class="place-name">${label(place)}</span><span class="place-distance">↗</span></span><span class="place-meta">${escapeHtml(safeText(place.district, 'Ленинградская область'))}</span>${place.nearestSettlement ? `<span class="place-settlement">Рядом: ${escapeHtml(place.nearestSettlement)}</span>` : ''}</button>`).join('') : '<div class="empty">По этому запросу участков не найдено.</div>';
  } else {
    const foresties = [...byForestry.entries()].sort(([a], [b]) => a.localeCompare(b, 'ru'));
    $('#panel-eyebrow').textContent = 'Выбор на карте';
    $('#panel-title').textContent = 'Лесничества';
    $('#panel-subtitle').textContent = 'Выберите лесничество, чтобы увидеть его участки.';
    $('#back-forestries').hidden = true;
    $('#list-heading').textContent = 'Лесничества';
    $('#result-count').textContent = foresties.length;
    $('#places').innerHTML = foresties.length ? foresties.map(([forestry, places]) => `<button class="place forestry-place" data-forestry="${escapeHtml(forestry)}"><span class="place-top"><span class="place-name">${escapeHtml(forestry)} лесничество</span><span class="place-count">${places.length} ${places.length === 1 ? 'точка' : 'точек'}</span></span><span class="place-meta">Показать все точки на карте</span></button>`).join('') : '<div class="empty">Лесничества не найдены. Попробуйте изменить запрос.</div>';
  }

  $('#map-count').textContent = visible.length;
  $('#count-label').textContent = `${state.places.length} мест · ${new Set(state.places.map(place => place.forestry)).size} лесничеств`;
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
}
function showAllForestries() {
  state.selectedForestry = null;
  state.activeId = null;
  $('#detail').hidden = true;
  renderPlaces();
  fitMapToPlaces(state.places);
}
function selectPlace(id, pan = false) {
  const place = state.places.find(p => p.id === id);
  if (!place) return;
  if (!state.selectedForestry) state.selectedForestry = place.forestry;
  state.activeId = id;
  const links = routeLinks(place);
  $('#detail').hidden = false;
  $('#detail').innerHTML = `<button class="detail-close" aria-label="Закрыть">×</button><div class="eyebrow">${escapeHtml(safeText(place.forestry, 'Ленинградская область'))}</div><h2>${label(place)}</h2>${place.nearestSettlement ? `<p>Ближайший населённый пункт по схеме: ${escapeHtml(place.nearestSettlement)}</p>` : ''}<p class="coords">${place.lat.toFixed(6)}, ${place.lon.toFixed(6)}</p><p>${escapeHtml(safeText(place.note, ''))}</p><div class="route-actions"><a class="route primary" target="_blank" rel="noopener" href="${links.yandexCar}">На машине · Яндекс</a><a class="route" target="_blank" rel="noopener" href="${links.twoGis}">На машине · 2ГИС</a><a class="route" target="_blank" rel="noopener" href="${links.yandexTransit}">Общественный транспорт</a></div>`;
  $('#detail .detail-close').addEventListener('click', () => { $('#detail').hidden = true; state.activeId = null; renderPlaces(); });
  if (state.map && pan) state.map.setCenter([place.lat, place.lon], 12, { duration: 250 });
  renderPlaces();
  if (window.matchMedia('(max-width: 760px)').matches) $('#panel').classList.remove('open');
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
  $('#map-message').innerHTML = `<span class="message-icon">✳</span><strong>${title}</strong><span>${message}</span><a href="#official-links">Открыть официальные правила</a>`;
}
function initMap() {
  const key = window.TREE_MAP_CONFIG?.yandexApiKey;
  if (!key || key.includes('__YANDEX')) { showMapMessage('Карта ждёт API-ключ', 'Добавьте YANDEX_MAPS_API_KEY в GitHub Actions Secrets и повторно запустите публикацию. Список участков и ссылки уже доступны.'); return; }
  const script = document.createElement('script');
  script.src = `https://api-maps.yandex.ru/2.1/?apikey=${encodeURIComponent(key)}&lang=ru_RU`;
  script.onload = () => window.ymaps.ready(() => {
    $('#map-message').hidden = true;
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
  script.onerror = () => showMapMessage('Не удалось загрузить Яндекс.Карты', 'Проверьте API-ключ, ограничения по домену и настройки JavaScript API. Список мест и ссылки для маршрута остаются доступны.');
  document.head.append(script);
}
$('#search').addEventListener('input', renderPlaces);
$('#back-forestries').addEventListener('click', showAllForestries);
$('#sheet-toggle').addEventListener('click', () => {
  const open = $('#panel').classList.toggle('open');
  $('#sheet-toggle').setAttribute('aria-expanded', String(open));
  $('#sheet-toggle-label').textContent = open ? 'Свернуть список' : 'Развернуть список';
  window.setTimeout(() => window.dispatchEvent(new Event('resize')), 320);
});
loadData().then(initMap).catch(error => showMapMessage('Не удалось загрузить данные', error.message));
