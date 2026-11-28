cat > db/schema.sql <<'SEC2401_EOF_6'
-- Sector2401 : schema PostgreSQL (E0/E1).
CREATE TABLE IF NOT EXISTS ticks (
  tick BIGINT PRIMARY KEY,
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pseudo TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  email_verified BOOLEAN DEFAULT FALSE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  last_seen_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id BIGSERIAL PRIMARY KEY,
  player_id UUID REFERENCES players(id),
  tick BIGINT NOT NULL,
  kind TEXT NOT NULL,
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS fleets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID REFERENCES players(id),
  origin_planet TEXT NOT NULL,
  location_planet TEXT,
  ships JSONB NOT NULL,
  cargo JSONB,
  usure_pct REAL DEFAULT 0,
  quai_since_tick BIGINT
);

CREATE TABLE IF NOT EXISTS techs (
  player_id UUID REFERENCES players(id),
  season_numero INT NOT NULL,
  techs JSONB NOT NULL,
  PRIMARY KEY (player_id, season_numero)
);

CREATE TABLE IF NOT EXISTS seasons (
  numero INT PRIMARY KEY,
  seed BIGINT NOT NULL,
  phase TEXT NOT NULL,
  tick_debut BIGINT,
  seuils JSONB NOT NULL,
  revelation_seuils_tick BIGINT
);

CREATE TABLE IF NOT EXISTS reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tick BIGINT NOT NULL,
  kind TEXT NOT NULL,
  visible_to JSONB NOT NULL,
  payload JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS debris (
  id BIGSERIAL PRIMARY KEY,
  system_key TEXT NOT NULL,
  slot INT NOT NULL,
  metal BIGINT DEFAULT 0,
  cristal BIGINT DEFAULT 0,
  created_at_tick BIGINT
);
SEC2401_EOF_6
cat > docker-compose.yml <<'SEC2401_EOF_7'
services:
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: nova
      POSTGRES_PASSWORD: nova
      POSTGRES_DB: nova
    ports: ["5432:5432"]
    volumes: ["nova-db-data:/var/lib/postgresql/data", "./db/schema.sql:/docker-entrypoint-initdb.d/init.sql"]
  server:
    build: .
    environment:
      DATABASE_URL: postgres://nova\:nova@db:5432/nova
      SEASON_SEED: "1"
    ports: ["8080:8080"]
    depends_on: [db]
volumes:
  nova-db-data:
SEC2401_EOF_7
cat > Dockerfile <<'SEC2401_EOF_8'
FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY packages/server/package.json packages/server/
COPY packages/sim/package.json packages/sim/
RUN npm install --workspace packages/server --workspace packages/sim
COPY packages ./packages
EXPOSE 8080
CMD ["npx", "tsx", "packages/server/src/main.ts"]
SEC2401_EOF_8
cat > docs/concept.md <<'SEC2401_EOF_9'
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
SEC2401_EOF_9

cat > docs/covenant.md <<'SEC2401_EOF_10'
## 4. Covenant produit (charte éthique)

1. **La déconnexion n'est jamais punie** : rien d'un joueur ne meurt pendant son absence. Absence prolongée = compte dormant (10 jours), son empire tourne, pillable, mais sans destruction permanente.
2. **Le jeu ne vend aucun avantage** : aucun achat, aucun abonnement, aucun avantage militaire. La bêta est gratuite, la monétisation (cosmétique, optionnelle) se décidera plus tard et n'entrera jamais dans la puissance.
3. **Aucun timer sans décision** : chaque compte à rebours vient d'un choix de jeu.
4. **Honnêteté de l'information** : combat rapportés intégralement, attaquant identifié, débris visibles de tous, pas de mise en scène trompeuse.
5. **Le revers n'est pas la fin** : destructions réversibles, reconstruction toujours possible, mécanique de repli des flottes.
6. **Respect du temps de jeu** : viser la densité de décisions, pas la durée de présence. Pas de relances, pas de FOMO, pas de notifications répétitives.
7. **Fair-play requis et exigé** : pas de triche, pas d'insulte/harcèlement, pas d'exploitation de bugs, anti-scripting actif.
SEC2401_EOF_10
cat > docs/spec-v1.md <<'SEC2401_EOF_11'
# Spec fonctionnelle V1 : étapes, formulaire d'affinage, chiffrage

> **Statut : SPEC FIGÉE le 24/11/2026.** Direction visuelle retenue : **Néo-terminal** (cf. maquettes). Les blocs du formulaire sans coche explicite partent sur la Reco (marquée cochée). Le périmètre E0 → E13 est gelé ; toute idée nouvelle va dans le parking d'idées, pas dans la V1.

## Décisions figées d'affinage

- **Technique** : React (front) + Node/TypeScript (serveur de simulation au tick 1 s) + WebSocket ; PostgreSQL sur le VPS ; déploiement Docker sur un VPS unique (Hetzner/Scaleway), SSL via Cloudflare ou Let's Encrypt.
- **Combat** : 8 types de vaisseaux en V1 (sonde, transport léger, transport lourd, intercepteur, croiseur, cuirassé, recycleur, colonisateur) ; ordre de repli agressif par défaut ("dégager à 50 %"), modifiable à l'envoi ; débris ramassables par le plus rapide (course aux recycleurs).
- **Flotte** : file d'ordres par flotte (trajectoires multi-étapes programmables : raid → retour → raid) ; 3 paliers de vitesse (lente/standard/rapide) avec coût de carburant croissant.
- **Interface** : résumé de retour ouvert automatiquement à la connexion ; dark theme par défaut ; sidebar desktop / onglets bas mobile.
- **Social** : objectifs d'alliance simples (tâches, contributeurs, jalons) ; forum de jeu intégré modéré.
- **Lancement** : première saison de 2 semaines, fermée sur invitation ; classement visible mais seuils de victoire cachés jusqu'à mi-saison.

## 1. Les étapes de construction du prototype

Chaque étape produit un incrément testable. Le périmètre V1 est volontairement resserré : la saison doit être jouable de bout en bout avec 20-50 testeurs.

