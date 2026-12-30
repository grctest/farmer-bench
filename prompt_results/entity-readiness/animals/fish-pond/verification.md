# Verification

Static re-verification on 2026-12-28 against the current `src/` and `lat.md/`
tree. No runtime probe was run; no `bun test` or check-chain command was run.

## Method

1. Read all non-test Markdown under `lat.md/` plus root `README.md` and
   `CHANGELOG.md`; focused on the docs named by the prompt.
2. Traced `src/farmbench/tools/registry.ts#TOOL_REGISTRY` construction,
   `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState`,
   `validateToolArgs`, `normalizeToolArgKeys`, and the dispatcher invoke path.
3. Walked each fish tool entry in
   `src/farmbench/tools/registry/crop-animal-expansion.ts` to its engine handler
   and state mutation.
4. Traced the Night system (`systems.ts#createAquacultureSystem` →
   `advanceAquacultureNight`), tick ordering, observation builders, alerts,
   ledger/NAV and invariant hub.
5. Ran no state-mutating probe. Read-only schema introspection (listing the
   exported provider schemas) was used only to read static metadata.

## Evidence class boundary

All behavioural claims in this report are `source-verified`. Numeric economic
figures are `source-derived arithmetic`. The report contains no
`runtime-probed` claim, and no economic result is attributed to a fixed-seed
run.

## Source symbol anchors

| Anchor | File | Present | Exported | Owner / note |
|---|---|---|---|---|
| `src/farmbench/engine/animal-enterprises.ts#buildFishPond` | yes | yes | `animal-enterprises.ts` |
| `src/farmbench/engine/animal-enterprises.ts#stockFishPond` | yes | yes | `animal-enterprises.ts` |
| `src/farmbench/engine/animal-enterprises.ts#POND_CAPITAL_CENTS_PER_ACRE` | yes | yes | 400,000 |
| `src/farmbench/engine/animal-enterprises.ts#MAX_FISH_PONDS` | yes | yes | 20 |
| `src/farmbench/engine/animal-enterprises.ts#MAX_FINGERLINGS_PER_ACRE` | yes | yes | 500 |
| `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` | yes | yes | `animal-enterprises.ts` |
| `src/farmbench/engine/animal-enterprises.ts#careForFishPond` | yes | yes | `animal-enterprises.ts` |
| `src/farmbench/engine/animal-enterprises.ts#FISH_FEED_CENTS_PER_FINGERLING` | yes | yes | 100 |
| `src/farmbench/engine/animal-enterprises.ts#FISH_GROWTH_DAYS` | yes | yes | 120 |
| `src/farmbench/engine/animal-enterprises.ts#FINGERLING_COST_CENTS` | yes | yes | 200 |
| `src/farmbench/engine/animal-enterprises.ts#createFishHarvestWorkOrder` | yes | yes | `animal-enterprises.ts` |
| `src/farmbench/engine/animal-enterprises.ts#harvestFishPond` | yes | yes | `animal-enterprises.ts` |
| `src/farmbench/engine/animal-enterprises.ts#sellFish` | yes | yes | `animal-enterprises.ts` |
| `src/farmbench/engine/animal-enterprises.ts#fishGrade` | yes | yes | health thresholds A≥85, B≥70 |
| `src/farmbench/engine/animal-enterprises.ts#FISH_GRADE_MULTIPLIERS` | yes | yes | 1.1 / 1.0 / 0.85 |
| `src/farmbench/engine/animal-enterprises.ts#FISH_CENTS_PER_LB` | yes | yes | catalog-backed, 500 |
| `src/farmbench/engine/animal-enterprises.ts#pondWaterSupplyL` | yes | no (module-private) | called by `advanceAquacultureNight` |
| `src/farmbench/engine/animal-enterprises.ts#AQUACULTURE_SEASON_CHAIN` | **no** | **no** | imported; **owner `src/farmbench/engine/lifecycle-chains.ts`** |
| `src/farmbench/engine/animal-enterprises.ts#POND_SEASON_START_DAY` | **no** | **no** | imported; **owner `src/farmbench/engine/lifecycle-chains.ts`** (60) |
| `src/farmbench/engine/animal-enterprises.ts#POND_SEASON_END_DAY` | **no** | **no** | imported; **owner `src/farmbench/engine/lifecycle-chains.ts`** (330) |
| `src/farmbench/catalog/animals.ts#parseAnimalCatalog` | yes | yes | rejects duplicate ids; requires facility species |
| `src/farmbench/catalog/schemas.ts#ANIMAL_IDS` | yes | yes | closed set; `fish` absent |
| `src/farmbench/engine/care.ts#CARE_TASK_SPECS` | yes | yes | `pond` task present |
| `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | yes | yes | herd/livestock scoped; no pond path |
| `src/farmbench/engine/livestock-welfare.ts#herdWelfare` | yes | yes | herd scoped; no pond path |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | includes `ponds` |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | `aquaculture` in canonical order |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | used by all fish cash/loss posts |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | NAV includes inventory + structures |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | runs `assertExpansionState` |
| `src/farmbench/engine/community.ts#WATER_SETBACK_MIN_DISTANCE_M` | yes | yes | 30 m; used by spray setback, not ponds |
| `src/farmbench/engine/lifecycle-chains.ts#AQUACULTURE_SEASON_CHAIN` | yes | yes | actual owner; start 60/end 330 |
| `src/farmbench/engine/systems.ts#createAquacultureSystem` | yes | yes | Night caller |
| `src/farmbench/engine/scoring.ts#pondStructureConditionCents` | yes | yes | NAV condition write-down |
| `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState` | yes | yes | pond invariants |

## Registration and schema check

All fish tools are registered once by
`src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries`:

