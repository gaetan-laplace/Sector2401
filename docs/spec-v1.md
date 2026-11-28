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
