/* The acreage calculator page: wires the map, the boundary box and the measurements to tools/acreage.js.
   Nothing here sends anything anywhere; the map's aerial photos are loaded from the USGS. */
(function () {
  'use strict';
  var Ac = window.Acreage;
  if (!Ac) return;
  var $ = function (id) { return document.getElementById(id); };
  var nf = function (n, d) { return n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }); };

  function describe(m2, perimeterM) {
    var u = Ac.units(m2);
    var parts = [
      '<strong>' + nf(u.acres, u.acres < 1000 ? 2 : 1) + ' acres</strong>',
      '<strong>' + nf(u.hectares, u.hectares < 1000 ? 2 : 1) + ' hectares</strong>',
      nf(u.sqft, 0) + ' sq ft', nf(m2, 0) + ' m²'
    ];
    var text = parts.join(' · ');
    if (perimeterM > 0) text += '<br>Perimeter ' + nf(perimeterM / 0.3048, 0) + ' ft (' + nf(perimeterM, 0) + ' m)';
    return text;
  }

  // ---------- 1. Map ----------
  var map = null, corners = [], markers = [], shape = null, loaded = [];
  var drawOut = $('draw-result');

  function redraw() {
    var latlngs = corners.map(function (c) { return [c.lat, c.lon]; });
    if (shape) { map.removeLayer(shape); shape = null; }
    if (latlngs.length >= 2) {
      shape = (latlngs.length >= 3 ? L.polygon : L.polyline)(latlngs, { color: '#f2b23a', weight: 3, fillOpacity: 0.25, interactive: false }).addTo(map);
    }
    if (corners.length >= 3) {
      drawOut.innerHTML = describe(Ac.ringArea(corners), Ac.perimeter(corners)) + '<br><span class="hint">' + corners.length + ' corners</span>';
    } else {
      drawOut.textContent = corners.length ? (corners.length + (corners.length === 1 ? ' corner' : ' corners') + ': add at least 3.') : 'Add at least 3 corners.';
    }
  }

  function addCorner(latlng) {
    var c = { lat: latlng.lat, lon: latlng.lng };
    corners.push(c);
    var m = L.marker(latlng, {
      draggable: true, keyboard: false,
      icon: L.divIcon({ className: 'corner-dot', iconSize: [16, 16], iconAnchor: [8, 8] }),
      title: 'Field corner ' + corners.length
    }).addTo(map);
    m.on('drag', function (e) { c.lat = e.latlng.lat; c.lon = e.latlng.lng; redraw(); });
    markers.push(m);
    redraw();
  }

  function clearCorners() {
    markers.forEach(function (m) { map.removeLayer(m); });
    markers = []; corners = [];
    loaded.forEach(function (l) { map.removeLayer(l); });
    loaded = [];
    redraw();
  }

  if (window.L && $('map')) {
    map = L.map('map', { center: [39.5, -98.35], zoom: 4, maxZoom: 19, zoomControl: true, doubleClickZoom: false });
    L.tileLayer('https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}', {
      maxNativeZoom: 16, maxZoom: 19,
      attribution: 'USDA, USGS The National Map: Orthoimagery'
    }).addTo(map);
    map.attributionControl.setPrefix('<a href="https://leafletjs.com/">Leaflet</a>');
    map.on('click', function (e) { addCorner(e.latlng); });
    $('undo').addEventListener('click', function () {
      if (!corners.length) return;
      corners.pop();
      map.removeLayer(markers.pop());
      redraw();
    });
    $('clear').addEventListener('click', clearCorners);
    $('locate').addEventListener('click', function () {
      if (!navigator.geolocation) { drawOut.textContent = 'This browser can\'t share its location. Type coordinates instead.'; return; }
      drawOut.textContent = 'Asking your browser for your location…';
      navigator.geolocation.getCurrentPosition(function (p) {
        map.setView([p.coords.latitude, p.coords.longitude], 16);
        redraw();
      }, function () { drawOut.textContent = 'No location: the browser didn\'t share it. Type coordinates instead.'; }, { enableHighAccuracy: true, timeout: 15000 });
    });
  } else if ($('map')) {
    $('map').textContent = 'The map couldn\'t load. Boxes 2 and 3 still work.';
  }

  $('goto-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var r = Ac.parseCoordinateText($('goto').value + '\n0,0\n0,1');   // reuse the parser for one point
    if (r.error || !map) { drawOut.textContent = r.error ? 'Type the place as latitude, longitude, e.g. 41.59, -93.62.' : 'The map isn\'t available.'; return; }
    map.setView([r.ring[0].lat, r.ring[0].lon], 16);
  });

  $('to-text').addEventListener('click', function () {
    if (corners.length < 3) { drawOut.textContent = 'Add at least 3 corners first.'; return; }
    $('coords').value = corners.map(function (c) { return c.lat.toFixed(6) + ', ' + c.lon.toFixed(6); }).join('\n');
    showBoundary(Ac.parseCoordinateText($('coords').value), false);
    $('coords').focus();
  });

  // ---------- 2. Boundary text and files ----------
  var bOut = $('boundary-result');

  function showOnMap(polys) {
    if (!map) return;
    loaded.forEach(function (l) { map.removeLayer(l); });
    loaded = polys.map(function (p) {
      var rings = [p.outer].concat(p.holes || []).map(function (r) { return r.map(function (c) { return [c.lat, c.lon]; }); });
      return L.polygon(rings, { color: '#4ac754', weight: 3, fillOpacity: 0.2, interactive: false }).addTo(map);
    });
    var group = L.featureGroup(loaded);
    if (loaded.length) map.fitBounds(group.getBounds(), { padding: [20, 20], maxZoom: 17 });
  }

  function showBoundary(result, onMap) {
    if (result.error) { bOut.textContent = result.error; return; }
    var polys = result.polys || [{ name: '', outer: result.ring, holes: [] }];
    if (!polys.length) { bOut.textContent = 'No polygons found in that file. Lines and points have no area.'; return; }
    var total = 0;
    var rows = polys.map(function (p, i) {
      var a = Ac.polygonArea(p);
      total += a;
      var label = p.name ? p.name : (polys.length > 1 ? 'Field ' + (i + 1) : 'Field');
      var holes = p.holes && p.holes.length ? ' (less ' + p.holes.length + (p.holes.length === 1 ? ' hole' : ' holes') + ')' : '';
      return '<li><span>' + escapeHtml(label) + holes + '</span> ' + describe(a, Ac.perimeter(p.outer)) + '</li>';
    });
    bOut.innerHTML = (polys.length > 1 ? '<p><strong>Total: ' + nf(Ac.units(total).acres, 2) + ' acres · ' + nf(Ac.units(total).hectares, 2) + ' hectares</strong> in ' + polys.length + ' fields</p>' : '') +
      '<ul class="field-list">' + rows.join('') + '</ul>';
    if (onMap) showOnMap(polys);
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }

  $('coords-go').addEventListener('click', function () { showBoundary(Ac.parseCoordinateText($('coords').value), true); });

  $('file').addEventListener('change', function (e) {
    var f = e.target.files && e.target.files[0];
    if (!f) return;
    if (/\.kmz$/i.test(f.name)) { bOut.textContent = 'That\'s a KMZ (a zipped KML). Unzip it and open the .kml inside.'; return; }
    var reader = new FileReader();
    reader.onload = function () {
      var text = String(reader.result || '');
      var polys;
      try {
        polys = /^\s*[{[]/.test(text) ? Ac.parseGeoJSON(text) : Ac.parseKML(text);
      } catch (err) {
        bOut.textContent = 'That file couldn\'t be read as KML or GeoJSON.';
        return;
      }
      showBoundary({ polys: polys }, true);
    };
    reader.onerror = function () { bOut.textContent = 'The browser couldn\'t read that file.'; };
    reader.readAsText(f);
  });

  // ---------- 3. Measurements ----------
  var dOut = $('dim-result');
  function shapeChanged() {
    var shape = $('shape').value;
    document.querySelectorAll('#dimensions [data-shape]').forEach(function (el) {
      el.hidden = el.getAttribute('data-shape').split(' ').indexOf(shape) < 0;
    });
    $('d1-label').textContent = shape === 'triangle' ? 'First side' : 'Length';
    $('d2-label').textContent = shape === 'triangle' ? 'Second side' : 'Width';
    measure();
  }
  function num(id) { var v = $(id).value; return v === '' ? NaN : parseFloat(v); }
  function measure() {
    var shape = $('shape').value, unit = $('unit').value, r;
    if (shape === 'rectangle') {
      if (isNaN(num('d1')) || isNaN(num('d2'))) { dOut.textContent = 'Enter the length and the width.'; return; }
      r = Ac.rectangle(num('d1'), num('d2'), unit);
      if (!r.error) r.perimeter = 2 * (Ac.toMetres(num('d1'), unit) + Ac.toMetres(num('d2'), unit));
    } else if (shape === 'triangle') {
      if (isNaN(num('d1')) || isNaN(num('d2')) || isNaN(num('d3'))) { dOut.textContent = 'Enter all three sides.'; return; }
      r = Ac.triangle(num('d1'), num('d2'), num('d3'), unit);
      if (!r.error) r.perimeter = Ac.toMetres(num('d1') + num('d2') + num('d3'), unit);
    } else {
      if (isNaN(num('radius'))) { dOut.textContent = 'Enter the radius.'; return; }
      r = Ac.circle(num('radius'), unit, $('sweep').value === '' ? 360 : num('sweep'));
    }
    if (r.error) { dOut.textContent = r.error; return; }
    dOut.innerHTML = describe(r.m2, r.perimeter || 0);
  }
  $('shape').addEventListener('change', shapeChanged);
  ['unit', 'd1', 'd2', 'd3', 'radius', 'sweep'].forEach(function (id) {
    $(id).addEventListener('input', measure);
    $(id).addEventListener('change', measure);
  });
  shapeChanged();
})();
