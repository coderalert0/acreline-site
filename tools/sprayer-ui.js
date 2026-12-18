/* The sprayer calculator page: reads the boxes, calls tools/sprayer.js and writes the answers. Nothing is sent anywhere. */
(function () {
  'use strict';
  var S = window.Sprayer;
  if (!S) return;
  var $ = function (id) { return document.getElementById(id); };
  var nf = function (n, d) { return n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }); };
  var num = function (id) { var v = $(id).value; return v === '' ? NaN : parseFloat(v); };
  var ok = function () { for (var i = 0; i < arguments.length; i++) if (!(arguments[i] > 0)) return false; return true; };
  var FT_PER_M = S.FT_PER_M;

  function system() { return document.querySelector('input[name="units"]:checked').value; }

  var LABELS = {
    us: { speed: 'mph', spacing: 'inches', rate: 'gal/acre', vol: 'gallons', len: 'ft', area1: 'acre' },
    metric: { speed: 'km/h', spacing: 'cm', rate: 'L/ha', vol: 'litres', len: 'm', area1: 'hectare' }
  };

  function applyUnits() {
    var sys = system(), l = LABELS[sys];
    Object.keys(l).forEach(function (k) {
      document.querySelectorAll('.u-' + k).forEach(function (el) { el.textContent = l[k]; });
    });
    var sel = $('flow-unit'), first = null;
    Array.prototype.forEach.call(sel.options, function (o) {
      var on = o.getAttribute('data-sys') === sys;
      o.hidden = !on; o.disabled = !on;
      if (on && !first) first = o.value;
    });
    if (sel.selectedOptions[0] && sel.selectedOptions[0].disabled) sel.value = first;
    all();
  }

  /** Flow per nozzle in the system's base unit: gal/min (US) or L/min (metric). */
  function flowBase() {
    var v = num('flow'), u = $('flow-unit').value;
    if (u === 'oz') return S.ouncesPerMinuteToGpm(v);
    return v;
  }

  function rate() {
    var out = $('rate-result'), sys = system();
    var flow = flowBase(), speed = num('speed'), spacing = num('spacing');
    if (!ok(flow, speed, spacing)) { out.textContent = 'Enter the flow, speed and spacing.'; return; }
    if (sys === 'us') {
      var gpa = S.gallonsPerAcre(flow, speed, spacing);
      out.innerHTML = '<strong>' + nf(gpa, 1) + ' gallons per acre</strong> (' + nf(gpa * S.LHA_PER_GPA, 0) + ' L/ha)' +
        '<br><span class="hint">' + nf(flow, 3) + ' gal/min (' + nf(S.gpmToOuncesPerMinute(flow), 1) + ' fl oz/min) per nozzle × 5940 ÷ (' + nf(speed, 1) + ' mph × ' + nf(spacing, 0) + ' in)</span>';
    } else {
      var lha = S.litresPerHectare(flow, speed, spacing);
      out.innerHTML = '<strong>' + nf(lha, 0) + ' litres per hectare</strong> (' + nf(lha / S.LHA_PER_GPA, 1) + ' gal/acre)' +
        '<br><span class="hint">600 × ' + nf(flow, 2) + ' L/min ÷ (' + nf(speed, 1) + ' km/h × ' + nf(spacing / 100, 2) + ' m)</span>';
    }
  }

  function catchTest() {
    var out = $('catch-result'), raw = $('catch').value.trim();
    if (!raw) { out.textContent = ''; return; }
    var values = raw.split(/[\s,;]+/).filter(Boolean).map(parseFloat);
    if (values.some(isNaN)) { out.textContent = 'Use numbers only, separated by commas or spaces.'; return; }
    var r = S.nozzleCheck(values);
    if (r.error) { out.textContent = r.error; return; }
    var lines = ['<strong>Average ' + nf(r.average, 2) + '</strong> from ' + r.count + ' nozzles. Within 10%: ' + nf(r.average * 0.9, 2) + ' to ' + nf(r.average * 1.1, 2) + '.'];
    if (!r.outside.length) lines.push('Every nozzle is within 10% of the average.');
    else lines.push('<strong>Outside 10%:</strong> ' + r.outside.map(function (o) {
      return 'nozzle ' + o.nozzle + ' (' + nf(o.value, 2) + ', ' + (o.deviation > 0 ? '+' : '') + nf(o.deviation * 100, 0) + '%)';
    }).join(', ') + '. FSA2212: check it\'s the same nozzle size, then clean or replace it.');
    out.innerHTML = lines.join('<br>');
    if ($('catch-use').checked) {
      if (system() === 'us') { $('flow-unit').value = 'oz'; $('flow').value = +r.average.toFixed(3); }
      else { $('flow-unit').value = 'lpm'; $('flow').value = +(r.average / 1000).toFixed(4); }
      rate();
    }
  }

  function target() {
    var out = $('target-result'), sys = system();
    var t = num('t-rate'), speed = num('t-speed'), spacing = num('t-spacing');
    if (!ok(t, speed, spacing)) { out.textContent = 'Enter the target rate, speed and spacing.'; return; }
    if (sys === 'us') {
      var gpm = S.nozzleFlowNeeded(t, speed, spacing);
      out.innerHTML = 'Each nozzle needs <strong>' + nf(gpm, 3) + ' gal/min</strong> (' + nf(S.gpmToOuncesPerMinute(gpm), 1) + ' fl oz/min) for ' + nf(t, 1) + ' gal/acre at ' + nf(speed, 1) + ' mph.';
    } else {
      var lpm = S.nozzleFlowNeededMetric(t, speed, spacing);
      out.innerHTML = 'Each nozzle needs <strong>' + nf(lpm, 2) + ' L/min</strong> (' + nf(lpm * 1000, 0) + ' mL/min) for ' + nf(t, 0) + ' L/ha at ' + nf(speed, 1) + ' km/h.';
    }
    var f = flowBase();
    if (ok(f)) {
      var spd = system() === 'us' ? S.speedNeeded(t, f, spacing) : S.speedNeeded(t / S.LHA_PER_GPA, f / S.L_PER_GAL, spacing / S.CM_PER_IN) * S.KM_PER_MI;
      out.innerHTML += '<br><span class="hint">With the flow in box 1 (' + nf(f, 3) + (system() === 'us' ? ' gal/min' : ' L/min') + '), that rate needs ' + nf(spd, 1) + ' ' + LABELS[system()].speed + '.</span>';
    }
  }

  function tank() {
    var out = $('tank-result'), sys = system();
    var size = num('tank-size'), r = num('tank-rate'), p = num('product'), unit = $('product-unit').value.trim() || 'units';
    if (!ok(size, r)) { out.textContent = 'Enter the tank size and the rate.'; return; }
    var t = S.tank(size, r, p);
    var area = sys === 'us' ? 'acres' : 'hectares';
    out.innerHTML = 'One tank covers <strong>' + nf(t.areaPerTank, 1) + ' ' + area + '</strong>.' +
      (ok(p) ? ' Add <strong>' + nf(t.productPerTank, 2) + ' ' + escapeHtml(unit) + '</strong> of product to a full tank.' : '');
  }

  function swath() {
    var out = $('swath-result'), sys = system();
    var w = num('width'), ov = isNaN(num('overlap')) ? 0 : num('overlap'), fw = num('field-w'), fl = num('field-l'), spd = num('s-speed');
    if (!ok(w)) { out.textContent = 'Enter the implement width.'; return; }
    var r = S.swath(w, ov, fw, fl);
    if (r.error) { out.textContent = r.error; return; }
    var len = LABELS[sys].len;
    var lines = ['Effective swath <strong>' + nf(r.effective, 1) + ' ' + len + '</strong>; overlap is ' + nf(r.overlapShare * 100, 1) + '% of each pass.'];
    if (r.passes) lines.push('<strong>' + r.passes + (r.passes === 1 ? ' pass' : ' passes') + '</strong> across ' + nf(fw, 0) + ' ' + len + '.');
    if (r.distance) {
      var toArea = sys === 'us' ? function (sq) { return nf(sq / 43560, 2) + ' acres'; } : function (sq) { return nf(sq / 10000, 2) + ' ha'; };
      var dist = sys === 'us' ? nf(r.distance / 5280, 2) + ' miles' : nf(r.distance / 1000, 2) + ' km';
      lines.push('About ' + dist + ' of passes for a ' + toArea(r.fieldArea) + ' field; ' + toArea(r.overlapArea) + ' sprayed twice where passes overlap' +
        (r.coveredArea - r.fieldArea - r.overlapArea > 1e-6 ? ', and ' + toArea(r.coveredArea - r.fieldArea - r.overlapArea) + ' past the far edge on the last pass' : '') + '.');
      if (ok(spd)) {
        var hours = sys === 'us' ? r.distance / 5280 / spd : r.distance / 1000 / spd;
        lines.push('At ' + nf(spd, 1) + ' ' + LABELS[sys].speed + ': ' + nf(hours * 60, 0) + ' minutes of driving the passes, not counting turns.');
      }
    }
    if (ok(spd)) {
      lines.push('Theoretical field capacity: <strong>' + (sys === 'us' ? nf(S.acresPerHour(spd, r.effective), 1) + ' acres' : nf(S.hectaresPerHour(spd, r.effective), 1) + ' ha') + ' an hour</strong> (no turns, stops or refills).');
    }
    out.innerHTML = lines.join('<br>');
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }

  function all() { rate(); catchTest(); target(); tank(); swath(); }

  document.querySelectorAll('input[name="units"]').forEach(function (r) { r.addEventListener('change', applyUnits); });
  ['flow', 'flow-unit', 'speed', 'spacing'].forEach(function (id) { $(id).addEventListener('input', function () { rate(); target(); }); $(id).addEventListener('change', function () { rate(); target(); }); });
  ['catch', 'catch-use'].forEach(function (id) { $(id).addEventListener('input', catchTest); $(id).addEventListener('change', catchTest); });
  ['t-rate', 't-speed', 't-spacing'].forEach(function (id) { $(id).addEventListener('input', target); });
  ['tank-size', 'tank-rate', 'product', 'product-unit'].forEach(function (id) { $(id).addEventListener('input', tank); });
  ['width', 'overlap', 'field-w', 'field-l', 's-speed'].forEach(function (id) { $(id).addEventListener('input', swath); });
  applyUnits();
})();
