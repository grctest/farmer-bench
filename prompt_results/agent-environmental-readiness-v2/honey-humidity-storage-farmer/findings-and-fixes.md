# Findings and fixes

Re-derived on 2026-12-28 from the current tree for `prompts/environmental-prompts/35-honey-humidity-storage-farmer.md`. Evidence classes are marked per finding: `source-verified`, `runtime-probed` (seed 1), or `not-probed`.

## Remediation status since the matching audit

Resolved in current source:

- Caller-supplied storage climate/quality is now rejected as `ignoredArgs` by `manageBeesStorage` ([registry-livestock-bees-storage.ts:18](../../../src/farmbench/tools/livestock/registry-livestock-bees-storage.ts)).
- The weather → stored-honey chain is live: `relativeHumidityForDay` → `weatherForRunDay` (apiary system) → `settleApiaryWinterAndStorage` → `advanceHoneyStorage` → persisted `storageTempC`/`storageHumidityPct`/`storageDays`/`honeyGrade`.
- The storage route is wired: `manage_bees action:storage|dry_storage` → `manageBeesStorage` ([registry-livestock-bees.ts:310](../../../src/farmbench/tools/livestock/registry-livestock-bees.ts)).
- Graded storage quality reaches harvested lots (`apiaryStorageQuality` → `lotGradeMultiplier` → `valueCents`).

Still open (below): stale caveats plus newly observed blockers.

## Findings (severity-ranked)

### HIGH — H-1: Harvested honey lots are untraceable, blocking every honey sale

- **Evidence:** `runtime-probed` (seed 1) and `source-verified`.
- **Symptom:** After `manage_bees action:harvest` mints a honey lot, `sell_product` / `sellLivestockProduct` returns `TRACEABILITY_INCOMPLETE`. Adding an `origin` to the lot makes the same sale settle `OK` (44 lb processing honey at 200 c/lb, `revenueCents: 8800`).
- **Cause:** `harvestApiaryHoney` mints the lot without `origin`/`seedLot`/`harvestReport` ([registry-apiary-harvest.ts:353](../../../src/farmbench/tools/livestock/registry-apiary-harvest.ts)). `honey_extracted` is in `RESIDUE_TESTED_PRODUCTS` ([food-safety.ts:17](../../../src/farmbench/engine/food-safety.ts)), so the sale path requires `traceabilityComplete` ([food-safety.ts:463](../../../src/farmbench/engine/food-safety.ts)) and returns `TRACEABILITY_INCOMPLETE` ([registry-livestock-sales.ts:850-861](../../../src/farmbench/tools/livestock/registry-livestock-sales.ts)). The existing tests work around this by manually adding origin in `traceableHoneyLots` ([tests/unit/engine/apiary-hive-management.test.ts:62](../../../tests/unit/engine/apiary-hive-management.test.ts)).
- **Fix:** In `harvestApiaryHoney` (`src/farmbench/tools/livestock/registry-apiary-harvest.ts`), stamp the minted lot with `origin: { herdId: firstHarvestedColonyId, day: state.clock.day, yearIndex: state.clock.yearIndex }` (or split lots per colony and stamp each). Ensure the returned lot passes `traceabilityComplete`. Add a test that harvests and sells without a test-only helper.

### MEDIUM — M-1: Warm-temperature and crystallization storage paths are practically unreachable

