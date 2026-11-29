import { createStarterPlanet, orderBuild, planetView, type PlanetView } from "@sector2401/sim";

/** Vue serveur reelle (pas un faux objet) : le client est teste sur ce que la sim produit vraiment. */
export function starterView(tweak?: (p: ReturnType<typeof createStarterPlanet>) => void, tick = 0): PlanetView {
  const p = createStarterPlanet("planete-test", "1-1", 4, "joueur-test", 0);
  tweak?.(p);
  return planetView(p, tick);
}

export { createStarterPlanet, orderBuild, planetView };
