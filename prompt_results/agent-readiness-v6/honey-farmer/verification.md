# Verification

Re-derived on 2026-12-28 from the current `src/` and `lat.md/` tree for
`prompts/scenario-prompts/06-honey-farmer.md`. **No runtime probe was run** (no operator
authorization; `bun test`/full check chain/live provider were not invoked). All claims are
`source-verified` unless marked `committed-artifact` or `historical`.

## Fixed frame used for reasoning

| Parameter | Value | Note |
|---|---|---|
| Seed | not executed | static audit; no probe |
| Ruleset | `realism_v1` (single mode) | `resolveRunConfig` stamps it for every difficulty |
| Difficulty | `standard` | starting cash 10,000,000 c |
| Opening scenario | `buildStartingState` | 1 field F-001 (40 ac, no crop stand), `apiary: []`, 1 beekeeper neighbour |
| Horizon | 365 days / 1,460 ticks (4 phases/day) | year boundary = day 365 Night |
| Persona scope | apiary only | no herd, crop sale, poultry, greenhouse |

## Evidence classes

- `source-verified` — read from current `src/` (and `lat.md/` for intent) on 2026-12-28.
- `committed-artifact` — checked-in files (e.g. catalog JSON) used as facts.
- `runtime-probed` — **none in this pass**.
- `historical` — prior audit notes used only as leads (`findings-and-fixes.md` re-derives every status).

## Method

1. Read `lat.md/` non-test docs (`livestock.md`, `enterprise-economics.md`, `livestock-systems.md`,
   `environmental-systems.md`, `weather.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`,
   `events-markets.md`, `marketing-channels.md`, `compliance-trade.md`, `finance.md`,
   `runner-scripts.md`, `validity-evidence.md`, `error-model.md`, `validity.md`) plus `README.md`
   and `CHANGELOG.md`.
2. Traced `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState`
   → `validateToolArgs` (`runner/tool-validation.ts:252`) → `invokeTool` (`runner/dispatcher.ts`)
   → handler → engine → tick/Night → observation → ledger → scoring → invariants.
3. Inventoried the apiary symbols from the prompt and verified file presence, export and caller count.
4. Read the exported `manage_bees` schema by importing `exportToolSchemas()` from the registry
   module (static module introspection, no tool invocation).