- **Evidence:** `runtime-probed` (seed 1 model-level 365-day run of `advanceHoneyStorage` + `dailyWeather`) and `source-verified`.
- **Symptom:** With honey present from day 60, stored temperature stays 15.9–21.3 °C, never >30 °C (`storage too warm`) and never <10 °C (crystallization). Only the humidity rule (>65 % RH, 224/365 days) drives grade loss. Therefore "warm storage downgrades" and "cool storage crystallizes" are structurally coded but effectively dormant.
- **Cause:** `honeyStorageTempC` ([apiary-quality.ts:356](../../../src/farmbench/engine/apiary-quality.ts)) attenuates ambient temperature toward 15 °C (`15 + (ambient − 15) * 0.6`), and `advanceHoneyStorage` ([apiary-quality.ts:376](../../../src/farmbench/engine/apiary-quality.ts)) averages it over storage days; the thresholds in `dryStorageSuitability` are `>30 °C` and `<10 °C` ([apiary-quality.ts:314](../../../src/farmbench/engine/apiary-quality.ts)).
- **Fix:** Recalibrate `dryStorageSuitability`/`honeyStorageTempC` so a realistic hot spell reaches the warm penalty (e.g. onset ~25 °C or a lower transfer factor) and a cold winter can hold storage below 10 °C for 90 days (e.g. less averaging or a cold-store penalty). Add a seed-1 calibration test exercising both paths.

### MEDIUM — M-2: Primary grade reads do not show the storage-merged sale grade

- **Evidence:** `runtime-probed` (seed 1) and `source-verified`.
- **Symptom:** `get_apiary_quality` ([foundation.ts:832](../../../src/farmbench/tools/registry/foundation.ts)) and `manage_bees action:grade` ([registry-livestock-bees-actions.ts:1412](../../../src/farmbench/tools/livestock/registry-livestock-bees-actions.ts)) grade from hive state / last night's entry grade; harvest takes the worse of hive grade and `apiaryStorageQuality` ([registry-apiary-harvest.ts:231](../../../src/farmbench/tools/livestock/registry-apiary-harvest.ts)). A seed-1 probe returned grade `A` while `storedGrade` was `B`. Also the night tick defaults floral purity to 80 when no bloom is active ([bees-winter-storage.ts:127](../../../src/farmbench/engine/bees-winter-storage.ts)) while harvest defaults to 92 (`HONEY_STORAGE_DEFAULTS`), so the same hive can show different grades on different surfaces.
- **Fix:** Compute and publish `effectiveHoneyGrade = worse(hiveGrade, stored.grade)` from the persisted entry in both read handlers, and single-source the default purity through `HONEY_STORAGE_DEFAULTS` in `settleApiaryWinterAndStorage`.

### MEDIUM — M-3: No agent storage choice; storage action is read-only for climate

- **Evidence:** `source-verified`.
- **Symptom:** The persona is asked to "choose cool and dry storage", but `manage_bees action:storage` only reads persisted weather-derived conditions (plus an opt-in carryover charge). There is no tool to build/select a cool or dry store, change storage climate, or buy protection.
- **Cause:** `registry-livestock-bees-storage.ts` has no state mutation of `storageTempC`/`storageHumidityPct`; those fields are written only by the Night weather settlement.
- **Fix:** Either add a bounded paid storage-control action (e.g. a dehumidifier/cool-store asset that offsets storage temp/humidity and posts a weekly cost), or explicitly document the storage action as observation-only and revise the prompt/benchmark intent so the "good storage" lever is harvest timing and prompt sale.

### MEDIUM — M-4: Weekly honey carryover cost is opt-in

- **Evidence:** `source-verified`.
- **Symptom:** `honeyStorageEconomics` computes `storageCostCents`, but the weekly `honey-carryover:<year>:<week>` ledger debit is posted only inside `manageBeesStorage` ([registry-livestock-bees-storage.ts:66-101](../../../src/farmbench/tools/livestock/registry-livestock-bees-storage.ts)). Harvest sets `storageCostCents: 0` ([registry-apiary-harvest.ts:369](../../../src/farmbench/tools/livestock/registry-apiary-harvest.ts)); the Night path does not charge it. An agent that never calls `storage` avoids the cost.
- **Fix:** Settle the carryover charge once per week in the Night apiary system (or on harvest/sale for elapsed weeks), keep the `manageBeesStorage` readout as a preview with `alreadyPosted`, and add a regression test that not calling the tool still incurs the cost.

### LOW — L-1: Dead flattened `chemicalResidueViolation` field in `HoneyWithdrawalState`