| # | Étape | Contenu | Livrable testable | Estimation |
|---|---|---|---|---|
| E0 | Fondations techniques | Monorepo TypeScript, serveur de simulation déterministe au tick, API, base de données, déploiement sur VPS | "Hello empire" déployé, tick qui tourne, compte de test | 3-5 j |
| E1 | Données et domaine | Modèles : joueur, planète, bâtiment, ressource, flotte, vaisseau, technologie, saison, rapport ; règles du monde (7 galaxies × 49 systèmes × 7 planètes, slots) | Schéma complet + générateur de galaxie | 4-6 j |
| E2 | Simulation économique V0 | Production des 4 ressources, stockage plafonné, énergie, files de construction, coûts croissants contenus | On mine, on construit, les entrepôts plafonnent, production hors ligne juste | 4-6 j |
| E3 | Interface de base | Layout desktop + mobile (barre de navigation unique), vue planète, vue empire, résumé de retour rituel, thèmes dark | App navigable et lisible sur téléphone | 5-7 j |
| E4 | Flotte et missions | Types de vaisseaux V1 (6-8), coûts carburant, temps de trajet, vitesse, pillage, règle 2 raids/24 h | On envoie une flotte piller un voisin | 5-7 j |
| E5 | Combat et débris | Rounds simultanés ±10 %, boucliers, tir rapide, mécanique de repli 50 %, rapport de combat attribué, assaillant identifié, débris visibles, recycleur | Un raid complet rejoué dans un rapport honnête | 6-8 j |
| E6 | Espionnage | Sondes, technologie, incertitude (intervalles), alerte in-game | On espionne et on est espionné | 2-3 j |
| E7 | Comptes | Pseudo + email + mot de passe, vérification, session, compte dormant à 10 j | Inscription/connexion multi-device | 2-3 j |
| E8 | Monde et colonisation | Carte galaxie (vue soleil/49 systèmes), critères de colonisation progressifs, lunes naturelles/artificielles (v1 minimale) | On colonise sa 2e puis 3e planète | 4-6 j |
| E9 | Technologies | Arbre à voies exclusives, 12 par saison, 4 familles (militaire/économie/déplacement/renseignement) | On choisit sa spécialisation, les effets s'appliquent | 3-5 j |
| E10 | Social V1 | Alliance (nom + tag), messagerie, liste de membres, objectifs d'alliance décomposables, trésor d'alliance | Une alliance pilote une mini-opération | 4-6 j |
| E11 | Tutoriel jouable | Parcours guidé < 1 h : économie → premier vaisseau → raid guidé réussi | Un débutant autonome en 1 h | 3-5 j |
| E12 | Balance, admin, garde-fous | Panneau admin (tickets, anomalies), anti-cadence, sanctions graduées, métriques d'équité | On peut recruter la première saison proprement | 3-5 j |
| E13 | Saisons et beta | Ouverture/fermeture de saison, seuils de victoire, titres, FR/EN | Première saison ouverte à 20-50 testeurs | 3-5 j |

**Total indicatif : 48-76 jours de travail** ; en temps partiel (soirs + week-end, avec un gros coup de main sur la génération de code), comptez **8 à 12 semaines** jusqu'à la première saison de test.

---

## 2. Formulaire d'affinage (coche tes choix)

Coche ce qui te convient ; "Reco" marque ma recommandation par défaut. Coche au moins une case par bloc ; tout bloc sans coche part sur la Reco.

### Bloc T : technique (E0, E1)
- [x] Reco : React (front) + Node/TypeScript (serveur de simulation au tick 1 s), WebSocket pour les mises à jour temps réel
- [ ] Alternative : Next.js fullstack + rechargement par polling (plus simple, moins en direct)
- [x] Reco : PostgreSQL sur le VPS, la simulation recalculée et persistée côté serveur
- [ ] Alternative : SQLite embarqué (suffisant pour 50 testeurs, migration plus tard)
- [x] Reco : déploiement Docker sur un VPS unique (Hetzner/Scaleway), SSL via Cloudflare ou Let's Encrypt
- [ ] Alternative : PaaS managé (Railway/Fly, plus simple à déployer, un peu plus cher)

