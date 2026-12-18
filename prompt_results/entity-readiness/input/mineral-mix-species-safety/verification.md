# Verification — mineral-mix / sheep-mineral

## Scope

Entity group: `mineral-mix` and `sheep-mineral` feed products and the herds they feed.
Prompt: `prompts/plan-prompt/input-11-mineral-mix-species-safety.md`, executed in full.

## Read (source-first)

- Design docs: all non-test Markdown directly under `lat.md/` was treated as the design
  corpus; focused sections read in full were `lat.md/livestock-systems.md#Disease and health`
  (lines 19-50) and `#Nutrition and growth` (lines 51-90), `lat.md/compliance-trade.md#Food
  safety` (lines 51-57), `lat.md/catalog-domains.md#Products, markets, and finance` (lines
  31-35), plus root `README.md` and `CHANGELOG.md`. Implementation map: `lat.md/tool-catalog.md`,
  `lat.md/tool-plumbing.md`, `lat.md/tools.md` (notably `assess_mineral_status` /
  `assess_copper_risk` at `tool-catalog.md` line 122). `lat.md/tests/**`, `lat.md/.cache/**`,
  `plans/` and `deferred/` were not used to establish current status. **source-verified**.
- Prior report in this folder read once as a historical lead only. **historical**.
- Source anchors read directly:
  - `src/farmbench/catalog/data/products/feed.json`, `manifest.json`, `catalog/products.ts`
  - `src/farmbench/engine/livestock-nutrition.ts` (copper constants, `copperSpeciesTolerance`,
    `assessCopperPoisoning`, `assessCopperRisk`, `applyCopperPoisoning`,
    `copperDoseStampKey`, `applyNightlyCopperDose`, `mineralBalancingDose`)
  - `src/farmbench/engine/livestock-ration.ts#FEED_COMPOSITION_CATALOG`, `#feedHazardFromCatalog`
  - `src/farmbench/engine/calibrated-livestock.ts#normalizeLivestockSpeciesId`,
    `#normalizeCalibratedSpeciesId`
  - `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`
  - `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`,
    `#LIVESTOCK_SALE_GATE_CODES`, `#livestockSaleEnablingTool`
  - `src/farmbench/engine/scoring.ts#computeNav`
  - `src/farmbench/engine/input-market.ts#placeInputOrder`, `#deliverDueInputOrders`
  - `src/farmbench/engine/livestock-tick.ts` (Night copper call), `livestock.ts`
    (nightly book-value write-down), `livestock-cohorts.ts#saleGateForHerd`
  - `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock`
  - `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#availableToolsForState`,
    `#schemaWithExtraArgs`; `registry/inputs.ts#inputsToolEntries`
  - `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock`,
    `registry-livestock-followups.ts#mineralsFollowup`
  - `src/farmbench/tools/registry/w3-read-tools.ts#assessCopperRiskTool`,
    `#assessMineralStatusTool`; `registry/foundation.ts#herdStatus`;
    `registry/food-safety-residue-lab.ts`. All **source-verified**.

## Configuration

| Field | Value |
|---|---|
| Seed | `mineral-mix-audit-73` (declared, not executed) |
| Ruleset | `realism_v1` |
| Opening scenario | canonical `standard` |
| Horizon | 365 days / 1,460 ticks |
| Evidence classes used | source-verified, committed-artifact, historical; no runtime-probed |

## Not done (explicit)

- No `bun test`, npm test, test harness, CI check or full check chain (operator prohibition).
- No live model provider / LLM API call.
- No fixed-seed dispatcher probe — no explicit operator authorization; runtime behaviour was
  **not re-probed**. All runtime-success claims are withheld.
- No source, test, catalog, config or `lat.md/` file was modified; only report markdown under
  `prompt_results/entity-readiness/input/mineral-mix-species-safety/` was written.

## What was proven vs not proven

- **Proven (source-verified, static)**: existence, reachability and consequence wiring of
  every stage — distinct catalog SKUs, closed schemas, one-expense/one-lot purchase,
  species-and-dose copper gate, 28-day withdrawal reaching the sale gate and NAV,
  observation/invariant coverage, and a copper-free recovery SKU.
- **Proven defects (source-verified, static)**: MIN-01 missing same-day stamp on the explicit
  minerals path; MIN-02 missing livestock write-off for copper death value loss; MIN-03
  engine-only copper composition/species scope.
- **Not proven**: that any dispatcher path succeeds, that a fixed-seed run is profitable, or
  that any committed-artifact dated behaviour still holds at runtime today. These are
  labelled **not verifiable** and **not re-probed**, never **runtime-probed**.

## Result

- Overall: **Partially functional**.
- Technical support: **Partially functional** (Stage 1-4 fully functional; Stage 5
  partially functional).
- Economic viability: **Not established**.
- Findings: 0 Critical, 0 High, 2 Medium (MIN-01, MIN-02), 1 Low (MIN-03).
