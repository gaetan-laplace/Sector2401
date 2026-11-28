# Balance E2 : economie V0 et trajets

Source des chiffres : `npm run balance` (joue 14 jours avec les vraies fonctions de `packages/sim`).
Toutes les constantes sont dans `packages/sim/src/balance.ts` (economie) et `fleet.ts` (vitesses).
Statut : **provisoire**, a confirmer avec le mini-serveur d'essais de fin de Phase A.

## Corrections de comportement (bugs de l'ebauche E1)

| Probleme | Correction |
|---|---|
| Un ordre de construction ne debitait rien et ne mettait rien en file | `orderBuild` valide, debite, met en file ; `checkBuild` valide sans effet de bord |
| Cout et duree decales d'un niveau (niveau 0 -> 1 coutait 221 au lieu de 320) | Niveau n -> n+1 = base x coef^n : le niveau 0 -> 1 vaut exactement le cout de base de la spec |
| Entrepot niveau 0 = plafond 0 : une planete neuve ne stockait rien | Plancher de 50 000 sans entrepot ; 250 000 par niveau ensuite (spec 10.3) |
| Un stock au-dessus du plafond etait ramene au plafond | Jamais reduit (la production s'arrete, rien n'est detruit) |
| Production = niveau x 1,45^niveau (meme coef que le cout) : une mine niveau 10 s'amortissait en ~2 min | Production = base x niveau x g^(niveau-1), g = 1,15 |
| Trajets : `min` au lieu de `max` (la flotte allait a la vitesse du plus rapide), valeurs inversees (la sonde etait la plus lente), 180 h pour 15 systemes | `SHIP_MINUTES_PER_DISTANCE`, `max` ; 15 systemes = 30 min (sonde) a 2 h 30 (cuirasse) |

## Nouveautes du moteur

- **Rattrapage hors ligne en forme close** (`catchUp`) : segments a production constante entre deux fins de chantier, equivalent tick par tick (teste), sans boucler 864 000 fois pour 10 jours d'absence. Il renvoie aussi la production **perdue au plafond**, pour l'afficher honnetement au joueur.
- **Energie** : demande d'un producteur de niveau L = 20 x L x 1,1^L ; offre d'une centrale niveau C = 40 x C x 1,1^C (x facteur de slot). Le ratio offre/demande (plafonne a 1) multiplie toute la production : sans centrale, rien ne produit.
- **Un seul chantier a la fois par planete**, comme dans l'ebauche.

## Calibrage de la production (joueur 30 min/jour, 4 connexions, 1 planete slot 4)

| g | niveaux mines M/C/F j7 | j14 | metal/h j14 | flotte de saison (equiv. cuirasses en metal) |
|---|---|---|---|---|
| 1,10 | 9/6/3 | 13/8/4 | 51 872 | 136 |
| **1,15 (retenu)** | 9/6/3 | 13/8/4 | 88 428 | 200 |
| 1,20 | 9/6/3 | 12/8/4 | 122 596 | 292 |
| 1,25 | 9/6/3 | 11/8/4 | 140 863 | 387 |

Lecture :
- Les niveaux atteints ne dependent presque pas de g : c'est le **temps de construction** (x1,35 par niveau) qui borne la progression, pas les ressources. Niveau 13 d'une mine = ~29 h de chantier.
- g regle donc surtout l'**echelle** de production. 1,15 est un point median, a ajuster apres les premiers essais.
- Le plafond de stockage mord a environ 11-14 h de production a j14 : une nuit d'absence coute un peu, une journee entiere coute vraiment (opportunite manquee, jamais destruction).
- Le **carburant** limite la flotte avant le metal : ~350 000 carburant sur la saison (un cuirasse en coute 3 500), soit environ 100 cuirasses, contre 200 en metal. C'est coherent avec "carburant = budget militaire".

## Trajets recalibres (heures, vitesse standard)

| Distance | Sonde | Intercepteur | Croiseur (lente / std / rapide) | Cuirasse |
|---|---|---|---|---|
| 5 | 0,17 | 0,33 | 1,0 / 0,5 / 0,25 | 0,83 |
| 15 | 0,5 | 1,0 | 3,0 / 1,5 / 0,75 | 2,5 |
| 48 | 1,6 | 3,2 | 9,6 / 4,8 / 2,4 | 8,0 |
| 66 (max) | 2,2 | 4,4 | 13,2 / 6,6 / 3,3 | 11,0 |

## Points a trancher avec toi

1. **File de construction a 1 chantier.** Dans la simulation, la file reste vide ~40 % du temps pour un joueur a 4 connexions/jour (les premiers niveaux durent 1-2 h). Autoriser 2-3 ordres en file (couts debites a l'ordre) corrigerait ca sans punir l'absence. Decision de design : a toi.
2. **Les couts de batiments sont negligeables face a la production** (un niveau de mine s'amortit en moins d'une heure des le niveau 5), parce que les couts de base de la spec (320 / 120 ...) sont ~100x plus petits que ceux des vaisseaux (60 000 pour un cuirasse). Le vrai arbitrage est donc **temps de chantier** et **flotte contre batiment**, pas ressources contre ressources. Si tu veux que les batiments pesent sur le budget, il faut relever leurs couts de base (annexe 10.2).
3. **Carburant des raids.** 10 croiseurs sur 15 systemes en standard : 18 000 carburant pour 8 000 de capacite de pillage. Un raid de guerriers seuls ne se rentabilise pas ; il faut des transports. A recalibrer en E4 avec le pillage reel.
4. **Ressources de depart** (utilisees par le script : 1 500 metal / 800 cristal / 300 carburant, mines 1/1/1, entrepot 1, centrale 2) : hypothese de travail, pas dans la spec. A figer avec le tutoriel (E11).