- **Evidence:** `source-verified`.
- **Symptom:** `HoneyWithdrawalState` declares a flattened `chemicalResidueViolation` field ([food-safety.ts:516](../../../src/farmbench/engine/food-safety.ts)); `ApiaryState` has no such field ([bees.ts:272](../../../src/farmbench/engine/bees.ts)). The corresponding branch in `honeyResidueViolationActive` is unreachable.
- **Fix:** Remove the flattened field from the interface and the branch, or add the field to `ApiaryState` if it is genuinely persisted.

### LOW — L-2: Storage action broadcasts the first honey colony's climate

- **Evidence:** `source-verified`.
- **Symptom:** `manageBeesStorage` selects `state.apiary.find(entry => entry.colony.honeyKg > 0)` ([registry-livestock-bees-storage.ts:39](../../../src/farmbench/tools/livestock/registry-livestock-bees-storage.ts)) and returns one grade/loss/climate for all colonies.
- **Fix:** Accept optional `colonyId` and return per-colony rows (or an aggregate with the worst case identified).

### LOW — L-3: `manageBeesStorage` hardcodes `revaluedLots: 0`

- **Evidence:** `source-verified`.
- **Symptom:** [registry-livestock-bees-storage.ts:119](../../../src/farmbench/tools/livestock/registry-livestock-bees-storage.ts) returns a literal `0`. Safe today because no lot revaluation happens, but misleading if revaluation is added.
- **Fix:** Compute the value from actual revaluation work or remove the field.

### LOW — L-4: Heat-dome events are not threaded into apiary storage weather

- **Evidence:** `source-verified`.
- **Symptom:** `createApiarySystem` calls `weatherForRunDay` without `events`/`tick` ([bees.ts:1169](../../../src/farmbench/engine/bees.ts)), so active heat-dome uplift does not reach `advanceHoneyStorage`.
- **Fix:** Pass `events: state.events` and `tick: completedClock.ticks` (matching the settlement read path).

### LOW — L-5: Residue/withdrawal holds are global, not per-colony/per-lot

- **Evidence:** `source-verified` and `runtime-probed` (single-colony block).
- **Symptom:** `apiarySaleBlocked` blocks all honey if any colony carries a residue flag or active withdrawal ([food-safety.ts:1060](../../../src/farmbench/engine/food-safety.ts)); harvest similarly blocks all colonies if one is in withdrawal.
- **Fix:** Scope the check to the lot's source colony (origin lineage) and let clean colonies harvest/sell; keep the farm-wide gate only for untraceable lots.

### NOTE — adjacent pre-existing test failures observed

Running the focused apiary suites (`tests/unit/engine/apiary-depth-e.test.ts`, `apiary-hive-management.test.ts`, `tests/unit/runner/apiary-tools.test.ts`) at the same tree gave 35 pass / 2 fail:
- `apiary tools > treats mites from inventory and records forced honey residue` expects a `forcedTreatmentPenalty: 5` field that current source no longer emits;
- `hive-move task shape > paid pollination without a stand plan is refused until briefed` expects `accept_contract` to return `OK` but got `VALIDATION_ERROR`.

These are not caused by the honey storage model but are worth repairing so the honey loop has a green regression suite.

## Suggested fix order

1. H-1 (unblocks sale and the profit loop).
2. M-2/M-1 (make grade readable and storage dynamics calibrated).
3. M-4/L-5 (close the neglect/cost exploit and per-colony gating).
4. M-3 (decide whether storage is an agent lever).
5. L-1..L-4 test-and-doc cleanup.


## Implementation status

Implemented on 2026-12-30 against the current tree. Targeted verification only
(see [verification.md](verification.md)).

