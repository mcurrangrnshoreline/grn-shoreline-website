/* GRN Shoreline: wirehouse vs. supported independence, run your own numbers.
   Runs entirely in the browser. Nothing the visitor enters is sent or stored. */
(function () {
  'use strict';

  var form = document.getElementById('cmp-form');
  var out = document.getElementById('cmp-result');
  if (!form || !out) return;

  var SERIF = "Fraunces, Georgia, 'Times New Roman', serif";
  var SANS = "Arial, 'Helvetica Neue', Helvetica, 'Liberation Sans', sans-serif";
  var DEFAULTS = { rev: 1000000, growth: 5, years: 10, whCheck: 350, whPay: 50, siCheck: 30, siPay: 75, siExp: 0, multLo: 2, multHi: 3 };
  var LIMITS = { rev: [50000, 50000000], growth: [-10, 25], years: [3, 15], whCheck: [0, 600], whPay: [10, 100], siCheck: [0, 300], siPay: [10, 100], siExp: [0, 60], multLo: [0, 6], multHi: [0, 6] };

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function t(x, y, s, attrs) { return '<text x="' + x + '" y="' + y + '" ' + (attrs || '') + '>' + esc(s) + '</text>'; }
  function money(v) {
    var a = Math.abs(v), sign = v < 0 ? '-' : '';
    if (a >= 1e6) return sign + '$' + (a / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
    if (a >= 1e3) return sign + '$' + Math.round(a / 1e3) + 'K';
    return sign + '$' + Math.round(a);
  }
  function money2(v) {
    var a = Math.abs(v);
    if (a >= 1e6) return (v < 0 ? '-' : '') + '$' + (a / 1e6).toFixed(2).replace(/0$/, '').replace(/\.0$/, '') + 'M';
    return money(v);
  }
  function pct(v) { return (Math.round(v * 10) / 10).toString().replace(/\.0$/, '') + '%'; }

  function read() {
    var v = {}, bad = [];
    Object.keys(DEFAULTS).forEach(function (k) {
      var el = form.elements[k];
      var raw = String(el.value).replace(/[$,\s%x]/gi, '');
      var n = parseFloat(raw);
      var lim = LIMITS[k];
      var ok = raw !== '' && isFinite(n) && n >= lim[0] && n <= lim[1];
      el.closest('.calc-field').classList.toggle('tool-q--missing', !ok);
      if (!ok) bad.push(el.getAttribute('data-label'));
      v[k] = ok ? n : DEFAULTS[k];
    });
    v.years = Math.round(v.years);
    if (v.multHi < v.multLo) { var x = v.multHi; v.multHi = v.multLo; v.multLo = x; }
    return { v: v, bad: bad };
  }

  function compute(v) {
    var g = v.growth / 100, N = v.years, revs = [], R = 0;
    for (var i = 0; i < N; i++) { revs.push(v.rev * Math.pow(1 + g, i)); R += revs[i]; }
    var lastRev = revs[N - 1];
    var whCheck = v.rev * v.whCheck / 100, whPay = R * v.whPay / 100, wh = whCheck + whPay;
    var siRate = (v.siPay - v.siExp) / 100;
    var siCheck = v.rev * v.siCheck / 100, siPay = R * siRate, si = siCheck + siPay;
    var bizLo = lastRev * v.multLo, bizHi = lastRev * v.multHi;
    var breakeven = R > 0 ? ((wh - siCheck) / R) * 100 + v.siExp : null;
    // year-by-year cumulative cash, extended to 30 years to find a crossover
    var whCum = [whCheck], siCum = [siCheck], cum = 0, cross = null;
    for (var y = 1; y <= 30; y++) {
      cum += v.rev * Math.pow(1 + g, y - 1);
      whCum.push(whCheck + cum * v.whPay / 100);
      siCum.push(siCheck + cum * siRate);
      if (cross === null && siCum[y] >= whCum[y]) cross = y;
    }
    if (siCheck >= whCheck) cross = 0;
    return { N: N, R: R, lastRev: lastRev, whCheck: whCheck, whPay: whPay, wh: wh, siCheck: siCheck, siPay: siPay, si: si,
      bizLo: bizLo, bizHi: bizHi, breakeven: breakeven, whCum: whCum, siCum: siCum, cross: cross, siRate: siRate };
  }

  function headline(c) {
    if (c.si > c.wh * 1.02) return ['The payout beats the check.', 'And you own the business.'];
    if (c.si >= c.wh * 0.98) return ['The check evens out.', 'The ownership does not.'];
    if (c.si + c.bizLo >= c.wh) return ['The check wins on cash.', 'Ownership closes the gap.'];
    if (c.si + c.bizHi >= c.wh) return ['The check wins on cash.', 'Ownership may close the gap.'];
    return ['On these numbers, the check wins.', 'Ask what you would own at the end.'];
  }

  function barsSvg(v, c) {
    var W = 720, H = 1000, x0 = 48, bw = W - 2 * x0, s = '';
    var max = Math.max(c.wh, c.si + c.bizHi, 1), k = bw / max;
    var hl = headline(c);
    s += '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' +
      esc('Over ' + c.N + ' years: wirehouse ' + money(c.wh) + '; supported independence ' + money(c.si) + ' in cash plus a business worth ' + money(c.bizLo) + ' to ' + money(c.bizHi) + '. For illustration and discussion only.') + '">';
    s += '<defs><pattern id="cmp-hatch" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(20)"><rect width="12" height="12" fill="#FFFFFF"/><line x1="0" y1="0" x2="0" y2="12" stroke="#73A69F" stroke-width="3"/></pattern></defs>';
    s += '<rect width="' + W + '" height="' + H + '" fill="#FFFFFF"/><rect width="' + W + '" height="10" fill="#73A69F"/>';
    var kick = ('A ' + money(v.rev) + ' book, ' + (v.growth >= 0 ? 'growing ' : 'shrinking ') + pct(Math.abs(v.growth)) + ' a year, over ' + c.N + ' years').toUpperCase();
    s += t(x0, 62, kick, 'font-family="' + SANS + '" font-size="16" font-weight="700" letter-spacing="1" fill="#154D58"');
    s += t(x0, 122, hl[0], 'font-family="' + SERIF + '" font-size="46" font-weight="600" fill="#134F5C"');
    s += t(x0, 178, hl[1], 'font-family="' + SERIF + '" font-size="46" font-weight="600" font-style="italic" fill="#134F5C"');
    // Wirehouse
    var y = 252;
    s += t(x0, y, 'Wirehouse', 'font-family="' + SERIF + '" font-size="30" font-weight="600" fill="#134F5C"');
    s += t(W - x0, y, money(c.wh), 'font-family="' + SERIF + '" font-size="30" font-weight="600" fill="#134F5C" text-anchor="end"');
    var by = y + 18, bh = 56;
    s += '<rect x="' + x0 + '" y="' + by + '" width="' + (c.whCheck * k) + '" height="' + bh + '" fill="#134F5C"/>';
    s += '<rect x="' + (x0 + c.whCheck * k) + '" y="' + by + '" width="' + (c.whPay * k) + '" height="' + bh + '" fill="#73A69F"/>';
    s += t(x0, by + bh + 32, 'Upfront check, ' + pct(v.whCheck) + ' of revenue: ' + money(c.whCheck), 'font-family="' + SANS + '" font-size="19" fill="#253237"');
    s += t(x0, by + bh + 60, 'Ongoing payout, ' + pct(v.whPay) + ': ' + money(c.whPay), 'font-family="' + SANS + '" font-size="19" fill="#253237"');
    // Supported independence
    y = by + bh + 128;
    s += t(x0, y, 'Supported independence', 'font-family="' + SERIF + '" font-size="30" font-weight="600" fill="#134F5C"');
    var tot = money(c.si + c.bizLo) + (c.bizHi > c.bizLo ? ' to ' + money(c.si + c.bizHi) : '');
    s += t(W - x0, y, tot, 'font-family="' + SERIF + '" font-size="30" font-weight="600" fill="#134F5C" text-anchor="end"');
    by = y + 18;
    var xx = x0;
    s += '<rect x="' + xx + '" y="' + by + '" width="' + Math.max(c.siCheck * k, c.siCheck > 0 ? 3 : 0) + '" height="' + bh + '" fill="#134F5C"/>'; xx += c.siCheck * k;
    s += '<rect x="' + xx + '" y="' + by + '" width="' + Math.max(0, c.siPay * k) + '" height="' + bh + '" fill="#73A69F"/>'; xx += Math.max(0, c.siPay * k);
    if (c.bizLo > 0) { s += '<rect x="' + xx + '" y="' + (by + 1.5) + '" width="' + (c.bizLo * k) + '" height="' + (bh - 3) + '" fill="#DEE7E5" stroke="#134F5C" stroke-width="3"/>'; }
    xx += c.bizLo * k;
    if (c.bizHi > c.bizLo) { s += '<rect x="' + xx + '" y="' + (by + 1.5) + '" width="' + ((c.bizHi - c.bizLo) * k) + '" height="' + (bh - 3) + '" fill="url(#cmp-hatch)" stroke="#134F5C" stroke-width="3"/>'; }
    s += t(x0, by + bh + 32, 'Upfront check, ' + pct(v.siCheck) + ' of revenue: ' + money(c.siCheck), 'font-family="' + SANS + '" font-size="19" fill="#253237"');
    var payLbl = 'Ongoing payout, ' + pct(v.siPay) + (v.siExp > 0 ? ' less ' + pct(v.siExp) + ' expenses' : '') + ': ' + money(c.siPay);
    s += t(x0, by + bh + 60, payLbl, 'font-family="' + SANS + '" font-size="19" fill="#253237"');
    var bizLbl = 'Business you own, ' + (v.multLo === v.multHi ? v.multLo + 'x' : v.multLo + 'x to ' + v.multHi + 'x') + ' revenue: ' + money(c.bizLo) + (c.bizHi > c.bizLo ? ' to ' + money(c.bizHi) : '');
    s += t(x0, by + bh + 88, bizLbl, 'font-family="' + SANS + '" font-size="19" font-weight="700" fill="#134F5C"');
    // legend
    var ly = by + bh + 132;
    s += '<rect x="' + x0 + '" y="' + (ly - 18) + '" width="24" height="24" fill="#134F5C"/>' + t(x0 + 34, ly, 'Upfront check', 'font-family="' + SANS + '" font-size="18" fill="#253237"');
    s += '<rect x="' + (x0 + 200) + '" y="' + (ly - 18) + '" width="24" height="24" fill="#73A69F"/>' + t(x0 + 234, ly, 'Ongoing payout', 'font-family="' + SANS + '" font-size="18" fill="#253237"');
    s += '<rect x="' + (x0 + 410) + '" y="' + (ly - 17) + '" width="22" height="22" fill="#DEE7E5" stroke="#134F5C" stroke-width="2.5"/>' + t(x0 + 444, ly, 'Business value', 'font-family="' + SANS + '" font-size="18" fill="#253237"');
    // year panel
    var py = ly + 36;
    s += '<rect x="' + x0 + '" y="' + py + '" width="' + bw + '" height="150" rx="18" fill="#EDF5F3"/>';
    s += t(x0 + 34, py + 42, 'Year ' + c.N, 'font-family="' + SANS + '" font-size="19" font-weight="700" fill="#134F5C"');
    s += t(x0 + 34, py + 82, 'Wirehouse: you are an employee.', 'font-family="' + SANS + '" font-size="24" fill="#253237"');
    s += t(x0 + 34, py + 120, 'Supported independence: you own a business.', 'font-family="' + SANS + '" font-size="24" font-weight="700" fill="#134F5C"');
    // footnotes
    var fy = py + 196;
    var be = c.breakeven !== null && c.breakeven > 0 && c.breakeven <= 100 ? ' Cash evens out at a ' + pct(Math.round(c.breakeven * 10) / 10) + ' payout.' : '';
    s += t(x0, fy, 'Before taxes. Checks fixed on day-one revenue.' + be, 'font-family="' + SANS + '" font-size="15" fill="#253237"');
    s += t(x0, fy + 24, 'Business value on year-' + c.N + ' revenue of ' + money2(c.lastRev) + '. Your inputs, not any firm’s terms.', 'font-family="' + SANS + '" font-size="15" fill="#253237"');
    s += '<rect y="' + (H - 64) + '" width="' + W + '" height="64" fill="#134F5C"/>';
    s += t(x0, H - 24, 'Matthew Curran', 'font-family="' + SERIF + '" font-size="24" fill="#FFFFFF"');
    s += t(W - x0, H - 25, 'For illustration and discussion only. Not an offer.', 'font-family="' + SANS + '" font-size="15" fill="#DEE7E5" text-anchor="end"');
    return s + '</svg>';
  }

  function lineSvg(c) {
    var W = 720, H = 440, l = 92, r = 28, top = 40, bot = 70, N = c.N;
    var pw = W - l - r, ph = H - top - bot;
    var maxY = Math.max(c.whCum[N], c.siCum[N]) * 1.05 || 1;
    function X(i) { return l + pw * i / N; }
    function Y(val) { return top + ph - ph * Math.max(0, val) / maxY; }
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' +
      esc('Cumulative cash by year. ' + (c.cross !== null && c.cross <= N ? 'Supported independence catches up in year ' + c.cross + '.' : 'Supported independence does not catch up within ' + N + ' years.')) + '">';
    s += '<rect width="' + W + '" height="' + H + '" fill="#FFFFFF"/>';
    for (var gI = 0; gI <= 4; gI++) {
      var gv = maxY * gI / 4, gy = Y(gv);
      s += '<line x1="' + l + '" y1="' + gy + '" x2="' + (W - r) + '" y2="' + gy + '" stroke="#DEE7E5" stroke-width="1"/>';
      s += t(l - 10, gy + 5, money(gv), 'font-family="' + SANS + '" font-size="15" fill="#5F6F73" text-anchor="end"');
    }
    var step = N > 10 ? 3 : (N > 6 ? 2 : 1);
    for (var i = 0; i <= N; i += step) s += t(X(i), H - bot + 26, i === 0 ? 'Day 1' : 'Yr ' + i, 'font-family="' + SANS + '" font-size="15" fill="#5F6F73" text-anchor="middle"');
    function path(arr) { var d = ''; for (var i = 0; i <= N; i++) d += (i ? ' L' : 'M') + X(i).toFixed(1) + ' ' + Y(arr[i]).toFixed(1); return d; }
    s += '<path d="' + path(c.whCum) + '" fill="none" stroke="#134F5C" stroke-width="4" stroke-dasharray="10 6"/>';
    s += '<path d="' + path(c.siCum) + '" fill="none" stroke="#73A69F" stroke-width="5"/>';
    if (c.cross !== null && c.cross > 0 && c.cross <= N) {
      var cx = X(c.cross), cy = Y(c.siCum[c.cross]);
      s += '<circle cx="' + cx + '" cy="' + cy + '" r="11" fill="none" stroke="#134F5C" stroke-width="3"/>';
      var anchor = c.cross > N * 0.7 ? 'end' : 'start', dx = anchor === 'end' ? -16 : 16;
      s += t(cx + dx, cy + 34, 'Catches up in year ' + c.cross, 'font-family="' + SANS + '" font-size="16" font-weight="700" fill="#134F5C" text-anchor="' + anchor + '"');
    }
    var ly = H - 14;
    s += '<line x1="' + l + '" y1="' + (ly - 6) + '" x2="' + (l + 34) + '" y2="' + (ly - 6) + '" stroke="#134F5C" stroke-width="4" stroke-dasharray="10 6"/>' + t(l + 44, ly, 'Wirehouse cash', 'font-family="' + SANS + '" font-size="15" fill="#253237"');
    s += '<line x1="' + (l + 220) + '" y1="' + (ly - 6) + '" x2="' + (l + 254) + '" y2="' + (ly - 6) + '" stroke="#73A69F" stroke-width="5"/>' + t(l + 264, ly, 'Supported independence cash', 'font-family="' + SANS + '" font-size="15" fill="#253237"');
    return s + '</svg>';
  }

  function render() {
    var r = read(), v = r.v, c = compute(v);
    var h = '';
    if (r.bad.length) h += '<p class="tool-error" role="alert">Check ' + r.bad.join(', ') + '. Until then the chart uses the starting value for ' + (r.bad.length > 1 ? 'those fields' : 'that field') + '.</p>';
    var diff = c.si - c.wh;
    var cashLine = Math.abs(diff) < c.wh * 0.02 ? 'the cash is about even: ' + money(c.si) + ' in independence against ' + money(c.wh) + ' at the wirehouse'
      : (diff > 0 ? 'independence pays ' + money(diff) + ' more in cash' : 'the wirehouse pays ' + money(-diff) + ' more in cash');
    h += '<h2>Over ' + c.N + ' years, ' + cashLine + '. The business you own adds ' + money(c.bizLo) + (c.bizHi > c.bizLo ? ' to ' + money(c.bizHi) : '') + '.</h2>';
    h += '<figure class="tool-figure" id="cmp-figure">' + barsSvg(v, c) + '</figure>';
    h += '<p class="tool-note"><strong>For illustration and discussion only.</strong> Simplified, pre-tax math on the numbers you entered. Not an offer, not a quote of any firm’s terms, and not advice.</p>';
    h += '<h3>When does the cash catch up?</h3>';
    if (c.cross === 0) h += '<p>On your numbers, independence is ahead from day one.</p>';
    else if (c.cross !== null && c.cross <= c.N) h += '<p>The wirehouse check puts you ahead on day one. On your numbers, the higher payout in independence catches up in <strong>year ' + c.cross + '</strong>, and the lead grows from there.</p>';
    else if (c.cross !== null) h += '<p>On your numbers, the cash catches up in year ' + c.cross + ', after the ' + c.N + ' years shown, if the book keeps growing at the same rate.</p>';
    else h += '<p>On your numbers, the cash from independence does not catch up within 30 years. Usually that means the payout after your own expenses is close to the wirehouse payout. It is worth asking what support you are paying for.</p>';
    h += '<figure class="tool-figure" id="cmp-line">' + lineSvg(c) + '</figure>';
    h += '<h3>What sits behind these numbers</h3><ul>';
    if (c.breakeven !== null && c.breakeven > 0 && c.breakeven <= 100) h += '<li>Cash from the two paths evens out at a <strong>' + pct(Math.round(c.breakeven * 10) / 10) + ' payout</strong> in independence' + (v.siExp > 0 ? ' (before your ' + pct(v.siExp) + ' of expenses)' : '') + '. Supported-independence payouts commonly run from 65% to 90%, depending on how much support you choose.</li>';
    h += '<li>The wirehouse check is usually a forgivable loan paid over 8 to 12 years. Leave early and you may owe part of it back. Back-end bonuses tied to growth targets are not included here.</li>';
    h += '<li>Your revenue grows ' + pct(v.growth) + ' a year, from ' + money(v.rev) + ' to ' + money2(c.lastRev) + ' in year ' + c.N + ', and every client follows you in both paths. In real moves, some clients do not.</li>';
    h += '<li>In independence you own the business. Its value here is ' + v.multLo + 'x to ' + v.multHi + 'x your year-' + c.N + ' revenue, a common range for advisory practices, not a promise of what a buyer would pay.</li>';
    h += '<li>Ownership is more than a number. It is who decides how your clients are served, who you hire and when and how you leave.</li></ul>';
    h += '<p>The check is real money, and for some advisors the wirehouse is the right answer. The point is to see both offers with your own numbers before anyone shows you theirs.</p>';
    h += '<div class="tool-actions">' +
      '<a class="btn btn--primary" href="https://calendly.com/grnshoreline" target="_blank" rel="noopener noreferrer">Walk through your numbers with Matt</a>' +
      '<button type="button" class="btn btn--secondary" id="cmp-save">Save this chart as an image</button>' +
      '<a class="btn btn--ghost" href="./ownership-spectrum.html">Find your place on the Ownership Spectrum</a></div>';
    out.innerHTML = h;
    document.getElementById('cmp-save').addEventListener('click', function () {
      window.GRNTools.saveSvg(document.querySelector('#cmp-figure svg'), 'wirehouse-vs-independence.png');
    });
  }

  var timer;
  form.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(render, 250); });
  form.addEventListener('submit', function (e) { e.preventDefault(); render(); });
  var reset = document.getElementById('cmp-reset');
  if (reset) reset.addEventListener('click', function () {
    Object.keys(DEFAULTS).forEach(function (k) { form.elements[k].value = DEFAULTS[k]; });
    render();
  });
  render();
})();
