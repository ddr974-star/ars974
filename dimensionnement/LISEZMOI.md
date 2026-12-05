# Dimensionnement irrigation

Application web pour téléphone : dimensionner une parcelle en **aspersion**, **micro-aspersion** ou **goutte-à-goutte**. Tous les paramètres se règlent au curseur (ou en tapant la valeur), les résultats se mettent à jour en direct.

Ouvrir `dimensionnement/index.html`. Sur iPhone ou Android, « Ajouter à l'écran d'accueil » l'installe comme une application ; elle fonctionne ensuite hors réseau.

## Ce que l'outil calcule
- **Débit** : nombre d'arroseurs, débit total, débit par poste (= débit à fournir par la borne), postes minimum pour la borne.
- **Pression à la borne** : pression de l'arroseur + canne + rampe + conduite mère + **dénivelé** (0,0981 bar/m) + pertes en tête (filtre, vanne).
- **Tuyau mère** : plus petit PE100 PN10 dont la vitesse reste sous 1,5 m/s (ou diamètre imposé au curseur), avec vitesse et perte de charge.
- **Rampe** : diamètre conseillé (règle des 20 % de variation de pression, ou plage de régulation pour les goutteurs autorégulants).
- **Arrosage** : pluviométrie, recouvrement, durée par poste et par jour.
- **Plan d'implantation** : dessin à l'échelle de la parcelle avec rampes, arroseurs, portées, postes en couleur, conduite mère et borne.
- **Arroser jusqu'aux limites** : option qui pose les arroseurs sur les bords, en secteur (90° aux coins, 180° sur les côtés), pour que l'eau ne sorte pas du terrain. Sans l'option, l'outil indique de combien l'eau déborde.
- **Arroseurs sans secteur** (combinable avec le quinconce) : supprime les rampes de bord et les arroseurs en bout de rampe, tous en plein cercle ; indique le débordement ou la bande sèche le long des bords.
- **Quinconce** (pas avec les secteurs en bordure) : une rampe sur deux décalée d'un demi-écartement, avec un arroseur de moins ; conseil d'écartement en triangle équilatéral (0,87 × écartement sur la rampe).
- **Rubriques repliables** : chaque carte, de couleur différente, s'ouvre et se ferme d'un toucher sur son titre, avec un résumé quand elle est fermée ; les résultats sont découpés en sous-rubriques (Débit, Pression, Tuyau mère, Rampe, Arrosage) ; boutons « Tout replier » et « Tout déplier ».

## Données des arroseurs
- Goutteurs : lus dans `boutique/produits.js` (le catalogue de la boutique), plus des tubes à goutteurs intégrés.
- Asperseurs NaanDanJain (19 modèles, 95 buses) : tableaux pression / débit / diamètre mouillé du catalogue « Aspersion » 01/2019, dans `naandanjain.js`. Le débit et la portée suivent la pression par interpolation dans le tableau.
- Micro-aspersion : Hadar 7110 (11 buses de 0,8 à 2,3 mm, débits à 2 bar de la fiche NaanDanJain, diamètres du catalogue France Arrosage 2026 p. 157, autres pressions en √P), 501-U et 501/502 angle bas (tableaux NaanDanJain).
- Autres asperseurs et micro-asperseurs : valeurs indicatives dans `arroseurs.js`, à vérifier sur la fiche du fabricant.

## Méthode
Darcy-Weisbach avec Swamee-Jain (tube PE, rugosité 0,007 mm, eau à 20 °C), facteur de Christiansen pour les tubes à sorties multiples, ¾ de la perte de la rampe pour les arroseurs non régulés.

## Tests
```
node --test dimensionnement/test/calc.test.js
```
