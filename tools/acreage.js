/* Acreage calculator: the arithmetic behind acreage-calculator.html, kept apart from the page so tests can run it
   (node --test tests/). Works in the browser (window.Acreage) and in Node (require). Nothing here touches the network.

   Areas are worked out on the WGS84 ellipsoid: each corner's latitude becomes its authalic latitude (the latitude on a
   sphere of the same surface area), and the polygon's area is summed on that equal-area sphere. For field-sized shapes
   this matches GeographicLib's geodesic polygon area to well under 0.01% (see tests/acreage.test.cjs). Distances use
   Vincenty's inverse formula on the same ellipsoid. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Acreage = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var A = 6378137;                    // WGS84 semi-major axis, metres
  var F = 1 / 298.257223563;          // WGS84 flattening
  var B = A * (1 - F);
  var E2 = F * (2 - F);
  var E = Math.sqrt(E2);
  var RAD = Math.PI / 180;

  // Exact unit definitions. Acre: the international acre (43,560 international square feet).
  var M2_PER_ACRE = 4046.8564224;
  var M2_PER_HECTARE = 10000;
  var M2_PER_SQFT = 0.09290304;
  var M_PER_UNIT = { m: 1, ft: 0.3048, yd: 0.9144, rod: 5.0292, chain: 20.1168, km: 1000, mi: 1609.344 };

  function q(sinPhi) {
    var es = E * sinPhi;
    return (1 - E2) * (sinPhi / (1 - es * es) - (1 / (2 * E)) * Math.log((1 - es) / (1 + es)));
  }
  var QP = q(1);
  var RQ = A * Math.sqrt(QP / 2);     // authalic radius, about 6,371,007 m

  /** sin of the authalic latitude for a geodetic latitude in degrees. */
  function sinAuthalic(latDeg) { return q(Math.sin(latDeg * RAD)) / QP; }

  function cleanRing(ring) {
    var pts = ring.filter(function (p) { return isFinite(p.lat) && isFinite(p.lon); });
    if (pts.length > 1) {
      var a = pts[0], z = pts[pts.length - 1];
      if (a.lat === z.lat && a.lon === z.lon) pts = pts.slice(0, -1);
    }
    return pts;
  }

  /** Area of one ring (array of {lat, lon} in degrees) in square metres, always positive. */
  function ringArea(ring) {
    var pts = cleanRing(ring);
    var n = pts.length;
    if (n < 3) return 0;
    // Longitudes relative to the first corner, unwrapped, so a field across the 180th meridian still works.
    var lon0 = pts[0].lon;
    var lam = pts.map(function (p) {
      var d = p.lon - lon0;
      while (d > 180) d -= 360;
      while (d < -180) d += 360;
      return d * RAD;
    });
    var s0 = sinAuthalic(pts[0].lat);
    var sum = 0;
    for (var i = 0; i < n; i++) {
      var next = lam[(i + 1) % n], prev = lam[(i - 1 + n) % n];
      // Subtracting s0 changes nothing (the longitude differences sum to zero) but keeps the digits that matter.
      sum += (next - prev) * (sinAuthalic(pts[i].lat) - s0);
    }
    return Math.abs(sum) * RQ * RQ / 2;
  }

  /** Area of a polygon {outer: ring, holes: [ring]} in square metres: the outer ring less its holes. */
  function polygonArea(poly) {
    var a = ringArea(poly.outer || []);
    (poly.holes || []).forEach(function (h) { a -= ringArea(h); });
    return Math.max(0, a);
  }

  /** Ellipsoidal distance in metres between two {lat, lon} points (Vincenty inverse). */
  function distance(p1, p2) {
    var L = (p2.lon - p1.lon) * RAD;
    var U1 = Math.atan((1 - F) * Math.tan(p1.lat * RAD));
    var U2 = Math.atan((1 - F) * Math.tan(p2.lat * RAD));
    var sinU1 = Math.sin(U1), cosU1 = Math.cos(U1), sinU2 = Math.sin(U2), cosU2 = Math.cos(U2);
    var lambda = L, prev, iter = 0, sinSigma, cosSigma, sigma, cosSqAlpha, cos2SigmaM;
    do {
      var sinL = Math.sin(lambda), cosL = Math.cos(lambda);
      sinSigma = Math.sqrt(Math.pow(cosU2 * sinL, 2) + Math.pow(cosU1 * sinU2 - sinU1 * cosU2 * cosL, 2));
      if (sinSigma === 0) return 0;
      cosSigma = sinU1 * sinU2 + cosU1 * cosU2 * cosL;
      sigma = Math.atan2(sinSigma, cosSigma);
      var sinAlpha = cosU1 * cosU2 * sinL / sinSigma;
      cosSqAlpha = 1 - sinAlpha * sinAlpha;
      cos2SigmaM = cosSqAlpha !== 0 ? cosSigma - 2 * sinU1 * sinU2 / cosSqAlpha : 0;
      var C = F / 16 * cosSqAlpha * (4 + F * (4 - 3 * cosSqAlpha));
      prev = lambda;
      lambda = L + (1 - C) * F * sinAlpha * (sigma + C * sinSigma * (cos2SigmaM + C * cosSigma * (-1 + 2 * cos2SigmaM * cos2SigmaM)));
    } while (Math.abs(lambda - prev) > 1e-12 && ++iter < 200);
    var uSq = cosSqAlpha * (A * A - B * B) / (B * B);
    var Ak = 1 + uSq / 16384 * (4096 + uSq * (-768 + uSq * (320 - 175 * uSq)));
    var Bk = uSq / 1024 * (256 + uSq * (-128 + uSq * (74 - 47 * uSq)));
    var dSigma = Bk * sinSigma * (cos2SigmaM + Bk / 4 * (cosSigma * (-1 + 2 * cos2SigmaM * cos2SigmaM) -
      Bk / 6 * cos2SigmaM * (-3 + 4 * sinSigma * sinSigma) * (-3 + 4 * cos2SigmaM * cos2SigmaM)));
    return B * Ak * (sigma - dSigma);
  }

  /** Length of a ring's edges, closing back to the first corner, in metres. */
  function perimeter(ring) {
    var pts = cleanRing(ring);
    if (pts.length < 2) return 0;
    var total = 0;
    for (var i = 0; i < pts.length; i++) total += distance(pts[i], pts[(i + 1) % pts.length]);
    return pts.length === 2 ? total / 2 : total;
  }

  // ---------- Reading fields from text and files ----------

  function parseNumberWithHemisphere(token) {
    var m = /^([NSEW])?\s*(-?\d+(?:\.\d+)?)\s*°?\s*([NSEW])?$/i.exec(token.trim());
    if (!m) return null;
    var value = parseFloat(m[2]);
    var hemi = (m[1] || m[3] || '').toUpperCase();
    if ((hemi === 'S' || hemi === 'W') && value > 0) value = -value;
    return { value: value, hemi: hemi };
  }

  /** "lat, lon" per line (decimal degrees, optional N/S/E/W). Returns {ring} or {error}. */
  function parseCoordinateText(text) {
    var lines = String(text || '').split(/\r?\n|;/).map(function (l) { return l.trim(); }).filter(Boolean);
    var ring = [];
    for (var i = 0; i < lines.length; i++) {
      var parts = lines[i].split(/\s*,\s*|\s+(?=[-+]?\d|[NSEW]\s*\d)/i).filter(Boolean);
      if (parts.length < 2) return { error: 'Line ' + (i + 1) + ' needs a latitude and a longitude, like 41.59, -93.62.' };
      var a = parseNumberWithHemisphere(parts[0]), b = parseNumberWithHemisphere(parts[1]);
      if (!a || !b) return { error: 'Line ' + (i + 1) + ' has something that isn\'t a number in decimal degrees: "' + lines[i] + '".' };
      var lat = a.value, lon = b.value;
      if (a.hemi === 'E' || a.hemi === 'W' || b.hemi === 'N' || b.hemi === 'S') { lat = b.value; lon = a.value; }
      if (Math.abs(lat) > 90) return { error: 'Line ' + (i + 1) + ': latitude ' + lat + ' is beyond 90°. Put latitude first, then longitude.' };
      if (Math.abs(lon) > 180) return { error: 'Line ' + (i + 1) + ': longitude ' + lon + ' is beyond 180°.' };
      ring.push({ lat: lat, lon: lon });
    }
    ring = cleanRing(ring);
    if (ring.length < 3) return { error: 'A field needs at least 3 corners.' };
    return { ring: ring };
  }

  function kmlCoordinates(block) {
    var m = /<(?:\w+:)?coordinates[^>]*>([\s\S]*?)<\/(?:\w+:)?coordinates>/i.exec(block);
    if (!m) return [];
    return m[1].trim().split(/\s+/).map(function (t) {
      var c = t.split(',');
      return { lon: parseFloat(c[0]), lat: parseFloat(c[1]) };
    }).filter(function (p) { return isFinite(p.lat) && isFinite(p.lon); });
  }

  /** Every polygon in a KML document's text: [{name, outer, holes}]. */
  function parseKML(text) {
    var polys = [];
    var placemarks = String(text).split(/<(?:\w+:)?Placemark[\s>]/i);
    placemarks.forEach(function (pm, idx) {
      var nameMatch = idx > 0 ? /<(?:\w+:)?name[^>]*>([\s\S]*?)<\/(?:\w+:)?name>/i.exec(pm) : null;
      var name = nameMatch ? nameMatch[1].replace(/<!\[CDATA\[|\]\]>/g, '').trim() : '';
      var re = /<(?:\w+:)?Polygon[\s>][\s\S]*?<\/(?:\w+:)?Polygon>/gi, m;
      while ((m = re.exec(pm))) {
        var outerBlock = /<(?:\w+:)?outerBoundaryIs[\s\S]*?<\/(?:\w+:)?outerBoundaryIs>/i.exec(m[0]);
        var holes = [];
        var hre = /<(?:\w+:)?innerBoundaryIs[\s\S]*?<\/(?:\w+:)?innerBoundaryIs>/gi, h;
        while ((h = hre.exec(m[0]))) holes.push(cleanRing(kmlCoordinates(h[0])));
        var outer = cleanRing(kmlCoordinates(outerBlock ? outerBlock[0] : m[0]));
        if (outer.length >= 3) polys.push({ name: name, outer: outer, holes: holes.filter(function (r) { return r.length >= 3; }) });
      }
    });
    return polys;
  }

  /** Every Polygon and MultiPolygon in GeoJSON (an object or its text): [{name, outer, holes}]. */
  function parseGeoJSON(input) {
    var obj = typeof input === 'string' ? JSON.parse(input) : input;
    var polys = [];
    function ring(coords) { return cleanRing(coords.map(function (c) { return { lon: +c[0], lat: +c[1] }; })); }
    function addPolygon(rings, name) {
      if (!rings || !rings.length) return;
      var outer = ring(rings[0]);
      if (outer.length >= 3) polys.push({ name: name || '', outer: outer, holes: rings.slice(1).map(ring).filter(function (r) { return r.length >= 3; }) });
    }
    function geometry(g, name) {
      if (!g) return;
      if (g.type === 'Polygon') addPolygon(g.coordinates, name);
      else if (g.type === 'MultiPolygon') g.coordinates.forEach(function (p) { addPolygon(p, name); });
      else if (g.type === 'GeometryCollection') (g.geometries || []).forEach(function (x) { geometry(x, name); });
    }
    function walk(o) {
      if (!o) return;
      if (o.type === 'FeatureCollection') (o.features || []).forEach(walk);
      else if (o.type === 'Feature') geometry(o.geometry, o.properties && (o.properties.name || o.properties.NAME || o.properties.Name));
      else geometry(o);
    }
    walk(obj);
    return polys;
  }

  // ---------- Fields from dimensions ----------

  function toMetres(value, unit) {
    var f = M_PER_UNIT[unit];
    if (!f) throw new Error('Unknown unit ' + unit);
    return value * f;
  }

  function rectangle(length, width, unit) {
    if (!(length > 0 && width > 0)) return { error: 'Enter a length and a width greater than zero.' };
    return { m2: toMetres(length, unit) * toMetres(width, unit) };
  }

  /** Triangle from its three sides (Heron's formula). */
  function triangle(a, b, c, unit) {
    if (!(a > 0 && b > 0 && c > 0)) return { error: 'Enter all three sides, each greater than zero.' };
    var x = toMetres(a, unit), y = toMetres(b, unit), z = toMetres(c, unit);
    if (x + y <= z || x + z <= y || y + z <= x) return { error: 'Those three sides can\'t make a triangle: any two together must be longer than the third.' };
    var s = (x + y + z) / 2;
    return { m2: Math.sqrt(s * (s - x) * (s - y) * (s - z)) };
  }

  /** A circle or a slice of one (a center pivot that turns less than a full circle). */
  function circle(radius, unit, sweepDegrees) {
    var sweep = sweepDegrees === undefined || sweepDegrees === '' ? 360 : +sweepDegrees;
    if (!(radius > 0)) return { error: 'Enter a radius greater than zero.' };
    if (!(sweep > 0 && sweep <= 360)) return { error: 'The pivot turns between 1 and 360 degrees.' };
    var r = toMetres(radius, unit);
    return { m2: Math.PI * r * r * sweep / 360 };
  }

  function units(m2) {
    return { m2: m2, acres: m2 / M2_PER_ACRE, hectares: m2 / M2_PER_HECTARE, sqft: m2 / M2_PER_SQFT };
  }

  return {
    M2_PER_ACRE: M2_PER_ACRE, M2_PER_HECTARE: M2_PER_HECTARE, M_PER_UNIT: M_PER_UNIT, AUTHALIC_RADIUS: RQ,
    ringArea: ringArea, polygonArea: polygonArea, distance: distance, perimeter: perimeter,
    parseCoordinateText: parseCoordinateText, parseKML: parseKML, parseGeoJSON: parseGeoJSON,
    rectangle: rectangle, triangle: triangle, circle: circle, units: units, toMetres: toMetres
  };
});
