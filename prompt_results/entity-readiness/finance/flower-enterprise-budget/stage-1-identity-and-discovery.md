# Stage 1 — Identity and discovery of the enterprise result

**Stage verdict:** Fully functional for identity (both crops resolve on a bunch basis with declared provenance); partially functional for discovery because `provenanceGaps` has no live caller (FBE-09).

**Persona:** seed `1`, default ruleset, standard opening scenario, 365-day horizon. Runtime not re-probed.

## End-to-end trace

- **Public tool/action & schema:** `get_flower_enterprise_budget` (domain `markets`, phase `*`, `diversification.ts:563`), generated public schema exposes `crop_id`/`year_index` (snake_case canonical) — committed artifact `docs/reference/tools/markets-17.json` (committed-artifact). `cropEconomicIndicators` is reached indirectly through the crop-guide/observability path (`tools/registry/observability.ts:1741`).
- **Registration/availability predicate:** one registry entry at `order: 136.5`; no placeholder; `providerVisibleTools()` admits it; `availableToolsForState` gates only by phase/domain, so it is always available.
- **Handler:** `diversification.ts#invoke` → `flowerEnterpriseBudget(state, cropId, yearIndex)` or `flowerEnterpriseObservation(state, yearIndex)`.
- **Engine mutation:** none (read-only). `catalog/economics.ts#grossRevenueCentsPerAcre` reads `yield_ceiling.unit` (`bunch/ac`) and `base_price.unit` (`bunch`) → `12,000 × 650 = 7,800,000 c/ac` for `cut_flowers`, `5,400 × 900 = 4,860,000 c/ac` for `sunflower_flowers`. `seedCostCentsPerAcre` finds `seed-cut_flowers` (8 c/seed × 45,000 = 360,000 c/ac) and `seed-sunflower_flowers` (12 c/seed × 18,000 = 216,000 c/ac); `nitrogenCostCentsPerAcre` uses `fertilizer-n`. `provenanceGaps` would report every field as `estimate`/`low`, but has no live engine caller.
- **Scheduler/Night:** n/a (read-only).
- **Persisted state/invariants:** catalog JSON (`crops/cut_flowers.json`, `crops/sunflower_flowers.json`, `products/seed.json`); state invariants do not touch economics indicators.
- **Observation/alert:** `buildObservation` publishes `flowerEnterprise` when any crop shows revenue/cost/cuts/bunches (`observe.ts:4358`).
- **Ledger/NAV settlement:** n/a for the indicator path; the budget's revenue/costs are ledger-derived (see stages 2–5).
- **Exact source symbols:** `catalog/economics.ts#cropEconomicIndicators/#grossRevenueCentsPerAcre/#seedCostCentsPerAcre/#nitrogenCostCentsPerAcre/#provenanceGaps`, `catalog/crops.ts#loadCropCatalog`, `engine/flower-enterprise.ts#flowerEnterpriseBudget/#flowerEnterpriseObservation`, `engine/flower-contract.ts#isFlowerCropId/#FLOWER_CROP_IDS`.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Two-crop closed bunch identity, not collapsed to oilseed | `flower-contract.ts#isFlowerCropId`, `FLOWER_CROP_IDS`, `catalog/data/crops/*.json` | source-verified |
| Bunch-basis gross resolves for both crops | `economics.ts#grossRevenueCentsPerAcre`, crop JSON `bunch/ac` + `bunch` | source-verified |
| Seed/plug SKUs exist and resolve | `economics.ts#seedCostCentsPerAcre`, `products/seed.json` (`seed-*`, `plug-*`) | source-verified |
| Declared provenance (estimate/low) exists in catalog | crop JSON `provenance`, `economics.ts#provenanceGaps` | source-verified |
| Provenance gaps are not surfaced to the agent | no caller of `provenanceGaps(...)` in `src/farmbench` | source-verified (FBE-09) |
| Public schema shows crop/year args | `docs/reference/tools/markets-17.json` | committed-artifact |

**Gates:** Exposed ✓ · Reachable ✓ · Executed ✓ (read) · Effective ✓ · Observable ✗ for provenance (FBE-09) · Settled/durable n/a · Repeatable ✓.