| Tool | Order | Domain | Phase | Provider schema notes |
|---|---:|---|---|---|
| `build_fish_pond` | 149 | livestock | M/A/E | `acres`, `field_id` (camel alias accepted at dispatch); no `required` |
| `create_fish_harvest_work_order` | 149.5 | livestock | M/A/E | `pondId`; returns `QUEUED` with `workOrderId` |
| `stock_fish_pond` | 150 | livestock | M/A/E | `pondId`, `fingerlings` |
| `harvest_fish_pond` | 151 | livestock | M/A/E | `pondId`, `work_order_id` |
| `sell_fish` | 152 | markets | M/A/E | `quantityLb` (alias `quantity_lb` is not in the dispatch allow-list) |
| `get_fish_pond_status` | 152.5 | livestock | `*` | read-only; publishes economics and timings |
| `manage_fish_pond` | 152.6 | livestock | M/A/E | `action`, `pondId`, `ration`; **`points` is missing and rejected**; many unrelated ignored keys are advertised |
| `advance_aquaculture_night` | 152.7 | livestock | `*` | read-only preview; does not advance state |

All fish tools are agent-admitted and not placeholders. None has an `available`
predicate or a `prerequisite`; they are available in every phase they declare.

## Source files cited (presence)

- `src/farmbench/catalog/animals.ts`, `provisional.ts`, `schemas.ts`
- `src/farmbench/engine/animal-enterprises.ts`, `active-domains.ts`, `care.ts`,
  `community.ts`, `crop-operations.ts`, `food-safety.ts`, `ledger.ts`,
  `lifecycle-chains.ts`, `livestock-sale-gate.ts`, `livestock-welfare.ts`,
  `observe.ts`, `observe-views.ts`, `observe-alerts.ts`, `scoring.ts`,
  `systems.ts`, `tick.ts`, `scheduler/index.ts`,
  `scheduler/machine-capability.ts`
- `src/farmbench/engine/state/invariants.ts`,
  `src/farmbench/engine/state/invariants-extra.ts`,
  `src/farmbench/engine/state/invariants-advanced-systems.ts`
- `src/farmbench/tools/registry.ts`,
  `src/farmbench/tools/registry/crop-animal-expansion.ts`,
  `src/farmbench/tools/registry/structures.ts`,
  `src/farmbench/tools/registry/w3-read-tools.ts`,
  `src/farmbench/tools/input-schema-fallbacks.ts`,
  `src/farmbench/runner/tool-validation.ts`
- `src/farmbench/catalog/data/animals/animals.json`,
  `src/farmbench/catalog/data/parcels.json`,
  `src/farmbench/catalog/data/equipment.json`,
  `src/farmbench/catalog/data/markets/markets.json`

## lat.md references resolved

`catalog.md`, `catalog-domains.md`, `catalog-loaders.md`, `livestock.md`,
`livestock-systems.md`, `land-water.md`, `environmental-systems.md`,
`season-workflows.md`, `scheduler.md`, `state-seams.md`,
`persistence-formats.md`, `weather.md`, `marketing-channels.md`,
`events-markets.md`, `finance.md`, `tool-catalog.md`, `tool-domains.md`,
`tool-plumbing.md`, `enterprise-economics.md`, `scoring.md`, `invariants.md`,
and the remaining non-test Markdown under `lat.md/` are all present.

## Fixed-seed arithmetic (source-derived, not a run)

Assumptions: 1.0 acre pond, 500 fingerlings at the 500/acre ceiling, plan
ration, no hot/dry or shortage stress, 120 Night ticks, care within the 3-day
"caredRecently" window. Formula source: `advanceAquacultureNight`,
`harvestFishPond`, `fishGrade`, `FISH_GRADE_MULTIPLIER`,
`fishProvisionalPrice`.

| Case | Survivors | Growth days | Lb | Grade | Revenue | Variable cost | Operating margin |
|---|---:|---:|---:|---|---:|---:|---:|
| Care every 3 days | 280 | 120 | 420 | A | 231,000¢ | 171,100¢ | +59,900¢ |
| Care daily | 280 | 120 | 420 | A | 231,000¢ | 211,100¢ | +19,900¢ |
| Grade B, care every 3 days | 280 | 120 | 420 | B | 210,000¢ | 171,100¢ | +38,900¢ |
| No care (ideal weather) | ≈201 | ≈23 | ≈58 | C | ≈24,650¢ | ≈150,000¢ | ≈−125,350¢ |

Variable cost includes 150,000¢ stocking (200¢ fingerling + 100¢ feed per
fingerling), care visits, and 5¢/fish mortality disposal. Pond capital
(400,000¢/acre) is excluded. The smallest shipped owned parcel is 35 acres:
35 × 400,000¢ = 14,000,000¢ pond capital plus 35 × 180,000¢ = 6,300,000¢ land
(+2% closing = 6,426,000¢). The standard opening is 10,000,000¢ cash and a
5,000,000¢ operating-line cap; land can be financed at up to 80% LTV, but the
pond capital still needs collateral-backed borrowing. Operating margin per
acre is positive with care; payback on pond capital alone is multi-year.

## Internal inconsistency to quote with care

`lat.md/livestock-systems.md` (lines 135–137) states that
`fishLotConsumptionBlock` "blocks grade-C lots". The current implementation and
the current unit tests treat grade C as saleable at the 0.85 multiplier. This
report follows the source (F-12).

## Summary

- Anchors checked: 35
- Missing source anchors: 3 prompt paths were corrected to their real owner
  (`lifecycle-chains.ts`); the symbols exist and are imported.
- Unexported-by-design: `pondWaterSupplyL` (private).
- Runtime probes: 0
- Source-verified findings: 18 (1 High, 8 Medium, 9 Low)
- Economic result: source-derived, not run; marginal per acre, capital-heavy.
