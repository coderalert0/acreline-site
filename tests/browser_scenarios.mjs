// Pages for tests/browser_check.mjs, and what to do on each tool page. Paths are relative to the site's prefix.
export const PREFIX = '/acreline-site/';

const setValue = (id, v) => `(() => { const el = document.getElementById(${JSON.stringify(id)}); el.value = ${JSON.stringify(String(v))};
  el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); })()`;
const text = (id) => `document.getElementById(${JSON.stringify(id)}).textContent`;

export const PAGES = [
  { path: '' },
  { path: 'acreage-calculator.html', async run({ evaluate, click, sleep, expect }) {
      // 3. Measurements: 660 ft x 66 ft is exactly one acre.
      await evaluate(setValue('d1', 660)); await evaluate(setValue('d2', 66));
      expect(/1\.00 acres/.test(await evaluate(text('dim-result'))), 'rectangle 660 x 66 ft should be 1.00 acres');
      await evaluate(setValue('shape', 'circle')); await evaluate(setValue('radius', 1320));
      expect(/125\.66 acres/.test(await evaluate(text('dim-result'))), 'a 1320 ft pivot should be 125.66 acres');
      await evaluate(setValue('shape', 'triangle')); await evaluate(setValue('unit', 'm'));
      await evaluate(setValue('d1', 3)); await evaluate(setValue('d2', 4)); await evaluate(setValue('d3', 5));
      expect(/6 m²/.test(await evaluate(text('dim-result'))), 'a 3-4-5 m triangle should be 6 m²');
      // 2. Coordinates: the Kansas test field (GeographicLib: 774,626 m² = 191.41 acres).
      await evaluate(`document.getElementById('coords').value = '38.5, -98.5\\n38.5, -98.49\\n38.508, -98.49\\n38.508, -98.5'; document.getElementById('coords-go').click()`);
      expect(/191\.41 acres/.test(await evaluate(text('boundary-result'))), 'Kansas field should be 191.41 acres: ' + await evaluate(text('boundary-result')));
      // 1. Map: Leaflet loaded, and three clicks on the map make a field with an area.
      expect(await evaluate('!!document.querySelector("#map.leaflet-container")'), 'the map should load');
      await evaluate(`document.getElementById('map').scrollIntoView({ block: 'center', behavior: 'instant' })`);
      await sleep(300);
      const box = await evaluate(`(() => { const r = document.getElementById('map').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`);
      for (const [fx, fy] of [[0.3, 0.3], [0.7, 0.3], [0.5, 0.7]]) { await click(box.x + box.w * fx, box.y + box.h * fy); await sleep(400); }
      const drawn = await evaluate(text('draw-result'));
      expect(/acres/.test(drawn) && /3 corners/.test(drawn), 'three map clicks should give an area: ' + drawn);
      await evaluate(`document.getElementById('to-text').click()`);
      expect((await evaluate(`document.getElementById('coords').value.split('\\n').length`)) === 3, 'corners should copy into box 2');
    } },
  { path: 'acreage-calculator.html', width: 390 },
  { path: 'sprayer-calibration-calculator.html', async run({ evaluate, expect }) {
      await evaluate(setValue('flow', 0.4)); await evaluate(setValue('speed', 6)); await evaluate(setValue('spacing', 20));
      expect(/19\.8 gallons per acre/.test(await evaluate(text('rate-result'))), '0.4 gpm, 6 mph, 20 in should be 19.8 GPA');
      await evaluate(`document.querySelector('details').open = true`);
      await evaluate(setValue('catch', '50, 52, 49, 51, 40, 58'));
      expect(/nozzle 5.*nozzle 6/.test(await evaluate(text('catch-result'))), 'catch test should flag nozzles 5 and 6');
      await evaluate(setValue('t-rate', 15)); await evaluate(setValue('t-speed', 8)); await evaluate(setValue('t-spacing', 20));
      expect(/0\.404 gal\/min/.test(await evaluate(text('target-result'))), '15 GPA at 8 mph, 20 in needs 0.404 gpm');
      await evaluate(setValue('tank-size', 200)); await evaluate(setValue('tank-rate', 20)); await evaluate(setValue('product', 1));
      expect(/10\.0 acres/.test(await evaluate(text('tank-result'))) && /10\.00 quarts/.test(await evaluate(text('tank-result'))), '200 gal at 20 GPA is 10 acres and 10 quarts');
      await evaluate(setValue('width', 60)); await evaluate(setValue('overlap', 2)); await evaluate(setValue('field-w', 600)); await evaluate(setValue('field-l', 1320)); await evaluate(setValue('s-speed', 5));
      expect(/11 passes/.test(await evaluate(text('swath-result'))), '60 ft boom, 2 ft overlap, 600 ft field: 11 passes');
      await evaluate(`document.querySelector('input[name=units][value=metric]').click()`);
      await evaluate(setValue('flow', 1.2)); await evaluate(setValue('speed', 8)); await evaluate(setValue('spacing', 50));
      expect(/180 litres per hectare/.test(await evaluate(text('rate-result'))), '1.2 L/min, 8 km/h, 50 cm should be 180 L/ha');
    } },
  { path: 'sprayer-calibration-calculator.html', width: 390 },
  { path: 'rtk-and-ntrip-for-farmers.html' },
  { path: 'emlid-reach-with-acreline.html' },
  { path: 'u-blox-zed-f9p-with-acreline.html' },
  { path: 'bad-elf-and-apple-certified-receivers.html' },
  { path: 'support.html' },
];