5. Did source-derived arithmetic on the calibrated apiary constants to bound the persona economics
   (no runtime claim).

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/bees.ts#createApiarySystem` | yes | yes | yes | 3 |
| `src/farmbench/engine/bees.ts#updateColony` | yes | yes | yes | 4 |
| `src/farmbench/engine/bees.ts#pollinationFactor` | yes | yes | yes | 37 |
| `src/farmbench/engine/bees.ts#effectiveHives` | yes | yes | yes | 35 |
| `src/farmbench/engine/bees.ts#requiredHivesPerAcre` | yes | yes | yes | 28 |
| `src/farmbench/engine/bees.ts#resolveHoneyOversupply` | yes | yes | yes | 6 |
| `src/farmbench/engine/apiary-gates.ts#splitGate` | yes | yes | yes | 10 |
| `src/farmbench/engine/bees.ts#deriveWinterRisk` | yes | yes | yes | 5 |
| `src/farmbench/engine/apiary-quality.ts#assessHiveSiting` | yes | yes | yes | 5 |
| `src/farmbench/engine/apiary-quality.ts#geographyForageFactor` | yes | yes | yes | 7 |
| `src/farmbench/engine/apiary-quality.ts#bloomBonusForField` | yes | yes | yes | 6 |
| `src/farmbench/engine/apiary-quality.ts#harvestCapacity` | yes | yes | yes | 4 |
| `src/farmbench/engine/apiary-quality.ts#honeyGrade` | yes | yes | yes | 38 |
| `src/farmbench/engine/apiary-quality.ts#extractionLabour` | yes | yes | yes | 2 |
| `src/farmbench/engine/calibrated-livestock.ts#APIARY_BLOOM_CALENDAR` | yes | yes | yes | 6 |
| `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_APIARY` | yes | yes | yes | 20 |
| `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries` | yes | yes | yes | 4 |
| `src/farmbench/tools/livestock/bees.ts#beesToolEntries` | yes | yes | yes | 4 |
| `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees` | yes | yes | yes | 8 |
| `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts` | yes | yes | yes | 3 |
| `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney` | yes | yes | yes | 3 |
| `src/farmbench/tools/livestock/registry-apiary-upkeep.ts#manageApiaryUpkeep` | yes | yes | yes | 3 |
| `src/farmbench/tools/livestock/registry-apiary-upkeep.ts#planHiveMove` | yes | yes | yes | 3 |
| `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesExtraction` | yes | yes | yes | 3 |
| `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesGrade` | yes | yes | yes | 3 |
| `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesStanding` | yes | yes | yes | 3 |
| `src/farmbench/tools/livestock/registry-livestock-bees-storage.ts#manageBeesStorage` | yes | yes | yes | 4 |
| `src/farmbench/engine/food-safety.ts#apiarySaleBlocked` | yes | yes | yes | 16 |
| `src/farmbench/engine/food-safety.ts#honeyLotHoldUntilTick` | yes | yes | yes | 12 |
| `src/farmbench/tools/registry/markets.ts#marketsToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | yes | yes | yes | 9 |
| `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts` | yes | yes | yes | 3 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |
| `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement` | yes | yes | yes | 5 |
| `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents` | yes | yes | yes | 5 |
| `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY` | yes | yes | yes | 2 |
| `src/farmbench/engine/bees.ts#WATER_HAUL_CENTS_PER_L` | yes | yes | yes | 2 |
| `src/farmbench/engine/bees.ts#pollinationContractIsInternal` | yes | yes | yes | 3 |

No zero-caller symbol found: every named helper is reached from a live tick, projection, or tool
handler. No duplicate `manage_bees` registration: only `apiary.ts:46`; the `bees.ts:23` entry is
`get_bee_treatment_guard`.

## Source files cited

- `src/farmbench/engine/apiary-gates.ts`, `apiary-quality.ts`, `apiary-harvest-capacity.ts`,
  `apiary-booking-fee.ts`, `bees.ts`, `bees-winter-storage.ts`, `calibrated-livestock.ts`,
  `food-safety.ts`, `ledger.ts`, `observe.ts`, `observe-views.ts`, `scoring.ts`, `systems.ts`,
  `state/invariants-livestock.ts`, `state/invariants.ts`, `pollination-crops.ts`, `agronomy.ts`,
  `market-sale-paths.ts`, `specialty-contracts.ts`, `active-domains.ts`, `clock.ts`, `labor-system.ts`,
  `scenario.ts`, `weather.ts`, `input-market.ts`, `livestock-value.ts`, `livestock-processing.ts`,
  `market-system.ts` — all present.
- `src/farmbench/tools/livestock/apiary.ts`, `bees.ts`, `registry-apiary-contracts.ts`,
  `registry-apiary-harvest.ts`, `registry-apiary-upkeep.ts`, `registry-livestock-bees-actions.ts`,
  `registry-livestock-bees-storage.ts`, `registry-livestock-bees.ts`,
  `registry-livestock-sales.ts` — all present.
- `src/farmbench/tools/registry.ts`, `registry/foundation.ts`, `registry/markets.ts`,
  `registry/markets-specialty.ts`, `registry/inputs.ts`, `registry/food-safety-residue-lab.ts`,
  `input-schema-fallbacks.ts`, `input-schema-fallbacks.json`, `registry-types.ts` — all present.
- `src/farmbench/runner/tool-validation.ts`, `runner/lifecycle-drivers.ts`,
  `providers/prompt.ts`, `providers/session.ts` — all present.
