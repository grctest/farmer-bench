# Gate 5 - Persistent

**Gate verdict: Partial** - grade, hold, residue, wet clock and shrink are ordinary persisted fields that survive ticks, phases, lot splits and crop-year rollover. Three exceptions: drying erases the wet-holding history, honey storage days reset at day 1, and `HerdState.pickupMisses` is never written at all.

## Run identity

Seed `1`, `realism_v1`, observability `full`, detail `herd`, `baseline`, `standard`, pragmatist, 365/730 days. Runtime not re-probed.

## Persistence trace

| Product | Field | Boundary crossed | Survives? | Mechanism | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|
| Grain / oilseed | `wetHoldingHours`, `wetHoldingLimitHours`, `moisturePct`, `grade`, `heatDamageApplied`, `donRiskPct`, `storageQuality.storageLossPct` | Tick, phase, year 365 | Yes | Plain `InventoryLotState` fields; clock is absolute `yearIndex*365+day`; no rollover clears inventory | `src/farmbench/engine/state/storage-state.ts#InventoryLotState`; `src/farmbench/engine/clock.ts#advancePhase` | source-verified |
| Grain / oilseed | same wet clock | Paid drying to safe moisture | **No** - erased | `clearWetClockIfDry` sets both to `undefined`; no history stamp | `src/farmbench/engine/drying.ts#clearWetClockIfDry` (F-05-02) | source-verified |
| Grain / oilseed | `storageQuality.storedYearIndex/storedDay` | Year 365 | Yes | Elapsed is `(yearIndex - storedYearIndex)*365 + day - storedDay` | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` | source-verified |
| Grain / oilseed | `StructureState.lastBinPrepYearIndex/binBaited` | Year 365 | Deliberately no | A prep stamp prices only the completed year it was written in | `src/farmbench/engine/storage-logistics.ts#binPrepStampMatchesYear` | source-verified |
| Grain / oilseed | `pestContaminated`, `pestExposureYearIndex/Day` | Tick, year | Yes until paid bait | Sticky stamp; `baitStoragePests` clears it | `src/farmbench/engine/storage-logistics.ts#advanceStoragePestsNight`; `#baitStoragePests` | source-verified |
| Milk | `herd.tankTempC`, `scc`, lot `milkFatPct/milkProteinPct/netPriceMultiplier` | Tick, phase | Yes | Herd and lot fields; collected lot carries settled quality so a later herd change cannot reprice it | `src/farmbench/engine/dairy-operations.ts#aggregateMilkLotQuality`; `src/farmbench/engine/state/herd-state.ts#HerdState` | source-verified |
| Milk | `HerdState.pickupMisses` | Pickup miss | **No writer** | The live miss path uses a local variable, cuts `scheduled[].amountCents`, reschedules +3 days and adjusts reputation; the herd field is only read and validated | `src/farmbench/engine/livestock.ts#updateLivestock` lines 684-783; `src/farmbench/engine/state/herd-state.ts#HerdState.pickupMisses` (F-05-07) | source-verified |
| Eggs | lot `grade`, `quarantined`, `eggContaminationPct`, `storageQuality.storedYearIndex/storedDay`, `origin.herdId` | Flock replacement, year 365 | Yes | The lot is independent of the herd record; the gate reads lot fields and `origin` | `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock` | source-verified |
| Forage | `ForageLotRecord.{harvestedYearIndex,harvestedDay,moisturePct,qualityPct,combustionRiskPct,foragePriceFactor,depleted}`; inventory `foragePriceFactor` | Year 365 | Yes | Holding hours use `harvestedYearIndex*365 + day` | `src/farmbench/engine/forage.ts#advanceForageNight` | source-verified |
| Produce / root | `storageQuality.{storedYearIndex,storedDay,storageLossPct,chillingPct,cellarRotPct,clampCondition,ventilationOn}`; graded `gradedAtYearIndex/Day/ShelfLifeDays/Spoiled` | Lot split, year 365 | Yes for the raw lot; the graded lot starts its own dated life | `processHarvestLot` mints a new graded id with a fresh 7-day life but carries the capped grade | `src/farmbench/engine/postharvest.ts#processHarvestLot` | source-verified |
| Flowers | `storageQuality.flowerQuality`, `lastFlowerDecayOrdinal`, `storageLossPct`, `grade` | Phase, year 365 | Yes | Ordinal guard prevents a same-day second decay; quality is kept on the lot | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` | source-verified |
| Honey | `honeyWithdrawalUntilTick`, `colony.chemicalResidueViolation`, `lotHoldUntilTick`, `smokeTaintPct`, `honeyMoisturePct`, `honeyFloralPurityPct` | Year 365 | Yes | Tick-based hold and persisted colony fields | `src/farmbench/engine/food-safety.ts#apiarySaleBlocked` | source-verified |
| Honey | `storageDays` | Crop-year day 365 -> day 1 | **No** - reset to 1 | `advanceHoneyStorage` uses `input.day === 1 ? 1 : min(365, days+1)` | `src/farmbench/engine/apiary-quality.ts#advanceHoneyStorage` (F-05-08) | source-verified |
| Fish | lot `grade`, `sourcePondId`; pond health fields | Pond changes after harvest, year 365 | Yes | Grade is stamped on the lot at harvest; later pond changes cannot alter it | `src/farmbench/engine/animal-enterprises.ts#harvestFishPond` | source-verified |
| Cross-outlet | `residueTestResult`, `lotHoldUntilTick`, `quarantined`, `refusalReason` | Tick, phase, outlet change | Yes | Validated by `assertFoodSafetyState`; outlets re-read them | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` | source-verified |

## Year-boundary assertion

`src/farmbench/engine/clock.ts#advancePhase` rolls `{yearIndex+1, day:1}` with no inventory, herd, apiary or structure reset. Every aging formula found uses the absolute ordinal `yearIndex*365 + day` rather than day alone (`advanceStoredCropQuality`, `advancePostharvestNight`, `advanceForageNight`, `advanceSpeciesChoresNight`, `binPrepStampMatchesYear`, flower ordinal). The only day-1 special case in the storage cascade is the honey storage-day reset.