### Bloc C : combat (E5)
- [x] Reco : 8 types de vaisseaux en V1 (sonde, transport léger, transport lourd, intercepteur, croiseur, cuirassé, recycleur, colonisateur)
- [ ] Version plus resserrée : 6 types (retrait des transports lourds au début)
- [x] Reco : ordre de repli agressif par défaut ("dégager à 50 %") modifiable à l'envoi
- [ ] Alternative : "tenir jusqu'au bout" par défaut (plus risqué, plus dans l'esprit OGame)
- [x] Reco : débris ramassables par le plus rapide (course aux recycleurs)
- [ ] Alternative : débris réservés au vainqueur (plus simple à comprendre, moins de course)

### Bloc F : flotte et missions (E4)
- [x] Reco : file d'ordres par flotte (trajectoire multi-étapes programmables : raid → retour → raid)
- [ ] Alternative : missions simples uniques (plus rapide à coder, moins stratégique)
- [x] Reco : vitesse de mission à 3 paliers (lente/standard/rapide, coût de carburant croissant)
- [ ] Alternative : une seule vitesse (plus simple, moins d'arbitrage)

### Bloc U : interface et rituel de retour (E3)
- [x] Reco : le résumé de retour s'ouvre automatiquement à la connexion (attaques, espionnages, gains, incidents, 1 choix à faire)
- [ ] Alternative : écran d'accueil statique, résumé accessible dans un onglet
- [x] Reco : dark theme par défaut (facile à faire chic)
- [ ] Alternative : thème clair par défaut (original pour le genre)
- [x] Reco : navigation par sidebar desktop / onglets bas mobile (pattern natif sur mobile)
- [ ] Alternative : navigation 100 % intégrée façon application (plus original, plus coûteux)

### Bloc S : social (E10)
- [x] Reco : objectifs d'alliance simples (tâches avec contributeurs, jalons visibles)
- [ ] Alternative : seulement trésor d'alliance + messagerie (périmètre réduit)
- [x] Reco : forum de jeu intégré (modéré par vous, anti-toxicité sous contrôle)
- [ ] Alternative : lien Discord externe (zéro effort, hors contrôle)

### Bloc B : balance et lancement (E12, E13)
- [x] Reco : première saison de 2 semaines fermée sur invitation (contrôle total, itération rapide)
- [ ] Alternative : première saison de 4 semaines ouverte à tous (plus de données, plus de risques)
- [x] Reco : classement public visible + seuils de victoire cachés jusqu'à mi-saison (tension)
- [ ] Alternative : seuils visibles dès le début (transparence totale, course prévisible)

---

## 3. Chiffrage : mes recommandations

### 3.1 Équipe et hypothèses

- **Toi** : décideur + dev (même débutant, je génère la majorité du code sous ta direction).
- **Moi** : génération de code scaffolded, specs, correction, data de balance (coûts, tableaux de vaisseaux).
- Environnement cible le plus simple possible : 1 VPS, 1 domaine, zéro service payant.

### 3.2 Détail des coûts (par mois)

| Poste | Coût | Note |
|---|---|---|
| VPS (2 vCPU, 4 Go RAM) | ~5-7 € | suffit largement pour 50-200 testeurs |
| Domaine | ~10 €/an | .fr ou .com |
| SSL + cache Cloudflare | 0 € | plan gratuit |
| Base de données | 0 € | PostgreSQL embarqué sur le VPS |
| E-mails transactionnels (vérification) | 0-5 € | plan gratuit de resend/brevo suffit |
| **Total** | **~7-10 €/mois** | aucun coût par joueur jusqu'à quelques centaines de comptes actifs |

### 3.3 Calendrier recommandé (temps partiel)

| Phase | Étapes | Durée | Jalon |
|---|---|---|---|
| A. Boucle cœur jouable | E0-E5 | 3-4 semaines | On peut attaquer un voisin et lire un rapport honnête, mécanique de repli incluse |
| B. Monde vivant | E6-E11 | 4-6 semaines | On colonise, on recherche, on s'allie, le tutoriel tourne |
| C. Garde-fous et lancement | E12-E13 | 2-3 semaines | Ouverture de la beta de 2 semaines, 20-50 invitations |

**Recommandation clé** : ne pas attendre la fin de B pour jouer. À partir de la fin de A (ligne de flottaison vers la semaine 3-4), ouvrir un mini-serveur d'essais avec des faux joueurs ou 2-3 amis : chaque semaine de retard sur la balance coûte plus cher que chaque semaine de retard sur les features.

### 3.4 Les 4 risques principaux et leurs gardes

1. **La balance de l'économie** (coûts, plafonds, carburant) : prévu à 15 % du temps total, pas 3 % ; elle absorbera plus d'itérations que prévu. Sécuriser dès E2 avec une feuille de calcul de balance parallèle.
2. **Le mobile** : mobile-first dès E3 (pas après) sinon la refonte coûte plus cher que le développement initial.
3. **Le spam de fonctions** : le périmètre V1 est gelé (ce tableau). Toute idée nouvelle va dans un parking d'idées au lieu d'être codée.
4. **La saison 1 trop longue** : partir sur 2 semaines (option Reco du Bloc B) : on apprend 2 fois plus vite.

### 3.5 Après la saison 1

Ordre de valeur recommandé pour l'itération : (1) corriger la balance selon les données, (2) le rapport de combat rejouable (feature de luxe n°1 validée), (3) les événements stellaires, (4) notifications push mobile, (5) le livre de la saison.
SEC2401_EOF_11

cat > package.json <<'SEC2401_EOF_12'
{
  "name": "sector2401-monorepo",
  "private": true,
  "workspaces": ["packages/*"],
  "scripts": {
    "dev": "npm run dev --workspace packages/server & npm run dev --workspace packages/web",
    "build": "npm run build --workspaces --if-present",
    "typecheck": "npm run typecheck --workspaces --if-present"
  }
}
SEC2401_EOF_12
cat > packages/server/package.json <<'SEC2401_EOF_13'
{
  "name": "@sector2401/server",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "tsx watch src/main.ts",
    "build": "tsc -p tsconfig.json",
    "start": "node dist/main.js"
  },
  "dependencies": {
    "@sector2401/sim": "*",
    "ws": "^8.17.0"
  },
  "devDependencies": {
    "tsx": "^4.16.0",
    "typescript": "^5.5.0",
    "@types/ws": "^8.5.10"
  }
}
SEC2401_EOF_13
cat > packages/server/src/main.ts <<'SEC2401_EOF_14'
/** E1 - Serveur minimal : tick 1 s + WebSocket. Les routes Joueurs build/raid arrivent en E2/E3. */

import { createServer } from "node:http";
import { WebSocketServer } from "ws";
import { initStore, stepStore } from "./store.js";

const state = initStore();
const PORT = Number(process.env.PORT ?? 8080);

// tick moteur : 1 tick = 1 seconde (spec N1)
setInterval(() => {
  stepStore(state);
  pushTick();
}, 1000);

const httpServer = createServer((_req, res) => {
  res.writeHead(200, { "content-type": "application/json" });
  res.end(JSON.stringify({ ok: true, tick: state.tick }));
});

const wss = new WebSocketServer({ server: httpServer });
const clients = new Set<(msg: string) => void>();

wss.on("connection", (ws) => {
  const send = (msg: string) => ws.readyState === 1 && ws.send(msg);
  clients.add(send);
  send(JSON.stringify({ kind: "hello", tick: state.tick }));
  ws.on("message", (raw) => {
    // server-first : toute decision ponderee arrive ici pour validation (N4)
    state.events.push({ tick: state.tick, kind: "client-message", payload: String(raw) });
  });
  ws.on("close", () => clients.delete(send));
});

function pushTick() {
  const msg = JSON.stringify({ kind: "tick", tick: state.tick });
  for (const send of clients) send(msg);
}

httpServer.listen(PORT, () => console.log(`server up on :${PORT}`));
SEC2401_EOF_14
cat > packages/server/src/store.ts <<'SEC2401_EOF_15'
/** E1 - Store en memoire. La persistance (PostgreSQL) arrive en E4 ; server-first (N4). */

import { Fleet, Planet, Player, runTick, produce, processQueues } from "@sector2401/sim";

export interface GameState {
  tick: number;
  players: Map<string, Player>;
  planets: Planet[];
  fleets: Fleet[];
  /** journal des ticks executes : le serveur est la seule source de verite */
  events: { tick: number; kind: string; payload: unknown }[];
}

export function initStore(): GameState {
  return { tick: 0, players: new Map(), planets: [], fleets: [], events: [] };
}

/** Un pas de simulation serveur : avance le monde d'un tick. */
export function stepStore(state: GameState): void {
  state.tick += 1;
  runTick({ tick: state.tick, planets: state.planets });
}
SEC2401_EOF_15
cat > packages/server/tsconfig.json <<'SEC2401_EOF_16'
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ES2022",
    "moduleResolution": "bundler",
    "outDir": "dist",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true
  },
  "include": ["src"]
}
SEC2401_EOF_16
cat > packages/sim/package.json <<'SEC2401_EOF_17'
{
  "name": "@sector2401/sim",
  "version": "0.1.0",
  "type": "module",
  "main": "src/index.ts",
  "scripts": {
    "typecheck": "tsc --noEmit",
    "smoke": "tsx scripts/smoke.ts"
  },
  "devDependencies": {
    "typescript": "^5.5.0",
    "tsx": "^4.16.0"
  }
}
SEC2401_EOF_17
cat > packages/sim/scripts/smoke.ts <<'SEC2401_EOF_18'
/** Smoke test E1 : galaxie valide + 100 ticks de simulation sans erreur. */
import { generateGalaxies, systemKey } from "../src/galaxy";
import { type Planet } from "../src/types";
import { GALAXY_COUNT, SYSTEMS_PER_GALAXY } from "../src/types";
import { runTick } from "../src/tick";

