# Findings and fixes — Mineral mix / sheep mineral (renewed analysis, 2026-11-30 current-source trace)

Scope: only Mineral mix / sheep mineral. Re-derived from current `src/` by direct symbol/caller reads; claims are `source-verified` unless marked `committed-artifact`. No live model provider, `bun test`, or full suite was run, and dispatcher success is **not runtime-probed**. 1 prior finding(s) resolved since the prior audit; 3 finding(s) remain open.

## Open findings

### F-01 — Medium — Medium — Hazard-override feed path omits the withdrawal stamp (Medium)

The default `feed` handler hard-refuses cattle `mineral-mix` on sheep with `FEED_HAZARD_REFUSED` (registry-livestock.ts:545-567), but passing `allowHazard: true` books the pass with a flat `COPPER_TOXICITY` health penalty and no treatment/withdrawal record. The minerals path (`supplement_minerals`) does stamp the 28-day withdrawal and posts vet cost. An agent using the override can realize a sale before the published withdrawal expires. **Evidence: source-verified; a source-only defect, not a runtime-probed exploit.**
- **Fix.** Route `allowHazard` copper cases through `assessCopperPoisoning`/`applyCopperPoisoning` so both paths stamp the same withdrawal and vet cost, or remove the override for `COPPER_TOXICITY`.
- **Positive regression.** Override-fed sheep carry the same 28-day withdrawal as supplemented sheep and the sale gate blocks.
- **Negative regression.** No override path realizes a sale while a copper withdrawal is active.

### F-02 — Low — Low — Copper composition is engine-only, not catalog data (Low)

`feed.json` lists `mineral-mix` (200¢/kg) and `sheep-mineral` (240¢/kg) but carries no copper field; the species-safety authority is `COPPER_MG_PER_KG_CATTLE_MINERAL = 160` (livestock-nutrition.ts:63). A caller cannot declare composition on purchase (good), but the catalog does not disclose the safety-relevant difference to an agent. **Evidence: source-verified.**
- **Fix.** Add copper mg/kg and species scope fields to both feed rows (validated in `InputProductSchema`) and have `assessCopperPoisoning` read the catalog value.
- **Positive regression.** Status read discloses copper dose from catalog for both SKUs.
- **Negative regression.** No safety-relevant composition exists only in an engine constant.

### F-03 — Low — Low — Economics not attributable (Low)

No source-only counterfactual isolates mineral-SKU cost (purchase + vet cost + health loss) for seed 1001; no fixed-seed dispatcher run was probed. **Evidence: source-verified.**
- **Fix.** Add a fixed-seed counterfactual probe with explicit mineral-attributable margin.
- **Positive regression.** Probe reports mineral-attributable net effect.
- **Negative regression.** No generic reference profitability presented as entity profitability.

## Resolved since the prior audit

| Prior ID / item | Prior claim | Current resolution (exact symbol) | Evidence |
|---|---|---|---|
| Species / toxicity / withdrawal authorities | previously reported | `WELFARE_MINIMUM_STANDARD` (`livestock-welfare.ts:`) and `normalizeCalibratedSpeciesId` (`calibrated-livestock.ts`) gate cattle mineral on sheep; dose-based toxicity, 28-day withdrawal and sale block are live | source-verified |

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| F-01 | Medium | OPEN — Medium — Hazard-override feed path omits the withdrawal stamp (Medium) |
| F-02 | Low | OPEN — Low — Copper composition is engine-only, not catalog data (Low) |
| F-03 | Low | OPEN — Low — Economics not attributable (Low) |

Verdict: **Partially functional**. Technical support is source-verified; economic viability is not runtime-established because no fixed-seed dispatcher run was authorized.

