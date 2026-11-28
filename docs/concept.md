# Concept v0 : boucles, combat, économie, covenant

Ce document consolide tes réponses au questionnaire en un concept cohérent et actionnable. Chaque décision majeure est tracée. Les points où j'ai proposé une solution (marqués "Proposition") sont à valider ou ajuster.

## 0. Réponses consolidées (référence)

| Thème | Ta décision |
|---|---|
| Audience/fantasme | Nostalgiques OGame ; explorer/collecter, avec la possibilité d'embêter ses voisins et bousculer leur progression |
| Ton | Réaliste-futuriste, part d'imagination |
| Ambition | Passion project, jouable en ligne rapidement ; pas de monétisation, beta gratuite |
| Partie | Saisons de 2-4 semaines, condition de victoire mixte (points global + minimums par chapitre : militaire, recherche, économie, batailles remportées) |
| Arrivées en cours de saison | Autorisées, en connaissance de cause |
| Métaprogression | Titres et succès |
| Temps de jeu | Progression proportionnelle à l'investissement ; ~30 min/jour pour une progression "lambda" |
| Absence | Coût assumé (opportunités manquées), jamais destructrice ; 10 jours sans connexion = compte dormant, pillable |
| Boucle session | Arbitrer les productions, envoyer des missions, espionner/attaquer, améliorer sa position |
| Principe fondateur | "Aucun timer sans décision associée" : validé |
| Temps | Temps réel à la OGame (files, trajets), rien d'instantané |
| Économie | 4 ressources dont une rare ; carburant = budget militaire ; coûts croissants mais contenus ; stockage limité ; troc avec cours officiel de référence |
| Flotte à quai | Usure/vieillissement pour empêcher les flottes immobiles |
| Pillage | Max 2 attaques par attaquant sur la même cible par 24 h |
| Débris | Visibles de tous, ramassables par tous |
| Énergie | Nécessaire (ressource limitante) |
| Combat | Probabiliste par rounds ; attaquant = composition seulement ; espionnage dépendant de la technologie et du nombre de sondes ; attaquant identifié (représailles possibles) |
| Nouveauté : repli | Quand 50 % de la flotte est détruite, les survivants ont une chance de fuir (mécanique détaillée en §2) |
| Défenses | Statiques ; alliance = batailles multi-joueurs dès la V1 |
| Destruction | Permanente mais récupérable (lune, flotte, défenses reconstruisibles) |
| Monde | 7 galaxies × 49 systèmes × 7 planètes (2 401 slots) ; soleil central ; espace profond non conquérable ; lunes naturelles (événements) ou artificielles |
| Colonisation | Libre, critères de plus en plus exigeants ; planètes par slot : chaudes = énergie, froides = carburant, extrémités petites, position 4 = équilibre optimal |
| Services | Pas de zones spéciales ; pas de bluff/désinformation en V1 ; pas de notifications push (alertes in-game) |
| Tech | Arbre à embranchements exclusifs, 12 technologies par saison, permanentes dans la saison, équilibrées (militaire/économie/déplacement/renseignement) |
| Social | Alliances : nom + tag, tout le reste libre ; diplomatie informelle ; messagerie in-game + forum |
| UX | Première émotion : sous 1 h ; tutoriel jouable finissant par un raid réussi ; rituel de retour = résumé d'événements ; notifications ciblées (attaques orchestrées/subies, espionnage, exploration, colonisation) ; jouable intégralement au mobile ; compte avec minimum d'infos |
| Off | Pas de monétisation, pas d'échange de cosmétiques, pas de push, pas de FOMO |
| Signature | "Le raid honnête et lisible" ; différenciateurs : onboarding, coopération asynchrone, saisons avec fin |

---

## 1. Concept paper (1 page)

### 1.1 Pitch

Un jeu de stratégie spatiale par navigateur, en saisons de 2 à 4 semaines, où la progression récompense les bonnes décisions plutôt que la présence permanente. On y bâtit un empire sur des planètes aux caractéristiques réelles (chaleur, taille, ressources), on y explore l'espace profond, et on y mène des raids offensifs mais honnêtes : aucune attaque n'est anonyme ni entachée d'arbitraire, tout se voit, tout se mesure, et les revers sont récupérables.

### 1.2 Le fantasme

Explorer et collectionner (planètes, lunes, découvertes), tout en gardant le droit d'embêter ses voisins : perturber leur progression, saisir leurs opportunités, les forcer à réagir. Le joueur compétent qui investit 30 minutes par jour peut prospérer ; celui qui investit davantage peut devancer, grâce à la qualité des décisions et non à la pression horaire.

