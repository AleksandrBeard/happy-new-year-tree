import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { routeLinks, distanceKm, readLocationFromUrl, writeLocationToUrl, formatPlaceLabel } from '../core.mjs';

const places = JSON.parse(await readFile(new URL('../data/locations.json', import.meta.url), 'utf8'));

test('all published coordinates are finite and within latitude/longitude ranges', () => {
  assert.equal(places.length, 88);
  for (const place of places) {
    assert.ok(Number.isFinite(place.lat) && place.lat >= -90 && place.lat <= 90, place.id);
    assert.ok(Number.isFinite(place.lon) && place.lon >= -180 && place.lon <= 180, place.id);
  }
  assert.equal(new Set(places.map(place => place.forestry)).size, 7);
});

test('route links retain destination coordinate order for both providers', () => {
  const route = routeLinks({ lat: 59.5, lon: 30.2 });
  assert.match(route.yandexCar, /59\.5,30\.2/);
  assert.match(route.twoGisCar, /30\.2,59\.5$/);
  assert.match(route.yandexTransit, /rtt=mt/);
  assert.match(route.twoGisWalk, /pedestrian/);
});

test('deep link roundtrips forestry and selected place', () => {
  const url = writeLocationToUrl({ forestry: 'Лужское', placeId: 'loc-088' }, 'https://example.test/happy/');
  assert.deepEqual(readLocationFromUrl(url.search), { forestry: 'Лужское', placeId: 'loc-088' });
});

test('distance uses great-circle distance and labels avoid fake cadastral details', () => {
  assert.ok(distanceKm({ lat: 0, lon: 0 }, { lat: 0, lon: 1 }) > 111 && distanceKm({ lat: 0, lon: 0 }, { lat: 0, lon: 1 }) < 112);
  const first = places[0];
  assert.match(formatPlaceLabel(first), /Бокситогорское лесничество/);
  assert.doesNotMatch(formatPlaceLabel(first), /квартал/);
});
