# Verification record — `sunflower` audit

## Scope compliance

- Worked only inside `/workspace/farmer-bench`; no web/network used.
- Wrote only to `entity-readiness/crops/sunflower/`. Sibling folders
  (`entity-readiness/crops/corn`, `oats`, `sorghum`, `soybean`, `winter-wheat`,
  `corn-early`, `animals`, `contractors`) were not read or modified.
- No source, test, catalog, config or `lat.md/` file was modified.
- No `bun test`, no `bun run check` / full check chain, no live model provider,
  and **no dispatcher probe** was run. Runtime behavior is marked
  **not re-probed** throughout; no runtime success is claimed.

## Design documents read (contract §1)

All non-test `lat.md/*.md` files were enumerated; the following were read in
full and used for intent: primary implementation map
`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`,
`tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`; plus
`crops.md`, `crop-operations.md`, `catalog.md`, `catalog-domains.md`,
`land-water.md`, `weather.md`, `nutrient-herd-detail.md`, `scheduler.md`,
`machinery-labor.md`, `marketing-channels.md`, `events-markets.md`,
`finance.md`, `finance-night.md`, `tool-domains.md`, `scoring.md`,
`invariants.md`, `core-primitives.md`, `simulation.md`, `precision-agronomy.md`,
`v6-remediation.md`; root `README.md` and `CHANGELOG.md`. `lat.md/tests/**`,
`lat.md/.cache/**`, `plans/` and `deferred/` were excluded from status claims.
`lat search` returned no results (no embedding key), so `lat locate` intent and
direct reads were used.

## Source files read (source-first)

Catalog/loader: `catalog/crops.ts`, `catalog/schemas.ts`,
`catalog/seed-populations.ts`, `catalog/economics.ts`,
`catalog/data/crops/sunflower.json`, `catalog/data/grain-handling.json`,
`catalog/data/markets/markets.json`, `catalog/data/equipment.json`.

Registry/dispatch: `tools/registry.ts`, `tools/registry-types.ts`,
`tools/registry/observability.ts`, `tools/registry/field-work.ts`,
`tools/registry/storage.ts`, `tools/registry/markets-tool-sell-spot.ts`,
`tools/registry/markets-specialty.ts`, `tools/registry/logistics.ts`,
`tools/registry/insurance.ts`, `tools/registry-work-order-harvest.ts`,
`tools/registry-work-order-activation.ts`, `tools/work-order-label-checks.ts`,
`runner/dispatcher.ts`, `tools/input-schema-fallbacks.ts`.

Engine: `phenology.ts`, `timing-curves.ts`, `yield.ts`, `soil.ts`,
`soil-grading.ts`, `crop-completion.ts`, `crop-nutrients.ts`,
`crop-quality.ts`, `nutrient-demand.ts`, `agronomy.ts`,
`agronomy-field-weather.ts`, `bees.ts`, `crop-zones.ts`, `harvest.ts`,
`harvest-moisture.ts`, `drying.ts`, `storage-logistics.ts`, `market-system.ts`,
`markets.ts`, `market-sale-paths.ts`, `specialty-contracts.ts`, `elevator.ts`,
`machinery.ts`, `machinery-system.ts`, `varieties.ts`, `insurance-engine.ts`,
`calibrated-finance.ts`, `field-history.ts`, `food-safety.ts`, `verification.ts`,
`observe.ts`, `observe-views.ts`, `observe-alerts.ts`, `scoring.ts`,
`ledger.ts`, `tick.ts`, `facade.ts`, `state/invariants.ts`.

Prior audits were not consulted for status; they were used only, where noted,
as historical labels for already-known residual debt.

## Gate coverage (§3)

| Gate | Stages checked | Result summary |
|---|---|---|
| Exposed (one registry entry, phase/domain, provider-visible, schema admits actions/aliases) | 1–13 | pass — `TOOL_REGISTRY` built at `registry.ts:380-429`, uniqueness asserted `:432-441`, `providerVisibleTools :520-522`; no duplicate registration found for sunflower-facing tools |
| Reachable (availability, phase, capacity, inventory, cash, certifications, enabling tools) | 1,2,4,5,6,9,10,11,12 | partial — storage and specialty routes fail for sunflower (SF-01, SF-04, SF-10) |
| Executed (dispatch validation/normalization, handler, real mutation, work-order binding, Night) | 1,3,4,6,7,8,9,11,12,13 | partial — dispatch path verified at `dispatcher.ts:1169/1387/798/881`; Night storage callers exist but are unit-filtered (SF-01) |
| Effective (intended variable changes; settlement consumes persisted truth; every outlet gated) | 2,3,4,5,6,7,8,9,10,11,12 | partial — strong for growth/yield/lb-sale; weak for heat, test weight, spoilage (SF-02, SF-03, SF-05, SF-06, SF-08) |
| Observable + recoverable | 1,2,5,7,8,10,12,13 | partial — field status publishes stage/flowering/stress; pollination status missing (SF-07); rejection codes specific and non-destructive |
| Settled + durable (cash/receivables/inventory/NAV once; invariants across tick/phase/year) | 1,3,8,9,10,11,12,13 | partial — ledger/invariant machinery pass; unit gaps avoid spoilage costs (SF-01/SF-02) |
| Repeatable + economical (second cycle, guards, fixed-seed season) | 6,13 | partial technical / not verifiable economic — rotation interval live, shared pathogen absent (SF-08), no authorized probe |

## Evidence-class accounting

| Class | Use in this audit |
|---|---|
| source-verified | All 14 findings and all stage evidence rows; derived from current `src/` with exact `file:line` symbols |
| committed-artifact | Catalog values (`sunflower.json`, grain-handling/markets/equipment JSON) and generic reference profitability figures (`README.md:3`); dated evidence, not proof of today's runtime behavior |
| historical | Prior `lat.md/` audit prose used only to label residual debt (e.g. `lat.md/agent-readiness.md:115`); not used to establish status |
| runtime-probed | None — dispatcher probes not authorized; no runtime success claimed |
| source-derived arithmetic | 22,000 seeds/ac, 55,000¢/ac gross, Jun-15→~day-266 maturity; these prove consistency/feasibility, not dispatcher success |

## Sanity checks performed

- `CROP_IDS` includes `sunflower`; `loadCropCatalog`/`findCropDefinition` resolve it.
- `seedPopulationForCrop` returns 22,000 planted / 19,800 final stand (band 12k–40k accepts).
- `grossRevenueCentsPerAcre` matches `lb` yield unit to `lb` price unit → 2200×25 = 55,000¢/ac (no bushel conversion).
- Harvest lot unit is `'lb'`; `valueCentsPerUnit` uses the 25¢/lb catalog price, not a 56 lb/bu default.
- `settledLotPriceCents` caps payable at the lot's booked 25¢/lb value against the 2,000¢ market quote; caller price arguments are rejected.
- Pollination boost has two live callers (flowering tick and harvest completion); not cosmetic.
- `MULCH_BONUS_CROPS` includes `sunflower`; rotation interval 2 and final planting day 165 live.
- No `sclerotinia`/shared-pathogen symbol exists in `src/`; no sunflower specialty-oil programme exists in `SPECIALTY_PROGRAMME_TERMS`.
- Lint/typecheck commands were not run (prompt forbids the full check chain; no code was changed).

## Bottom line

Overall **Partially functional**; technical support **Partially functional**;
economic viability **Not verifiable**. One Critical, five High, five Medium and
three Low findings, each with an exact fix and positive/negative regression
scenarios in `findings-and-fixes.md`.