### 1.3 La signature : "le raid honnête"

Un raid, pour nous, c'est :
1. **Une préparation** : espionnage (technologie + sondes), estimation du risque, choix de la cible.
2. **Un envoi au temps réel** : la flotte voyage, visible sauf si le défenseur cache ses mouvements (technologies dédiées).
3. **Une résolution probabiliste en rounds**, lisible : le rapport de combat explique les causes de la victoire ou de la défaite.
4. **Une identité** : l'attaquant n'est pas anonyme, sa position est révélée ; la revanche est possible.
5. **Un sort humain** : à partir de 50 % de pertes, une partie des survivants peut fuir. On ne détruit jamais des mois de travail en un clic : on les marque, la suite appartient au joueur.
6. **Une trace** : les dégâts laissent des débris, visibles de tous, que tous peuvent récolter.

### 1.4 Les boucles

- **Session (5-20 min)** : arbitrer la production, lancer missions et raids, lire le renseignement, améliorer sa position. Chaque timer lancé a été une décision.
- **Journalier** : le résumé de retour (attaques subies/orchestrées, espionnages, explorations, colonisations, rendements), puis le nouveau plan d'ordres.
- **Saison (2-4 semaines)** : arbre technologique à voies exclusives (12 max), colonisation de plus en plus exigeante, guerre d'alliances, course aux quatre chapitres de points (militaire, recherche, économie, batailles).

### 1.5 Conditions de victoire (proposition à affiner)

Le premier à atteindre les seuils de la saison remporte la saison, à la date de fin :
- Seuil de **points global** ;
- Seuil **militaire** (valeur de flotte + défenses) ;
- Seuil **recherche** (technologies acquises) ;
- Seuil **économie** (production, colonies, infrastructures) ;
- Seuil de **batailles remportées**.

Alternative plus dramatique : la victoire met fin à la saison immédiatement (fin "coup de théâtre"), avec au minimum 1 semaine garantie. Titre permanent et succès en métaprogression.

### 1.6 Positionnement

Ce qu'on refuse : la punition de déconnexion, le timer-checking aveugle, le pay-to-win, le FOMO, l'univers encombré de milliers d'inactifs. Ce qu'on garde d'OGame : le temps réel, l'économie de carburant, l'information, les débris, le poisson toujours un peu plus gros... mais dans un univers borné de 7 × 49 × 7 = 2 401 slots de planètes, où chaque joueur a une place réelle.

---

## 2. Spécification du système de combat

### 2.1 Structure

- Combat = suite de **rounds simultanés** (max 6), chaque partie (flotte de chaque camp + défenses statiques) tire en même temps.
- Chaque type de vaisseau a : **arme** (dégâts randomisés ±10 %), **bouclier** (absorbe une partie des dégâts, régénère entre les rounds), **coque** (structure). Une flotte tombe quand toutes les coques sont à zéro.
- **Tir rapide (rapidfire)** : certains vaisseaux tirent plusieurs fois contre une classe faible (ex. intercepteurs contre transports). Conservé : il crée les compositions anti-mesures réfléchies.
- Les **défenses statiques** ne bougent pas, ne fuient pas, régénèrent leur bouclier après le combat ; la flotte survivante d'un défenseur peut être à quai (avec usure, §3.4) ou en vol.

### 2.2 La mécanique de repli (ta proposition, détaillée)

- Déclencheur : quand une flotte tombe **sous 50 % de son effectif initial** (valeur en vaisseaux), les rounds suivants donnent à chaque vaisseau survivant une **chance de fuite**.
- Taux de fuite suggéré, à équilibrer : `f = base (20 %) + moteur du vaisseau (10-30 %) + bonus parcours`, plafonné à 80 %.
- Les vaisseaux qui fuient **quittent le combat définitivement ce round** et rentrent chez eux (coût en carburant du trajet retour, le pillage collecté est conservé).
- L'attaquant choisit son **ordre de repli** avant l'envoi : "tenir jusqu'au bout" ou "dégager à 50 %". Le défenseur, s'il voit venir l'attaque, peut décider de **retirer sa flotte** (elle fuit en vol) : raid raté pour l'attaquant, mais sa flotte entière a coûté son carburant.
- Effet de design : on garde le suspense du probabiliste, on supprime l'annihilation totale en un clic, et une nouvelle stat de prestige apparaît (les "flottes invaincues").

### 2.3 Espionnage

