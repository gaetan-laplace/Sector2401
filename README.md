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

## Notes de calibration
- Trajets : recalibres en E2 (`SHIP_MINUTES_PER_DISTANCE`) : 15 systemes = 30 min a 2 h 30.
- Carburant des raids : a recalibrer en E4 avec le pillage reel (voir `docs/balance-e2.md`).
- Usure flotte a quai : 1 %/48 h (spec 3.4), implementation prevue en E4.

## Commandes

```bash
npm install
npm run typecheck      # sim, server, web
npm test               # tests de simulation (vitest)
npm run balance        # calibrage economie sur 14 jours (GROWTHS=1.1,1.2 pour comparer)
npm run dev            # serveur (8080) + client (5173)
```

## Etat

E0, E1, E2 (calibrage provisoire : `docs/balance-e2.md`) et E3 (interface : `docs/e3-interface.md`) livres.
Prochaine etape : E4 (flotte et missions).
