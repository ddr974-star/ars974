/* Interface de l'application de dimensionnement. */
(function () {
  'use strict';
  var Dim = window.Dim;
  var fmt = Dim.fmt;
  var ARROSEURS = window.Arroseurs.catalogueArroseurs(window.CATALOGUE, window.NAANDANJAIN);
  var CLE = 'dimensionnement-irrigation-v1';

  var DEFAUTS = {
    aspersion: {
      arroseur: 'ndj-5035-sd-4-0-mm-noire-mono-', longueur: 100, largeur: 60, ecartArroseur: 12, ecartRampe: 12, postes: 3,
      alimentationMilieu: false, limites: false, sansSecteur: false, quinconce: false, distanceBorne: 50, denivele: 5, borneDebit: 20, bornePression: 4.5,
      pertesSingulieres: 10, pertesEquipement: 0.2, hauteurCanne: 1, besoinJour: 5, efficience: 75,
      diametreMere: -1, diametreRampe: -1
    },
    micro: {
      arroseur: 'hadar-7110-1-4-mm', longueur: 60, largeur: 40, ecartArroseur: 5, ecartRampe: 5, postes: 2,
      alimentationMilieu: false, limites: false, sansSecteur: false, quinconce: false, distanceBorne: 30, denivele: 2, borneDebit: 10, bornePression: 3,
      pertesSingulieres: 10, pertesEquipement: 0.3, hauteurCanne: 0.5, besoinJour: 5, efficience: 85,
      diametreMere: -1, diametreRampe: -1
    },
    goutte: {
      arroseur: 'gaine-16-2-50', longueur: 50, largeur: 30, ecartArroseur: 0.5, ecartRampe: 1, postes: 2,
      alimentationMilieu: false, limites: false, sansSecteur: false, quinconce: false, distanceBorne: 20, denivele: 0, borneDebit: 5, bornePression: 3,
      pertesSingulieres: 10, pertesEquipement: 0.5, hauteurCanne: 0, besoinJour: 4, efficience: 90,
      diametreMere: -1, diametreRampe: -1
    }
  };

  /* Curseurs. f = facteur entre l'affichage et la valeur stockée (débit d'asperseur en m³/h, stocké en L/h). */
  var CURSEURS = {
    arroseur: {
      aspersion: [
        { cle: 'debitArroseur', label: 'Débit de l\'asperseur', min: 0.1, max: 6, pas: 0.01, unite: 'm³/h', f: 1000 },
        { cle: 'pressionArroseur', label: 'Pression de fonctionnement', min: 1, max: 6, pas: 0.1, unite: 'bar', note: 'Le débit suit la pression (q ∝ √P).' },
        { cle: 'portee', label: 'Portée (rayon arrosé)', min: 3, max: 35, pas: 0.5, unite: 'm' }
      ],
      micro: [
        { cle: 'debitArroseur', label: 'Débit du micro-asperseur', min: 10, max: 400, pas: 1, unite: 'L/h' },
        { cle: 'pressionArroseur', label: 'Pression de fonctionnement', min: 0.5, max: 4, pas: 0.1, unite: 'bar', note: 'Le débit suit la pression (q ∝ √P).' },
        { cle: 'portee', label: 'Portée (rayon arrosé)', min: 1, max: 10, pas: 0.5, unite: 'm' }
      ],
      goutte: [
        { cle: 'debitArroseur', label: 'Débit du goutteur', min: 0.5, max: 70, pas: 0.1, unite: 'L/h' },
        { cle: 'pressionArroseur', label: 'Pression de fonctionnement', min: 0.5, max: 4, pas: 0.1, unite: 'bar', siPasAuto: true },
        { cle: 'autoregulant', type: 'bool', label: 'Goutteur autorégulant' },
        { cle: 'pMin', label: 'Plage de régulation : minimum', min: 0.3, max: 3, pas: 0.1, unite: 'bar', siAuto: true },
        { cle: 'pMax', label: 'Plage de régulation : maximum', min: 1, max: 5, pas: 0.1, unite: 'bar', siAuto: true }
      ]
    },
    parcelle: function (mode) {
      var g = mode === 'goutte', mi = mode === 'micro';
      return [
        { cle: 'longueur', label: 'Longueur (sens des rampes)', min: 5, max: g || mi ? 300 : 600, pas: 1, unite: 'm' },
        { cle: 'largeur', label: 'Largeur (sens de la conduite mère)', min: 2, max: g || mi ? 300 : 600, pas: 1, unite: 'm' },
        { cle: 'ecartArroseur', label: g ? 'Écartement des goutteurs sur la ligne' : 'Écartement sur la rampe', min: g ? 0.1 : mi ? 1 : 3, max: g ? 2 : mi ? 12 : 30, pas: g ? 0.05 : 0.5, unite: 'm' },
        { cle: 'ecartRampe', label: g ? 'Écartement entre lignes' : 'Écartement entre rampes', min: g ? 0.3 : mi ? 1 : 3, max: g ? 6 : mi ? 12 : 30, pas: g ? 0.05 : 0.5, unite: 'm' }
      ].concat(g ? [] : [{ cle: 'quinconce', type: 'bool', label: 'Disposition en quinconce (une rampe sur deux décalée)' }]).concat([
        { cle: 'postes', label: 'Nombre de postes', min: 1, max: 30, pas: 1, unite: '', note: 'Secteurs arrosés l\'un après l\'autre.' },
        { cle: 'alimentationMilieu', type: 'bool', label: 'Rampes alimentées au milieu' }
      ]).concat(g ? [] : [{ cle: 'limites', type: 'bool', label: 'Arroser jusqu\'aux limites sans déborder (arroseurs en secteur sur les bords)' },
        { cle: 'sansSecteur', type: 'bool', label: 'Arroseurs sans secteur : supprimer les rampes de bord (tous en plein cercle)' }]);
    },
    borne: [
      { cle: 'borneDebit', label: 'Débit disponible à la borne', min: 0.5, max: 120, pas: 0.5, unite: 'm³/h' },
      { cle: 'bornePression', label: 'Pression disponible à la borne', min: 0.5, max: 10, pas: 0.1, unite: 'bar' },
      { cle: 'distanceBorne', label: 'Distance borne → parcelle', min: 0, max: 1000, pas: 5, unite: 'm' },
      { cle: 'denivele', label: 'Dénivelé borne → point haut', min: -40, max: 80, pas: 0.5, unite: 'm', note: 'Positif si la parcelle est plus haute que la borne.' }
    ],
    tuyaux: [
      { cle: 'diametreMere', type: 'tube', table: Dim.TUBES_MERE, label: 'Conduite mère' },
      { cle: 'diametreRampe', type: 'tube', table: Dim.TUBES_RAMPE, label: 'Rampes' }
    ],
    avance: function (mode) {
      var l = [
        { cle: 'pertesSingulieres', label: 'Pertes singulières (coudes, tés)', min: 0, max: 30, pas: 1, unite: '%' },
        { cle: 'pertesEquipement', label: 'Pertes en tête (filtre, vanne, compteur)', min: 0, max: 1.5, pas: 0.05, unite: 'bar' }
      ];
      if (mode !== 'goutte') l.push({ cle: 'hauteurCanne', label: 'Hauteur de l\'arroseur (canne)', min: 0, max: 4, pas: 0.1, unite: 'm' });
      l.push({ cle: 'besoinJour', label: 'Besoin en eau de la culture', min: 1, max: 12, pas: 0.5, unite: 'mm/j' });
      l.push({ cle: 'efficience', label: 'Efficience de l\'arrosage', min: 50, max: 100, pas: 1, unite: '%' });
      return l;
    }
  };

  // ---------- État ----------
  var etat = charger();
  function arroseurParId(mode, id) {
    var l = ARROSEURS[mode];
    for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
    return l[0];
  }
  function appliquerArroseur(e, mode, a) {
    e.arroseur = a.id;
    e.debitArroseur = a.debit;
    e.pressionArroseur = a.pression;
    e.portee = a.portee || 0;
    e.autoregulant = !!a.autoregulant;
    e.pMin = a.pMin || 0.5;
    e.pMax = a.pMax || 3;
    if (a.ecart) {
      e.ecartArroseur = a.ecart;
      if (mode !== 'goutte') e.ecartRampe = a.ecart;
    }
  }
  function valeursDefaut(mode) {
    var e = JSON.parse(JSON.stringify(DEFAUTS[mode]));
    var a = arroseurParId(mode, e.arroseur);
    var ea = e.ecartArroseur, er = e.ecartRampe;
    appliquerArroseur(e, mode, a);
    e.ecartArroseur = ea; e.ecartRampe = er;
    return e;
  }
  function charger() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(CLE)); } catch (err) { s = null; }
    var et = { mode: 'aspersion', valeurs: {} };
    ['aspersion', 'micro', 'goutte'].forEach(function (m) {
      var d = valeursDefaut(m);
      var v = s && s.valeurs && s.valeurs[m];
      if (v) for (var k in d) if (typeof v[k] === typeof d[k]) d[k] = v[k];
      et.valeurs[m] = d;
    });
    if (s && DEFAUTS[s.mode]) et.mode = s.mode;
    return et;
  }
  function sauver() {
    try { localStorage.setItem(CLE, JSON.stringify(etat)); } catch (err) { /* stockage indisponible */ }
  }
  function v() { return etat.valeurs[etat.mode]; }

  // ---------- Construction des curseurs ----------
  var champs = []; // { def, maj() }

  function nbDecimales(pas) { var s = String(pas); return s.indexOf('.') < 0 ? 0 : s.length - s.indexOf('.') - 1; }

  function creerCurseur(def) {
    var f = def.f || 1;
    var dec = nbDecimales(def.pas);
    var bloc = document.createElement('div');
    bloc.className = 'curseur';
    var id = 'c-' + def.cle;
    bloc.innerHTML =
      '<div class="ligne"><label for="' + id + '">' + def.label + '</label>' +
      '<span class="valeur"><input type="number" inputmode="decimal" aria-label="' + def.label + '" step="' + def.pas + '"><span class="unite">' + def.unite + '</span></span></div>' +
      '<input type="range" id="' + id + '" min="' + def.min + '" max="' + def.max + '" step="' + def.pas + '">' +
      (def.note ? '<div class="note">' + def.note + '</div>' : '');
    var nombre = bloc.querySelector('input[type=number]');
    var curseur = bloc.querySelector('input[type=range]');

    function afficher() {
      var x = v()[def.cle] / f;
      curseur.value = x;
      if (document.activeElement !== nombre) nombre.value = Number(x).toFixed(dec);
      var p = (Math.min(Math.max(x, def.min), def.max) - def.min) / (def.max - def.min) * 100;
      curseur.style.setProperty('--p', p + '%');
    }
    function changer(x) {
      if (!isFinite(x)) return;
      x = Math.round(x / def.pas) * def.pas;
      x = Math.max(def.min, x);
      var e = v();
      var ancien = e[def.cle];
      e[def.cle] = x * f;
      var aTable = def.cle === 'pressionArroseur' ? arroseurParId(etat.mode, e.arroseur) : null;
      if (aTable && aTable.table) {
        var it = window.Arroseurs.interpolerTable(aTable.table, e.pressionArroseur);
        e.debitArroseur = Math.round(it.debit);
        e.portee = Math.round(it.d / 2 * 10) / 10;
      } else if (def.cle === 'pressionArroseur' && !e.autoregulant && ancien > 0) {
        e.debitArroseur = Dim.debitAPression(e.debitArroseur, ancien, e.pressionArroseur);
      }
      if (def.cle === 'pMin' && e.pMax < e.pMin + 0.3) e.pMax = e.pMin + 0.3;
      if (def.cle === 'pMax' && e.pMin > e.pMax - 0.3) e.pMin = Math.max(0.3, e.pMax - 0.3);
      if (def.cle === 'pMin' || def.cle === 'pMax') e.pressionArroseur = Math.round((e.pMin + 0.5) * 10) / 10;
      majTout();
    }
    curseur.addEventListener('input', function () { changer(parseFloat(curseur.value)); });
    nombre.addEventListener('change', function () { changer(parseFloat(String(nombre.value).replace(',', '.'))); nombre.blur(); afficher(); });
    nombre.addEventListener('focus', function () { nombre.select(); });
    return { el: bloc, def: def, maj: afficher };
  }

  function creerInterrupteur(def) {
    var bloc = document.createElement('label');
    bloc.className = 'interrupteur';
    bloc.innerHTML = '<span>' + def.label + '</span><input type="checkbox">';
    var c = bloc.querySelector('input');
    c.addEventListener('change', function () {
      v()[def.cle] = c.checked;
      // Quinconce et limites ne vont pas ensemble : cocher l'un décoche l'autre
      // Quinconce et secteurs en bordure ne vont pas ensemble ; quinconce et « sans secteur » oui
      if (def.cle === 'quinconce' && c.checked && !v().sansSecteur) v().limites = false;
      if (def.cle === 'limites' && c.checked) { v().quinconce = false; v().sansSecteur = false; }
      if (def.cle === 'sansSecteur' && c.checked) v().limites = false;
      if (def.cle === 'autoregulant' && c.checked) v().pressionArroseur = Math.round((v().pMin + 0.5) * 10) / 10;
      majTout();
    });
    return { el: bloc, def: def, maj: function () { c.checked = !!v()[def.cle]; } };
  }

  function creerTube(def) {
    var n = def.table.length;
    var bloc = document.createElement('div');
    bloc.className = 'curseur';
    var id = 'c-' + def.cle;
    bloc.innerHTML =
      '<div class="ligne"><label for="' + id + '">' + def.label + '</label><span class="texte-valeur"></span></div>' +
      '<input type="range" id="' + id + '" min="0" max="' + n + '" step="1">' +
      '<div class="note"></div>';
    var curseur = bloc.querySelector('input');
    var texte = bloc.querySelector('.texte-valeur');
    var note = bloc.querySelector('.note');
    curseur.addEventListener('input', function () {
      var x = parseInt(curseur.value, 10);
      v()[def.cle] = x === 0 ? -1 : x - 1;
      majTout();
    });
    return {
      el: bloc, def: def,
      maj: function (r) {
        var i = v()[def.cle];
        curseur.value = i < 0 ? 0 : i + 1;
        curseur.style.setProperty('--p', (curseur.value / n * 100) + '%');
        var t = def.cle === 'diametreMere' ? r.tubeMere : r.tubeRampe;
        texte.textContent = (i < 0 ? 'Auto · ' : '') + 'Ø' + t.de + ' mm';
        note.textContent = t.nom + ', diamètre intérieur ' + fmt(t.di, 1) + ' mm' + (i < 0 ? '' : ' (imposé)');
      }
    };
  }

  function remplir(idConteneur, defs) {
    var c = document.getElementById(idConteneur);
    c.innerHTML = '';
    defs.forEach(function (def) {
      var ch = def.type === 'bool' ? creerInterrupteur(def) : def.type === 'tube' ? creerTube(def) : creerCurseur(def);
      c.appendChild(ch.el);
      champs.push(ch);
    });
  }

  function construire() {
    var mode = etat.mode;
    champs = [];
    document.querySelectorAll('.modes button').forEach(function (b) {
      b.setAttribute('aria-pressed', b.dataset.mode === mode ? 'true' : 'false');
    });
    document.getElementById('titre-arroseur').textContent =
      mode === 'aspersion' ? 'Asperseur' : mode === 'micro' ? 'Micro-asperseur' : 'Goutteur';

    var sel = document.getElementById('choix-arroseur');
    sel.innerHTML = '';
    var groupes = {}, ordre = [];
    ARROSEURS[mode].forEach(function (a) {
      var g = a.ref ? 'Catalogue de la boutique' : (a.groupe || 'Modèles types');
      if (!groupes[g]) { groupes[g] = document.createElement('optgroup'); groupes[g].label = g; ordre.push(g); }
      var o = document.createElement('option');
      o.value = a.id; o.textContent = a.nom;
      groupes[g].appendChild(o);
    });
    ordre.sort(function (x, y) { return (x === 'Catalogue de la boutique' ? -1 : 0) - (y === 'Catalogue de la boutique' ? -1 : 0); });
    ordre.forEach(function (g) { sel.appendChild(groupes[g]); });

    remplir('curseurs-arroseur', CURSEURS.arroseur[mode]);
    remplir('curseurs-parcelle', CURSEURS.parcelle(mode));
    remplir('curseurs-borne', CURSEURS.borne);
    remplir('curseurs-tuyaux', CURSEURS.tuyaux);
    remplir('curseurs-avance', CURSEURS.avance(mode));
    majTout();
  }

  // ---------- Résultats ----------
  function majTout() {
    var e = v();
    var mode = etat.mode;
    var r = Dim.dimensionner(Object.assign({ mode: mode }, e));

    champs.forEach(function (ch) {
      ch.maj(r);
      if (ch.def.siAuto) ch.el.classList.toggle('cache', !e.autoregulant);
      if (ch.def.siPasAuto) ch.el.classList.toggle('cache', !!e.autoregulant);
      if (ch.def.siLimites) ch.el.classList.toggle('cache', !e.limites);
      if (ch.def.siPasLimites) ch.el.classList.toggle('cache', !!e.limites);
    });

    var a = arroseurParId(mode, e.arroseur);
    var sel = document.getElementById('choix-arroseur');
    sel.value = a.id;
    var horsTable = false;
    if (a.table) {
      var it = window.Arroseurs.interpolerTable(a.table, e.pressionArroseur);
      horsTable = it.hors;
      a = Object.assign({}, a, { debit: Math.round(it.debit), pression: e.pressionArroseur, portee: Math.round(it.d / 2 * 10) / 10 });
    }
    var modifie = Math.abs(a.debit - e.debitArroseur) > 0.51 || Math.abs(a.pression - e.pressionArroseur) > 0.01 ||
      (mode !== 'goutte' && Math.abs((a.portee || 0) - e.portee) > 0.01) ||
      (mode === 'goutte' && !!a.autoregulant !== !!e.autoregulant);
    document.getElementById('source-arroseur').innerHTML = a.source +
      (a.autoregulant ? ' · autorégulant ' + fmt(a.pMin, 1) + ' à ' + fmt(a.pMax, 1) + ' bar' : '') +
      (a.table && !modifie && !horsTable ? ' · valeurs du tableau à ' + fmt(e.pressionArroseur, 1) + ' bar' : '') +
      (horsTable ? ' · <b>pression hors du tableau, débit extrapolé</b>' : '') +
      (modifie ? ' · <b>valeurs modifiées au curseur</b>' : '');

    afficherResultats(r, e, mode);
    afficherPlan(r, e, mode);
    afficherResumes(r, e, mode);
    sauver();
  }

  function afficherPlan(r, e, mode) {
    document.getElementById('ligne-portees').classList.toggle('cache', mode === 'goutte');
    var p = window.Plan.dessinerPlan(e, r, mode, { portees: document.getElementById('voir-portees').checked });
    document.getElementById('plan').innerHTML = p.svg;
    document.getElementById('plan-note').textContent = p.note;
  }

  // ---------- Rubriques repliables ----------
  var CLE_RUBRIQUES = 'dimensionnement-rubriques';
  var fermees = {};
  try { fermees = JSON.parse(localStorage.getItem(CLE_RUBRIQUES)) || {}; } catch (err) { fermees = {}; }
  function preparerRubrique(c) {
    var h = c.querySelector(':scope > h2');
    if (!h) return;
    h.setAttribute('role', 'button');
    h.setAttribute('tabindex', '0');
    if (!h.querySelector('.resume')) { var sp = document.createElement('span'); sp.className = 'resume'; h.appendChild(sp); }
    c.classList.toggle('ferme', !!fermees[c.id]);
    h.setAttribute('aria-expanded', fermees[c.id] ? 'false' : 'true');
  }
  function basculer(c, ferme) {
    c.classList.toggle('ferme', ferme);
    fermees[c.id] = ferme;
    var h = c.querySelector(':scope > h2, :scope > h3');
    if (h) h.setAttribute('aria-expanded', ferme ? 'false' : 'true');
    try { localStorage.setItem(CLE_RUBRIQUES, JSON.stringify(fermees)); } catch (err) { /* stockage indisponible */ }
  }
  document.addEventListener('click', function (ev) {
    var h = ev.target.closest('.carte > h2, .sous > h3');
    if (!h) return;
    var c = h.parentElement;
    basculer(c, !c.classList.contains('ferme'));
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Enter' && ev.key !== ' ') return;
    var h = ev.target.closest && ev.target.closest('.carte > h2, .sous > h3');
    if (!h) return;
    ev.preventDefault();
    basculer(h.parentElement, !h.parentElement.classList.contains('ferme'));
  });
  // La barre du bas ouvre les résultats s'ils sont repliés
  document.querySelectorAll('.synthese a').forEach(function (a) {
    a.addEventListener('click', function () { var c = document.getElementById('resultats'); if (c.classList.contains('ferme')) basculer(c, false); });
  });
  document.getElementById('tout-replier').addEventListener('click', function () {
    document.querySelectorAll('.carte[id], .sous[id]').forEach(function (c) { basculer(c, true); });
  });
  document.getElementById('tout-deplier').addEventListener('click', function () {
    document.querySelectorAll('.carte[id], .sous[id]').forEach(function (c) { basculer(c, false); });
  });

  function afficherResumes(r, e, mode) {
    var a = arroseurParId(mode, e.arroseur);
    var textes = {
      'carte-arroseur': a.nom.replace(/^NaanDanJain /, '') + ' · ' + fmt(e.debitArroseur, mode === 'goutte' ? 1 : 0) + ' L/h à ' + fmt(e.pressionArroseur, 1) + ' bar',
      'carte-parcelle': fmt(e.longueur, 0) + ' × ' + fmt(e.largeur, 0) + ' m · ' + fmt(r.ecartReelArroseur, 2) + ' × ' + fmt(r.ecartReelRampe, 2) + ' m · ' + r.postes + ' poste' + (r.postes > 1 ? 's' : ''),
      'carte-borne': fmt(e.borneDebit, 1) + ' m³/h · ' + fmt(e.bornePression, 1) + ' bar · ' + fmt(e.distanceBorne, 0) + ' m · dénivelé ' + fmt(e.denivele, 1) + ' m',
      'carte-tuyaux': 'Mère Ø' + r.tubeMere.de + ' · rampe Ø' + r.tubeRampe.de,
      'carte-plan': r.nbArroseurs.toLocaleString('fr-FR') + ' ' + (mode === 'goutte' ? 'goutteurs' : 'arroseurs') + (r.sansSecteur ? ' · sans rampes de bord' : r.limites ? ' · en limite' : r.quinconce ? ' · en quinconce' : ''),
      'resultats': fmt(r.debitBorne, 1) + ' m³/h · ' + fmt(r.pressionBorne, 2) + ' bar · Ø' + r.tubeMere.de
    };
    document.querySelectorAll('.carte[id]').forEach(function (c) {
      preparerRubrique(c);
      var sp = c.querySelector(':scope > h2 .resume');
      if (sp) sp.textContent = textes[c.id] || '';
    });
  }

  function ligne(t, val) { return '<tr><td>' + t + '</td><td>' + val + '</td></tr>'; }

  function afficherResultats(r, e, mode) {
    var unArroseur = mode === 'goutte' ? 'goutteurs' : mode === 'micro' ? 'micro-asperseurs' : 'asperseurs';
    var okDebit = !(e.borneDebit > 0 && r.debitBorne > e.borneDebit + 1e-9);
    var okPression = !(e.bornePression > 0 && r.pressionBorne > e.bornePression + 1e-9);
    var okMere = r.vitesseMere <= Dim.VITESSE_MAX;

    // Décomposition de la pression à la borne
    var parts = [
      { t: 'Arroseur', v: r.pressionEntreeRampe - (r.perteRampe * (e.autoregulant ? 1 : 0.75)) - Dim.mVersBar(e.hauteurCanne || 0), c: '#2F6B3A' },
      { t: 'Canne', v: Dim.mVersBar(e.hauteurCanne || 0), c: '#7FB36F' },
      { t: 'Rampe', v: r.perteRampe * (e.autoregulant ? 1 : 0.75), c: '#1F6FA3' },
      { t: 'Conduite mère', v: r.perteMere, c: '#6FA8D6' },
      { t: 'Dénivelé', v: r.pressionDenivele, c: '#9A5A08' },
      { t: 'Tête (filtre, vanne)', v: r.pertesEquipement, c: '#C9A26B' }
    ];
    var totalPositif = parts.reduce(function (s, p) { return s + Math.max(p.v, 0); }, 0) || 1;
    var barre = parts.filter(function (p) { return p.v > 0.001; }).map(function (p) {
      return '<span style="width:' + (p.v / totalPositif * 100) + '%;background:' + p.c + '" title="' + p.t + '"></span>';
    }).join('');
    var legende = parts.filter(function (p) { return Math.abs(p.v) > 0.001; }).map(function (p) {
      return '<span><i style="background:' + p.c + '"></i>' + p.t + '</span>';
    }).join('');
    var tablePression = parts.filter(function (p) { return Math.abs(p.v) > 0.001 || p.t === 'Dénivelé'; }).map(function (p) {
      var t = p.t;
      if (p.t === 'Arroseur') t = e.autoregulant ? 'Pression mini en bout de rampe' : 'Pression de l\'arroseur';
      if (p.t === 'Rampe') t = e.autoregulant ? 'Perte dans la rampe' : 'Rampe (¾ de la perte)';
      if (p.t === 'Dénivelé') t = 'Dénivelé (' + fmt(e.denivele, 1) + ' m)';
      return ligne(t, (p.v >= 0 ? '+' : '') + fmt(p.v, 2) + ' bar');
    }).join('');

    var candidats = r.candidatsMere.map(function (c) {
      var cls = c.index === r.indexMere ? 'choisi' : c.vitesse > Dim.VITESSE_MAX ? 'trop' : '';
      return '<tr class="' + cls + '"><td>Ø' + c.de + '</td><td>' + fmt(c.vitesse, 2) + ' m/s</td><td>' + fmt(c.perte, 2) + ' bar</td></tr>';
    }).filter(function (_, i) { return Math.abs(i - r.indexMere) <= 2; }).join('');

    var alertes = r.alertes.map(function (a) {
      return '<div class="alerte ' + (a.niveau === 'info' ? 'info' : '') + '">' + a.texte + '</div>';
    }).join('');
    if (!r.alertes.some(function (a) { return a.niveau === 'alerte'; })) {
      alertes = '<div class="alerte ok">L\'installation fonctionne avec cette borne.</div>' + alertes;
    }

    var html =
      '<h2>Résultats<span class="resume"></span></h2>' +
      '<div class="kpis">' +
        '<div class="kpi fort" id="res-debit"><div class="t">Débit demandé à la borne</div><div class="v">' + fmt(r.debitBorne, 2) + ' <small>m³/h</small></div>' + (e.borneDebit > 0 ? '<div class="t">dispo : ' + fmt(e.borneDebit, 1) + ' m³/h</div>' : '') + '</div>' +
        '<div class="kpi fort" id="res-pression"><div class="t">Pression demandée à la borne</div><div class="v">' + fmt(r.pressionBorne, 2) + ' <small>bar</small></div>' + (e.bornePression > 0 ? '<div class="t">dispo : ' + fmt(e.bornePression, 1) + ' bar</div>' : '') + '</div>' +
        '<div class="kpi fort" id="res-mere"><div class="t">Tuyau mère</div><div class="v">Ø' + r.tubeMere.de + ' <small>mm</small></div></div>' +
        '<div class="kpi"><div class="t">Débit total parcelle</div><div class="v">' + fmt(r.debitTotal, 2) + ' <small>m³/h</small></div></div>' +
      '</div>' +
      '<div class="alertes">' + alertes + '</div>' +

      sous('debit', 'Débit', r.nbArroseurs.toLocaleString('fr-FR') + ' ' + unArroseur + ' · ' + fmt(r.debitTotal, 2) + ' m³/h · ' + r.postes + ' poste' + (r.postes > 1 ? 's' : '') + ' de ' + fmt(r.debitPoste, 2) + ' m³/h', !okDebit) + '<table>' +
        ligne('Surface', fmt(r.surface, 0) + ' m²') +
        ligne('Rampes / lignes', r.nbRampes + ' × ' + r.arroseursParRampe + ' ' + unArroseur) +
        ligne('Nombre de ' + unArroseur, r.nbArroseurs.toLocaleString('fr-FR')) +
        ligne('Débit unitaire', fmt(e.debitArroseur, mode === 'goutte' ? 1 : 0) + ' L/h à ' + fmt(e.pressionArroseur, 1) + ' bar') +
        ligne('Débit total (tout ouvert)', fmt(r.debitTotal, 2) + ' m³/h') +
        ligne('Postes', r.postes + ' poste' + (r.postes > 1 ? 's' : '') + ' de ' + r.rampesParPoste + ' rampe' + (r.rampesParPoste > 1 ? 's' : '')) +
        ligne('Débit par poste = débit demandé à la borne', fmt(r.debitPoste, 2) + ' m³/h' + (okDebit ? '' : ' ⚠')) +
        (e.borneDebit > 0 ? ligne('Postes minimum pour la borne', String(Math.min(r.postesMini, r.nbRampes))) : '') +
      '</table></div></div>' +

      sous('pression', 'Pression nécessaire à la borne', fmt(r.pressionBorne, 2) + ' bar' + (e.bornePression > 0 ? ' pour ' + fmt(e.bornePression, 1) + ' bar dispo' : ''), !okPression) +
      '<div class="barre">' + barre + '</div><div class="legende">' + legende + '</div>' +
      '<table>' + tablePression +
        '<tr class="total"><td>Pression demandée à la borne</td><td>' + fmt(r.pressionBorne, 2) + ' bar' + (okPression ? '' : ' ⚠') + '</td></tr>' +
        (e.bornePression > 0 ? ligne('Pression disponible', fmt(e.bornePression, 1) + ' bar') : '') +
      '</table></div></div>' +

      sous('mere', 'Tuyau mère', 'Ø' + r.tubeMere.de + ' · ' + fmt(r.longueurMere, 0) + ' m · ' + fmt(r.vitesseMere, 2) + ' m/s · perte ' + fmt(r.perteMere, 2) + ' bar', !okMere) + '<table>' +
        ligne('Tube', r.tubeMere.nom + (r.mereAuto ? ' (auto)' : '')) +
        ligne('Longueur', fmt(r.longueurMere, 0) + ' m (' + fmt(e.distanceBorne, 0) + ' m + ' + fmt(e.largeur, 0) + ' m)') +
        ligne('Débit transporté', fmt(r.debitPoste, 2) + ' m³/h') +
        ligne('Vitesse', fmt(r.vitesseMere, 2) + ' m/s' + (okMere ? '' : ' ⚠')) +
        ligne('Perte de charge (poste le plus loin)', fmt(r.perteMere, 2) + ' bar') +
      '</table>' +
      '<table style="margin-top:8px"><tr><th>Diamètre</th><th>Vitesse</th><th>Perte</th></tr>' + candidats + '</table></div></div>' +

      sous('rampe', 'Rampe', 'Ø' + r.tubeRampe.de + ' · ' + fmt(r.vitesseRampe, 2) + ' m/s · perte ' + fmt(r.perteRampe, 2) + ' bar', r.vitesseRampe > 2 || r.maxArroseursRampe < (e.alimentationMilieu ? Math.ceil(r.arroseursParRampe / 2) : r.arroseursParRampe)) + '<table>' +
        ligne('Tube', r.tubeRampe.nom + (r.rampeAuto ? ' (auto)' : '')) +
        ligne('Longueur alimentée', fmt(r.longueurRampe, 0) + ' m' + (e.alimentationMilieu ? ' × 2 (au milieu)' : '')) +
        ligne('Débit en entrée de rampe', fmt(r.debitRampe * 1000, 0) + ' L/h') +
        ligne('Vitesse', fmt(r.vitesseRampe, 2) + ' m/s' + (r.vitesseRampe > 2 ? ' ⚠' : '')) +
        ligne('Arroseurs maxi sur ce tube', r.maxArroseursRampe + (e.alimentationMilieu ? ' par côté' : '') + ' (il en faut ' + (e.alimentationMilieu ? Math.ceil(r.arroseursParRampe / 2) : r.arroseursParRampe) + ')' + (r.maxArroseursRampe < (e.alimentationMilieu ? Math.ceil(r.arroseursParRampe / 2) : r.arroseursParRampe) ? ' ⚠' : '')) +
        ligne('Perte de charge', fmt(r.perteRampe, 2) + ' bar (admis ' + fmt(r.perteAdmiseRampe, 2) + ')') +
        ligne('Pression en entrée de rampe', fmt(r.pressionEntreeRampe, 2) + ' bar') +
      '</table></div></div>' +

      sous('arrosage', 'Arrosage', fmt(r.pluviometrie, 1) + ' mm/h · ' + duree(r.dureePoste) + ' par poste · ' + fmt(r.volumeJour, 1) + ' m³/j', false) + '<table>' +
        ligne('Pluviométrie', fmt(r.pluviometrie, 1) + ' mm/h') +
        (r.sansSecteur ? ligne('Rampes de bord supprimées', String(r.rampesSupprimees)) + (r.bandeSeche > 0.05 ? ligne('Bande sèche le long des bords', fmt(r.bandeSeche, 1) + ' m') : '') + ligne('Débordement hors du terrain', r.debordement > 0.05 ? fmt(r.debordement, 1) + ' m' : 'aucun') : '') +
        (r.limites ? ligne('Écartement réel (posé en limite)', fmt(r.ecartReelArroseur, 2) + ' × ' + fmt(r.ecartReelRampe, 2) + ' m') : '') +
        (mode !== 'goutte' && e.portee > 0 && !r.limites ? ligne('Débordement hors du terrain', r.debordement > 0.05 ? fmt(r.debordement, 1) + ' m' : 'aucun') : '') +
        (mode !== 'goutte' && e.portee > 0 ? ligne('Écartement / diamètre arrosé', Math.round(r.recouvrementArroseur * 100) + ' % × ' + Math.round(r.recouvrementRampe * 100) + ' %') : '') +
        ligne('Besoin brut', fmt(r.besoinBrut, 1) + ' mm/j') +
        ligne('Durée par poste', duree(r.dureePoste)) +
        ligne('Durée totale par jour', duree(r.dureeTotale)) +
        ligne('Volume par jour', fmt(r.volumeJour, 1) + ' m³') +
      '</table></div></div>';

    document.getElementById('resultats').innerHTML = html;

    var sd = document.getElementById('s-debit'), sp = document.getElementById('s-pression'), sm = document.getElementById('s-mere');
    sd.textContent = fmt(r.debitBorne, 1) + ' m³/h';
    sp.textContent = fmt(r.pressionBorne, 2) + ' bar';
    sm.textContent = 'Ø' + r.tubeMere.de + ' PE';
    sd.className = 'v ' + (okDebit ? 'bon' : 'mauvais');
    sp.className = 'v ' + (okPression ? 'bon' : 'mauvais');
    sm.className = 'v ' + (okMere ? 'bon' : 'mauvais');
    dernierResultat = { r: r, e: e, mode: mode };
  }

  // Sous-rubrique repliable des résultats (fermée par défaut)
  function sous(id, titre, res, alerte) {
    var ferme = fermees['sous-' + id] !== false;
    return '<div class="sous sous-' + id + (ferme ? ' ferme' : '') + '" id="sous-' + id + '">' +
      '<h3 role="button" tabindex="0" aria-expanded="' + (ferme ? 'false' : 'true') + '">' + titre + (alerte ? ' <span class="pastille">⚠</span>' : '') +
      '<span class="sres">' + res + '</span></h3><div class="corps">';
  }

  function duree(h) {
    var min = Math.round(h * 60);
    if (min < 60) return min + ' min';
    return Math.floor(min / 60) + ' h ' + String(min % 60).padStart(2, '0');
  }

  // ---------- Actions ----------
  var dernierResultat = null;
  function resume() {
    var x = dernierResultat, r = x.r, e = x.e;
    var nomMode = x.mode === 'aspersion' ? 'Aspersion' : x.mode === 'micro' ? 'Micro-aspersion' : 'Goutte-à-goutte';
    return [
      'Dimensionnement ' + nomMode,
      'Arroseur : ' + arroseurParId(x.mode, e.arroseur).nom + ' (' + fmt(e.debitArroseur, 1) + ' L/h à ' + fmt(e.pressionArroseur, 1) + ' bar)',
      'Parcelle : ' + fmt(e.longueur, 0) + ' × ' + fmt(e.largeur, 0) + ' m, écartement ' + fmt(e.ecartArroseur, 2) + ' × ' + fmt(e.ecartRampe, 2) + ' m',
      'Arroseurs : ' + r.nbArroseurs + ', débit total ' + fmt(r.debitTotal, 2) + ' m³/h, ' + r.postes + ' poste(s)',
      'Borne, demandé : ' + fmt(r.debitBorne, 2) + ' m³/h à ' + fmt(r.pressionBorne, 2) + ' bar (disponible ' + fmt(e.borneDebit, 1) + ' m³/h à ' + fmt(e.bornePression, 1) + ' bar) (dénivelé ' + fmt(e.denivele, 1) + ' m = ' + fmt(r.pressionDenivele, 2) + ' bar)',
      'Tuyau mère : ' + r.tubeMere.nom + ', ' + fmt(r.longueurMere, 0) + ' m, ' + fmt(r.vitesseMere, 2) + ' m/s, perte ' + fmt(r.perteMere, 2) + ' bar',
      'Rampe : ' + r.tubeRampe.nom + ', perte ' + fmt(r.perteRampe, 2) + ' bar',
      'Pluviométrie ' + fmt(r.pluviometrie, 1) + ' mm/h, durée par poste ' + duree(r.dureePoste)
    ].concat(r.alertes.map(function (a) { return '• ' + a.texte; })).join('\n');
  }

  document.getElementById('partager').addEventListener('click', function () {
    var texte = resume();
    var b = this;
    if (navigator.share) {
      navigator.share({ title: 'Dimensionnement irrigation', text: texte }).catch(function () {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(texte).then(function () {
        b.textContent = 'Copié ✓';
        setTimeout(function () { b.textContent = 'Partager le résultat'; }, 1800);
      });
    }
  });
  document.getElementById('reinitialiser').addEventListener('click', function () {
    etat.valeurs[etat.mode] = valeursDefaut(etat.mode);
    construire();
  });
  document.getElementById('voir-portees').addEventListener('change', majTout);
  document.getElementById('choix-arroseur').addEventListener('change', function () {
    appliquerArroseur(v(), etat.mode, arroseurParId(etat.mode, this.value));
    majTout();
  });
  document.querySelectorAll('.modes button').forEach(function (b) {
    b.addEventListener('click', function () {
      etat.mode = b.dataset.mode;
      construire();
      window.scrollTo(0, 0);
    });
  });

  construire();

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
})();
