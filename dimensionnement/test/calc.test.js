/* Tests des calculs : node --test dimensionnement/test/ */
'use strict';
var test = require('node:test');
var assert = require('node:assert');
var path = require('path');
var Dim = require('../calc.js');
var A = require('../arroseurs.js');

function proche(a, b, tol, msg) {
  assert.ok(Math.abs(a - b) <= tol, (msg || '') + ' : ' + a + ' au lieu de ' + b + ' ± ' + tol);
}

var base = {
  mode: 'aspersion', longueur: 100, largeur: 60, ecartArroseur: 12, ecartRampe: 12,
  debitArroseur: 1050, pressionArroseur: 3, portee: 13, postes: 2, alimentationMilieu: false,
  distanceBorne: 50, denivele: 5, pertesSingulieres: 10, pertesEquipement: 0.2, hauteurCanne: 1,
  borneDebit: 30, bornePression: 5, besoinJour: 5, efficience: 75, diametreMere: -1, diametreRampe: -1
};
function avec(x) { return Object.assign({}, base, x); }

test('perte de charge PE conforme aux abaques', function () {
  // PE Ø63 PN10 (DI 55,4) à 10 m³/h : environ 2,5 m / 100 m
  proche(Dim.perteUnitaire(10, 55.4) * 100, 2.5, 0.2, 'Ø63 à 10 m³/h');
  // Recoupement avec Hazen-Williams (C = 150, tube PE) à 10 % près, en régime bien turbulent
  // (Hazen-Williams sous-estime les pertes dans les petits tubes à faible débit)
  [[2, 28], [10, 55.4], [25, 79.2]].forEach(function (c) {
    var q = c[0] / 3600, d = c[1] / 1000;
    var hw = 10.67 * Math.pow(q, 1.852) / (Math.pow(150, 1.852) * Math.pow(d, 4.87));
    var dw = Dim.perteUnitaire(c[0], c[1]);
    assert.ok(Math.abs(dw - hw) / hw < 0.1, 'Q ' + c[0] + ' m³/h, DI ' + c[1] + ' mm : ' + dw + ' / ' + hw);
  });
  assert.strictEqual(Dim.perteUnitaire(0, 28), 0);
});

test('facteur de Christiansen', function () {
  assert.strictEqual(Dim.facteurChristiansen(1), 1);
  proche(Dim.facteurChristiansen(100), 0.369, 0.005, 'n = 100');
  assert.ok(Dim.facteurChristiansen(5) > Dim.facteurChristiansen(50));
});

test('débit selon la pression', function () {
  proche(Dim.debitAPression(1000, 3, 4), 1154.7, 0.1);
});

test('comptage des arroseurs, débits et pluviométrie', function () {
  var r = Dim.dimensionner(base);
  assert.strictEqual(r.nbRampes, 5);
  assert.strictEqual(r.arroseursParRampe, 8);
  assert.strictEqual(r.nbArroseurs, 40);
  proche(r.debitTotal, 42, 1e-9);
  assert.strictEqual(r.rampesParPoste, 3);
  proche(r.debitPoste, 25.2, 1e-9);
  proche(r.debitBorne, r.debitPoste, 1e-9);
  proche(r.pluviometrie, 1050 / 144, 1e-9);
});

test('conduite mère auto : plus petit diamètre sous 1,5 m/s', function () {
  var r = Dim.dimensionner(base);
  assert.ok(r.vitesseMere <= 1.5);
  assert.ok(r.candidatsMere[r.indexMere - 1].vitesse > 1.5);
  assert.strictEqual(r.tubeMere.de, 90);
});

test('diamètre imposé : vitesse trop forte signalée', function () {
  var r = Dim.dimensionner(avec({ diametreMere: 3 })); // Ø50
  assert.strictEqual(r.tubeMere.de, 50);
  assert.ok(r.alertes.some(function (a) { return /Vitesse/.test(a.texte); }));
});

test('pression à la borne = somme des termes', function () {
  var r = Dim.dimensionner(base);
  var attendu = 3 + 0.75 * r.perteRampe + 0.0981 * 1 + r.perteMere + 0.0981 * 5 + 0.2;
  proche(r.pressionBorne, attendu, 1e-9);
});

