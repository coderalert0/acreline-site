// node --test tests/   (Node 18 or later; no packages needed)
const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('../tools/acreage.js');

const ring = (pts) => pts.map(([lat, lon]) => ({ lat, lon }));
const near = (actual, expected, relTol, msg) =>
  assert.ok(Math.abs(actual - expected) <= Math.abs(expected) * relTol, `${msg}: ${actual} vs ${expected}`);

// Reference areas and perimeters from GeographicLib 2.x (Geodesic.WGS84 Polygon), computed Dec 18 2026.
const REFERENCE = {
  'half-mile square in Iowa': [[[42.0, -93.6], [41.999999589, -93.590287693], [42.007244099, -93.590287693], [42.007243688, -93.600001102]], 647460.3033, 3218.5967],
  'Kansas field': [[[38.5, -98.5], [38.5, -98.49], [38.508, -98.49], [38.508, -98.5]], 774626.2353, 3520.6554],
  'California triangle': [[[36.7, -119.8], [36.71, -119.79], [36.70, -119.78]], 991606.8766, 4636.6951],
  'box on the equator': [[[0, 0], [0, 0.01], [0.01, 0.01], [0.01, 0]], 1230907.205, 4437.8753],
  'Saskatchewan field': [[[52.1, -106.7], [52.1, -106.68], [52.11, -106.68], [52.11, -106.7]], 1524773.2103, 4966.0756],
};

test('polygon areas match GeographicLib within 0.003% (the figure the page states)', () => {
  for (const [name, [pts, area]] of Object.entries(REFERENCE)) near(A.ringArea(ring(pts)), area, 3e-5, name);
});

test('perimeters match GeographicLib within a millimetre', () => {
  for (const [name, [pts, , perim]] of Object.entries(REFERENCE)) {
    assert.ok(Math.abs(A.perimeter(ring(pts)) - perim) < 0.001, `${name}: ${A.perimeter(ring(pts))} vs ${perim}`);
  }
});

test('corner order, direction and a repeated closing corner do not change the area', () => {
  const pts = ring(REFERENCE['Kansas field'][0]);
  const a = A.ringArea(pts);
  near(A.ringArea([...pts].reverse()), a, 1e-12, 'reversed');
  near(A.ringArea([...pts.slice(2), ...pts.slice(0, 2)]), a, 1e-12, 'rotated');
  near(A.ringArea([...pts, pts[0]]), a, 1e-12, 'closed ring');
});

test('a field across the 180th meridian', () => {
  const east = A.ringArea(ring([[-17, 179.995], [-17, 180], [-16.995, 180], [-16.995, 179.995]]));
  const across = A.ringArea(ring([[-17, 179.9975], [-17, -179.9975], [-16.995, -179.9975], [-16.995, 179.9975]]));
  near(across, east, 1e-6, 'antimeridian');
});

test('holes are taken out of the area', () => {
  const outer = ring([[38.5, -98.5], [38.5, -98.49], [38.508, -98.49], [38.508, -98.5]]);
  const hole = ring([[38.502, -98.498], [38.502, -98.496], [38.504, -98.496], [38.504, -98.498]]);
  near(A.polygonArea({ outer, holes: [hole] }), A.ringArea(outer) - A.ringArea(hole), 1e-12, 'with hole');
});

test('fewer than three corners is no area', () => {
  assert.equal(A.ringArea(ring([[1, 1], [1, 2]])), 0);
  assert.equal(A.ringArea([]), 0);
});

test('units: an acre is 43,560 sq ft and 0.40468564224 ha', () => {
  const u = A.units(A.M2_PER_ACRE);
  near(u.acres, 1, 1e-15, 'acres');
  near(u.sqft, 43560, 1e-12, 'sq ft');
  near(u.hectares, 0.40468564224, 1e-12, 'hectares');
});

test('dimensions: a 660 ft by 66 ft strip is one acre; a 10-chain square is 10 acres', () => {
  near(A.units(A.rectangle(660, 66, 'ft').m2).acres, 1, 1e-12, 'furlong by chain');
  near(A.units(A.rectangle(10, 10, 'chain').m2).acres, 10, 1e-12, '10 chains square');
  near(A.units(A.rectangle(1, 1, 'mi').m2).acres, 640, 1e-12, 'square mile');
  near(A.rectangle(100, 50, 'm').m2, 5000, 1e-12, 'metres');
  assert.ok(A.rectangle(0, 5, 'ft').error);
});

