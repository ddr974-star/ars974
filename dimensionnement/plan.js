/* Plan d'implantation : dessine la parcelle en SVG à partir des valeurs et du résultat du calcul.
   Les rampes suivent la longueur (horizontale), la conduite mère longe la largeur (verticale). */
(function (racine) {
  'use strict';

  var COULEURS_POSTES = ['#2F6B3A', '#1F6FA3', '#9A5A08', '#7B3FA0', '#B0382F', '#3E8E8A', '#6B6B1F', '#C2185B'];
  var MAX_POINTS = 4000; // au-delà, on dessine les lignes sans chaque goutteur

  function f(n, d) { return Number(n).toFixed(d === undefined ? 1 : d).replace('.', ','); }

  /* e : valeurs (longueur, largeur, ecartArroseur, ecartRampe, portee, alimentationMilieu, distanceBorne, denivele)
     r : résultat de Dim.dimensionner
     opts : { portees: bool } */
  function dessinerPlan(e, r, mode, opts) {
    opts = opts || {};
    var L = Math.max(e.longueur, 1), W = Math.max(e.largeur, 1);
    var ea = e.ecartArroseur, el = e.ecartRampe;
    var mg = { g: 92, d: 24, h: 44, b: 56 };   // marges en px du dessin
    var VW = 640, HMAX = 760;
    var s = (VW - mg.g - mg.d) / L;
    if (W * s > HMAX) s = HMAX / W;
    var largeurDessin = L * s, hauteurDessin = W * s;
    var VH = hauteurDessin + mg.h + mg.b;
    var x0 = mg.g, y0 = mg.h;
    function X(m) { return x0 + m * s; }
    function Y(m) { return y0 + m * s; }

    var o = [];
    o.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + VW + ' ' + Math.round(VH) + '" role="img" aria-label="Plan d\'implantation de la parcelle" font-family="Inter, Segoe UI, system-ui, sans-serif">');
    o.push('<defs><clipPath id="clip-parcelle"><rect x="' + x0 + '" y="' + y0 + '" width="' + largeurDessin + '" height="' + hauteurDessin + '"/></clipPath></defs>');
    // Parcelle
    o.push('<rect x="' + x0 + '" y="' + y0 + '" width="' + largeurDessin + '" height="' + hauteurDessin + '" fill="#EEF4E8" stroke="#14231A" stroke-width="2"/>');

    var nR = r.nbRampes, nA = r.arroseursParRampe, parPoste = r.rampesParPoste;
    var milieu = !!e.alimentationMilieu;
    var xMere = milieu ? L / 2 : 0;

    // Postes : bandes de fond
    for (var p = 0; p < r.postes; p++) {
      var i0 = p * parPoste, i1 = Math.min(nR, i0 + parPoste) - 1;
      if (i0 > i1) break;
      var ya = Math.max(0, (i0 + 0.5) * el - el / 2), yb = Math.min(W, (i1 + 0.5) * el + el / 2);
      var c = COULEURS_POSTES[p % COULEURS_POSTES.length];
      o.push('<rect x="' + x0 + '" y="' + Y(ya) + '" width="' + largeurDessin + '" height="' + Math.max(0, (yb - ya) * s) + '" fill="' + c + '" fill-opacity="0.07"/>');
      if (r.postes > 1) {
        o.push('<text x="' + (x0 - 8) + '" y="' + (Y((ya + yb) / 2) + 6) + '" text-anchor="end" font-size="17" font-weight="700" fill="' + c + '">P' + (p + 1) + '</text>');
      }
    }

    // Portées (aspersion, micro)
    var avecPortee = mode !== 'goutte' && opts.portees !== false && e.portee > 0;
    var nbPoints = nR * nA;
    var points = nbPoints <= MAX_POINTS;
    var rayon = mode === 'goutte' ? Math.max(1.2, Math.min(4, ea * s * 0.3)) : Math.max(2.5, Math.min(7, Math.min(ea, el) * s * 0.18));
    if (avecPortee) {
      o.push('<g clip-path="url(#clip-parcelle)" fill="#1F6FA3" fill-opacity="0.08" stroke="#1F6FA3" stroke-opacity="0.35" stroke-width="1">');
      for (var a = 0; a < nR; a++) for (var b = 0; b < nA; b++) {
        o.push('<circle cx="' + X((b + 0.5) * ea).toFixed(1) + '" cy="' + Y((a + 0.5) * el).toFixed(1) + '" r="' + (e.portee * s).toFixed(1) + '"/>');
      }
      o.push('</g>');
    }

    // Rampes et arroseurs
    for (var i = 0; i < nR; i++) {
      var y = Y((i + 0.5) * el);
      var col = COULEURS_POSTES[Math.floor(i / parPoste) % COULEURS_POSTES.length];
      var xFin = X(Math.min(L, (nA - 0.5) * ea + (mode === 'goutte' ? ea / 2 : 0)));
      o.push('<line x1="' + X(milieu ? 0 : xMere) + '" y1="' + y + '" x2="' + xFin + '" y2="' + y + '" stroke="' + col + '" stroke-width="' + (mode === 'goutte' ? 1.5 : 2.5) + '"/>');
      if (points) {
        o.push('<g fill="' + col + '">');
        for (var j = 0; j < nA; j++) {
          o.push('<circle cx="' + X((j + 0.5) * ea).toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + rayon.toFixed(1) + '"/>');
        }
        o.push('</g>');
      }
    }

    // Conduite mère
    var xm = X(xMere);
    o.push('<line x1="' + xm + '" y1="' + Y(0) + '" x2="' + xm + '" y2="' + Y(W) + '" stroke="#14231A" stroke-width="6" stroke-linecap="round"/>');
    // Liaison borne -> parcelle (coin bas gauche)
    var yb2 = Y(W);
    var xBorne = 26, yBorne = yb2 + 30;
    o.push('<path d="M' + xBorne + ' ' + yBorne + ' H' + (milieu ? xm : x0) + ' V' + yb2 + '" fill="none" stroke="#14231A" stroke-width="6" stroke-dasharray="' + (e.distanceBorne > 0 ? '12 7' : 'none') + '" stroke-linejoin="round"/>');
    o.push('<rect x="' + (xBorne - 13) + '" y="' + (yBorne - 13) + '" width="26" height="26" rx="5" fill="#9A5A08"/>');
    o.push('<text x="' + xBorne + '" y="' + (yBorne + 5) + '" text-anchor="middle" font-size="15" font-weight="700" fill="#fff">B</text>');
    var txtBorne = 'Borne · ' + f(e.distanceBorne, 0) + ' m · dénivelé ' + (e.denivele > 0 ? '+' : '') + f(e.denivele, 1) + ' m · ' + r.tubeMere.nom.replace('PE100 PN10 ', 'PE ');
    o.push('<text x="' + (xBorne + 22) + '" y="' + (yBorne + 22) + '" font-size="15" fill="#14231A">' + txtBorne + '</text>');

    // Cotes générales
    o.push('<g font-size="16" fill="#14231A" stroke="#566A5B">');
    o.push('<line x1="' + x0 + '" y1="' + (y0 - 18) + '" x2="' + (x0 + largeurDessin) + '" y2="' + (y0 - 18) + '" stroke-width="1"/>');
    o.push('<text x="' + (x0 + largeurDessin / 2) + '" y="' + (y0 - 24) + '" text-anchor="middle" stroke="none" font-weight="600">Longueur ' + f(L, 0) + ' m · ' + nA + ' ' + (mode === 'goutte' ? 'goutteurs' : 'arroseurs') + ' par ' + (mode === 'goutte' ? 'ligne' : 'rampe') + '</text>');
    var xc = r.postes > 1 ? x0 - 40 : x0 - 18;
    o.push('<line x1="' + xc + '" y1="' + y0 + '" x2="' + xc + '" y2="' + (y0 + hauteurDessin) + '" stroke-width="1"/>');
    o.push('<text transform="translate(' + (xc - 8) + ' ' + (y0 + hauteurDessin / 2) + ') rotate(-90)" text-anchor="middle" stroke="none" font-weight="600">Largeur ' + f(W, 0) + ' m · ' + nR + ' ' + (mode === 'goutte' ? 'lignes' : 'rampes') + '</text>');
    o.push('</g>');

    // Cotes d'écartement sur le premier arroseur en haut à droite, si la place le permet
    if (nA >= 2 && nR >= 2 && ea * s >= 26 && el * s >= 26) {
      var cx1 = X((nA - 1.5) * ea), cx2 = X((nA - 0.5) * ea), cy1 = Y(0.5 * el), cy2 = Y(1.5 * el);
      o.push('<g stroke="#B0382F" fill="#B0382F" font-size="14" font-weight="700">');
      o.push('<line x1="' + cx1 + '" y1="' + (cy1 - 10) + '" x2="' + cx2 + '" y2="' + (cy1 - 10) + '" stroke-width="1.5"/>');
      o.push('<text x="' + ((cx1 + cx2) / 2) + '" y="' + (cy1 - 15) + '" text-anchor="middle" stroke="none" paint-order="stroke">' + f(ea, ea < 1 ? 2 : 1) + ' m</text>');
      o.push('<line x1="' + (cx2 + 10) + '" y1="' + cy1 + '" x2="' + (cx2 + 10) + '" y2="' + cy2 + '" stroke-width="1.5"/>');
      o.push('<text x="' + (cx2 + 6) + '" y="' + ((cy1 + cy2) / 2 + 5) + '" text-anchor="end" stroke="none">' + f(el, el < 1 ? 2 : 1) + ' m</text>');
      o.push('</g>');
    }
    o.push('</svg>');

    var note = [];
    note.push('Premier ' + (mode === 'goutte' ? 'goutteur' : 'arroseur') + ' et première ' + (mode === 'goutte' ? 'ligne' : 'rampe') + ' à ' + f(ea / 2, 2) + ' m et ' + f(el / 2, 2) + ' m du bord (demi-écartement).');
    if (!points) note.push('Les ' + nbPoints.toLocaleString('fr-FR') + ' goutteurs ne sont pas tous dessinés : seules les lignes apparaissent.');
    if (milieu) note.push('Conduite mère au milieu de la parcelle : chaque rampe part des deux côtés.');
    return { svg: o.join(''), note: note.join(' ') };
  }

  var P = { dessinerPlan: dessinerPlan, COULEURS_POSTES: COULEURS_POSTES };
  if (typeof module !== 'undefined' && module.exports) module.exports = P;
  else racine.Plan = P;
})(this);
