/* GRN Shoreline: Ownership Spectrum self-rating.
   Runs entirely in the browser. Nothing the visitor enters is sent or stored. */
(function () {
  'use strict';

  var COLS = [
    { name: ['Private bank'], sub: ['Bank employee'], role: 'Producer',
      what: "The bank's balance sheet behind every client.",
      own: 'Your clients. Many first came from the bank.',
      build: 'Ties to the bankers who send you clients.',
      q: 'How much of my book does the bank really own?',
      fill: '#EDF5F3', ink: '#134F5C' },
    { name: ['National wirehouse'], sub: ['Employee, large firm'], role: 'Producer',
      what: 'Big brand, broad platform, and a deal to move.',
      own: 'Your clients. The firm owns brand and platform.',
      build: 'New credit, trust, and service partners.',
      q: 'Will my clients see this move as worth it?',
      fill: '#D6E6E3', ink: '#134F5C' },
    { name: ['Regional firm'], sub: ['Employee, smaller firm'], role: 'Producer, with more say',
      what: 'Closer leadership, and often more freedom.',
      own: 'Your clients, and more say in how you serve them.',
      build: 'Ties to the leaders who can say yes.',
      q: 'Will this firm still be independent in five years?',
      fill: '#B4D2CD', ink: '#134F5C' },
    { name: ['Independent', 'broker-dealer'], sub: ['Independent contractor'], role: 'Producer, learning to own',
      what: 'Your own office. The broker-dealer supervises.',
      own: 'Your book, your office, and your costs.',
      build: 'Staff, space, and your own lending help.',
      q: 'Do I want to run a small business?',
      fill: '#8DBAB3', ink: '#123F49' },
    { name: ['Supported', 'independence'], sub: ["Your firm, a partner's", 'back office'], role: 'Business owner',
      what: 'Your own firm. A partner runs the back office.',
      own: 'Your brand, and usually most of the equity.',
      build: 'A team you lead, and a partner you trust.',
      q: 'Who decides when we disagree?',
      fill: '#2F7069', ink: '#FFFFFF' },
    { name: ['Standalone RIA'], sub: ['Fully independent'], role: 'Enterprise leader',
      what: 'You register your firm and pick your custodian.',
      own: 'All of it, including compliance and risk.',
      build: 'Leadership, operations, and a succession plan.',
      q: 'Can my family carry this risk with me?',
      fill: '#134F5C', ink: '#FFFFFF' }
  ];

  // v: position on the spectrum, 1 (most support) to 6 (most control).
  var QS = [
    { id: 'fix', topic: 'who handles problems',
      text: 'When a trade breaks, a compliance question comes up or the technology fails, who do you want handling it?',
      opts: [
        ['The firm, start to finish. I would rather spend my time with clients.', 1],
        ['The firm, but I want a say in how it gets done.', 2.5],
        ["A partner's back office, with me setting the priorities.", 4.8],
        ['Me and my own team. I want to own the fix.', 6]
      ] },
    { id: 'ops', topic: 'running the business',
      text: 'Payroll, leases, vendors and hiring: how much of that do you want on your plate?',
      opts: [
        ['None of it. Keep it off my desk.', 1],
        ['A little, if someone helps.', 3],
        ['I would run it, with a partner doing the heavy lifting.', 4.8],
        ["All of it. That's part of building something.", 6]
      ] },
    { id: 'brand', topic: 'the brand behind you',
      text: 'How much does a big brand behind you matter to your clients?',
      opts: [
        ['A lot. The name on the door earns trust.', 1.5],
        ['It helps, but our relationship matters more.', 3],
        ['Very little. My clients hire me, not the logo.', 5],
        ['I want my own name to become the brand.', 6]
      ] },
    { id: 'equity', topic: 'ownership',
      text: 'How much of the business do you want to own?',
      opts: [
        ["None. I'd rather be paid well for producing.", 1.5],
        ['I want a say, not a balance sheet.', 3],
        ['My book and my costs, at least.', 4],
        ['Most of the equity, with a partner behind me.', 5],
        ['All of it, including the risk.', 6]
      ] },
    { id: 'money', topic: 'how you want to be paid',
      text: 'Which kind of money appeals to you more?',
      opts: [
        ['A big check now and a steady paycheck.', 1.8],
        ['Some of each.', 3.5],
        ['A higher payout every year, even with a smaller check.', 5],
        ['Building enterprise value I can sell someday.', 6]
      ] },
    { id: 'clients', topic: 'where clients come from',
      text: 'Where do most of your new clients come from?',
      opts: [
        ['Referrals from inside my firm or bank.', 1],
        ['Partly the firm, partly my own network.', 3],
        ['Almost entirely my own network and referrals.', 5]
      ] },
    { id: 'platform', topic: 'platform and client experience',
      text: 'How much control do you want over the investment platform, technology and client experience?',
      opts: [
        ["I'm happy with what my firm provides.", 1.5],
        ['More choice, inside a strong platform.', 3.5],
        ['I choose most of it, and someone helps run it.', 5],
        ['I choose and run all of it.', 6]
      ] },
    { id: 'exit', topic: 'retiring or selling',
      text: 'When you think about retiring or selling, who should decide how and when?',
      opts: [
        ["My firm's program works for me.", 2],
        ["I'd like options, with the firm's help.", 3.5],
        ['I decide, and I want buyers competing.', 5.5]
      ] }
  ];

  var TODAY = { id: 'today', text: 'Where do you work today?',
    opts: COLS.map(function (c, i) { return [c.name.join(' '), i + 1]; })
      .concat([['Somewhere else', 0]]) };

  var form = document.getElementById('os-form');
  var out = document.getElementById('os-result');
  if (!form || !out) return;

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function wrap(text, max) {
    var words = String(text).split(' '), lines = [], line = '';
    words.forEach(function (w) {
      if ((line + ' ' + w).trim().length > max && line) { lines.push(line); line = w; }
      else { line = (line + ' ' + w).trim(); }
    });
    if (line) lines.push(line);
    return lines;
  }

  function fieldset(q, n, total) {
    var h = '<fieldset class="tool-q" data-q="' + q.id + '"><legend><span class="tool-q-num">Question ' + n + ' of ' + total + '</span>' + esc(q.text) + '</legend>';
    q.opts.forEach(function (o, i) {
      var id = 'os-' + q.id + '-' + i;
      h += '<label class="tool-option" for="' + id + '"><input type="radio" id="' + id + '" name="' + q.id + '" value="' + i + '"><span>' + esc(o[0]) + '</span></label>';
    });
    return h + '</fieldset>';
  }

  var all = [TODAY].concat(QS);
  var html = '';
  all.forEach(function (q, i) { html += fieldset(q, i + 1, all.length); });
  html += '<p class="tool-error" id="os-error" role="alert" hidden></p>';
  html += '<div class="tool-actions"><button type="submit" class="btn btn--primary">Show my spectrum</button></div>';
  form.innerHTML = html;

  var SERIF = "Fraunces, Georgia, 'Times New Roman', serif";
  var SANS = "Arial, 'Helvetica Neue', Helvetica, 'Liberation Sans', sans-serif";

  function t(x, y, s, attrs) {
    return '<text x="' + x + '" y="' + y + '" ' + (attrs || '') + '>' + esc(s) + '</text>';
  }

  function svgWide(r) {
    var W = 1200, H = 700, x0 = 48, gap = 8, cw = (W - 2 * x0 - 5 * gap) / 6, cy = 236, ch = 124;
    function cx(v) { return x0 + cw / 2 + (v - 1) * (cw + gap); }
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' +
      esc('Your Ownership Spectrum. Your answers point to ' + r.fit.name.join(' ') + (r.today ? '. You work today at: ' + r.today.name.join(' ') : '') + '. For illustration and discussion only.') + '">';
    s += '<rect width="' + W + '" height="' + H + '" fill="#FFFFFF"/><rect width="' + W + '" height="10" fill="#73A69F"/>';
    s += t(x0, 54, 'GRN SHORELINE', 'font-family="' + SANS + '" font-size="14" font-weight="700" letter-spacing="4" fill="#154D58"');
    s += t(x0, 102, 'Your Ownership Spectrum', 'font-family="' + SERIF + '" font-size="40" fill="#134F5C"');
    s += t(x0, 134, 'Where your answers place you, from employee to owner.', 'font-family="' + SANS + '" font-size="17" fill="#253237"');
    // marker for the answers
    var mx = cx(r.score);
    s += t(mx, 172, 'Your answers', 'font-family="' + SANS + '" font-size="15" font-weight="700" fill="#134F5C" text-anchor="middle"');
    s += '<circle cx="' + mx + '" cy="196" r="13" fill="#134F5C" stroke="#FFFFFF" stroke-width="3"/>';
    s += '<path d="M' + (mx - 11) + ' 210 L' + (mx + 11) + ' 210 L' + mx + ' 228 Z" fill="#134F5C"/>';
    COLS.forEach(function (c, i) {
      var x = x0 + i * (cw + gap);
      if (i === r.fitIdx) s += '<rect x="' + (x - 5) + '" y="' + (cy - 5) + '" width="' + (cw + 10) + '" height="' + (ch + 10) + '" rx="6" fill="none" stroke="#134F5C" stroke-width="3"/>';
      s += '<rect x="' + x + '" y="' + cy + '" width="' + cw + '" height="' + ch + '" fill="' + c.fill + '"/>';
      var y = cy + 30;
      c.name.forEach(function (l) { s += t(x + 12, y, l, 'font-family="' + SANS + '" font-size="17" font-weight="700" fill="' + c.ink + '"'); y += 21; });
      y += 2;
      c.sub.forEach(function (l) { s += t(x + 12, y, l, 'font-family="' + SANS + '" font-size="13" fill="' + c.ink + '"'); y += 17; });
    });
    var ay = cy + ch + 26;
    s += '<line x1="' + x0 + '" y1="' + ay + '" x2="' + (W - x0 - 4) + '" y2="' + ay + '" stroke="#253237" stroke-width="1.5"/>';
    s += '<path d="M' + (W - x0 - 12) + ' ' + (ay - 6) + ' L' + (W - x0) + ' ' + ay + ' L' + (W - x0 - 12) + ' ' + (ay + 6) + '" fill="none" stroke="#253237" stroke-width="1.5"/>';
    s += t(x0, ay + 22, 'More support from the firm', 'font-family="' + SANS + '" font-size="13" fill="#253237"');
    s += t(W - x0, ay + 22, 'More control, and more responsibility', 'font-family="' + SANS + '" font-size="13" fill="#253237" text-anchor="end"');
    if (r.todayIdx >= 0) {
      var tx = cx(r.todayIdx + 1), ty = ay + 36;
      s += '<path d="M' + (tx - 10) + ' ' + (ty + 16) + ' L' + (tx + 10) + ' ' + (ty + 16) + ' L' + tx + ' ' + ty + ' Z" fill="#FFFFFF" stroke="#154D58" stroke-width="2"/>';
      s += t(tx, ty + 36, 'Where you work today', 'font-family="' + SANS + '" font-size="14" font-weight="700" fill="#154D58" text-anchor="middle"');
    }
    var ry = 524, c = r.fit;
    s += '<line x1="' + x0 + '" y1="' + (ry - 30) + '" x2="' + (W - x0) + '" y2="' + (ry - 30) + '" stroke="#DEE7E5" stroke-width="1.5"/>';
    s += t(x0, ry, 'YOUR ANSWERS POINT TO', 'font-family="' + SANS + '" font-size="13" font-weight="700" letter-spacing="2" fill="#154D58"');
    s += t(x0, ry + 36, c.name.join(' '), 'font-family="' + SERIF + '" font-size="32" fill="#134F5C"');
    s += t(x0, ry + 64, 'Your role: ' + c.role, 'font-family="' + SANS + '" font-size="16" fill="#253237"');
    var qy = ry + 92;
    wrap('The hard question: ' + c.q, 60).forEach(function (l) {
      s += t(x0, qy, l, 'font-family="' + SERIF + '" font-size="17" font-style="italic" fill="#134F5C"'); qy += 22;
    });
    var rx = 640, yy = ry;
    s += t(rx, yy, 'WHAT YOU OWN', 'font-family="' + SANS + '" font-size="12" font-weight="700" letter-spacing="2" fill="#154D58"');
    yy += 22;
    wrap(c.own, 56).forEach(function (l) { s += t(rx, yy, l, 'font-family="' + SANS + '" font-size="16" fill="#253237"'); yy += 20; });
    yy += 12;
    s += t(rx, yy, 'WHAT YOU BUILD', 'font-family="' + SANS + '" font-size="12" font-weight="700" letter-spacing="2" fill="#154D58"');
    yy += 22;
    wrap(c.build, 56).forEach(function (l) { s += t(rx, yy, l, 'font-family="' + SANS + '" font-size="16" fill="#253237"'); yy += 20; });
    s += '<rect y="' + (H - 52) + '" width="' + W + '" height="52" fill="#134F5C"/>';
    s += t(x0, H - 19, 'Matthew Curran', 'font-family="' + SERIF + '" font-size="20" fill="#FFFFFF"');
    s += t(W - x0, H - 20, 'GRN Shoreline  ·  For illustration and discussion only. Not an offer or advice.', 'font-family="' + SANS + '" font-size="13" fill="#DEE7E5" text-anchor="end"');
    return s + '</svg>';
  }

  function svgTall(r) {
    var W = 720, x0 = 40, rx0 = 130, rw = W - rx0 - x0, rh = 100, gap = 10, top = 196;
    function cyv(v) { return top + rh / 2 + (v - 1) * (rh + gap); }
    var bottom = top + 6 * rh + 5 * gap;
    var H = bottom + 420;
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' +
      esc('Your Ownership Spectrum. Your answers point to ' + r.fit.name.join(' ') + (r.today ? '. You work today at: ' + r.today.name.join(' ') : '') + '. For illustration and discussion only.') + '">';
    s += '<rect width="' + W + '" height="' + H + '" fill="#FFFFFF"/><rect width="' + W + '" height="10" fill="#73A69F"/>';
    s += t(x0, 56, 'GRN SHORELINE', 'font-family="' + SANS + '" font-size="16" font-weight="700" letter-spacing="4" fill="#154D58"');
    s += t(x0, 106, 'Your Ownership Spectrum', 'font-family="' + SERIF + '" font-size="40" fill="#134F5C"');
    s += t(x0, 142, 'Where your answers place you.', 'font-family="' + SANS + '" font-size="20" fill="#253237"');
    s += t(rx0, top - 14, '↑ More support from the firm', 'font-family="' + SANS + '" font-size="17" fill="#253237"');
    COLS.forEach(function (c, i) {
      var y = top + i * (rh + gap);
      if (i === r.fitIdx) s += '<rect x="' + (rx0 - 5) + '" y="' + (y - 5) + '" width="' + (rw + 10) + '" height="' + (rh + 10) + '" rx="6" fill="none" stroke="#134F5C" stroke-width="3"/>';
      s += '<rect x="' + rx0 + '" y="' + y + '" width="' + rw + '" height="' + rh + '" fill="' + c.fill + '"/>';
      s += t(rx0 + 18, y + 40, c.name.join(' '), 'font-family="' + SANS + '" font-size="23" font-weight="700" fill="' + c.ink + '"');
      s += t(rx0 + 18, y + 72, c.sub.join(' '), 'font-family="' + SANS + '" font-size="18" fill="' + c.ink + '"');
      if (i === r.todayIdx) {
        var pw = 92, px = rx0 + rw - pw - 14, py = y + 14;
        s += '<rect x="' + px + '" y="' + py + '" width="' + pw + '" height="30" rx="15" fill="#FFFFFF" stroke="#154D58" stroke-width="2"/>';
        s += t(px + pw / 2, py + 21, 'Today', 'font-family="' + SANS + '" font-size="16" font-weight="700" fill="#154D58" text-anchor="middle"');
      }
    });
    s += t(rx0, bottom + 32, '↓ More control, and more responsibility', 'font-family="' + SANS + '" font-size="17" fill="#253237"');
    var my = cyv(r.score);
    s += '<circle cx="66" cy="' + my + '" r="34" fill="#134F5C"/>';
    s += t(66, my - 2, 'Your', 'font-family="' + SANS + '" font-size="15" font-weight="700" fill="#FFFFFF" text-anchor="middle"');
    s += t(66, my + 16, 'answers', 'font-family="' + SANS + '" font-size="15" font-weight="700" fill="#FFFFFF" text-anchor="middle"');
    s += '<path d="M100 ' + (my - 12) + ' L122 ' + my + ' L100 ' + (my + 12) + ' Z" fill="#134F5C"/>';
    var c = r.fit, y2 = bottom + 82;
    s += t(x0, y2, 'YOUR ANSWERS POINT TO', 'font-family="' + SANS + '" font-size="15" font-weight="700" letter-spacing="2" fill="#154D58"');
    s += t(x0, y2 + 42, c.name.join(' '), 'font-family="' + SERIF + '" font-size="36" fill="#134F5C"');
    s += t(x0, y2 + 76, 'Your role: ' + c.role, 'font-family="' + SANS + '" font-size="20" fill="#253237"');
    var yy = y2 + 116;
    s += t(x0, yy, 'WHAT YOU OWN', 'font-family="' + SANS + '" font-size="14" font-weight="700" letter-spacing="2" fill="#154D58"');
    yy += 26; wrap(c.own, 54).forEach(function (l) { s += t(x0, yy, l, 'font-family="' + SANS + '" font-size="20" fill="#253237"'); yy += 25; });
    yy += 10;
    wrap('The hard question: ' + c.q, 50).forEach(function (l) { s += t(x0, yy, l, 'font-family="' + SERIF + '" font-size="21" font-style="italic" fill="#134F5C"'); yy += 27; });
    s += '<rect y="' + (H - 60) + '" width="' + W + '" height="60" fill="#134F5C"/>';
    s += t(x0, H - 23, 'Matthew Curran', 'font-family="' + SERIF + '" font-size="22" fill="#FFFFFF"');
    s += t(W - x0, H - 24, 'For illustration and discussion only', 'font-family="' + SANS + '" font-size="15" fill="#DEE7E5" text-anchor="end"');
    return s + '</svg>';
  }

  var last = null;

  function score() {
    var missing = [], picks = {};
    all.forEach(function (q, i) {
      var el = form.querySelector('input[name="' + q.id + '"]:checked');
      var fs = form.querySelector('[data-q="' + q.id + '"]');
      if (!el) { missing.push(i + 1); fs.classList.add('tool-q--missing'); }
      else { fs.classList.remove('tool-q--missing'); picks[q.id] = q.opts[+el.value]; }
    });
    if (missing.length) return { missing: missing };
    var vals = QS.map(function (q) { return { q: q, text: picks[q.id][0], v: picks[q.id][1] }; });
    var avg = vals.reduce(function (a, b) { return a + b.v; }, 0) / vals.length;
    var fitIdx = Math.min(5, Math.max(0, Math.round(avg) - 1));
    var todayIdx = picks.today[1] - 1;
    return { score: avg, fitIdx: fitIdx, fit: COLS[fitIdx], todayIdx: todayIdx, today: todayIdx >= 0 ? COLS[todayIdx] : null, vals: vals };
  }

  function stepWord(n) { return n === 1 ? 'one step' : (['', 'one', 'two', 'three', 'four', 'five'][n] + ' steps'); }

  function render(r) {
    var narrow = (out.clientWidth || form.clientWidth) < 700;
    var c = r.fit, name = c.name.join(' ');
    var h = '<h2 id="os-heading" tabindex="-1">Your answers point to ' + esc(name) + '.</h2>';
    if (r.today) {
      var d = r.fitIdx - r.todayIdx;
      if (d === 0) h += '<p>That is where you work today. Your answers fit your seat, which is worth knowing. Staying put is always an option, and sometimes the best one.</p>';
      else if (d > 0) h += '<p>That is ' + stepWord(d) + ' toward ownership from where you work today (' + esc(r.today.name.join(' ')) + '). A gap like that is worth understanding before you look at any deal.</p>';
      else h += '<p>That is ' + stepWord(-d) + ' toward more support than where you work today (' + esc(r.today.name.join(' ')) + '). More ownership is not always the better answer.</p>';
    }
    h += '<figure class="tool-figure" id="os-figure">' + (narrow ? svgTall(r) : svgWide(r)) + '</figure>';
    h += '<p class="tool-note"><strong>For illustration and discussion only.</strong> This is a starting point for a conversation, not advice and not a recommendation of any firm.</p>';
    var sorted = r.vals.slice().sort(function (a, b) { return b.v - a.v; });
    var toControl = sorted.filter(function (x) { return x.v >= 4.5; }).slice(0, 2);
    var toSupport = sorted.slice().reverse().filter(function (x) { return x.v <= 2.5; }).slice(0, 2);
    h += '<h3>Why your marker sits here</h3><ul>';
    h += '<li>Your 8 answers average ' + r.score.toFixed(1) + ' on a scale where 1 is a private bank and 6 is a standalone RIA. That lands you closest to ' + esc(name) + '.</li>';
    if (toControl.length) h += '<li>Pulling you toward more control: ' + toControl.map(function (x) { return 'on ' + x.q.topic + ', you chose "' + esc(x.text.replace(/\.$/, '')) + '"'; }).join('; and ') + '.</li>';
    if (toSupport.length) h += '<li>Keeping you close to the firm: ' + toSupport.map(function (x) { return 'on ' + x.q.topic + ', you chose "' + esc(x.text.replace(/\.$/, '')) + '"'; }).join('; and ') + '.</li>';
    var spread = sorted[0].v - sorted[sorted.length - 1].v;
    if (spread >= 4) h += '<li>Your answers range widely, from "' + esc(sorted[sorted.length - 1].text) + '" to "' + esc(sorted[0].text) + '". That usually means a trade-off to think through, not a wrong answer.</li>';
    h += '</ul>';
    h += '<h3>What ' + esc(name) + ' means</h3><dl class="tool-facts">' +
      '<dt>Your role</dt><dd>' + esc(c.role) + '</dd>' +
      '<dt>What it is</dt><dd>' + esc(c.what) + '</dd>' +
      '<dt>What you own</dt><dd>' + esc(c.own) + '</dd>' +
      '<dt>What you build</dt><dd>' + esc(c.build) + '</dd>' +
      '<dt>The hard question</dt><dd><em>' + esc(c.q) + '</em></dd></dl>';
    h += '<p>Most advisors compare deals. The bigger choice is how much of the business you want to carry. If you would like to talk through what your result means for you, that conversation is confidential and costs nothing.</p>';
    h += '<div class="tool-actions">' +
      '<a class="btn btn--primary" href="https://calendly.com/grnshoreline" target="_blank" rel="noopener noreferrer">Talk it through with Matt</a>' +
      '<button type="button" class="btn btn--secondary" id="os-save">Save my spectrum as an image</button>' +
      '<a class="btn btn--ghost" href="./wirehouse-vs-independence.html">Run your own numbers next</a>' +
      '<button type="button" class="btn btn--ghost" id="os-reset">Start over</button></div>';
    out.innerHTML = h;
    out.hidden = false;
    document.getElementById('os-save').addEventListener('click', function () {
      window.GRNTools.saveSvg(document.querySelector('#os-figure svg'), 'my-ownership-spectrum.png');
    });
    document.getElementById('os-reset').addEventListener('click', function () {
      form.reset(); out.hidden = true; out.innerHTML = ''; last = null;
      form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  form.addEventListener('change', function (e) {
    var fs = e.target.closest && e.target.closest('.tool-q--missing');
    if (fs) fs.classList.remove('tool-q--missing');
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var r = score(), err = document.getElementById('os-error');
    if (r.missing) {
      err.textContent = 'Please answer question' + (r.missing.length > 1 ? 's ' : ' ') + r.missing.join(', ') + ' to see your spectrum.';
      err.hidden = false;
      form.querySelector('.tool-q--missing').scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    err.hidden = true;
    last = r;
    render(r);
    var hd = document.getElementById('os-heading');
    hd.scrollIntoView({ behavior: 'smooth', block: 'start' });
    hd.focus({ preventScroll: true });
  });

  var rt;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () {
      if (!last) return;
      var fig = document.getElementById('os-figure');
      if (fig) fig.innerHTML = out.clientWidth < 700 ? svgTall(last) : svgWide(last);
    }, 200);
  });
})();
