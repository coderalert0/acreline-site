/* Sprayer and swath calculator: the arithmetic behind sprayer-calibration-calculator.html, apart from the page so tests can
   run it (node --test tests/). Browser: window.Sprayer. Node: require().

   Broadcast boom rate, as extension calibration guides give it (University of Arkansas FSA2212, University of Kentucky
   AGR-239):  GPA = GPM x 5940 / (MPH x W), W = nozzle spacing in inches. 5940 is 60 minutes x 99, and 99 is
   43,560 sq ft per acre x 12 in per ft / 5,280 ft per mile: one nozzle's strip, W inches wide at 1 mph, covers
   MPH x W / 99 acres an hour. Metric results are the same numbers converted with exact unit factors. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Sprayer = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var CONSTANT = 5940;
  var L_PER_GAL = 3.785411784;          // US gallon
  var HA_PER_ACRE = 0.40468564224;
  var KM_PER_MI = 1.609344;
  var CM_PER_IN = 2.54;
  var FT_PER_M = 1 / 0.3048;
  var FL_OZ_PER_GAL = 128;
  var LHA_PER_GPA = L_PER_GAL / HA_PER_ACRE;   // 9.3540 L/ha for each gallon per acre

  function positive() {
    for (var i = 0; i < arguments.length; i++) if (!(arguments[i] > 0) || !isFinite(arguments[i])) return false;
    return true;
  }

  /** Gallons per acre from one nozzle's flow (gal/min), ground speed (mph) and nozzle spacing (inches). */
  function gallonsPerAcre(gpm, mph, spacingIn) {
    if (!positive(gpm, mph, spacingIn)) return NaN;
    return gpm * CONSTANT / (mph * spacingIn);
  }

  /** The flow each nozzle needs (gal/min) for a target rate. */
  function nozzleFlowNeeded(gpa, mph, spacingIn) {
    if (!positive(gpa, mph, spacingIn)) return NaN;
    return gpa * mph * spacingIn / CONSTANT;
  }

  /** The ground speed (mph) that gives a target rate with a nozzle's flow. */
  function speedNeeded(gpa, gpm, spacingIn) {
    if (!positive(gpa, gpm, spacingIn)) return NaN;
    return gpm * CONSTANT / (gpa * spacingIn);
  }

  function ouncesPerMinuteToGpm(oz) { return oz / FL_OZ_PER_GAL; }
  function gpmToOuncesPerMinute(gpm) { return gpm * FL_OZ_PER_GAL; }

  /** Metric: litres per hectare from L/min per nozzle, km/h and nozzle spacing in cm, via the same formula. */
  function litresPerHectare(lpm, kmh, spacingCm) {
    var gpa = gallonsPerAcre(lpm / L_PER_GAL, kmh / KM_PER_MI, spacingCm / CM_PER_IN);
    return gpa * LHA_PER_GPA;
  }

  function nozzleFlowNeededMetric(lha, kmh, spacingCm) {
    return nozzleFlowNeeded(lha / LHA_PER_GPA, kmh / KM_PER_MI, spacingCm / CM_PER_IN) * L_PER_GAL;
  }

  /**
   * Catch test: each nozzle's output (any one unit, e.g. fl oz per minute). FSA2212 asks that every nozzle be within 10%
   * of the boom's average; returns the average and the nozzles outside that band (1-based positions).
   */
  function nozzleCheck(values, tolerance) {
    var tol = tolerance === undefined ? 0.10 : tolerance;
    var v = values.filter(function (x) { return isFinite(x) && x >= 0; });
    if (!v.length) return { error: 'Enter at least one nozzle\'s output.' };
    var avg = v.reduce(function (a, b) { return a + b; }, 0) / v.length;
    var off = [];
    v.forEach(function (x, i) {
      var dev = avg > 0 ? (x - avg) / avg : 0;
      if (Math.abs(dev) > tol + 1e-12) off.push({ nozzle: i + 1, value: x, deviation: dev });
    });
    return { count: v.length, average: avg, outside: off };
  }

  /** Acres one tank covers, and how much product goes in it (FSA2212 steps 10 and 11). */
  function tank(tankSize, rate, productPerAreaUnit) {
    if (!positive(tankSize, rate)) return { areaPerTank: NaN, productPerTank: NaN };
    var area = tankSize / rate;
    return { areaPerTank: area, productPerTank: productPerAreaUnit > 0 ? area * productPerAreaUnit : NaN };
  }

  /**
   * Passes across a rectangular field. width = implement width, overlap = how much each pass laps onto the last
   * (same unit as width), fieldWidth = the field's size across the passes, fieldLength = along them.
   * Returns the effective swath, overlap share, passes, distance driven and the area covered twice.
   */
  function swath(width, overlap, fieldWidth, fieldLength) {
    var ov = overlap > 0 ? overlap : 0;
    if (!positive(width) || ov >= width) return { error: 'The overlap has to be less than the implement\'s width.' };
    var effective = width - ov;
    var out = { effective: effective, overlapShare: ov / width };
    if (positive(fieldWidth)) {
      // The first pass covers a full width; every later pass adds one effective swath.
      out.passes = fieldWidth <= width ? 1 : 1 + Math.ceil((fieldWidth - width) / effective - 1e-9);
      if (positive(fieldLength)) {
        out.distance = out.passes * fieldLength;
        out.fieldArea = fieldWidth * fieldLength;
        out.coveredArea = out.passes * width * fieldLength;   // including overlap and any spill past the far edge
        out.overlapArea = (out.passes - 1) * ov * fieldLength;
      }
    }
    return out;
  }

  /** Theoretical field capacity, acres per hour, from mph and an effective swath in feet (5280 / 43560 = 1 / 8.25). */
  function acresPerHour(mph, effectiveFt) {
    if (!positive(mph, effectiveFt)) return NaN;
    return mph * effectiveFt / 8.25;
  }

  /** Metric field capacity, hectares per hour, from km/h and an effective swath in metres. */
  function hectaresPerHour(kmh, effectiveM) {
    if (!positive(kmh, effectiveM)) return NaN;
    return kmh * effectiveM / 10;
  }

  return {
    CONSTANT: CONSTANT, L_PER_GAL: L_PER_GAL, HA_PER_ACRE: HA_PER_ACRE, KM_PER_MI: KM_PER_MI, CM_PER_IN: CM_PER_IN,
    FT_PER_M: FT_PER_M, LHA_PER_GPA: LHA_PER_GPA,
    gallonsPerAcre: gallonsPerAcre, nozzleFlowNeeded: nozzleFlowNeeded, speedNeeded: speedNeeded,
    ouncesPerMinuteToGpm: ouncesPerMinuteToGpm, gpmToOuncesPerMinute: gpmToOuncesPerMinute,
    litresPerHectare: litresPerHectare, nozzleFlowNeededMetric: nozzleFlowNeededMetric,
    nozzleCheck: nozzleCheck, tank: tank, swath: swath, acresPerHour: acresPerHour, hectaresPerHour: hectaresPerHour
  };
});