- Le contenu du rapport dépend de : la différence de **technologie espionnage** entre attaquant et cible, et le **nombre de sondes envoyées**.
- Sous un certain seuil : échec (tentative détectée). Au-dessus : ratios, quantités, mais avec **incertitude** (intervalles, ex. "flotte estimée : 40-60 intercepteurs"). À 100 % : valeurs exactes.
- L'espionnage est visible par la cible (alerte in-game, jamais de push) : c'est déjà une pression, comme dans OGame.

### 2.4 Post-combat

- Rapport complet avec **attribution claire de chaque perte** et de sa cause ("lisibilité honnête").
- L'attaquant est identifié (nom + coordonnées de départ). Défenseur avisé de tout.
- Pillage plafonné par le **stockage** du défenseur et la règle des **2 attaques/24 h par attaquant**.
- Les pertes en flotte et en défense produisent des **débris visibles de tous** : mécanique du premier arrivé.

### 2.5 Combat d'alliance (V1)

- Une attaque peut être déclarée sur un joueur, et **les alliés du défenseur peuvent s'interposer** (positionnées à temps). Phase de préparation = fenêtre où les alliés peuvent arriver : cela crée la bataille multi-joueurs sans surveillance en continu.
- Version simple V1 : seules les flottes **déjà présentes en orbite** défensive de la planète se joignent au combat. Version 1.1 : appels aux alliés planifiés.

### 2.6 Destruction et reconstruction

- Une **lune** peut être détruite (unité lourde dédiée, coût militaire réel), une flotte anéantie, des défenses démolies. Rien de cela n'est perdu pour toujours : tout se reconstruit, avec du temps et des ressources.
- Une planète colonisée ne peut pas être effacée de la carte en V1 : on ne détruit pas les joueurs, on les marque. À réexaminer plus tard si le besoin d'escalade punitive apparaît.

---

## 3. Spécification de l'économie

### 3.1 Les 4 ressources

| Ressource | Rôle | Couleur du gameplay |
|---|---|---|
| **Métal** | Structures de base (bâtiments, coques) | Volume, minage de masse |
| **Cristal** | Composants, électronique (vaisseaux, recherche) | Précision, technologie |
| **Carburant** | Tout déploiement de flotte, cycles de trajets | Budget militaire, arbitrage mobilité/immobilité |
| **Exotique (nom à définir)** | Ressource rare : technologie avancée, lunes artificielles, vaisseaux spéciaux | Zones froides/profondes à capter, tensions géopolitiques |

### 3.2 Production par position de planète (7 slots par système, du soleil au vide)

| Slot | Climat | Bonus | Malus |
|---|---|---|---|
| 1-2 | Brûlantes | Énergie solaire maximale | Petites, peu de carburant |
| 3-5 | Tempérées | Grande taille, position d'équilibre (position 4 = optimale) | Bonus moyens partout |
| 6-7 | Glacées | Prospection de carburant maximale, gisements d'exotique | Petites, énergie limitée |

Effet stratégique : le carburant pousse vers les planètes froides, l'énergie vers les planètes chaudes, le tout dans un système unique. Un empire est une mosaïque de slots, pas un renforcement mono-positionnel. **Chaque choix de colonie est une décision.**

### 3.3 Stockage et production hors ligne

- Production tourne **100 % hors ligne**, mais plafonnée par les **entrepôts** ; une production au-delà se perd.
- Le plafonnement impose des rentrées régulières et structure les sessions, sans jamais détruire.
- Antifraude : les taux de production sont recalculés côté serveur au tick (jamais par le client, §5).

### 3.4 Le carburant comme arbitrage militaire