test('le dénivelé ajoute 0,0981 bar par mètre, négatif en descente', function () {
  var a = Dim.dimensionner(avec({ denivele: 0 }));
  var b = Dim.dimensionner(avec({ denivele: 10 }));
  var c = Dim.dimensionner(avec({ denivele: -10 }));
  proche(b.pressionBorne - a.pressionBorne, 0.981, 1e-9);
  proche(c.pressionBorne - a.pressionBorne, -0.981, 1e-9);
});

test('plus de postes : moins de débit, moins de perte dans la conduite mère', function () {
  var a = Dim.dimensionner(avec({ postes: 1, diametreMere: 6 }));
  var b = Dim.dimensionner(avec({ postes: 5, diametreMere: 6 }));
  assert.ok(b.debitBorne < a.debitBorne);
  assert.ok(b.perteMere < a.perteMere);
});

test('alertes borne insuffisante', function () {
  var r = Dim.dimensionner(avec({ borneDebit: 10, bornePression: 3 }));
  assert.ok(r.alertes.some(function (a) { return /borne fournit/.test(a.texte); }));
  assert.ok(r.alertes.some(function (a) { return /bar à la borne/.test(a.texte); }));
  assert.strictEqual(r.postesMini, 5);
});

test('goutte-à-goutte autorégulant : perte admise sur la plage de régulation', function () {
  var r = Dim.dimensionner({
    mode: 'goutte', longueur: 80, largeur: 40, ecartArroseur: 0.5, ecartRampe: 1, debitArroseur: 2,
    pressionArroseur: 1.5, autoregulant: true, pMin: 1, pMax: 3.5, postes: 1, distanceBorne: 20,
    denivele: 0, pertesSingulieres: 10, pertesEquipement: 0.5, borneDebit: 0, bornePression: 0,
    besoinJour: 4, efficience: 90, diametreMere: -1, diametreRampe: -1
  });
  proche(r.perteAdmiseRampe, 3.5 - 1.2, 1e-9);
  proche(r.pressionEntreeRampe, 1.2 + r.perteRampe, 1e-9);
  assert.strictEqual(r.nbArroseurs, 40 * 160);
  proche(r.pluviometrie, 4, 1e-9);
});

test('alimentation au milieu : rampe plus courte, perte plus faible', function () {
  var a = Dim.dimensionner(avec({ diametreRampe: 3 }));
  var b = Dim.dimensionner(avec({ diametreRampe: 3, alimentationMilieu: true }));
  assert.ok(b.perteRampe < a.perteRampe / 4);
});

test('goutteurs lus depuis le catalogue de la boutique', function () {
  global.window = {};
  require(path.join(__dirname, '..', '..', 'boutique', 'produits.js'));
  var l = A.goutteursBoutique(global.window.CATALOGUE);
  assert.ok(l.length >= 4);
  var ceta = l.filter(function (g) { return /CETA/.test(g.nom); })[0];
  assert.ok(ceta.autoregulant);
  assert.strictEqual(ceta.pMin, 0.5);
  assert.strictEqual(ceta.pMax, 3);
  var nestos = l.filter(function (g) { return /NESTOS/.test(g.nom); })[0];
  assert.strictEqual(nestos.autoregulant, false);
  assert.strictEqual(nestos.pression, 1);
});

test('débit de buse d\'asperseur', function () {
  proche(A.debitBuse(4, 3), 1050, 30);
});

