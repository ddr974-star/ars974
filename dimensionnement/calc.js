/* Calculs hydrauliques du dimensionnement d'une parcelle.
   Fonctions pures, sans accès à la page : utilisables dans le navigateur
   (window.Dim) et dans Node pour les tests (module.exports). */
(function (racine) {
  'use strict';

  var G = 9.81;
  var NU = 1.01e-6;          // viscosité cinématique de l'eau à 20 °C (m²/s)
  var BAR_PAR_M = 0.0981;    // 1 m de colonne d'eau = 0,0981 bar
  var M_EXPOSANT = 1.75;     // exposant du débit dans la perte de charge (écoulement turbulent lisse)

  /* Tubes de polyéthylène. di = diamètre intérieur (mm), eps = rugosité (mm). */
  var TUBES_MERE = [
    { nom: 'PE100 PN10 Ø25', de: 25, di: 21.0 },
    { nom: 'PE100 PN10 Ø32', de: 32, di: 28.0 },
    { nom: 'PE100 PN10 Ø40', de: 40, di: 35.2 },
    { nom: 'PE100 PN10 Ø50', de: 50, di: 44.0 },
    { nom: 'PE100 PN10 Ø63', de: 63, di: 55.4 },
    { nom: 'PE100 PN10 Ø75', de: 75, di: 66.0 },
    { nom: 'PE100 PN10 Ø90', de: 90, di: 79.2 },
    { nom: 'PE100 PN10 Ø110', de: 110, di: 96.8 },
    { nom: 'PE100 PN10 Ø125', de: 125, di: 110.2 },
    { nom: 'PE100 PN10 Ø160', de: 160, di: 141.0 }
  ];
  var TUBES_RAMPE = [
    { nom: 'PEBD Ø16', de: 16, di: 13.6 },
    { nom: 'PEBD Ø20', de: 20, di: 17.0 },
    { nom: 'PEBD Ø25', de: 25, di: 21.0 },
    { nom: 'PE Ø32', de: 32, di: 28.0 },
    { nom: 'PE Ø40', de: 40, di: 35.2 },
    { nom: 'PE Ø50', de: 50, di: 44.0 },
    { nom: 'PE Ø63', de: 63, di: 55.4 }
  ];
  var RUGOSITE_PE = 0.007; // mm
  var VITESSE_MAX = 1.5;   // m/s, limite usuelle dans une conduite d'irrigation
  var VITESSE_MAX_RAMPE = 2; // m/s, limite dans une rampe

  /* Vitesse (m/s) pour un débit en m³/h dans un tube de diamètre intérieur di (mm). */
  function vitesse(qM3h, diMm) {
    var d = diMm / 1000;
    return (qM3h / 3600) / (Math.PI * d * d / 4);
  }

  /* Coefficient de frottement de Darcy (Swamee-Jain, laminaire en dessous de Re 2000). */
  function coefFrottement(re, diMm, epsMm) {
    if (re <= 0) return 0;
    if (re < 2000) return 64 / re;
    var a = (epsMm / diMm) / 3.7 + 5.74 / Math.pow(re, 0.9);
    var l = Math.log(a) / Math.LN10;
    return 0.25 / (l * l);
  }

  /* Perte de charge linéaire (m de colonne d'eau par mètre de tube). */
  function perteUnitaire(qM3h, diMm, epsMm) {
    if (qM3h <= 0) return 0;
    var v = vitesse(qM3h, diMm);
    var re = v * (diMm / 1000) / NU;
    var f = coefFrottement(re, diMm, epsMm === undefined ? RUGOSITE_PE : epsMm);
    return f * v * v / (2 * G * (diMm / 1000));
  }

  /* Facteur de Christiansen : réduit la perte d'un tube qui distribue son débit
     par n sorties régulières (première sortie à un écartement de l'entrée). */
  function facteurChristiansen(n) {
    if (n <= 1) return 1;
    var m = M_EXPOSANT;
    return 1 / (m + 1) + 1 / (2 * n) + Math.sqrt(m - 1) / (6 * n * n);
  }

  function mVersBar(m) { return m * BAR_PAR_M; }

  /* Débit d'un arroseur à une autre pression : q = qn × √(P / Pn). */
  function debitAPression(qn, pn, p) {
    if (pn <= 0) return qn;
    return qn * Math.sqrt(Math.max(p, 0) / pn);
  }

  /* Calcul principal.
     e : {
       mode: 'aspersion' | 'micro' | 'goutte',
       longueur, largeur        (m) : la rampe court dans la longueur, la conduite mère dans la largeur
       ecartArroseur, ecartRampe (m) : écartement sur la rampe et entre rampes
       debitArroseur            (L/h)
       pressionArroseur         (bar) : pression de fonctionnement
       autoregulant, pMin, pMax (bar) : arroseurs autorégulants
       portee                   (m, informatif)
       postes                   : nombre de postes (secteurs arrosés l'un après l'autre)
       alimentationMilieu       : rampes alimentées au milieu (deux demi-rampes)
       distanceBorne            (m) : de la borne au bord de la parcelle
       denivele                 (m) : du niveau de la borne au point haut (négatif si la parcelle est plus basse)
       pertesSingulieres        (%) : coudes, tés, vannes, ajoutés aux pertes linéaires
       pertesEquipement         (bar) : filtre, vanne, compteur, régulateur en tête
       hauteurCanne             (m) : hauteur de l'arroseur au-dessus du sol
       borneDebit, bornePression : ce que la borne fournit
       besoinJour               (mm/j), efficience (%)
       diametreMere, diametreRampe : index forcé dans les tables, ou -1 pour automatique
     } */
  function dimensionner(e) {
    var r = { alertes: [] };
    var L = Math.max(e.longueur, 1);
    var W = Math.max(e.largeur, 1);
    var ea = Math.max(e.ecartArroseur, 0.05);
    var el = Math.max(e.ecartRampe, 0.1);
    var qa = Math.max(e.debitArroseur, 0.1);          // L/h
    var postes = Math.max(1, Math.round(e.postes));
    var coefSing = 1 + Math.max(e.pertesSingulieres || 0, 0) / 100;

    // Arrosage jusqu'aux limites : arroseurs posés sur le bord, en secteur (90° aux coins, 180° sur les côtés),
    // écartement réel ajusté pour tomber juste sur la longueur et la largeur.
    // « Arroseurs sans secteur » part de la même grille posée sur les limites
    var limites = (!!e.limites || !!e.sansSecteur) && e.mode !== 'goutte';
    var nX, nY;
    if (limites) {
      nX = Math.max(2, Math.round(L / ea) + 1);
      nY = Math.max(2, Math.round(W / el) + 1);
      ea = L / (nX - 1);
      el = W / (nY - 1);
    }
    // Arroseurs sans secteur (plein cercle uniquement) : on supprime les rampes de bord et les arroseurs
    // en bout de rampe, pour ne pas arroser hors du terrain.
    var sansSecteur = limites && !!e.sansSecteur;
    // Quinconce possible avec des arroseurs sans secteur (tous en plein cercle), pas avec les secteurs en bordure
    r.limites = limites;
    r.sansSecteur = sansSecteur;
    r.ecartReelArroseur = ea;
    r.ecartReelRampe = el;

    r.surface = L * W;
    r.nbRampes = limites ? nY : Math.max(1, Math.round(W / el));
    r.arroseursParRampe = limites ? nX : Math.max(1, Math.round(L / ea));
    r.positionsX = []; r.positionsY = [];
    for (var ix = 0; ix < r.arroseursParRampe; ix++) r.positionsX.push(limites ? ix * ea : (ix + 0.5) * ea);
    for (var iy = 0; iy < r.nbRampes; iy++) r.positionsY.push(limites ? iy * el : (iy + 0.5) * el);
    if (sansSecteur) {
      // On retire la première et la dernière rampe, et le premier et le dernier arroseur de chaque rampe
      r.positionsX = nX > 2 ? r.positionsX.slice(1, -1) : [L / 2];
      r.positionsY = nY > 2 ? r.positionsY.slice(1, -1) : [W / 2];
      r.rampesSupprimees = r.nbRampes - r.positionsY.length;
      r.nbRampes = r.positionsY.length;
      r.arroseursParRampe = r.positionsX.length;
      r.secteurs = { quart: 0, demi: 0, plein: r.nbRampes * r.arroseursParRampe };
    } else if (limites) {
      r.secteurs = {
        quart: 4,
        demi: 2 * Math.max(0, nX - 2) + 2 * Math.max(0, nY - 2),
        plein: Math.max(0, nX - 2) * Math.max(0, nY - 2)
      };
    }
    // Quinconce : une rampe sur deux décalée d'un demi-écartement, avec un arroseur de moins
    var quinconce = !!e.quinconce && (!limites || sansSecteur) && e.mode !== 'goutte' && r.arroseursParRampe >= 2 && r.nbRampes >= 2;
    r.quinconce = quinconce;
    r.positionsXDecale = quinconce ? r.positionsX.slice(0, -1).map(function (x) { return x + ea / 2; }) : r.positionsX;
    var rampesDecalees = quinconce ? Math.floor(r.nbRampes / 2) : 0;
    r.nbArroseurs = r.nbRampes * r.arroseursParRampe - rampesDecalees;
    r.debitTotal = r.nbArroseurs * qa / 1000;         // m³/h, si tout arrosait en même temps
    r.pluviometrie = qa / (ea * el);                  // mm/h (L/h par m²)

    if (postes > r.nbRampes) {
      postes = r.nbRampes;
      r.alertes.push({ niveau: 'info', texte: 'Nombre de postes ramené à ' + postes + ' : il ne peut pas dépasser le nombre de rampes.' });
    }
    r.postes = postes;
    r.rampesParPoste = Math.ceil(r.nbRampes / postes);
    r.debitPoste = r.rampesParPoste * r.arroseursParRampe * qa / 1000; // m³/h

    // ---------- Rampe ----------
    var longRampe = e.alimentationMilieu ? L / 2 : L;
    var sortiesRampe = e.alimentationMilieu ? Math.ceil(r.arroseursParRampe / 2) : r.arroseursParRampe;
    var qRampe = sortiesRampe * qa / 1000;
    r.debitRampe = qRampe;
    r.longueurRampe = longRampe;

    var pn = e.pressionArroseur;
    var perteAdmise;      // bar admis sur la rampe
    var pFin;             // pression mini à garder en bout de rampe
    if (e.autoregulant) {
      pFin = e.pMin + 0.2;
      perteAdmise = Math.max(e.pMax - pFin, 0.1);
    } else {
      pFin = pn;
      perteAdmise = 0.2 * pn; // règle des 20 % : ±10 % de débit sur la rampe
    }
    r.perteAdmiseRampe = perteAdmise;

    var fR = facteurChristiansen(sortiesRampe);
    function perteRampe(t) {
      return mVersBar(perteUnitaire(qRampe, t.di) * longRampe * fR * coefSing);
    }
    var iR = e.diametreRampe;
    if (iR === undefined || iR < 0 || iR >= TUBES_RAMPE.length) {
      iR = TUBES_RAMPE.length - 1;
      for (var k = 0; k < TUBES_RAMPE.length; k++) {
        if (perteRampe(TUBES_RAMPE[k]) <= perteAdmise && vitesse(qRampe, TUBES_RAMPE[k].di) <= VITESSE_MAX_RAMPE) { iR = k; break; }
      }
      r.rampeAuto = true;
    }
    r.indexRampe = iR;
    r.tubeRampe = TUBES_RAMPE[iR];
    r.perteRampe = perteRampe(r.tubeRampe);
    r.vitesseRampe = vitesse(qRampe, r.tubeRampe.di);
    if (r.perteRampe > perteAdmise) {
      r.alertes.push({ niveau: 'alerte', texte: 'La perte de charge dans la rampe (' + fmt(r.perteRampe, 2) + ' bar) dépasse ce qui est admis (' + fmt(perteAdmise, 2) + ' bar) : l\'arrosage sera irrégulier. Prenez un tube plus gros, raccourcissez la rampe ou alimentez-la au milieu.' });
    }
    if (r.vitesseRampe > VITESSE_MAX_RAMPE) {
      r.alertes.push({ niveau: 'alerte', texte: 'Vitesse de ' + fmt(r.vitesseRampe, 2) + ' m/s dans la rampe ' + r.tubeRampe.nom + ' (maximum conseillé ' + fmt(VITESSE_MAX_RAMPE, 1) + ' m/s) : ce tube ne fait pas passer ' + fmt(qRampe * 1000, 0) + ' L/h.' });
    }
    // Nombre maxi d'arroseurs que ce tube accepte avec le même écartement
    r.maxArroseursRampe = 0;
    for (var nMax = 1; nMax <= 2000; nMax++) {
      var qn = nMax * qa / 1000;
      var pn2 = mVersBar(perteUnitaire(qn, r.tubeRampe.di) * nMax * ea * facteurChristiansen(nMax) * coefSing);
      if (pn2 > perteAdmise || vitesse(qn, r.tubeRampe.di) > VITESSE_MAX_RAMPE) break;
      r.maxArroseursRampe = nMax;
    }
    if (r.maxArroseursRampe < sortiesRampe) {
      r.alertes.push({ niveau: 'alerte', texte: 'Un tube ' + r.tubeRampe.nom + ' accepte au plus ' + r.maxArroseursRampe + ' arroseurs de ' + fmt(qa, qa < 10 ? 1 : 0) + ' L/h tous les ' + fmt(ea, 2) + ' m' + (e.alimentationMilieu ? ' de chaque côté' : '') + ', il en faut ' + sortiesRampe + '.' });
    }

    // Pression à l'entrée de la rampe
    if (e.autoregulant) {
      r.pressionEntreeRampe = pFin + r.perteRampe;
    } else {
      r.pressionEntreeRampe = pn + 0.75 * r.perteRampe;
    }
    r.pressionEntreeRampe += mVersBar(Math.max(e.hauteurCanne || 0, 0));

    // ---------- Conduite mère ----------
    // Le poste le plus éloigné : transport de la borne jusqu'à lui, puis distribution sur sa largeur.
    var largeurPoste = W / postes;
    var transport = Math.max(e.distanceBorne, 0) + (W - largeurPoste);
    var fM = facteurChristiansen(r.rampesParPoste);
    r.longueurMere = Math.max(e.distanceBorne, 0) + W;
    function perteMere(t) {
      var j = perteUnitaire(r.debitPoste, t.di);
      return mVersBar(j * (transport + largeurPoste * fM) * coefSing);
    }
    r.candidatsMere = TUBES_MERE.map(function (t, i) {
      return { index: i, nom: t.nom, de: t.de, di: t.di, vitesse: vitesse(r.debitPoste, t.di), perte: perteMere(t) };
    });
    var iM = e.diametreMere;
    if (iM === undefined || iM < 0 || iM >= TUBES_MERE.length) {
      iM = TUBES_MERE.length - 1;
      for (var m = 0; m < r.candidatsMere.length; m++) {
        if (r.candidatsMere[m].vitesse <= VITESSE_MAX) { iM = m; break; }
      }
      r.mereAuto = true;
    }
    r.indexMere = iM;
    r.tubeMere = TUBES_MERE[iM];
    r.vitesseMere = r.candidatsMere[iM].vitesse;
    r.perteMere = r.candidatsMere[iM].perte;
    if (r.vitesseMere > VITESSE_MAX) {
      r.alertes.push({ niveau: 'alerte', texte: 'Vitesse de ' + fmt(r.vitesseMere, 2) + ' m/s dans la conduite mère (maximum conseillé 1,5 m/s) : risque de coups de bélier et pertes de charge fortes.' });
    }

    // ---------- Borne ----------
    r.pressionDenivele = mVersBar(e.denivele || 0);
    r.pertesEquipement = Math.max(e.pertesEquipement || 0, 0);
    r.pressionBorne = r.pressionEntreeRampe + r.perteMere + r.pressionDenivele + r.pertesEquipement;
    r.debitBorne = r.debitPoste;

    if (e.borneDebit > 0) {
      r.postesMini = Math.ceil(r.debitTotal / e.borneDebit - 1e-9);
      if (r.debitBorne > e.borneDebit + 1e-9) {
        r.alertes.push({ niveau: 'alerte', texte: 'La borne fournit ' + fmt(e.borneDebit, 1) + ' m³/h mais un poste demande ' + fmt(r.debitBorne, 2) + ' m³/h. Passez à au moins ' + Math.min(r.postesMini, r.nbRampes) + ' postes.' });
      }
    }
    if (e.bornePression > 0 && r.pressionBorne > e.bornePression + 1e-9) {
      r.alertes.push({ niveau: 'alerte', texte: 'Il faut ' + fmt(r.pressionBorne, 2) + ' bar à la borne, elle n\'en fournit que ' + fmt(e.bornePression, 1) + '. Augmentez le diamètre de la conduite mère, ajoutez des postes ou prévoyez un surpresseur.' });
    }
    if (e.bornePression > 0 && r.pressionBorne <= e.bornePression) {
      r.reserveBorne = e.bornePression - r.pressionBorne;
      if (r.reserveBorne > 1.5) {
        r.alertes.push({ niveau: 'info', texte: 'La borne a ' + fmt(r.reserveBorne, 1) + ' bar de réserve : un régulateur de pression en tête est conseillé.' });
      }
    }

    // ---------- Recouvrement (aspersion et micro) ----------
    if (e.mode !== 'goutte' && e.portee > 0) {
      var diam = 2 * e.portee;
      r.recouvrementArroseur = ea / diam;
      r.recouvrementRampe = el / diam;
      if (quinconce) {
        r.alertes.push({ niveau: 'info', texte: 'Quinconce : une rampe sur deux est décalée de ' + fmt(ea / 2, 2) + ' m et porte un arroseur de moins. Pour un triangle équilatéral, écartez les rampes de ' + fmt(0.866 * ea, 1) + ' m (0,87 × l\'écartement sur la rampe).' });
      } else if (!limites) {
        r.alertes.push({ niveau: 'info', texte: 'Astuce : la disposition en quinconce (une rampe sur deux décalée) répartit l\'eau plus régulièrement, surtout avec du vent. Cochez « Disposition en quinconce » dans la rubrique Parcelle.' });
      }
      if (!limites) {
        // Débordement : distance dont l'eau dépasse les limites du terrain
        r.debordement = Math.max(0, e.portee - Math.min(ea, el) / 2);
        if (r.debordement > 0.05) {
          r.alertes.push({ niveau: 'info', texte: 'L\'eau sort du terrain de ' + fmt(r.debordement, 1) + ' m sur les bords (portée ' + fmt(e.portee, 1) + ' m, premier arroseur à ' + fmt(Math.min(ea, el) / 2, 1) + ' m du bord). Pour l\'éviter, activez « Arroser jusqu\'aux limites sans déborder ».' });
        }
      } else if (sansSecteur) {
        // Premier arroseur à un écartement du bord : l'eau dépasse si la portée est plus grande,
        // une bande reste sèche si elle est plus petite.
        var bordMin = Math.min(r.positionsX[0], r.positionsY[0]);
        var bordMax = Math.max(r.positionsX[0], r.positionsY[0]);
        r.debordement = Math.max(0, e.portee - bordMin);
        r.bandeSeche = Math.max(0, bordMax - e.portee);
        r.alertes.push({ niveau: 'info', texte: 'Arroseurs sans secteur : les 2 rampes de bord et les arroseurs en bout de rampe sont supprimés. Il reste ' + r.nbRampes + ' rampe' + (r.nbRampes > 1 ? 's' : '') + ' de ' + r.arroseursParRampe + ' arroseurs, tous en plein cercle, le premier à ' + fmt(bordMin, 1) + ' m du bord.' +
          (r.debordement > 0.05 ? ' L\'eau sort encore de ' + fmt(r.debordement, 1) + ' m (portée ' + fmt(e.portee, 1) + ' m).' : '') +
          (r.bandeSeche > 0.05 ? ' Une bande de ' + fmt(r.bandeSeche, 1) + ' m le long des bords n\'est pas atteinte par l\'eau.' : '') });
      } else {
        r.debordement = 0;
        r.alertes.push({ niveau: 'info', texte: 'Si vos arroseurs n\'ont pas de réglage de secteur, cochez « Arroseurs sans secteur » : les rampes de bord seront supprimées.' });
        r.alertes.push({ niveau: 'info', texte: 'Arroseurs en bordure : ' + r.secteurs.quart + ' en quart de cercle (90°) aux coins, ' + r.secteurs.demi + ' en demi-cercle (180°) sur les côtés, ' + r.secteurs.plein + ' en plein cercle. Avec un même débit sur un secteur plus petit, la pluviométrie double sur les côtés et quadruple aux coins : prenez des buses plus petites en bordure, ou des buses à pluviométrie constante.' });
      }
      if (ea > 0.65 * diam || el > 0.65 * diam) {
        r.alertes.push({ niveau: 'alerte', texte: 'Écartement trop grand pour une portée de ' + fmt(e.portee, 1) + ' m : restez sous ' + fmt(0.65 * diam, 1) + ' m (65 % du diamètre arrosé) pour un bon recouvrement.' });
      }
    }

    // ---------- Durée d'arrosage ----------
    var eff = Math.min(Math.max(e.efficience || 100, 10), 100) / 100;
    r.besoinBrut = (e.besoinJour || 0) / eff;
    r.dureePoste = r.pluviometrie > 0 ? r.besoinBrut / r.pluviometrie : 0; // h
    r.dureeTotale = r.dureePoste * postes;
    r.volumeJour = r.besoinBrut * r.surface / 1000; // m³/j
    if (r.dureeTotale > 20) {
      r.alertes.push({ niveau: 'alerte', texte: 'Il faudrait ' + fmt(r.dureeTotale, 1) + ' h par jour pour arroser tous les postes : réduisez le nombre de postes ou augmentez la pluviométrie.' });
    }
    if (e.mode === 'aspersion' && r.pluviometrie > 15) {
      r.alertes.push({ niveau: 'info', texte: 'Pluviométrie de ' + fmt(r.pluviometrie, 1) + ' mm/h : vérifiez qu\'elle reste sous la vitesse d\'infiltration du sol pour éviter le ruissellement.' });
    }
    return r;
  }

  function fmt(n, dec) {
    return Number(n).toFixed(dec).replace('.', ',');
  }

  var Dim = {
    TUBES_MERE: TUBES_MERE,
    TUBES_RAMPE: TUBES_RAMPE,
    VITESSE_MAX: VITESSE_MAX,
    vitesse: vitesse,
    perteUnitaire: perteUnitaire,
    facteurChristiansen: facteurChristiansen,
    debitAPression: debitAPression,
    mVersBar: mVersBar,
    dimensionner: dimensionner,
    fmt: fmt
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Dim;
  else racine.Dim = Dim;
})(this);
