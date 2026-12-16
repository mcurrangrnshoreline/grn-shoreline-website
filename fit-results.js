// fit-results.js: after someone finishes the Fit Check, show a thank-you with the
// Foundational Principles download, plus the wirehouse vs. independence calculator
// for wirehouse advisors who are exploring or have decided to move.
// Answers are read in the visitor's own browser only. Nothing is stored or sent.
(function () {
  'use strict';

  var FORM_ID = 'peLjxB';

  // Every string inside a value, however deeply nested.
  function collectStrings(value, out) {
    if (value == null) return out;
    if (typeof value === 'string' || typeof value === 'number') {
      out.push(String(value));
    } else if (Array.isArray(value)) {
      value.forEach(function (v) { collectStrings(v, out); });
    } else if (typeof value === 'object') {
      Object.keys(value).forEach(function (k) { collectStrings(value[k], out); });
    }
    return out;
  }

  // The chosen answer's text. Tally may send option labels, option ids, or both;
  // when it sends ids and lists the field's options, the ids are mapped to labels.
  function answerText(field) {
    var picked = collectStrings(field && field.answer, []);
    var options = (field && (field.options || (field.answer && field.answer.options))) || [];
    if (Array.isArray(options) && options.length) {
      var labels = {};
      options.forEach(function (o) {
        if (o && o.id != null) labels[String(o.id)] = String(o.text || o.label || o.value || '');
      });
      picked = picked.map(function (s) { return labels[s] || s; });
    }
    return picked.join(' | ').toLowerCase();
  }

  function answerFor(fields, titlePattern) {
    for (var i = 0; i < fields.length; i++) {
      if (fields[i] && titlePattern.test(String(fields[i].title || ''))) return answerText(fields[i]);
    }
    return '';
  }

  // Wirehouse advisors who are exploring or have decided to move, and not
  // those staying or already signed.
  function wantsCalculator(fields) {
    var work = answerFor(fields, /where do you work/i);
    var stage = answerFor(fields, /where are you in the decision/i);
    var atWirehouse = /wirehouse/.test(work);
    var weighing = /exploring|decided to move|choosing where|weighing a move/.test(stage);
    var staying = /staying|current seat/.test(stage);
    var signed = /signed/.test(stage);
    return atWirehouse && weighing && !staying && !signed;
  }

  function show(withCalculator) {
    var panel = document.getElementById('fit-results');
    if (!panel || !panel.hidden) return;
    var calc = document.getElementById('fit-results-calculator');
    if (calc) calc.hidden = !withCalculator;
    panel.classList.toggle('fit-results--two', !!withCalculator);
    panel.hidden = false;
    var embed = document.querySelector('.form-embed');
    if (embed && embed.scrollIntoView) embed.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function parse(data) {
    if (typeof data === 'string') {
      if (data.indexOf('Tally.FormSubmitted') === -1) return null;
      try { return JSON.parse(data); } catch (err) { return null; }
    }
    return data && typeof data === 'object' ? data : null;
  }

  window.addEventListener('message', function (e) {
    if (e.origin !== 'https://tally.so') return;
    var msg = parse(e.data);
    if (!msg || msg.event !== 'Tally.FormSubmitted') return;
    var payload = msg.payload || {};
    if (payload.formId && payload.formId !== FORM_ID) return;
    show(wantsCalculator(Array.isArray(payload.fields) ? payload.fields : []));
  });

  // Exposed for testing only.
  window.GRNFitResults = { wantsCalculator: wantsCalculator, show: show };
})();
