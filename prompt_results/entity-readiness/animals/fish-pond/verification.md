# Verification - fish pond

## Basis

- Evidence basis: **source-first**. No `bun test`, no check chain, no model provider and no runtime dispatcher probe were run. Nothing in this audit is **runtime-probed**.
- Fixed inputs recorded for arithmetic: seed `fish-audit-1`, ruleset `realism_v1`, canonical opening (F-001 40-acre leased home place, 10,000,000c cash, no water seam, no labour seam), horizon 365 days.
- The assigned prompt instructions file `/tmp/opencode/plan-prompt-instructions.md` was not present on disk; the assigned prompt `prompts/plan-prompt/animals-10-fish-pond.md` was followed directly.

## Checked (source-verified this audit)

- `src/farmbench/engine/animal-enterprises.ts` whole file: constants, `FishPondState`, `fishGrade`, `fishPondStatus`, `pondActionInSeason`, `pondDroughtSeverity`, `pondWaterSupplyL`, `pondOxygenPct`, `pondDiseasePressure`, `aerateFishPond`, `treatFishPond`, `repairFishPond`, `createFishHarvestWorkOrder`, `advanceAquacultureNight`, `buildFishPond`, `stockFishPond`, `harvestFishPond`, `careForFishPond`, `fishLotConsumptionBlock`, `sellFish`.
- Tool surface: `src/farmbench/tools/registry/crop-animal-expansion.ts` (orders 149-152.7), `tools/registry.ts` availability and schema fallbacks, `tools/input-schema-fallbacks.ts`/`.json`, `tools/tool-codes.ts`, `core/errors.ts`.
- Dispatcher boundary: `runner/dispatcher.ts` (invoke, result-code gate, invariant gate), `runner/tool-validation.ts`, `providers/session.ts` (day outcome on harness errors).
- Work-order chain: `engine/scheduler/work-orders.ts`, `engine/scheduler/machine-capability.ts`, `engine/scheduler/capacity.ts`, `engine/scheduler/index.ts` (dispatch and fish-settlement skip), `tools/registry-work-order-activation.ts`, `tools/registry/scheduler.ts`, `tools/registry-work-order-harvest.ts`, `tools/registry-work-order-planting.ts`.
- Water/weather/labour: `engine/water-rights.ts`, `engine/water-operations.ts`, `engine/labor.ts`, `engine/care.ts`, `engine/weather.ts`.
- Sale/valuation/invariants: `engine/food-safety.ts`, `engine/market-sale-paths.ts`, `engine/grade-discounts.ts`, `engine/lender.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`, `engine/state/invariants-extra.ts`, `engine/state/storage-state.ts`, `engine/observe.ts`, `engine/observe-views.ts`, `engine/observe-alerts.ts`, `engine/systems.ts`, `engine/lifecycle-chains.ts`.
- Catalog: `catalog/schemas.ts` (`ANIMAL_IDS`), `catalog/animals.ts`, `catalog/provisional.ts`, `catalog/data/equipment.json`, `catalog/data/parcels.json`.
- Design docs read (committed-artifact): `lat.md/` pages named by the prompt (catalog, catalog-domains, catalog-loaders, livestock, livestock-systems, land-water, environmental-systems, season-workflows, scheduler, state-seams, persistence-formats, weather, marketing-channels, events-markets, finance, tool-catalog, tool-domains, tool-plumbing, tools, enterprise-economics, scoring, invariants).
- Committed tests read as artifacts (not run): `tests/unit/entity-readiness/animals-fish-pond.test.ts` (its `activate` helper writes `status:'active'` directly; FP-02 asserts grade A and C both sell).

## Not checked

- No runtime probe of any pond tool, no 365-day run, no fixed-seed execution. Claims that a path *succeeds* are not made; only source structure and arithmetic are.
- The economic budget in stage 12 is a source-derived counterfactual, not a measured result.
- Equipment/capacity interactions for the (blocked) fish harvest order beyond the capability verdict were not exhaustively traced because the order cannot activate.

## Evidence classes

| Class | Use |
|---|---|
| source-verified | current `src/` or shipped catalog JSON read during this audit |
| committed-artifact | `lat.md`, tests, previous audit - supporting only |
| runtime-probed | none |
| historical | old 180c/lb price premise, old FP-06 claim |

## Verdict summary

- Overall: **Not functional** end to end (Critical FP-20 harvest blocker, Critical FP-21 harness classification).
- Technical support: partial.
- Economic viability: not established.
