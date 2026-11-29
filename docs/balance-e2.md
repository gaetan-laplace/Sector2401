# Balance E2 : economie V0, file de chantiers, trajets

Source des chiffres : `npm run balance` (joue 14 jours avec les vraies fonctions de `packages/sim`).
Constantes : `packages/sim/src/balance.ts` (economie) et `fleet.ts` (vitesses).
Statut : **provisoire**, a confirmer avec le mini-serveur d'essais de fin de Phase A.

Joueur modele : 4 connexions courtes par jour (7 h, 12 h, 18 h, 22 h, ~30 min/jour), 1 planete slot 4,
met sa file de chantiers a jour a chaque connexion et depense le surplus en flotte.

## Decisions E2

| # | Decision | Valeur | Ou la changer |
|---|---|---|---|
| 1 | File de chantiers par planete | 3 ordres, couts debites a l'ordre, ils s'enchainent | `queueLimit` |
| 2 | Production d'une mine | base x niveau x 1,15^(niveau-1) | `productionGrowth` |
| 3 | Couts de batiments | couts de base de la spec (annexe 10.2) **x10** | `buildingCostScale` |
| 4 | Stock de depart | 6 000 metal / 3 500 cristal / 300 carburant ; mines 1/1/1, entrepot 1, centrale 2 | `planet.ts` |
| 5 | Carburant des raids | **a recalibrer en E4** avec le pillage reel | `fleet.ts` |

## Pourquoi x10 sur les couts de batiments

Avec les couts bruts de la spec, un niveau de mine s'amortit en moins de 3 h a j14 et les batiments ne
representent que 2 % du budget : les ressources ne sont plus un arbitrage, seul le temps de chantier compte.
La production etait deja bornee par les durees (x1,35 par niveau), donc monter les couts ne ralentit presque pas
la progression tant que l'echelle reste raisonnable.

| echelle x | mines M/C/F j14 | metal/h j14 | amortissement mine M (j7 / j14) | part du budget en batiments | flotte de saison (equiv. cuirasses, metal) | file vide |
|---|---|---|---|---|---|---|
| 1 | 14/9/5 | 118 441 | 1,7 h / 2,9 h | 2 % | 339 | 4 % |
| 5 | 14/9/5 | 118 441 | 8,4 h / 14,5 h | 11 % | 314 | 4 % |
| **10** | 14/9/5 | 108 216 | 16,8 h / 21,2 h | 20 % | 228 | 11 % |
| 20 | 12/8/4 | 76 764 | 20,0 h / 40,3 h | 40 % | 123 | 40 % |
| 40 | 9/6/3 | 36 222 | 23,8 h / 41,0 h | 42 % | 51 | 79 % |

- **x10** : un niveau se rentabilise en ~1 jour, les batiments pesent 20 % du budget (arbitrage batiment contre flotte reel), la progression reste quasi intacte.
- **x20 et plus** : la file se vide parce que le joueur n'a plus les ressources, pas parce qu'il est absent. La croissance est etranglee.
- Le x10 s'applique aux **batiments** seulement ; les couts de vaisseaux ne changent pas.

## Coefficient de production g (couts x10)

| g | metal/h j14 | amortissement mine M (j7 / j14) | part batiments | flotte (cuirasses) |
|---|---|---|---|---|
| 1,10 | 60 719 | 33,4 h / 45,4 h | 34 % | 106 |
| **1,15** | 108 216 | 16,8 h / 21,2 h | 20 % | 228 |
| 1,20 | 188 182 | 9,1 h / 10,4 h | 13 % | 423 |

Les niveaux atteints ne dependent presque pas de g (le temps de chantier borne la progression) : g regle l'echelle.

## Effet de la file a 3 ordres

La file reste vide ~11 % du temps (contre ~40 % avec un seul chantier), et ce temps vide vient surtout du manque de
ressources en debut de saison. Une absence n'est donc plus penalisee par un chantier qui s'arrete : on planifie, on part.

## Corrections de comportement (bugs de l'ebauche E1)

| Probleme | Correction |
|---|---|
| Un ordre de construction ne debitait rien et ne mettait rien en file | `orderBuild` valide, debite, met en file ; `checkBuild` valide sans effet de bord |
| Cout et duree decales d'un niveau (0 -> 1 coutait 221 au lieu de 320) | Niveau n -> n+1 = base x coef^n |
| Entrepot niveau 0 = plafond 0 | Plancher de 50 000 ; 250 000 par niveau ensuite (spec 10.3) |
| Un stock au-dessus du plafond etait ramene au plafond | Jamais reduit |
| Production = niveau x 1,45^niveau (une mine niveau 10 s'amortissait en ~2 min) | base x niveau x g^(niveau-1) |
| Trajets : `min` au lieu de `max`, valeurs inversees, 180 h pour 15 systemes | `SHIP_MINUTES_PER_DISTANCE`, `max` |

## Nouveautes du moteur

- **Rattrapage hors ligne en forme close** (`catchUp`) : equivalent tick par tick (teste), sans boucler 864 000 fois pour 10 jours. Renvoie la production perdue au plafond, pour l'afficher honnetement.
- **Energie** : demande d'un producteur niveau L = 20 x L x 1,1^L ; offre d'une centrale niveau C = 40 x C x 1,1^C (x facteur de slot). Le ratio offre/demande (plafonne a 1) multiplie toute la production.
- **Vue client** (`planetView`) : stock, plafond, production, energie, file avec temps restant, et pour chaque batiment le cout, la duree et la raison d'un eventuel blocage. Le client n'a rien a calculer.
- **Serveur** : ordres `build` et `get_planet` en WebSocket, valides cote serveur (forme, propriete, regles), cadence limitee, journal borne. Un compte de test unique en attendant E7.

## Trajets recalibres (heures, vitesse standard)

| Distance | Sonde | Intercepteur | Croiseur (lente / std / rapide) | Cuirasse |
|---|---|---|---|---|
| 5 | 0,17 | 0,33 | 1,0 / 0,5 / 0,25 | 0,83 |
| 15 | 0,5 | 1,0 | 3,0 / 1,5 / 0,75 | 2,5 |
| 48 | 1,6 | 3,2 | 9,6 / 4,8 / 2,4 | 8,0 |
| 66 (max) | 2,2 | 4,4 | 13,2 / 6,6 / 3,3 | 11,0 |

## A recalibrer en E4

10 croiseurs sur 15 systemes en standard coutent 18 000 carburant pour 8 000 de capacite de pillage : un raid de guerriers
seuls ne se rentabilise pas, il faut des transports. A mesurer avec le pillage reel.
