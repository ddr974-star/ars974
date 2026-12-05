/* Données des arroseurs.
   - Goutteurs : repris du catalogue de la boutique (../boutique/produits.js) quand il est chargé,
     complétés par des gaines à goutteurs intégrés.
   - Asperseurs et micro-asperseurs : valeurs indicatives de fonctionnement courantes,
     à vérifier sur la fiche du fabricant. Chaque valeur reste réglable au curseur.
   Unités : debit en L/h, pression en bar, portee en m (rayon arrosé). */
(function (racine) {
  'use strict';

  /* Débit d'une buse d'asperseur (orifice) : q = Cd × S × √(2gH). */
  function debitBuse(diamMm, pBar) {
    var s = Math.PI * Math.pow(diamMm / 1000, 2) / 4;
    var h = pBar / 0.0981;
    return Math.round(0.95 * s * Math.sqrt(2 * 9.81 * h) * 3600 * 1000 / 10) * 10; // L/h arrondi à 10
  }

  function asperseur(nom, buse, p, portee, ecart) {
    return { id: 'asp-' + nom.replace(/\W+/g, '-').toLowerCase(), nom: nom, debit: debitBuse(buse, p), pression: p, portee: portee, ecart: ecart, source: 'Valeur indicative (buse ' + String(buse).replace('.', ',') + ' mm)' };
  }

  var ASPERSION = [
    asperseur('Asperseur à impact 1/2" · buse 3,5 mm', 3.5, 3, 12, 12),
    asperseur('Asperseur à impact 1/2" · buse 4 mm', 4, 3, 13, 12),
    asperseur('Asperseur à impact 1/2" · buse 4,5 mm', 4.5, 3, 13.5, 12),
    asperseur('Asperseur à impact 3/4" · buse 5 mm', 5, 3.5, 15, 18),
    asperseur('Asperseur à impact 3/4" · buse 6 mm', 6, 3.5, 17, 18),
    asperseur('Asperseur à impact 1" · buse 7 mm', 7, 4, 19, 24),
    asperseur('Asperseur à impact 1" · buse 8 mm', 8, 4, 21, 24),
    { id: 'turbine-escamotable', nom: 'Turbine escamotable 1/2" (jardin)', debit: 500, pression: 2.5, portee: 9, ecart: 9, source: 'Valeur indicative' }
  ];

  var MICRO = [
    { id: 'micro-35', nom: 'Micro-asperseur 35 L/h', debit: 35, pression: 1.5, portee: 2.5, ecart: 3, source: 'Valeur indicative' },
    { id: 'micro-50', nom: 'Micro-asperseur 50 L/h', debit: 50, pression: 1.5, portee: 3, ecart: 3.5, source: 'Valeur indicative' },
    { id: 'micro-70', nom: 'Micro-asperseur 70 L/h', debit: 70, pression: 2, portee: 3.5, ecart: 4, source: 'Valeur indicative' },
    { id: 'micro-90', nom: 'Micro-asperseur 90 L/h', debit: 90, pression: 2, portee: 4, ecart: 5, source: 'Valeur indicative' },
    { id: 'micro-120', nom: 'Micro-asperseur 120 L/h', debit: 120, pression: 2, portee: 4.5, ecart: 5, source: 'Valeur indicative' },
    { id: 'micro-160', nom: 'Micro-asperseur 160 L/h', debit: 160, pression: 2, portee: 5, ecart: 6, source: 'Valeur indicative' },
    { id: 'micro-250', nom: 'Micro-asperseur 250 L/h', debit: 250, pression: 2, portee: 6, ecart: 7, source: 'Valeur indicative' }
  ];

  /* Hadar 7110 NaanDanJain (micro-asperseur modulaire : buse + insert) : débits à 2 bar et couleurs de la fiche technique
     NaanDanJain (11 buses), diamètres mouillés du catalogue France Arrosage 2026 (p. 157).
     Plage de service 1,5 à 3 bar ; filtration 130 µ jusqu'à 1,2 mm, 200 µ à partir de 1,3 mm.
     Les autres pressions sont calculées en √P, diamètre gardé constant. */
  function hadar(buse, q2, d2, note) {
    var t = [1.5, 2, 2.5, 3].map(function (p) { return [p, Math.round(q2 * Math.sqrt(p / 2)), d2]; });
    return { id: 'hadar-7110-' + buse.split(' mm')[0].replace(',', '-') + '-mm', nom: 'Hadar 7110 · buse ' + buse, groupe: 'NaanDanJain Hadar 7110 (micro)',
      debit: q2, pression: 2, portee: d2 / 2, ecart: Math.round(d2 * 0.5 * 2) / 2, table: t,
      source: 'Fiche NaanDanJain et catalogue France Arrosage 2026, p. 157 · filtration ' + (parseFloat(buse.replace(',', '.')) <= 1.2 ? '130' : '200') + ' µ · ' + q2 + ' L/h et Ø ' + String(d2).replace('.', ',') + ' m à 2 bar' + (note || '') + ' · autres pressions calculées en √P' };
  }
  var NP = ' (diamètre non précisé pour cette buse : minimum de la gamme)';
  var HADAR = [
    hadar('0,8 mm Noire', 33, 8.4, NP),
    hadar('0,9 mm Grise', 41, 8.4, NP),
    hadar('1,0 mm Violette', 50, 8.4, NP),
    hadar('1,1 mm Rouge', 61, 8.4, NP),
    hadar('1,2 mm Orange', 75, 8.4, NP),
    hadar('1,3 mm Verte', 87, 9.5),
    hadar('1,4 mm Bleue', 103, 10.0),
    hadar('1,6 mm Jaune', 128, 10.2),
    hadar('1,8 mm Vert clair', 166, 10.6),
    hadar('2,0 mm Blanche', 199, 11.0),
    hadar('2,3 mm Marron', 265, 11.0)
  ];

  var GAINES = [
    { id: 'gaine-16-2-33', nom: 'Tube à goutteurs intégrés Ø16 · 2 L/h tous les 33 cm', debit: 2, pression: 1, ecart: 0.33, autoregulant: false, source: 'Valeur indicative' },
    { id: 'gaine-16-2-50', nom: 'Tube à goutteurs intégrés Ø16 · 2 L/h tous les 50 cm', debit: 2, pression: 1, ecart: 0.5, autoregulant: false, source: 'Valeur indicative' },
    { id: 'gaine-16-1.6-30-pc', nom: 'Tube autorégulant Ø16 · 1,6 L/h tous les 30 cm', debit: 1.6, pression: 1.5, ecart: 0.3, autoregulant: true, pMin: 0.5, pMax: 3.5, source: 'Valeur indicative' }
  ];

  function nombre(txt) { return parseFloat(String(txt).replace(',', '.')); }

  /* Lit les goutteurs du catalogue de la boutique. */
  function goutteursBoutique(catalogue) {
    var liste = [];
    if (!catalogue || !catalogue.produits) return liste;
    catalogue.produits.forEach(function (p) {
      if (p.cat !== 'goutte' || !p.variantes) return;
      var specs = {};
      (p.specs || []).forEach(function (s) { specs[s[0]] = s[1]; });
      var auto = specs['Autorégulation'];
      var pMin = null, pMax = null;
      if (auto) {
        var m = auto.match(/([\d,]+)\s*à\s*([\d,]+)\s*bar/);
        if (m) { pMin = nombre(m[1]); pMax = nombre(m[2]); }
      }
      var pNom = 1;
      var dn = specs['Débit nominal'];
      if (dn) { var mp = dn.match(/à\s*([\d,]+)\s*bar/); if (mp) pNom = nombre(mp[1]); }
      p.variantes.forEach(function (v) {
        var md = String(v.c1).match(/([\d,]+)\s*L\/h/);
        if (!md) return;
        var q = nombre(md[1]);
        var d = { id: 'bq-' + v.ref, nom: p.title + ' · ' + v.c1, ref: v.ref, debit: q, ecart: q >= 20 ? 1 : 0.5, source: 'Boutique · réf. ' + v.ref };
        if (pMin !== null) {
          d.autoregulant = true; d.pMin = pMin; d.pMax = pMax;
          d.pression = Math.round((pMin + 0.5) * 10) / 10;
        } else {
          d.autoregulant = false; d.pression = pNom;
        }
        liste.push(d);
      });
    });
    return liste;
  }

  /* Interpolation dans un tableau [[P, Q, D], ...] trié par pression.
     Hors du tableau : débit en √P depuis la ligne la plus proche, portée gardée. */
  function interpolerTable(table, p) {
    var t = table, n = t.length;
    if (p <= t[0][0]) return { debit: t[0][1] * Math.sqrt(Math.max(p, 0) / t[0][0]), d: t[0][2], hors: p < t[0][0] - 1e-9 };
    if (p >= t[n - 1][0]) return { debit: t[n - 1][1] * Math.sqrt(p / t[n - 1][0]), d: t[n - 1][2], hors: p > t[n - 1][0] + 1e-9 };
    for (var i = 0; i < n - 1; i++) {
      if (p >= t[i][0] && p <= t[i + 1][0]) {
        var k = (p - t[i][0]) / (t[i + 1][0] - t[i][0]);
        return { debit: t[i][1] + k * (t[i + 1][1] - t[i][1]), d: t[i][2] + k * (t[i + 1][2] - t[i][2]), hors: false };
      }
    }
  }

  /* Asperseurs NaanDanJain : une entrée par buse, réglée par défaut sur la ligne la plus proche de 3 bar. */
  function asperseursNaanDanJain(liste) {
    var res = [];
    (liste || []).forEach(function (m) {
      m.buses.forEach(function (b) {
        var ref = b.table.reduce(function (a, r) { return Math.abs(r[0] - 3) < Math.abs(a[0] - 3) ? r : a; });
        var ecart = Math.round(ref[2] * 0.5 * 2) / 2; // écartement de départ : 50 % du diamètre mouillé
        res.push({
          id: 'ndj-' + (m.modele + '-' + b.buse).toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          nom: 'NaanDanJain ' + m.modele + ' · buse ' + b.buse,
          groupe: 'NaanDanJain ' + m.modele,
          debit: ref[1], pression: ref[0], portee: ref[2] / 2, ecart: ecart,
          table: b.table,
          source: 'Catalogue NaanDanJain 01/2019, p. ' + m.page + ' · ' + b.table[0][0].toString().replace('.', ',') + ' à ' + b.table[b.table.length - 1][0].toString().replace('.', ',') + ' bar'
        });
      });
    });
    return res;
  }

  function catalogueArroseurs(catalogue, naandanjain) {
    return {
      aspersion: asperseursNaanDanJain(naandanjain).concat(ASPERSION),
      micro: HADAR.concat(asperseursNaanDanJain((naandanjain || []).filter(function (m) { return /^501/.test(m.modele); }))).concat(MICRO),
      goutte: goutteursBoutique(catalogue).concat(GAINES)
    };
  }

  var A = { catalogueArroseurs: catalogueArroseurs, goutteursBoutique: goutteursBoutique, debitBuse: debitBuse, interpolerTable: interpolerTable, asperseursNaanDanJain: asperseursNaanDanJain };
  if (typeof module !== 'undefined' && module.exports) module.exports = A;
  else racine.Arroseurs = A;
})(this);