- Chaque mission de flotte coûte du carburant proportionnel à la distance, à la masse de la flotte et à la vitesse choisie (accélérer coûte plus cher).
- Conséquence : une flotte énorme est une contrainte (lente à déployer, coûteuse à bouger). Une flotte mobile est chère. Le carburant est le **plafond de puissance par le budget**, pas par la sanction.
- L'**usure à quai** (ta proposition) : une flotte stationnaire accumule de l'usure (coût d'entretien en cristal, brève perte d'efficacité en combat au-delà d'un seuil). Une flotte qui se bat régulièrement s'entretient. Effet : on ne peut pas geler une flotte mythique devant soi, elle doit servir ou se payer. À calibrer, proposition V1 : 1 % d'efficacité perdue par tranche de 48 h à quai, restaurée par faible coût d'entretien.

### 3.5 Commerce et pillage

- **Troc** entre joueurs, mais un **cours officiel de référence** est publié en continu (calculé sur les volumes réels échangés) : aucune arnaque de prix invisible, mais une vraie économie de troc structurée.
- **Pillage** : légitime, encadré par (a) le plafond de stockage de la cible ; (b) la règle des **2 raids / 24 h** par attaquant sur la même cible ; (c) le seuil de protection anti-écart (§5.3) ; (d) la dispersion de ressources cachées/enterrées par le défenseur (proposition : 20-30 % des ressources sont inaccessibles au pillage avec un bâtiment "silo blindé").

### 3.6 Croissance des coûts

- Coûts **croissants mais contenus** : coefficient par niveau de ~1,4-1,5 (contre ~1,8-1,95 chez OGame). Un joueur entrant en milieu de saison peut encore être tout à fait compétitif.
- Les 4 seuils de victoire plafonnent l'intérêt de l'accumulation : au-delà des seuils, construire sert le gameplay, pas la course.

---

## 4. Covenant produit (charte éthique)

1. **La déconnexion n'est jamais punie** : rien d'un joueur ne meurt pendant son absence. Absence prolongée = compte dormant (10 jours), son empire tourne, pillable, mais sans destruction permanente.
2. **Le jeu ne vend aucun avantage** : aucun achat, aucun abonnement, aucun avantage militaire. La bêta est gratuite, la monétisation (cosmétique, optionnelle) se décidera plus tard et n'entrera jamais dans la puissance.
3. **Aucun timer sans décision** : chaque compte à rebours vient d'un choix de jeu.
4. **Honnêteté de l'information** : combat rapportés intégralement, attaquant identifié, débris visibles de tous, pas de mise en scène trompeuse.
5. **Le revers n'est pas la fin** : destructions réversibles, reconstruction toujours possible, mécanique de repli des flottes.
6. **Respect du temps de jeu** : viser la densité de décisions, pas la durée de présence. Pas de relances, pas de FOMO, pas de notifications répétitives.
7. **Fair-play requis et exigé** : pas de triche, pas d'insulte/harcèlement, pas d'exploitation de bugs, anti-scripting actif.

---

## 5. Points en suspens : mes propositions — VALIDÉES le 23/11/2026 par Gaëtan (5.1 à 5.9)

### 5.1 Anti-bot / anti-scripting (M1)

À OGame, le top classement est inaccessible sans scripts ; ici, le jeu doit se jouer à la main. Proposition combinée design + technique :
- **Design** : toute action répétitive a un coût de décision (variétés de cibles/quantités/filtres), l'interface propose d'**automatiser l'ennui** elle-même (file de construction, modèles d'envoi) : si le jeu automatise ce que le joueur veut automatiser, tricher n'apporte plus rien.
- **Technique** : interdiction stricte de toute API publique ; analyse côté serveur des cadences d'entrée impossibles à un humain ; détection des signatures client non-standard ; anomalies signalées à un panneau d'administration avec journal (sanctions graduées : avertissement, restriction, exclusion ; jamais une exclusion automatique pure et dure).
- **Règle de communication** : tolérance zéro, bannissement limpide, annoncé publiquement (sans identité) à chaque triche, dans le respect des joueurs.

### 5.2 Multi-compte (M2)

