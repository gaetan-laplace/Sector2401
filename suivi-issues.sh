#!/usr/bin/env bash
# Cree la structure de suivi Sector2401 : labels, 3 epics, 14 sous-issues E0-E13.
# Prerequis : gh CLI authentifie (gh auth login) et le depot deja pousse.
set -euo pipefail

OWNER="${OWNER:-gaetan-laplace}"
REPO="${REPO:-sector2401}"
FULL="$OWNER/$REPO"

# garde anti-doublon : si E0 existe deja, on arrete
if gh api "repos/$FULL/issues/1" --jq .title >/dev/null 2>&1; then
  T1=$(gh issue list -R "$FULL" --search "E0 Fondations" --state all --json number --jq 'length')
  if [ "$T1" != "0" ]; then
    echo "Des issues Sector2401 existent deja, sortie sans rien creer."
    exit 0
  fi
fi

echo "== Labels =="
gh label create feature -R "$FULL" --description "Nouvelle fonctionnalite (E0-E13)" -c 0e8a16 2>/dev/null || echo "label feature: existe"
gh label create bug     -R "$FULL" --description "Comportement incorrect ou incoherence avec la spec" -c d93f0b 2>/dev/null || echo "label bug: existe"
gh label create balance -R "$FULL" --description "Ajustement de calibration (couts, durees, vitesses, seuils)" -c fbca04 2>/dev/null || echo "label balance: existe"

create_issue() { # titre, body, labels... -> echo sur une ligne "ID NUMERO URL"
  local titre="$1" body="$2"; shift 2
  local labels="$*"
  local args=(-f title="$titre" -f body="$body")
  if [ -n "$labels" ]; then for l in $labels; do args+=(-f "labels[]=$l"); done; fi
  gh api "repos/$FULL/issues" "${args[@]}" --jq '"\(.id) \(.number) \(.html_url)"'
}

echo "== Epics =="
A=$(create_issue "Phase A : boucle coeur jouable (E0-E5)" "Fondations, donnees, economie V0, interface de base, flotte et missions, combat et debris. Jalon de spec : on peut attaquer un voisin et lire un rapport honnete, mecanique de repli incluse. Periode : semaines 1 a 4." "feature")
B=$(create_issue "Phase B : monde vivant (E6-E11)" "Espionnage, comptes, colonisation, technologies, social V1, tutoriel jouable. Jalon : on colonise, on recherche, on s'allie, le tutoriel tourne. Periode : semaines 4 a 10." "feature")
C=$(create_issue "Phase C : garde-fous et lancement (E12-E13)" "Balance, admin, anti-abus, puis saisons et beta privee. Jalon : premiere saison de 2 semaines ouverte a 20-50 testeurs." "feature")
A_ID=$(echo "$A" | cut -d' ' -f1)
B_ID=$(echo "$B" | cut -d' ' -f1)
C_ID=$(echo "$C" | cut -d' ' -f1)

sub() { # issue_id parent_number
  gh api -X POST "repos/$FULL/issues/$2/sub_issues" -f sub_issue_id="$1" --jq .number
}

mk_step() { # code titre livrable estimation parent_id labels
  local code="$1" titre="$2" livrable="$3" estimation="$4" parent="$5" labels="$6"
  local body="**Etape** : $code - $titre
**Livrable testable** : $livrable
**Estimation** : $estimation
**Spec** : docs/spec-v1.md (section 1)"
  local out; out=$(create_issue "$code - $titre" "$body" $labels)
  echo "creee : $out"
  sub "$(echo "$out" | cut -d' ' -f1)" "$parent"
}

echo "== E0-E1 (deja realisees, fermees) =="
OUT=$(create_issue "E0 - Fondations techniques" "**Etape** : E0 - Fondations techniques
**Livrable testable** : Hello empire deploye, tick qui tourne, compte de test
**Estimation** : 3-5 j
**Spec** : docs/spec-v1.md (section 1)
**Realise** : commit initial du depot (monorepo, serveur au tick, Docker, schema PostgreSQL)." "feature")
sub "$(echo "$OUT" | cut -d' ' -f1)" "$(echo "$A" | cut -d' ' -f2)" >/dev/null
gh issue close $(echo "$OUT" | cut -d' ' -f2) -R "$FULL" --comment "Realise via le commit initial pousse." >/dev/null

OUT=$(create_issue "E1 - Donnees et domaine" "**Etape** : E1 - Donnees et domaine
**Livrable testable** : Schema complet + generateur de galaxie (7x49x7 slots, orbitales)
**Estimation** : 4-6 j
**Spec** : docs/spec-v1.md (section 1)
**Realise** : paquet packages/sim (rng, types, galaxie, catalogues vaisseaux/batiments, technologie, rapports, saison, tick) + smoke test en CI." "feature")
sub "$(echo "$OUT" | cut -d' ' -f1)" "$(echo "$A" | cut -d' ' -f2)" >/dev/null
gh issue close $(echo "$OUT" | cut -d' ' -f2) -R "$FULL" --comment "Realise via le commit initial (packages/sim + smoke CI)." >/dev/null

echo "== Ouvertes =="
mk_step "E2" "Simulation economique V0" "On mine, on construit, les entrepots plafonnent, production hors ligne juste (recalibrer VITESSES de trajet, notee README)" "4-6 j" "$A_ID" "feature balance"
mk_step "E3" "Interface de base" "App navigable et lisible sur telephone (mobile-first)" "5-7 j" "$A_ID" "feature"
mk_step "E4" "Flotte et missions" "On envoie une flotte piller un voisin (2 raids/24h, vitesses, carburant)" "5-7 j" "$A_ID" "feature"
mk_step "E5" "Combat et debris" "Un raid complet rejoue dans un rapport honnete, repli 50%, assaillant identifie, recycleur" "6-8 j" "$A_ID" "feature"
mk_step "E6" "Espionnage" "On espionne et on est espionne (intervalles, contre-espionnage, alerte in-game)" "2-3 j" "$B_ID" "feature"
mk_step "E7" "Comptes" "Inscription/connexion multi-device, compte dormant a 10 j" "2-3 j" "$B_ID" "feature"
mk_step "E8" "Monde et colonisation" "On colonise sa 2e puis 3e planete (carte galaxie, criteres progressifs, lunes)" "4-6 j" "$B_ID" "feature"
mk_step "E9" "Technologies" "On choisit sa specialisation, les effets s'appliquent (12 max, 4 familles, voies exclusives)" "3-5 j" "$B_ID" "feature"
mk_step "E10" "Social V1" "Une alliance pilote une mini-operation (nom+tag, messagerie, objectifs)" "4-6 j" "$B_ID" "feature"
mk_step "E11" "Tutoriel jouable" "Un debutant autonome en 1 h (economie -> premier vaisseau -> raid guide)" "3-5 j" "$B_ID" "feature"
mk_step "E12" "Balance, admin, garde-fous" "On peut recruter la premiere saison proprement (panneau admin, anti-cadence, sanctions)" "3-5 j" "$C_ID" "feature balance"
mk_step "E13" "Saisons et beta" "Premiere saison ouverte a 20-50 testeurs (seuils de victoire, titres, FR/EN)" "3-5 j" "$C_ID" "feature"

echo
echo "Structure creee : 3 epics + 14 sous-issues (E0, E1 fermees)."