const TOTAL = GALAXY_COUNT * SYSTEMS_PER_GALAXY;

const systems = generateGalaxies(42);
if (systems.length !== TOTAL) throw new Error(`343 systemes attendus, recu ${systems.length}`);

const planets: Planet[] = systems.slice(0, 20).flatMap((s) =>
  s.slots.map((slot) => ({
    id: `p-${s.galaxy}-${s.index}-${slot.index}`,
    systemKey: systemKey(s.galaxy, s.index),
    slot: slot.index,
    ownerId: "jou-test",
    moon: null,
    buildings: { mineMetal: 2, mineCristal: 2, synthCarburant: 1, entrepot: 1, centraleSolaire: 1, caserne: 0, atelier: 0, laboratoire: 0, siloBlinde: 0, sondeur: 0, phalange: 0, yardLunaire: 0 },
    fortifications: { tourelles: 0, casernes: 0 },
    stock: { metal: 0, cristal: 0, carburant: 0, exotique: 0 },
    queue: [],
    createdAtTick: 0,
  })),
);
for (let tick = 1; tick <= 100; tick++) runTick({ tick, planets });

console.log("smoke: ok");
SEC2401_EOF_18
cat > packages/sim/src/catalog.ts <<'SEC2401_EOF_19'
/** E1 - Catalogues : batiments, vaisseaux. Toutes les constantes de balance V1 ici. */

export type ShipKey =
  | "sonde" | "transport_leger" | "transport_lourd" | "intercepteur"
  | "croiseur" | "cuirasse" | "recycleur" | "colonisateur";

export interface ShipDef {
  key: ShipKey;
  nom: string;
  arme: number;            // degats moyens / round (±10%)
  bouclier: number;        // absorbe, regenere entre rounds
  coque: number;
  capacite: number;
  consoCarburant: number;  // par unite, par unite de distance, vitesse standard
  rapidfire: Partial<Record<ShipKey, number>>; // cibles -> tirs supplementaires
  cout: { metal: number; cristal: number; carburant?: number };
  dureeConstructionH: number;
}

/** 8 types de vaisseaux V1 (spec figee). */
export const SHIPS: Record<ShipKey, ShipDef> = {
  sonde:            { key: "sonde", nom: "Sonde", arme: 0.1, bouclier: 0, coque: 1, capacite: 0, consoCarburant: 1, rapidfire: {}, cout: { metal: 0, cristal: 300, carburant: 100 }, dureeConstructionH: 0.1 },
  transport_leger:  { key: "transport_leger", nom: "Transport léger", arme: 5, bouclier: 10, coque: 40, capacite: 5_000, consoCarburant: 10, rapidfire: {}, cout: { metal: 2_000, cristal: 2_000, carburant: 200 }, dureeConstructionH: 0.5 },
  transport_lourd:  { key: "transport_lourd", nom: "Transport lourd", arme: 5, bouclier: 25, coque: 120, capacite: 25_000, consoCarburant: 50, rapidfire: {}, cout: { metal: 6_000, cristal: 6_000, carburant: 500 }, dureeConstructionH: 1 },
  intercepteur:     { key: "intercepteur", nom: "Intercepteur", arme: 50, bouclier: 10, coque: 70, capacite: 50, consoCarburant: 20, rapidfire: { transport_leger: 3, sonde: 5, recycleur: 3 }, cout: { metal: 3_000, cristal: 1_000, carburant: 250 }, dureeConstructionH: 0.4 },
  croiseur:         { key: "croiseur", nom: "Croiseur", arme: 400, bouclier: 50, coque: 800, capacite: 800, consoCarburant: 75, rapidfire: { intercepteur: 3, sonde: 5, recycleur: 3 }, cout: { metal: 20_000, cristal: 7_000, carburant: 1_500 }, dureeConstructionH: 1.2 },
  cuirasse:         { key: "cuirasse", nom: "Cuirassé", arme: 2_000, bouclier: 200, coque: 6_000, capacite: 500, consoCarburant: 250, rapidfire: {}, cout: { metal: 60_000, cristal: 15_000, carburant: 3_500 }, dureeConstructionH: 3 },
  recycleur:        { key: "recycleur", nom: "Recycleur", arme: 1, bouclier: 10, coque: 800, capacite: 20_000, consoCarburant: 300, rapidfire: {}, cout: { metal: 10_000, cristal: 6_000, carburant: 2_000 }, dureeConstructionH: 1 },
  colonisateur:     { key: "colonisateur", nom: "Colonisateur", arme: 0, bouclier: 100, coque: 800, capacite: 7_500, consoCarburant: 1_000, rapidfire: {}, cout: { metal: 10_000, cristal: 20_000, carburant: 2_500 }, dureeConstructionH: 2 },
};

export type BuildingKey =
  | "mineMetal" | "mineCristal" | "synthCarburant" | "entrepot" | "centraleSolaire"
  | "caserne" | "atelier" | "laboratoire" | "siloBlinde" | "sondeur" | "phalange" | "yardLunaire";

export interface BuildingDef {
  key: BuildingKey;
  nom: string;
  coutBase: { metal: number; cristal: number };
  effet: string;
  dureeBaseH: number;
}

export const BUILDINGS: BuildingDef[] = [
  { key: "mineMetal", nom: "Mine de métal", coutBase: { metal: 320, cristal: 120 }, effet: "+metal", dureeBaseH: 1 },
  { key: "mineCristal", nom: "Mine de cristal", coutBase: { metal: 220, cristal: 180 }, effet: "+cristal", dureeBaseH: 1.2 },
  { key: "synthCarburant", nom: "Synthétiseur de carburant", coutBase: { metal: 260, cristal: 160 }, effet: "+carburant", dureeBaseH: 1.1 },
  { key: "entrepot", nom: "Entrepôt", coutBase: { metal: 400, cristal: 300 }, effet: "plafond de stockage", dureeBaseH: 0.8 },
  { key: "centraleSolaire", nom: "Centrale solaire", coutBase: { metal: 180, cristal: 340 }, effet: "energie", dureeBaseH: 1 },
  { key: "caserne", nom: "Caserne", coutBase: { metal: 600, cristal: 400 }, effet: "defenses statiques", dureeBaseH: 1.5 },
  { key: "atelier", nom: "Atelier spatial", coutBase: { metal: 900, cristal: 700 }, effet: "construction de flotte", dureeBaseH: 2 },
  { key: "laboratoire", nom: "Laboratoire", coutBase: { metal: 800, cristal: 900 }, effet: "recherche", dureeBaseH: 1.6 },
  { key: "siloBlinde", nom: "Silo blindé", coutBase: { metal: 1_200, cristal: 800 }, effet: "20-30% des ressources against pillage", dureeBaseH: 1.5 },
  { key: "sondeur", nom: "Centre du sondeur", coutBase: { metal: 700, cristal: 1_000 }, effet: "+fiabilite espionnage", dureeBaseH: 1.4 },
  { key: "phalange", nom: "Phalange de capteurs", coutBase: { metal: 1_500, cristal: 1_500 }, effet: "visualisation des flottes proches", dureeBaseH: 2 },
  { key: "yardLunaire", nom: "Chantier lunaire", coutBase: { metal: 5_000, cristal: 5_000 }, effet: "batiments de lune", dureeBaseH: 4 },
];