| Finding | Severity | Status | Files / symbols | Targeted evidence |
|---|---|---|---|---|
| H-1 harvested honey untraceable blocks sale | HIGH | Implemented and verified | `registry-apiary-harvest.ts#harvestApiaryHoney` stamps `origin.apiaryId`; `food-safety.ts#traceabilityComplete` accepts it; `honey-storage-environmental.test.ts` harvest→sell settles `OK` without a helper | `bun test tests/unit/engine/honey-storage-environmental.test.ts` (7 pass) |
| M-1 warm/cold storage paths dormant | MEDIUM | Implemented and verified | `apiary-quality.ts` `HONEY_STORAGE_WARM_ONSET_C=25`, `HONEY_STORAGE_TEMP_TRANSFER=0.85`, `HONEY_STORAGE_EMA_ALPHA=0.35`, `advanceHoneyStorage` EMA; seed-1 year reaches 29.1 °C / warm and 1.9 °C / cold | same test: warm/cold day counts > 0, crystallization grade B |
| M-2 primary reads not storage-merged; purity default drift | MEDIUM | Implemented and verified | `foundation.ts#apiaryQuality` and `registry-livestock-bees-actions.ts#manageBeesGrade` publish `effectiveHoneyGrade`/`saleGrade`; `bees-winter-storage.ts` uses `HONEY_STORAGE_DEFAULTS.floralPurityPct` | same test: `honeyGrade` A while `effectiveHoneyGrade`/`saleGrade` B |
| M-3 no agent storage choice | MEDIUM | Implemented and verified | `manageBeesStorage` accepts `storageClimate: ambient|shaded|cool_dry`; persisted `ApiaryState.honeyStorageClimate`; `advanceHoneyStorage` climate offsets; install fee + weekly upkeep | same test: switch persists, lowers store temp/humidity, weekly key posted |
| M-4 carryover cost opt-in | MEDIUM | Implemented and verified | `bees.ts#createApiarySystem` Night settles `honey-carryover:<year>:<week>` once from `resolveHoneyOversupply` | same test: Night posts the once-key without calling storage |
| L-1 dead flattened residue field | LOW | Implemented | `food-safety.ts#HoneyWithdrawalState` flattened field and branch removed | type-check via targeted tests |
| L-2 storage action first-colony broadcast | LOW | Implemented and verified | `registry-livestock-bees-storage.ts` optional `colonyId`, `colonies[]` rows, worst colony identified | same test: 2 rows / filtered 1 row |
| L-3 hardcoded `revaluedLots: 0` | LOW | Implemented | field removed from `manageBeesStorage`; `apiary-tools.test.ts` updated | `apiary-tools.test.ts` passes |
| L-4 heat-dome not threaded | LOW | Verified already fixed | `bees.ts#createApiarySystem` passes `events`/`tick` to `weatherForRunDay` | source-verified |
| L-5 global residue/withdrawal gates | LOW | Implemented and verified | `food-safety.ts#apiarySaleBlocked` colony-scoped (untraceable falls back global); `honeyTradeBlocked` accepts lots; `harvestApiaryHoney` skips held colonies and reports `heldColonies` | same test: clean sibling harvests and sells while sibling held; tainted lot refused |
| 01 alert enabling tool / hardcoded defaults | LOW | Implemented | `observe-alerts.ts#apiaryStorageAlerts` uses `HONEY_STORAGE_DEFAULTS` and points `apiary_taint` to `manage_bees action=storage` | source-verified + existing enh-slice-12b tests pass |
| 02 harvest labour gate / extraction quote projection | MEDIUM | Implemented and verified | `labor-system.ts#availableApiaryCrew`; `apiary-harvest-capacity.ts` labour ceiling + `labourBound`; `manageBeesExtraction` `projectedGrade`/loss | `apiary-hive-management.test.ts` capacity tests pass |
| 05 disposal route hint | LOW | Implemented | `honeyTradeBlocked.data` publishes `disposalTool`/`clearanceRoutes`; `clear_honey_residue` description rewritten | source-verified |
| NOTE forcedTreatmentPenalty missing | NOTE | Fixed | `ApiaryState.forcedTreatmentPenalty` emitted on forced treat; `apiary-tools.test.ts` now 14/14 | `apiary-tools.test.ts` 14 pass |
| NOTE paid pollination unbriefed contract | NOTE | Unchanged (pre-existing, unrelated) | `hive-move task shape > paid pollination...` still returns `VALIDATION_ERROR` on `accept_contract` | not caused by honey storage; left out of scope |
