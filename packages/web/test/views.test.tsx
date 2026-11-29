import { describe, expect, it } from "vitest";
import { renderToString as rts } from "react-dom/server";
import { EmpireScreen, PlanetScreen, ReturnSummaryDialog } from "../src/views";
import { ResourceBar } from "../src/ui";
import { orderBuild, starterView } from "./fixtures";

const noop = () => {};
/** React insere des commentaires <!-- --> entre texte et valeurs : on les retire pour comparer le texte visible. */
const renderToString = (el: Parameters<typeof rts>[0]) => rts(el).replace(/<!-- -->/g, "");

describe("rendu des ecrans (donnees reelles de la simulation)", () => {
  it("empire : planete, production totale, file", () => {
    const v = starterView((p) => { orderBuild(p, "mineMetal", 0); });
    const html = renderToString(<EmpireScreen planets={[v]} onOpen={noop} />);
    expect(html).toContain("Production totale");
    expect(html).toContain("Colonie [1:1:4]");
    expect(html).toContain("Mine de métal → niv. 2");
    expect(html).toContain("1/3");
  });
  it("planete : chantiers, batiments actifs, batiments a venir", () => {
    const html = renderToString(<PlanetScreen view={starterView()} onBuild={noop} />);
    for (const nom of ["Mine de métal", "Mine de cristal", "Synthétiseur de carburant", "Centrale solaire", "Entrepôt"]) expect(html).toContain(nom);
    expect(html).toContain("Emplacement libre");
    expect(html).toContain("Bientôt disponibles");
    expect(html).toContain("Laboratoire");
  });
  it("un batiment trop cher indique quand il sera abordable", () => {
    const html = renderToString(<PlanetScreen view={starterView()} onBuild={noop} />);
    expect(html).toMatch(/Abordable dans/);
  });
  it("file pleine : boutons desactives avec la raison", () => {
    const v = starterView((p) => { p.stock.metal = 1e6; p.stock.cristal = 1e6; for (let i = 0; i < 3; i++) orderBuild(p, "mineMetal", 0); });
    const html = renderToString(<PlanetScreen view={v} onBuild={noop} />);
    expect(html).toContain("File pleine");
    expect((html.match(/disabled=""/g) ?? []).length).toBeGreaterThanOrEqual(5);
  });
  it("chaque bouton de construction a un nom accessible complet", () => {
    const html = renderToString(<PlanetScreen view={starterView()} onBuild={noop} />);
    expect(html).toContain('aria-label="Construire Mine de métal niveau 2"');
  });
  it("barre de ressources : 4 ressources, jauges accessibles", () => {
    const html = renderToString(<ResourceBar view={starterView()} />);
    for (const n of ["Métal", "Cristal", "Carburant", "Exotique"]) expect(html).toContain(n);
    expect(html).toContain('role="progressbar"');
  });
  it("barre de ressources sans donnees : pas de crash", () => {
    expect(() => renderToString(<ResourceBar view={null} />)).not.toThrow();
  });
  it("resume de retour : rassure, liste les chantiers, signale la perte", () => {
    const html = renderToString(
      <ReturnSummaryDialog
        onClose={noop}
        summary={{
          awayTicks: 8 * 3_600,
          completed: [{ planetId: "p", building: "mineMetal", nom: "Mine de métal", toLevel: 3, atTick: 100 }],
          produced: { metal: 12_000, cristal: 3_000, carburant: 800, exotique: 0 },
          lost: { metal: 4_500, cristal: 0, carburant: 0, exotique: 0 },
        }}
      />,
    );
    expect(html).toContain("Rien n&#x27;a été détruit");
    expect(html).toContain("Mine de métal → niveau 3");
    expect(html).toContain("Production perdue");
    expect(html).toContain('role="dialog"');
    expect(html).toContain("8 h 00 min");
  });
  it("resume de retour sans perte : pas d'alerte", () => {
    const html = renderToString(
      <ReturnSummaryDialog onClose={noop} summary={{ awayTicks: 600, completed: [], produced: { metal: 1, cristal: 1, carburant: 1, exotique: 0 }, lost: { metal: 0, cristal: 0, carburant: 0, exotique: 0 } }} />,
    );
    expect(html).not.toContain("Production perdue");
  });
});

describe("coherence de l'affichage avec la file", () => {
  it("un batiment deja en file affiche sa progression de niveau et le niveau suivant reel", () => {
    const v = starterView((p) => { orderBuild(p, "mineMetal", 0); });
    const html = renderToString(<PlanetScreen view={v} onBuild={noop} />);
    expect(html).toContain("Niv. 1 → 2 en file");
    expect(html).toContain('aria-label="Construire Mine de métal niveau 3"');
  });
});