/** Coût d'un niveau suivant, croissance contenue coef 1.45 (spec D3). */
export function buildingCost(def: BuildingDef, fromLevel: number): { metal: number; cristal: number } {
  const f = Math.pow(1.45, fromLevel - 1);
  return { metal: Math.round(def.coutBase.metal * f), cristal: Math.round(def.coutBase.cristal * f) };
}

/** Durée : croissance 1.35, durée par taille planetaire (slots extrêmes plus petits). */
export function buildingHours(def: BuildingDef, fromLevel: number, sizeFactor: number): number {
  return (def.dureeBaseH * Math.pow(1.35, fromLevel - 1)) / Math.max(0.5, sizeFactor);
}
SEC2401_EOF_19
cat > packages/sim/src/fleet.ts <<'SEC2401_EOF_20'
/** E1 - Flottes et missions : types, distances, temps de trajet, carburant, protections. */

import { SHIPS, ShipKey } from "./catalog";

export type Vitesse = "lente" | "standard" | "rapide";

export const VITESSES: { key: Vitesse; mult: number; coutMult: number }[] = [
  { key: "lente", mult: 2.0, coutMult: 1.0 },
  { key: "standard", mult: 1.0, coutMult: 1.6 },
  { key: "rapide", mult: 0.5, coutMult: 3.0 },
];

const SHIP_SPEED_HOURS_PER_UNIT: Record<ShipKey, number> = {
  sonde: 12, transport_leger: 10, transport_lourd: 6, intercepteur: 11,
  croiseur: 8, cuirasse: 4, recycleur: 5, colonisateur: 3,
};

export type MissionKind = "raid" | "collecte" | "colonisation" | "espionnage" | "deployer" | "retour" | "exploration";

export interface ShipStack { ship: ShipKey; count: number }

export interface Mission {
  kind: MissionKind;
  departTick: number;
  arriveTick: number;
  cible: { galaxy: number; systeme: number; slot?: number };
  /** ordre de repli agressif par défaut ("degager a 50%"), spec figee */
  ordreRepli: "degager50" | "tenir";
  vitesse: Vitesse;
  /** chemin multi-etapes programmable : raid -> retour -> raid (spec figee) */
  legs?: Mission[];
}

export interface Fleet {
  id: string;
  ownerId: string;
  originPlanetId: string;
  cargo: { metal: number; cristal: number } | null;
  /** present `locationPlanetId` quand a quai, null quand en vol */
  locationPlanetId: string | null;
  mission: Mission | null;
  ships: ShipStack[];
  /** usure a quai :  1% d'efficacite/48h, restauree par entretien (spec 3.4) */
  usurePct: number;
  quaiSinceTick: number;
}

/** Distance V1 : intra-galaxie = delta systemes ; inter-galaxies = +3/systeme. */
export function distanceSystem(g1: number, s1: number, g2: number, s2: number): number {
  return Math.abs(s1 - s2) + Math.abs(g1 - g2) * 3;
}

/** Heures de trajet : le vaisseau le plus lent impose son rythme. */
export function travelHours(dist: number, ships: ShipStack[], vitesse: Vitesse = "standard"): number {
  const v = VITESSES.find((x) => x.key === vitesse) || VITESSES[1];
  const slowest = Math.min(...ships.map((s) => SHIP_SPEED_HOURS_PER_UNIT[s.ship]));
  return dist * 2 * v.mult * slowest;
}

/** Coût en carburant : conso par vaisseau x distance, multiplie par la vitesse. */
export function fuelCost(ships: ShipStack[], dist: number, vitesse: Vitesse = "standard"): number {
  const v = VITESSES.find((x) => x.key === vitesse) || VITESSES[1];
  let mass = 0;
  for (const s of ships) mass += SHIPS[s.ship].consoCarburant * s.count;
  return Math.round(mass * dist * v.coutMult);
}

/** Protection anti-ecart (M3) : cible intouchable si < 20 % des points de l'attaquant. */
export const PROTECTION_FACTOR = 0.2;
export function canAttack(attackerPoints: number, targetPoints: number): boolean {
  return targetPoints >= PROTECTION_FACTOR * attackerPoints;
}

/** Periode de grace : 1 semaine (M4). */
export const GRACE_TICKS = 7 * 86400;
export function underGrace(playerCreatedTick: number, tick: number): boolean {
  return tick - playerCreatedTick < GRACE_TICKS;
}

/** Regle de pillage : 2 raids max par attaquant sur une meme cible / 24h (D6). */
export const MAX_RAIDS_PER_24H = 2;
export function raidsRemaining(raids: number[], tick: number): number {
  const recent = raids.filter((t) => tick - t < 86400).length;
  return Math.max(0, MAX_RAIDS_PER_24H - recent);
}
SEC2401_EOF_20

cat > packages/sim/src/galaxy.ts <<'SEC2401_EOF_21'
import { Rng } from "./rng";
import { GALAXY_COUNT, SYSTEMS_PER_GALAXY, PlanetSlot, System } from "./types";

/** Genere le monde : 7 galaxies x 49 systemes x 7 slots planetaires. Deterministe par seed de saison. */
export function generateGalaxies(seed: number): System[] {
  const rng = new Rng(seed);
  const systems: System[] = [];
  for (let g = 0; g < GALAXY_COUNT; g++) {
    for (let s = 0; s < SYSTEMS_PER_GALAXY; s++) {
      const slots: PlanetSlot[] = [];
      for (let p = 1; p <= 7; p++) {
        // extrimites (1-2, 6-7) plus petites, slot 4 le plus grand (spec 3.2)
        const sizeFactor = p === 4 ? 1.25 : p === 3 || p === 5 ? 1.15 : 0.8;
        const energyFactor = p <= 2 ? 1.5 : p <= 5 ? 1.0 : 0.6; // chaud -> energie
        const fuelFactor = p >= 6 ? 1.5 : p >= 3 && p <= 5 ? 1.0 : 0.5; // froid -> carburant
        slots.push({ index: p, sizeFactor, energyFactor, fuelFactor });
      }
      systems.push({ galaxy: g, index: s, slots });
      rng.next(); // consomme le brut pour stabiliser la sequence
    }
  }
  return systems;
}