test('dimensions: triangle by its sides (Heron) and impossible triangles', () => {
  near(A.triangle(3, 4, 5, 'm').m2, 6, 1e-12, '3-4-5');
  assert.ok(A.triangle(1, 2, 3, 'm').error, 'degenerate');
  assert.ok(A.triangle(1, 2, 10, 'm').error, 'too long');
});

test('dimensions: center pivot circle and part circle', () => {
  // A quarter-mile (1320 ft) pivot: pi x 1320^2 sq ft = 125.66 acres.
  near(A.units(A.circle(1320, 'ft').m2).acres, Math.PI * 1320 * 1320 / 43560, 1e-12, 'full circle');
  near(A.circle(100, 'm', 180).m2, Math.PI * 10000 / 2, 1e-12, 'half circle');
  assert.ok(A.circle(100, 'm', 400).error);
  assert.ok(A.circle(-1, 'm').error);
});

test('coordinates typed one corner per line, in the forms people paste', () => {
  const r = A.parseCoordinateText('41.59, -93.62\n41.60 -93.62\n41.60N 93.61W\nN41.59 W93.61\n41.59, -93.62');
  assert.deepEqual(r.ring, ring([[41.59, -93.62], [41.6, -93.62], [41.6, -93.61], [41.59, -93.61]]));
  assert.deepEqual(A.parseCoordinateText('41.59° N, 93.62° W; 41.6 N, 93.62 W; 41.6, -93.61').ring,
    ring([[41.59, -93.62], [41.6, -93.62], [41.6, -93.61]]));
});

test('coordinate mistakes get a plain message', () => {
  assert.match(A.parseCoordinateText('-93.62, 41.59\n-93.62, 41.6\n-93.61, 41.6').error || '', /latitude/i);
  assert.match(A.parseCoordinateText('41.59, -93.62\n41.6, -93.62').error, /3 corners/);
  assert.match(A.parseCoordinateText('hello, world\n1,2\n3,4').error, /number/);
  assert.match(A.parseCoordinateText('41.59\n1,2\n3,4').error, /latitude and a longitude/);
});

test('KML: polygons with names and holes, with and without namespace prefixes', () => {
  const kml = `<?xml version="1.0"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document>
  <Placemark><name>North 80</name><Polygon><outerBoundaryIs><LinearRing><coordinates>
    -98.5,38.5,0 -98.49,38.5,0 -98.49,38.508,0 -98.5,38.508,0 -98.5,38.5,0
  </coordinates></LinearRing></outerBoundaryIs><innerBoundaryIs><LinearRing><coordinates>
    -98.498,38.502 -98.496,38.502 -98.496,38.504 -98.498,38.504 -98.498,38.502
  </coordinates></LinearRing></innerBoundaryIs></Polygon></Placemark>
  <kml:Placemark><kml:name><![CDATA[Creek field]]></kml:name><kml:MultiGeometry><kml:Polygon><kml:outerBoundaryIs><kml:LinearRing>
  <kml:coordinates>-93.6,42 -93.59,42 -93.59,42.007 -93.6,42.007</kml:coordinates></kml:LinearRing></kml:outerBoundaryIs></kml:Polygon></kml:MultiGeometry></kml:Placemark>
  </Document></kml>`;
  const polys = A.parseKML(kml);
  assert.equal(polys.length, 2);
  assert.equal(polys[0].name, 'North 80');
  assert.equal(polys[0].outer.length, 4);
  assert.equal(polys[0].holes.length, 1);
  assert.equal(polys[1].name, 'Creek field');
  assert.deepEqual(polys[1].outer[0], { lat: 42, lon: -93.6 });
});

test('GeoJSON: FeatureCollection with Polygon and MultiPolygon', () => {
  const gj = { type: 'FeatureCollection', features: [
    { type: 'Feature', properties: { name: 'Home' }, geometry: { type: 'Polygon', coordinates: [[[-98.5, 38.5], [-98.49, 38.5], [-98.49, 38.508], [-98.5, 38.508], [-98.5, 38.5]]] } },
    { type: 'Feature', properties: {}, geometry: { type: 'MultiPolygon', coordinates: [
      [[[0, 0], [0.01, 0], [0.01, 0.01], [0, 0.01], [0, 0]]],
      [[[1, 1], [1.01, 1], [1.01, 1.01], [1, 1.01], [1, 1]]]] } },
    { type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [0, 0] } }] };
  const polys = A.parseGeoJSON(JSON.stringify(gj));
  assert.equal(polys.length, 3);
  assert.equal(polys[0].name, 'Home');
  near(A.polygonArea(polys[0]), REFERENCE['Kansas field'][1], 1e-4, 'Kansas field from GeoJSON');
});
