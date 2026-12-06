const $ = (selector) => document.querySelector(selector);
const state = { places: [], markers: new Map(), map: null, activeId: null };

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
function renderPlaces() {
  const query = $('#search').value.trim().toLocaleLowerCase('ru');
  const forestry = $('#forestry-filter').value;
  const filtered = state.places.filter(p => (!forestry || p.forestry === forestry) && (!query || `${label(p)} ${p.nearestSettlement || ''} ${p.source}`.toLocaleLowerCase('ru').includes(query)));
  $('#places').innerHTML = filtered.length ? filtered.map(p => `<button class="place ${state.activeId === p.id ? 'active' : ''}" data-id="${escapeHtml(p.id)}"><span class="place-top"><span class="place-name">${label(p)}</span><span class="place-distance">↗</span></span><span class="place-meta">${escapeHtml(safeText(p.district, 'Ленинградская область'))}</span>${p.nearestSettlement ? `<span class="place-settlement">Рядом: ${escapeHtml(p.nearestSettlement)}</span>` : ''}</button>`).join('') : '<div class="empty">Ничего не найдено. Попробуйте изменить запрос.</div>';
  $('#result-count').textContent = filtered.length;
  $('#map-count').textContent = filtered.length;
  $('#count-label').textContent = `${state.places.length} мест из схем лесничеств`;
  for (const [id, marker] of state.markers) marker.options.set('visible', filtered.some(p => p.id === id));
  document.querySelectorAll('.place').forEach(el => el.addEventListener('click', () => selectPlace(el.dataset.id, true)));
}
function selectPlace(id, pan = false) {
  const place = state.places.find(p => p.id === id);
  if (!place) return;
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
  const unique = [...new Set(state.places.map(p => p.forestry).filter(Boolean))].sort((a,b) => a.localeCompare(b, 'ru'));
  $('#forestry-filter').insertAdjacentHTML('beforeend', unique.map(name => `<option value="${name}">${name}</option>`).join(''));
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
    for (const place of state.places) {
      const marker = new window.ymaps.Placemark([place.lat, place.lon], { balloonContentHeader: label(place), balloonContentBody: `${place.nearestSettlement || ''}<br>${place.lat.toFixed(6)}, ${place.lon.toFixed(6)}`, hintContent: label(place) }, { preset: 'islands#darkGreenCircleDotIcon', iconColor: '#ca8541' });
      marker.events.add('click', () => selectPlace(place.id));
      state.markers.set(place.id, marker);
      cluster.add(marker);
    }
    state.map.geoObjects.add(cluster);
    if (state.places.length) state.map.setBounds(cluster.getBounds(), { checkZoomRange: true, zoomMargin: 40 });
  });
  script.onerror = () => showMapMessage('Не удалось загрузить Яндекс.Карты', 'Проверьте API-ключ, ограничения по домену и настройки JavaScript API. Список мест и ссылки для маршрута остаются доступны.');
  document.head.append(script);
}
$('#search').addEventListener('input', renderPlaces);
$('#forestry-filter').addEventListener('change', renderPlaces);
$('#show-list').addEventListener('click', () => $('#panel').classList.toggle('open'));
loadData().then(initMap).catch(error => showMapMessage('Не удалось загрузить данные', error.message));