export function systemKey(galaxy: number, index: number): string {
  return `${galaxy}-${index}`;
}
SEC2401_EOF_21
cat > packages/sim/src/index.ts <<'SEC2401_EOF_22'
export * from "./rng";
export * from "./types";
export * from "./galaxy";
export * from "./catalog";
export * from "./fleet";
export * from "./tech";
export * from "./reports";
export * from "./season";
export * from "./tick";
SEC2401_EOF_22
cat > packages/sim/src/reports.ts <<'SEC2401_EOF_23'
/** E1 - Rapports honnetes (combat, espionnage). La lisibilite est la signature. */

import { ResourceId } from "./types";
import { ShipKey } from "./catalog";

export interface RoundLog {
  round: number;
  tirs: { ship: ShipKey; tires: number; degats: number }[];
  pertesAttaquant: { ship: ShipKey; count: number }[];
  pertesDefenseur: { ship: ShipKey; count: number }[];
  degagerDeclenche: boolean;
  fuyards: { ship: ShipKey; count: number }[];
}

export interface CombatReport {
  id: string;
  tick: number;
  /** Le raid honnete : l'attaquant TOUJOURS identifie (2.4). */
  attaquant: { playerId: string; pseudo: string; position: string };
  defenseur: { playerId: string; pseudo: string | null; position: string };
  rounds: RoundLog[];
  issue: "victoireAttaquant" | "victoireDefenseur" | "repliAttaquant" | "retraitDefenseur";
  pillage: Partial<Record<ResourceId, number>> | null;
  pertes: { attaquant: { ship: ShipKey; count: number }[]; defenseur: { ship: ShipKey; count: number }[] };
  debris: { metal: number; cristal: number };
  causeDechiffre: string;
}

