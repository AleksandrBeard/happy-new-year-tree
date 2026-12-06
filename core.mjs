export function routeLinks(place) {
  const dest = `${place.lat},${place.lon}`;
  const twoGis = `${place.lon},${place.lat}`;
  return {
    yandexCar: `https://yandex.ru/maps/?rtext=~${dest}&rtt=auto`,
    yandexTransit: `https://yandex.ru/maps/?rtext=~${dest}&rtt=mt`,
    yandexWalk: `https://yandex.ru/maps/?rtext=~${dest}&rtt=pd`,
    twoGisCar: `https://2gis.ru/routeSearch/rsType/car/to/${twoGis}`,
    twoGisTransit: `https://2gis.ru/routeSearch/rsType/bus/to/${twoGis}`,
    twoGisWalk: `https://2gis.ru/routeSearch/rsType/pedestrian/to/${twoGis}`
  };
}

export function distanceKm(from, to) {
  const rad = value => value * Math.PI / 180;
  const dLat = rad(to.lat - from.lat);
  const dLon = rad(to.lon - from.lon);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(from.lat)) * Math.cos(rad(to.lat)) * Math.sin(dLon / 2) ** 2;
  return 6371.0088 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function readLocationFromUrl(search = globalThis.location?.search ?? '') {
  const params = new URLSearchParams(search);
  return { forestry: params.get('forestry'), placeId: params.get('place') };
}

export function writeLocationToUrl({ forestry = null, placeId = null }, base = globalThis.location?.href ?? 'https://example.test/') {
  const url = new URL(base);
  url.searchParams.delete('forestry');
  url.searchParams.delete('place');
  if (forestry) url.searchParams.set('forestry', forestry);
  if (placeId) url.searchParams.set('place', placeId);
  return url;
}

export function formatPlaceLabel(place) {
  const compartment = place.compartments == null ? '' : String(place.compartments).replace(/[\s,]+$/g, '');
  const parts = [place.forestry && `${place.forestry} лесничество`, place.quarter && `квартал ${place.quarter}`, compartment && `выдел ${compartment}`].filter(Boolean);
  if (!place.quarter && !place.compartments) parts.push(place.nearestSettlement || `${Number(place.lat).toFixed(4)}, ${Number(place.lon).toFixed(4)}`);
  return parts.join(' · ');
}