test('plan d\'implantation : un point par arroseur, lignes seules au-delà du seuil', function () {
  var Plan = require('../plan.js');
  var r = Dim.dimensionner(base);
  var p = Plan.dessinerPlan(base, r, 'aspersion', { portees: false });
  assert.ok(/^<svg/.test(p.svg));
  // 40 arroseurs, aucun cercle de portée
  assert.strictEqual((p.svg.match(/<circle /g) || []).length, 40);
  var avecPortees = Plan.dessinerPlan(base, r, 'aspersion', { portees: true });
  assert.strictEqual((avecPortees.svg.match(/<circle /g) || []).length, 80);
  var g = { mode: 'goutte', longueur: 300, largeur: 200, ecartArroseur: 0.5, ecartRampe: 1, debitArroseur: 2, pressionArroseur: 1, postes: 4, distanceBorne: 0, denivele: 0, efficience: 90, besoinJour: 4 };
  var pg = Plan.dessinerPlan(g, Dim.dimensionner(g), 'goutte');
  assert.strictEqual((pg.svg.match(/<circle /g) || []).length, 0);
  assert.ok(/ne sont pas tous dessinés/.test(pg.note));
});

test('14 micro-asperseurs de 103 L/h sur PEBD Ø16 : refusé', function () {
  var e = { mode: 'micro', longueur: 70, largeur: 10, ecartArroseur: 5, ecartRampe: 5, debitArroseur: 103,
    pressionArroseur: 2, portee: 4, postes: 1, distanceBorne: 10, denivele: 0, pertesSingulieres: 10,
    pertesEquipement: 0.3, hauteurCanne: 0.5, borneDebit: 10, bornePression: 4, besoinJour: 5, efficience: 85,
    diametreMere: -1, diametreRampe: 0 };
  var r = Dim.dimensionner(e);
  assert.strictEqual(r.arroseursParRampe, 14);
  assert.ok(r.vitesseRampe > 2.5);
  assert.ok(r.alertes.some(function (a) { return /ne fait pas passer/.test(a.texte); }));
  assert.ok(r.maxArroseursRampe < 14);
  // En automatique, l'outil choisit un tube plus gros qui accepte les 14 arroseurs
  var auto = Dim.dimensionner(Object.assign({}, e, { diametreRampe: -1 }));
  assert.ok(auto.tubeRampe.de > 16);
  assert.ok(auto.maxArroseursRampe >= 14);
});

test('asperseurs NaanDanJain : tableaux du catalogue et interpolation', function () {
  var N = require('../naandanjain.js');
  var l = A.asperseursNaanDanJain(N);
  assert.ok(l.length >= 90);
  var b = l.filter(function (a) { return a.id === 'ndj-5035-sd-4-0-mm-noire-mono-'; })[0];
  assert.strictEqual(b.debit, 1040);       // 1,040 m³/h à 3 bar (p. 22)
  assert.strictEqual(b.portee, 13);        // D = 26 m
  var it = A.interpolerTable(b.table, 3.5);
  assert.strictEqual(Math.round(it.debit), 1120);
  assert.strictEqual(it.hors, false);
  assert.ok(A.interpolerTable(b.table, 6).hors);
  // Chaque tableau est trié et cohérent
  l.forEach(function (a) {
    for (var i = 1; i < a.table.length; i++) {
      assert.ok(a.table[i][0] > a.table[i - 1][0] && a.table[i][1] >= a.table[i - 1][1], a.nom);
    }
  });
});

test('arrosage jusqu\'aux limites : arroseurs en bordure, pas de débordement', function () {
  var n = Dim.dimensionner(base);
  assert.ok(n.debordement > 6);                       // portée 13 m, premier arroseur à 6 m du bord
  assert.ok(n.alertes.some(function (a) { return /sort du terrain/.test(a.texte); }));
  var r = Dim.dimensionner(avec({ limites: true }));
  assert.strictEqual(r.debordement, 0);
  assert.strictEqual(r.arroseursParRampe, 9);         // 100 m / 12 m -> 8 intervalles, 9 arroseurs
  assert.strictEqual(r.nbRampes, 6);                  // 60 m / 12 m -> 5 intervalles, 6 rampes
  assert.strictEqual(r.positionsX[0], 0);
  assert.strictEqual(r.positionsX[8], 100);
  assert.strictEqual(r.secteurs.quart, 4);
  assert.strictEqual(r.secteurs.demi, 2 * 7 + 2 * 4);
  assert.strictEqual(r.secteurs.plein, 7 * 4);
  proche(r.ecartReelArroseur, 12.5, 1e-9);
  var Plan = require('../plan.js');
  var p = Plan.dessinerPlan(avec({ limites: true }), r, 'aspersion', { portees: true });
  assert.strictEqual((p.svg.match(/<path d="M[^"]* A/g) || []).length, 4 + 22);
});