- Un compte = un joueur (email vérifié obligatoire pour jouer ; le minimum d'infos demandées = email + pseudo + mot de passe, §5.4).
- Mécanique en jeu : **les comptes liés** (même device, même email de récupération) ne peuvent pas interagir : pas de troc, pas de transfert de ressources, pas d'attaque préméditée entre comptes liés, pas d'entrée dans la même alliance.
- Détection : fingerprinting (device, IP, patterns temporels), signalement par les joueurs, sanctions : gel des transferts suspects puis suppression du compte secondaire selon règles affichées.

### 5.3 Protection anti-écart (M3, ta règle, formalisée)

- Un attaquant ne peut pas attaquer une cible dont les points sont inférieurs à **20 %** des siens (le "petit est intouchable par le gros").
- Inversement, tout joueur peut attaquer n'importe quel joueur **plus gros ou de taille comparable** : le haut du classement n'est jamais à l'abri.
- Période de grâce : **1 semaine** après inscription (interface discrète : aucun avantage, seulement l'immunité, le joueur est prévenu de la date de fin de sa protection).

### 5.4 Comptes (N3, proposition)

- Création : pseudo + email + mot de passe (ou connexion Discord/Google optionnelle en plus). Vérification email pour la récupération. Aucune autre donnée. CGU courtes et lisibles.
- Jouable d'un device à l'autre (desktop ↔ mobile) sur le même compte, timers de temps réel partagés.

### 5.5 Anti-cheat technique (N4, proposition)

- **Server-first intégral** : le client affiche et soumet des intentions ; toute résolution (production, combats, trajets, espionnage) se calcule côté serveur sur des ticks déterministes.
- Authentification par jetons de session courts ; actions signées et limitées en cadence ; journalisation de toutes les actions sensibles (troc, attaque, colonisation).
- La simulation étant **déterministe** (seed serveur), les combats sont **rejouables** et auditables : chaque litige peut être réexaminé, y compris pour démontrer un soupçon d'exploitation de bug.
- Outils serveur : panneau admin de tickets, anomalies et stats suspectes ; bannissement gradué (restriction puis examen manuel).

### 5.6 Coopération asynchrone (I3, proposition V1)

- **Objectifs d'alliance** décomposables en contributions personnelles (ex. "financer le chantier de la lune", "détruire 100 intercepteurs de la cible X") avec jalons visibles.
- **Plans de guerre partagés** : fenêtres d'attaque proposées par le chef, membres y attestent leur participation, marquage des cibles (sans push, révisables).
- **Trésor d'alliance** : dépose de ressources, retrait sur décision des officiers.
- Tout est consultable dans le résumé de retour : le joueur voit ce qui s'est passé et décide en 2 minutes.

### 5.7 Constance récompensée (L4, proposition)

- **Capital de saison** : 1 jeton de décision marquante par semaine de participation (ex. choix d'un bonus de saison, promotion d'un succès, accès à un événement) ; obtenable même avec une semaine manquée (pas de stricte présence).
- **Objectifs hebdo personnels calibrés** sur le rythme 30 min/jour, récompensés en ressources d'appui (jamais en puissance gratuite).
- **Titres permanents** en fin de saison (métaprogression choisie) : "Stratège suprême", "As du renseignement", "Bâtisseur", "Premier contact" (exploration).

### 5.8 La "feature de luxe" (O5, propositions ; en choisir une pour plus tard)

1. **Le rapport de combat cinématique et rejoué** : chaque bataille rejouable tour par tour, partagée en lien public : c'est la vitrine du "raid honnête", et le contenu communautaire gratuit (les fameux "combat reports" d'OGame, enfin mis en scène).
2. **Le livre de la saison** : à la fin de chaque saison, une chronique auto-générée (guerres, retournements, premier contact, chute de lunes) que les alliances partagent : mémoire du serveur.
3. **Les événements stellaires** : une étoile qui change de classe, une pluie de comètes qui crée de l'exotique : le monde bouge hors des décisions des joueurs.
4. **La carte de guerre d'alliance** : carte tactile partagée où l'on trace plans, cibles et couloirs d'attaque (le vrai plan de jeu asynchrone).

Ma recommandation : n°1 (rapport rejouable) car elle sert directement ta signature "raid honnête et lisible", à coût technique raisonnable grâce à la simulation déterministe. n°3 en second : elle sert au fantasme "explorer/collecter".

### 5.9 Direction visuelle (J3) — DÉCIDÉ le 24/11/2026 : "Néo-terminal"

Direction retenue : **Néo-terminal** (sombre, lisible, données précises, vaisseaux en vectoriel ligne — l'esprit OGame purifié, moderne). Deux maquettes d'ambiance validées : vue empire et rapport de combat. La carte galaxie et les variantes mobiles suivront la même grille (fond #0b0f14, accents cyan #37e0c8 et ambre #ffb454, bordures fines, typographie dense).

Trois pistes, à illustrer ensuite par des maquettes générées :
1. **"Néo-terminal"** : sombre, lisible, données précises, vaisseaux en vectoriel ligne — l'esprit OGame purifié, moderne.
2. **"Illustré premium"** : planètes et vaisseaux en belles peintures numériques, interface sobre par-dessus — plus émotionnel, plus coûteux.
3. **"Vectoriel futuriste"** : flat design spatial, couleurs vives par faction, interface animée — moderne, mobile-first.

Ma recommandation : 1 (Néo-terminal) en V1 : le moindre coût de production, l'esprit du projet, l'excellente lisibilité mobile ; kit d'icônes vectorielles de vaisseaux en premier, l'illustration premium pouvant venir ensuite par couches.

---

## 6. Prochaines étapes

1. **Valider/amender les propositions du §5** (5.1 à 5.9).
2. Trancher la direction visuelle (5.9) et, si tu veux, me demander 3 maquettes d'ambiance générées.
3. Écrire la **spec fonctionnelle V1** : pages, données, simulation serveur, ordre de construction du prototype.
4. Chiffrer le **plan de prototypage** : milestones, périmètre de la première saison testable.

Questions consolidées restées en suspens (à rouvrir plus tard) : B6 exact (contenu des titres), L4 (détails du capital de saison), N5 (calibrage coût serveur après éval du périmètre V1).