export interface EspionageReport {
  id: string;
  tick: number;
  cible: string;
  fiabilitePct: number;
  /** sous 100% : intervalles ; a 100% : valeurs exactes (E3/H4) */
  flotteEstimee: { ship: ShipKey; est: [number, number] | null; exact: number | null }[] | null;
  ressourcesEstimees: Partial<Record<ResourceId, [number, number] | number>> | null;
  /** detecte : mutualise comme chez OGame (F1) */
  detecte: boolean;
  sondes: number;
}
SEC2401_EOF_23
cat > packages/sim/src/rng.ts <<'SEC2401_EOF_24'
/** RNG deterministe (mulberry32). Toute randomness du jeu passe par ici. */
export class Rng {
  private s: number;
  constructor(seed: number) {
    this.s = seed >>> 0;
  }
  next(): number {
    let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(min: number, max: number): number {
    return Math.floor(this.next() * (max - min + 1)) + min;
  }
}
SEC2401_EOF_24
cat > packages/sim/src/season.ts <<'SEC2401_EOF_25'
/** E1 - Saisons : cycles, seuils de victoire mixtes (B1/B4). */

import { Points } from "./types";

export type SeasonPhase = "lobby" | "active" | "cloturee";

export interface SeasonConfig {
  numero: number;
  seed: number;
  dureeTotaleTicks: number;  // 2 semaines = 1_209_600 ticks
  seuils: Points;
  revelationSeuilsTick: number; // mi-saison (spec figee)
}

export interface SeasonState {
  phase: SeasonPhase;
  config: SeasonConfig;
  tickDebut: number;
}

export function seasonTick(s: SeasonState, tick: number): number {
  return tick - s.tickDebut;
}

/** Victoire : les 5 seuils (concept 1.5, spec figee). */
export function victoryAchieved(points: Points, seuils: Points): boolean {
  return (
    points.global >= seuils.global &&
    points.militaire >= seuils.militaire &&
    points.recherche >= seuils.recherche &&
    points.economie >= seuils.economie &&
    points.batailles >= seuils.batailles
  );
}

/** Compte dormant (L2) : 10 jours sans connexion. */
export const DORMANT_AFTER_TICKS = 10 * 86400;
export function isDormant(lastSeenTick: number, tick: number): boolean {
  return tick - lastSeenTick > DORMANT_AFTER_TICKS;
}

/** Titres permanents (metaprogression B6). */
export const TITRES = ["Stratège suprême", "As du renseignement", "Bâtisseur", "Premier contact"] as const;
SEC2401_EOF_25
cat > packages/sim/src/tech.ts <<'SEC2401_EOF_26'
/** E1 - Arbre de technologies : specialisations exclusives, 12 max par saison (H2/H3). */

export type TechFamille = "militaire" | "economie" | "deplacement" | "renseignement";

export interface TechDef {
  id: string;
  nom: string;
  famille: TechFamille;
  coutRechercheH: number;
  prerequis: string[];
  /** ids des technologies mutuellement exclusives */
  exclusifAvec: string[];
  effet: string;
}

export const TECHS: TechDef[] = [
  { id: "blindage", nom: "Blindage", famille: "militaire", coutRechercheH: 6, prerequis: [], exclusifAvec: [], effet: "+15% coque" },
  { id: "chargeur", nom: "Chargeur lourd", famille: "militaire", coutRechercheH: 8, prerequis: ["blindage"], exclusifAvec: ["essaim"], effet: "+25% arme croiseur/cuirasse" },
  { id: "essaim",   nom: "Doctrine essaim", famille: "militaire", coutRechercheH: 8, prerequis: ["blindage"], exclusifAvec: ["chargeur"], effet: "+25% arme intercepteur, +1 tir rapide" },
  { id: "logistique", nom: "Logistique", famille: "economie", coutRechercheH: 5, prerequis: [], exclusifAvec: [], effet: "+10% production mines" },
  { id: "entrepotAv", nom: "Entreposage avance", famille: "economie", coutRechercheH: 6, prerequis: ["logistique"], exclusifAvec: [], effet: "+25% plafond de stockage" },
  { id: "silo",       nom: "Silo camoufle", famille: "economie", coutRechercheH: 7, prerequis: ["entrepotAv"], exclusifAvec: [], effet: "30% des ressources against pillage" },
  { id: "moteurIon",   nom: "Moteur ionique", famille: "deplacement", coutRechercheH: 5, prerequis: [], exclusifAvec: [], effet: "-15% temps de trajet" },
  { id: "cryoReserves", nom: "Reserves cryogeniques", famille: "deplacement", coutRechercheH: 6, prerequis: ["moteurIon"], exclusifAvec: ["nervures"], effet: "-20% conso carburant" },
  { id: "nervures",    nom: "Couloirs de nervures", famille: "deplacement", coutRechercheH: 9, prerequis: ["moteurIon"], exclusifAvec: ["cryoReserves"], effet: "trajectoire masquee (F3)" },
  { id: "crypto",   nom: "Cryptanalyse", famille: "renseignement", coutRechercheH: 4, prerequis: [], exclusifAvec: [], effet: "+15% fiabilite des rapports" },
  { id: "contre",   nom: "Contre-espionnage", famille: "renseignement", coutRechercheH: 6, prerequis: ["crypto"], exclusifAvec: ["silence"], effet: "espionnage ennemi rate a 60%" },
  { id: "silence",  nom: "Silence radio", famille: "renseignement", coutRechercheH: 7, prerequis: ["crypto"], exclusifAvec: ["contre"], effet: "flotte invisible hors phalange" },
];

export const MAX_TECHS_SEASON = 12;

export function prerequisitesMet(chosen: string[], def: TechDef): boolean {
  return def.prerequis.every((p) => chosen.includes(p));
}

export function exclusivityRespected(chosen: string[], def: TechDef): boolean {
  return !chosen.some((id) => def.exclusifAvec.includes(id));
}

/** Regle complete de recherche d'une technologie (server-first). */
export function canResearch(chosen: string[], def: TechDef): boolean {
  return !chosen.includes(def.id) && chosen.length < MAX_TECHS_SEASON && prerequisitesMet(chosen, def) && exclusivityRespected(chosen, def);
}
SEC2401_EOF_26
cat > packages/sim/src/tick.ts <<'SEC2401_EOF_27'
/** E1 - Moteur de tick : pur, deterministe, aucun I/O. Calibration fine E2. */

import { BUILDINGS, BuildingKey, buildingCost } from "./catalog";
import { Planet, ResourceId } from "./types";

export const TICK_HOURS = 1 / 3600; // 1 tick = 1 seconde

/** Production theorique niveau 1 par heure (balance E2, a calibrer). */
const BASE_OUTPUT: Record<ResourceId, number> = {
  metal: 1_100, cristal: 520, carburant: 260, exotique: 2,
};

export const STORAGE_CAP_PER_LEVEL = 250_000;

/** Plafond de stockage (spec D4 : la production au-dela se perd). */
export function storageCap(entrepotLevel: number): number {
  return STORAGE_CAP_PER_LEVEL * entrepotLevel;
}

/** Facteur de taille par slot (extrimites petites, position 4 optimale, spec 3.2). */
export function buildingSizeFactor(slot: number): number {
  return slot === 4 ? 1.25 : slot === 3 || slot === 5 ? 1.15 : 0.8;
}

/** Production d'une planete par heure : energie + climat appliques. */
export function productionPerHour(planet: Planet): Record<ResourceId, number> {
  const b = planet.buildings;
  const slotEnergy = planet.slot <= 2 ? 1.5 : planet.slot <= 5 ? 1.0 : 0.6;
  const slotFuel = planet.slot >= 6 ? 1.5 : planet.slot >= 3 && planet.slot <= 5 ? 1.0 : 0.5;
  const slotSize = buildingSizeFactor(planet.slot);
  const energyNeed = b.mineMetal + b.mineCristal + b.synthCarburant;
  const supplied = Math.min(1, (b.centraleSolaire * slotEnergy) / Math.max(1, energyNeed));
  return {
    metal: BASE_OUTPUT.metal * b.mineMetal * Math.pow(1.45, b.mineMetal - 1) * slotSize * supplied,
    cristal: BASE_OUTPUT.cristal * b.mineCristal * Math.pow(1.45, b.mineCristal - 1) * slotSize * supplied,
    carburant: BASE_OUTPUT.carburant * b.synthCarburant * Math.pow(1.45, b.synthCarburant - 1) * slotFuel * supplied,
    exotique: BASE_OUTPUT.exotique * (planet.slot >= 6 ? 1.0 : 0.4),
  };
}

/** Production + plafond de stockage pour un tick (D4 : tourne 100% hors ligne). */
export function produce(planet: Planet): void {
  const cap = storageCap(planet.buildings.entrepot);
  const ph = productionPerHour(planet);
  (Object.keys(ph) as ResourceId[]).forEach((rid) => {
    planet.stock[rid] = Math.min(cap, planet.stock[rid] + ph[rid] * TICK_HOURS);
  });
}

/** File de construction : un seul chantier a la fois. */
export function processQueues(planet: Planet, tick: number): void {
  const q = planet.queue[0];
  if (!q) return;
  if (tick >= q.doneAtTick) {
    (planet.buildings as Record<BuildingKey, number>)[q.building] = q.toLevel;
    planet.queue.shift();
  }
}

/** Duree de construction en ticks pour ce niveau. */
export function buildTicks(planet: Planet, building: BuildingKey, fromLevel: number): number {
  const def = BUILDINGS.find((b) => b.key === building)!;
  const hours = (def.dureeBaseH * Math.pow(1.35, fromLevel - 1)) / Math.max(0.5, buildingSizeFactor(planet.slot));
  return Math.round(hours * 3600);
}

/** Validation serveur d'un ordre de construction (jamais cote client, N4). */
export function canBuild(planet: Planet, building: BuildingKey): boolean {
  if (planet.queue.length > 0) return false;
  const fromLevel = (planet.buildings as Record<BuildingKey, number>)[building];
  const def = BUILDINGS.find((b) => b.key === building)!;
  const cost = buildingCost(def, fromLevel);
  return planet.stock.metal >= cost.metal && planet.stock.cristal >= cost.cristal;
}

/** Cout + echance du niveau suivant, si l'ordre est valide. */
export function nextBuild(planet: Planet, building: BuildingKey, tick: number): { toLevel: number; doneAtTick: number } | null {
  if (!canBuild(planet, building)) return null;
  const fromLevel = (planet.buildings as Record<BuildingKey, number>)[building];
  return { toLevel: fromLevel + 1, doneAtTick: tick + buildTicks(planet, building, fromLevel) };
}

export interface TickInput { tick: number; planets: Planet[] }

/** Un tick de simulation : pur, deterministe. */
export function runTick(input: TickInput): void {
  for (const p of input.planets) {
    if (p.ownerId === null) continue;
    produce(p);
    processQueues(p, input.tick);
  }
}
SEC2401_EOF_27

cat > packages/sim/src/types.ts <<'SEC2401_EOF_28'
/** E1 - Types de domaine V1. 1 tick = 1 seconde. */

import { BuildingKey } from "./catalog";

export const GALAXY_COUNT = 7;
export const SYSTEMS_PER_GALAXY = 49;
export const PLANETS_PER_SYSTEM = 7;

export type ResourceId = "metal" | "cristal" | "carburant" | "exotique";

/** Slot orbital 1..7 : brulant (1-2), tempere (3-5, le 4 optimal), glace (6-7). */
export interface PlanetSlot {
  index: number;
  sizeFactor: number;
  energyFactor: number;
  fuelFactor: number;
}

export interface System {
  galaxy: number;
  index: number;
  slots: PlanetSlot[];
}

export type Buildings = Record<BuildingKey, number>;

export interface Planet {
  id: string;
  systemKey: string;
  slot: number;
  ownerId: string | null;
  /** lune : naturelle (event stellaire) ou artificielle */
  moon: Moon | null;
  buildings: Buildings;
  /** defenses statiques (E6) */
  fortifications: { tourelles: number; casernes: number };
  stock: Record<ResourceId, number>;
  queue: { building: BuildingKey; toLevel: number; doneAtTick: number }[];
  createdAtTick: number;
}

export interface Moon {
  id: string;
  origine: "naturelle" | "artificielle";
  buildings: Record<string, number>;
  /** port de phalange : visualise les flottes proches (F3) */
  phalangeLevel: number;
}

export interface Player {
  id: string;
  pseudo: string;
  allianceTag: string | null;
  createdAtTick: number;
  points: Points;
  technologieChoisies: string[];
  jetonsSaison: string[];
}

export interface Points {
  global: number;
  militaire: number;
  recherche: number;
  economie: number;
  batailles: number;
}

export interface DebrisField {
  systemKey: string;
  slot: number;
  metal: number;
  cristal: number;
  createdAtTick: number;
  /** visible de tous, ramassable par tous (spec D7) */
}
SEC2401_EOF_28
cat > packages/sim/tsconfig.json <<'SEC2401_EOF_29'
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "noEmit": true,
    "skipLibCheck": true
  },
  "include": ["src"]
}
SEC2401_EOF_29
cat > packages/web/index.html <<'SEC2401_EOF_30'
<!doctype html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Sector2401</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
SEC2401_EOF_30
cat > packages/web/package.json <<'SEC2401_EOF_31'
{
  "name": "@sector2401/web",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "@sector2401/sim": "*",
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@types/react": "^18.3.3",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.1",
    "typescript": "^5.5.0",
    "vite": "^5.4.0"
  }
}
SEC2401_EOF_31
cat > packages/web/src/App.tsx <<'SEC2401_EOF_32'
/** E1 - Client minimal : affiche le tick du serveur. Vue galaxie neo-terminal en E5. */