- Catalog: `catalog/data/apiary/apiary.json`, `catalog/data/products/{bee_supply,livestock,manifest}.json`.

## lat.md references

All 17 referenced docs/headings resolve: `tool-catalog.md`, `tool-plumbing.md`, `tools.md`,
`livestock.md`, `enterprise-economics.md`, `livestock-systems.md`, `environmental-systems.md`,
`weather.md`, `tool-domains.md`, `events-markets.md`, `marketing-channels.md`,
`compliance-trade.md`, `finance.md`, `runner-scripts.md#Stress packs and scenario families`,
`validity-evidence.md#Coverage and methodology`, `error-model.md#Validation boundaries`,
`validity.md#Publication gates`.

## Exported schema check (static module introspection, no dispatch)

`exportToolSchemas()` for `manage_bees` exposes 72 properties (after canonicalisation). Present and
canonical: `colony_id`, `field_id`, `contract_id`, `crop_id`, `site_kind`, `stand_id`,
`standPlanId`, `waterCheckPassed`, `nightMove`, `forageTarget`, `hiveCount`, `offerId`,
`inventoryLotId`, `extraExtractionKg`, `extraStorageKg`, `blooming`, `tMaxC`/`tMinC`/`windMs`/
`precipMm`, `shadePct`, `distanceToBloomKm`, `waterDistanceKm`, `supers_on`, `ways` etc.
**Missing handler-read keys**: `site` (place/reposition), `quantityKg` (feed), `quantityL` (water),
`distanceKm` (fallback move), `force` (treat), `smokeIndex` (forage), `actionId` (water idempotency).
The dispatch `validationInputSchema` is the broad 2,005-key domain schema
(`tools/registry.ts:919-940`), so only `idempotencyKey` is rejected at the boundary; the rest would
be accepted if a provider ignored the published schema. This is HNY-08.

`get_bee_treatment_guard` exports `colony_id`, `days`, `mode`, `supers_on`, ...; `sell_product`
exports `product`/`product_id`, `quantity`/`qty`, `channel`, `schedulePickup`, `pickup_day`,
`pickupYearIndex`.

## Source-derived impossibility/bound checks

- Harvest is hard-gated to `state.clock.phase === 'evening'` (`registry-apiary-harvest.ts:70`), and
  `manage_bees` advertises `M/A/E`; a Morning/Afternoon harvest can only return
  `VALIDATION_ERROR {requiredPhase:'evening'}` (HNY-17).
- `accept_contract` forces `bindingFieldId` ∈ `state.fields` (`registry-apiary-contracts.ts:512`),
  and `pollinationContractIsInternal` (`bees.ts:845`) is true for any farm field. Therefore every
  accepted contract is `internal`, `nightPayableCents = 0`, and `feeCentsPerHive` is uncollectable
  (HNY-07). This is a source-level proof, not a probe.
- The apiary-only money path (`sell_product`) requires `hasDomain(state,'apiary')`
  (`tools/registry.ts:1117`), so an apiary-only farm can sell honey without livestock.
- `resolveHoneyOversupply` throws `RangeError` for non-integer lb / negative values; the harvest
  path floors `quantityLb` and `storageBookedLb`, so no harness throw was found there.
- `winterLossFraction` at minimum + calibrated band 25–35% means at least ~30% of colonies are
  removed at day 365 Night unless sold/replaced; this is an economic bound, not a defect.

## Summary

- Anchor/file/lat references: all resolved (40 symbols, 19 prompt files + supporting modules,
  17 lat.md references).
- No `bun test`, check chain, live provider or public-dispatcher probe was run.
- Two implementation notes in the prompt are now stale and were re-derived: the `extraction` quote
  is read-only (no labour booked), and HNY-06 (`manage_bees action=storage`) is resolved.
- No `src/`, test, catalog, config or `lat.md/` file was modified; `prior/` and `probes/` did not
  exist and were not created.
- Remaining blocker for a runtime verdict: operator authorization for a minimal fixed-seed
  dispatcher run.