test('micro-aspersion : Hadar 7110 et 501-U', function () {
  global.window = {};
  require(path.join(__dirname, '..', '..', 'boutique', 'produits.js'));
  var c = A.catalogueArroseurs(global.window.CATALOGUE, require('../naandanjain.js'));
  var h = c.micro.filter(function (a) { return a.id === 'hadar-7110-1-4-mm'; })[0];
  assert.strictEqual(h.debit, 103);
  assert.strictEqual(h.portee, 5);
  assert.strictEqual(Math.round(A.interpolerTable(h.table, 2).debit), 103);
  assert.ok(c.micro.some(function (a) { return /501-U/.test(a.nom); }));
});

test('limites sans secteur : rampes de bord supprimées', () => {
  const base = { mode: 'aspersion', longueur: 100, largeur: 60, ecartArroseur: 12, ecartRampe: 12, debitArroseur: 1000, pressionArroseur: 3, portee: 13, postes: 1, distanceBorne: 0, denivele: 0, borneDebit: 0, bornePression: 0, limites: true, besoinJour: 5, efficience: 80 };
  const avec = Dim.dimensionner(base);
  const sans = Dim.dimensionner(Object.assign({}, base, { sansSecteur: true }));
  assert.equal(sans.nbRampes, avec.nbRampes - 2);
  assert.equal(sans.arroseursParRampe, avec.arroseursParRampe - 2);
  assert.equal(sans.secteurs.quart + sans.secteurs.demi, 0);
  assert.ok(Math.abs(sans.positionsY[0] - sans.ecartReelRampe) < 1e-9);
  assert.ok(sans.debordement > 0);
});

test('quinconce : rampes impaires décalées, un arroseur de moins', () => {
  const base = { mode: 'aspersion', longueur: 96, largeur: 60, ecartArroseur: 12, ecartRampe: 12, debitArroseur: 1000, pressionArroseur: 3, portee: 13, postes: 1, distanceBorne: 0, denivele: 0, borneDebit: 0, bornePression: 0, besoinJour: 5, efficience: 80 };
  const carre = Dim.dimensionner(base);
  const q = Dim.dimensionner(Object.assign({}, base, { quinconce: true }));
  assert.equal(q.quinconce, true);
  assert.equal(q.nbArroseurs, carre.nbArroseurs - Math.floor(carre.nbRampes / 2));
  assert.equal(q.positionsXDecale.length, q.arroseursParRampe - 1);
  assert.ok(Math.abs(q.positionsXDecale[0] - q.positionsX[0] - 6) < 1e-9);
  const plan = require('../plan.js').dessinerPlan(Object.assign({ mode: 'aspersion' }, base, { quinconce: true }), q, 'aspersion', {});
  assert.ok(plan.note.includes('quinconce'));
});

test('quinconce avec arroseurs sans secteur', () => {
  const base = { mode: 'aspersion', longueur: 100, largeur: 60, ecartArroseur: 12, ecartRampe: 12, debitArroseur: 1000, pressionArroseur: 3, portee: 13, postes: 1, distanceBorne: 0, denivele: 0, borneDebit: 0, bornePression: 0, besoinJour: 5, efficience: 80, sansSecteur: true };
  const s = Dim.dimensionner(base);
  const q = Dim.dimensionner(Object.assign({}, base, { quinconce: true }));
  assert.equal(s.sansSecteur, true);
  assert.equal(q.sansSecteur, true);
  assert.equal(q.quinconce, true);
  assert.equal(q.nbArroseurs, s.nbArroseurs - Math.floor(s.nbRampes / 2));
  // Avec les secteurs en bordure, le quinconce reste désactivé
  assert.equal(Dim.dimensionner(Object.assign({}, base, { sansSecteur: false, limites: true, quinconce: true })).quinconce, false);
});