import { useEffect, useState } from "react";

export function App() {
  const [tick, setTick] = useState<number | null>(null);
  const [connecte, setConnecte] = useState(false);

  useEffect(() => {
    const proto = location.protocol === "https:" ? "wss" : "ws";
    const ws = new WebSocket(`${proto}://${location.host}/ws`);
    ws.onopen = () => setConnecte(true);
    ws.onclose = () => setConnecte(false);
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg.kind === "tick" || msg.kind === "hello") setTick(msg.tick);
      } catch {
        /* ignore */
      }
    };
    return () => ws.close();
  }, []);

  return (
    <main style={{ background: "#0b0f14", color: "#37e0c8", fontFamily: "monospace", minHeight: "100vh", padding: 24 }}>
      <h1 style={{ color: "#ffb454" }}>SECTOR2401</h1>
      <p>{connecte ? "LIAISON : ACTIVE" : "LIAISON : PERDUE"}</p>
      <p>TICK SERVEUR : {tick ?? "..."}</p>
    </main>
  );
}
SEC2401_EOF_32
cat > packages/web/src/main.tsx <<'SEC2401_EOF_33'
import { createRoot } from "react-dom/client";
import { App } from "./App";

createRoot(document.getElementById("root")!).render(<App />);
SEC2401_EOF_33
cat > packages/web/tsconfig.json <<'SEC2401_EOF_34'
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ES2022",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true
  },
  "include": ["src"]
}
SEC2401_EOF_34
cat > packages/web/vite.config.ts <<'SEC2401_EOF_35'
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { "/ws": { target: "ws://localhost:8080", ws: true } },
  },
});
SEC2401_EOF_35
cat > README.md <<'SEC2401_EOF_36'
# Sector2401 - Nova (working title)

Jeu de strategie spatiale par navigateur : saisons de 2 a 4 semaines, raids honnetes,
aucune punition de deconnexion (inspire OGame, plus circonscrit et plus strategique).

## Structure
- packages/sim     : simulation pure (aucune I/O) - RNG deterministe, monde, tick
- packages/server  : HTTP + WebSocket, boucle au tick, persistance PostgreSQL
- packages/web     : front React (Vite), theme neo-terminal
- db/schema.sql    : schema PostgreSQL initial
- docs/            : concept, spec V1, covenant (copies des canvases)

## Lancer (dev)
npm install
npm run dev

## Lancer (prod, Docker)
docker compose up -d --build

## Principes figes
- Server-first : le client n'effectue AUCUN calcul de jeu.
- Determinisme : la simulation depend uniquement de (etat, ordres, tick, seed).
- Un tick = 1 seconde ; production, mouvements, combats resous par ordre stable.
- Perimetre V1 gelee : E0 -> E13 (voir docs/spec-v1.md). Toute idee neuve = issue "parking".

## Notes de calibration E1 (a trancher en E2)
- Trajets : voisinage (15 systemes) = 180 h en standard avec transport_lourd. Trop lent
  pour une saison de 2 semaines : ajuster SHIP_SPEED_HOURS_PER_UNIT ou la formule.
- Carburant : rapide = +87% vs standard sur 2 galaxies. Bon rapport effort/coût, calibrer.
- Usure flotte a quai :  1%/48h (spec 3.4), il manque l'implementation au tick E1 (ticker E4).
SEC2401_EOF_36

# ===== Fin du contenu =====
echo "Projet ecrit dans $(pwd)/."

# ===== Etapes Git =====
if [ ! -d .git ]; then
  git init -b main
  git add -A
  git commit -m "Initial commit : sim E0+E1, server, web, docs (concept, spec V1, covenant), CI"
  echo
  echo "Projet sauvegarde en local avec un commit initial."
  echo
  echo "Prochaine etape : creez un depot PRIVE nomme Sector2401 sur github.com/new"
  echo "(sans fichier initial), puis :"
  echo "  git remote add origin git@github.com:gaetan-laplace/Sector2401.git"
  echo "  git push -u origin main"
fi