Lot splits preserve identity: a partial sale reduces `quantity`/`valueCents` in place (`consumeInventoryQuantity`, `sellSpotLot`); `processHarvestLot` mints a new id with `sourceLotId` and a capped grade; `transferGrainLot` moves `storageStructureId` but keeps the quality record and clears only stale co-storage stamps.

## Positive and negative persistence regressions

| Id | Scenario | Required outcome |
|---|---|---|
| P1 | Wet lot held across day 365 -> 1 | `wetHoldingHours` keeps increasing; `storageQuality.storedYearIndex` unchanged; no grade reset |
| N1 | Bin prep done on day 360 and read on day 5 next year | Multiplier returns 1.0 (documented year scope), not the prepped 0.6 |
| P2 | Sell half a lot | Remaining lot keeps grade, hold, wet clock and `storageQuality` |
| N2 | Dry a wet lot | Active clock cleared (expected) but the wet history stamp must remain once F-05-02 is fixed |
| P3 | Egg lot after the source flock is replaced | Lot `origin.herdId` and contamination/grade remain; gate still refuses contaminated lots |
| N3 | Honey store over day 365 -> 1 | `storageDays` must not drop once F-05-08 is fixed |

## Complete tuple index

| Tuple field | Recorded |
|---|---|
| Public tool/action and schema | `gate-01-triggerable-and-reachable.md` |
| Registration and availability predicate | `gate-01-triggerable-and-reachable.md` |
| Handler | `gate-01-triggerable-and-reachable.md` |
| Engine mutation | `gate-02-immediate-and-stateful.md` |
| Scheduler/Night caller | `gate-03-progressive-and-bounded.md` |
| Persisted state | This gate, persistence table |
| Observation/alert | `gate-06-observable-and-actionable.md` |
| Recovery action | `gate-07-recoverable-at-real-cost.md` |
| Buyer/disposal gate | `gate-08-valued-and-refused-correctly.md` |
| Ledger/NAV settlement | `gate-09-settled-and-durable.md` |
| Exact source symbol | Every table row in gates 1-10 |
| Evidence class | Every table row in gates 1-10 |
