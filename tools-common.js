/* GRN Shoreline tools: shared helpers. Nothing here sends data anywhere. */
(function () {
  'use strict';
  function saveSvg(svg, filename) {
    if (!svg) return;
    var vb = svg.viewBox.baseVal, scale = 2;
    var str = new XMLSerializer().serializeToString(svg);
    if (str.indexOf('xmlns=') === -1) str = str.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    var img = new Image();
    img.onload = function () {
      var c = document.createElement('canvas');
      c.width = vb.width * scale; c.height = vb.height * scale;
      var ctx = c.getContext('2d');
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      c.toBlob(function (blob) {
        if (!blob) return;
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = filename;
        document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      }, 'image/png');
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(str);
  }
  window.GRNTools = { saveSvg: saveSvg };
})();
