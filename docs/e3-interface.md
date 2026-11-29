# E3 : interface de base (mobile-first)

Livrable : app navigable et lisible sur telephone. Verifiee a 320 px (aucun debordement horizontal, cibles tactiles >= 44 px)
et en desktop, sur un serveur reel (captures mobile et desktop, aucune erreur console).

## Principes

- **Le client n'effectue aucun calcul de jeu.** Il affiche `PlanetView` (envoye par le serveur chaque seconde) et envoie des intentions (`build`). Le seul code "intelligent" cote client est `decisions.ts`, qui trie ce que le serveur dit deja (file vide, entrepot bientot plein, energie basse).
- **Aucun timer sans decision** : la file vide, l'entrepot qui deborde et l'energie insuffisante sont signales en haut de la vue planete, avec ce qu'il faut faire.
- **Honnetete** : un batiment hors de portee dit pourquoi ("le cout depasse le plafond de stockage") et quand il sera abordable.
- **Rien ne punit la deconnexion** : une liaison perdue affiche "rien n'est perdu, ton empire continue de produire".

## Ecrans

| Ecran | Contenu |
|---|---|
| Barre de ressources (collante) | Metal, cristal, carburant, exotique : stock, plafond, production/h |
| Empire | Production totale, cartes de planetes (chantier en cours, file, premiere decision en attente) |
| Planete | Decisions en attente, stockage (plein dans...), energie, file de 3 chantiers, 5 batiments constructibles, batiments a venir |
| Resume de retour | Ouvert automatiquement a la connexion apres 5 min d'absence : chantiers termines, ressources produites, production perdue au plafond |

Navigation : onglets bas sur mobile, sidebar sur desktop (point de rupture 900 px). Flotte et Galaxie sont visibles mais grises ("bientot").
Seuls les batiments dont l'effet est deja dans la simulation sont constructibles ; les autres sont listes avec l'etape qui les active.

## Protocole (types partages dans `packages/sim/src/messages.ts`)

Client -> serveur : `get_planet`, `build`.
Serveur -> client : `hello`, `tick`, `planet`, `return_summary`, `build_result` (avec la vue a jour, ou la raison du refus), `error`.

## Resume de retour (serveur)

Pendant qu'un joueur n'a aucune connexion, le serveur accumule les chantiers termines et la production perdue au plafond
(`runTick` renvoie un `TickReport`). A la premiere reconnexion apres au moins 5 minutes, il envoie un `return_summary` une seule fois.

## Corrige en chemin

- La "production perdue" etait calculee par soustraction de flottants (residu ~4e-10 a chaque tick) : elle est maintenant exacte.
- La vue d'un batiment bloque ignorait la file : elle affichait le mauvais niveau et "abordable dans 0 s". Tient compte de la file.

## Reste a faire

- **Servir le client en production** : le serveur n'expose pas encore `packages/web/dist` (a faire avant la mise en ligne de la beta).
- **Authentification** : toute connexion agit comme le joueur de test jusqu'a E7.
- **Flotte, Galaxie, Messages** : E4, E8, E10.
- **Accessibilite** : navigation clavier et libelles ARIA en place ; pas encore de test avec lecteur d'ecran.
