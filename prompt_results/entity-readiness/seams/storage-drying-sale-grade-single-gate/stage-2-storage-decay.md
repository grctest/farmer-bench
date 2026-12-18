# Stage 2: Storage decay

Verdict: **Fully functional** · Evidence class: **source-verified** (static; no runtime probe)

## Persona / evidence frame

Seed 1, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed). No runtime observation is claimed.

## Complete trace

| Aspect | Current-source evidence | Exact source symbol |
|---|---|---|
| Public tool | No mutation tool "decay": decay is a Night engine effect. Agent-facing reads are `get_observation` / storage status / `get_elevator_matrix`; `manage_storage` sets the stored condition. | `src/farmbench/tools/registry/storage.ts#storageToolEntries`; `lat.md/crops.md#Crop quality and rotation memory` |
| Handler | The Night system calls the decay sweep only on the `night` phase; in the same Night pass the market system ages grain grades, refreshes co-storage risk, and posts the shrink/heating loss. | `src/farmbench/engine/agronomy.ts:2194-2201`; `src/farmbench/engine/market-system.ts:748-769` |
| Mutation | `advanceStoredCropQuality` regrades stored grain/roots/produce/flowers and ages the loss share; grain lots (`malting`/`feed`) regrade in place; co-storage risk indexes are refreshed. | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (`:1264`); grain regrade `:1519-1543`; `market-system.ts#applyCoStoredRiskIndexesNight` (`:755`) |
| Night caller | `createAgronomySystem`'s per-tick pass on `phase === 'night'`; the market system's Night `storage`/`heating` loss postings run in the same tick. | `src/farmbench/engine/agronomy.ts:2196`; `src/farmbench/engine/market-system.ts:750-769` |
| Observation | Storage status publishes grain temperature, aeration equilibrium, DON/mycotoxin index, wet-holding hours and co-storage risk; `get_food_safety_status` surfaces holds. | `src/farmbench/engine/observe-views-slices.ts:205`; `lat.md/crop-operations.md#Hauling and storage` |
| Ledger effect | One Night `storage` write-down and one `heating` write-down, each once per night, posted to the `inventory` bucket. | `src/farmbench/engine/market-system.ts#postMarketRealizedLoss` (`:756-769`) |
| Exact source symbol | `advanceStoredCropQuality(lots, clock, structures)` — single nightly shrink/regrade writer, capped loss 0.95, drops zero-quantity lots. | `src/farmbench/engine/crop-quality.ts:1264-1270`; `lat.md/crops.md:110` |

## Gate matrix

| Gate | Status | Evidence | Symbol |
|---|---|---|---|
| Exposed | Pass | Decay is engine-owned; agent sees it through read tools and the Night phase, which is reachable via `end_phase` | `storage.ts#storageToolEntries`; `scheduler.ts#schedulerToolEntries` |
| Reachable | Pass | Stored lots with a persisted `storageQuality.storedYearIndex/storedDay` are present after a real harvest + bin entry | `crop-quality.ts:1365-1375`; `lat.md/crops.md:110` |
| Executed | Pass | Night branch calls `advanceStoredCropQuality` on every night tick | `agronomy.ts:2194-2201` |
| Effective | Pass | Grade is rewritten from elapsed days, storability, moisture, temperature, rot and clamping; a persisted refusal caps grade through the shared gate. | `crop-quality.ts:1453-1543`; `drying.ts#effectiveGradeForLot` |
| Observable and recoverable | Pass | Temperature, wet hours, DON and co-storage risk are published; aeration/drying/isolating are the enabling recovery tools. | `market-system.ts:654-662`; `storage.ts` `aerate`/`dry_batch` |
| Settled and durable | Pass | Shrink/heating write-downs post once per Night and survive the year boundary via persisted ordinal `yearIndex*365+day`. | `market-system.ts:756-769`; `crop-quality.ts:1269` |
| Repeatable and economical | Pass | `lastFlowerDecayOrdinal` / elapsed-day clocks prevent a second decay for the same ordinal; a dry pass resets the loss share. | `crop-quality.ts:1286-1295`, `:1332-1362`; `drying.ts:828-839` |

## Trace notes

- **Source-verified:** regrading is in place for grain (`malting`/`feed` → `grainGradeAfterStorageDays`) and the same persisted grade record is what every sale outlet later reads through the shared gate (`crop-quality.ts:1519-1543`; `drying.ts#effectiveGradeForLot`).
- **Source-verified (nuance):** `grainTemperatureC` is stamped on the lot at bin entry from air temperature and is read each Night to decide silo heating (`market-system.ts:654-662`, `storage-logistics.ts:105`); it is an input to the regrade/heating decision rather than a field rewritten by `advanceStoredCropQuality` itself. The Night cadence does refresh co-storage risk indexes and grades, which is the temperature-driven truth that changes at Night (`market-system.ts:755`). This nuance does not break the stage: the documented "grade and temperature" truth does drive the Night regrade.
- **Source-verified:** a single writer owns root-lot decay (`advanceStoredCropQuality`) to avoid a duplicate `storage` debit; grain/oilseed go through the market-system shrink path (`market-system.ts:606-614`).

## Findings

None.

## Resolved since prior audit

- `advanceStoredCropQuality` still regrades stored lots at Night — re-verified at `crop-quality.ts:1264` with the live Night call at `agronomy.ts:2196`. Not re-reported as open.
