# 06 — Quality aging

Persona step: let stored grain age honestly — bushel and grade decay through one
writer, mixing dockage applied once, and every outlet reading the same persisted
quality.

## Symbols in this stage

| Symbol | Owner | Role | Evidence |
|---|---|---|---|
| `crop-quality.ts#advanceStoredCropQuality` | agronomy Night (`agronomy.ts` ~L2401) | storability-based decay for lots with a storage record (root, forage, produce, wet barley), flower vase-life | source-verified |
| `market-system.ts#ageStoredGrainGradesNight` | market Night | grade aging for grain/oilseed lots | source-verified |
| `markets.ts#grainGradeAfterAging` | market Night | grades a lot from loss share / grade ladder | source-verified |
| `elevator.ts#settlementGradeAfterStorage` | settlement (`settle_elevator`, `sell_spot`) | `binGradeAfterMixing(grade, spread)` | source-verified |
| `drying.ts#effectiveGradeForLot` | every outlet | one lot-quality grade authority (refusal, bruise, chilling, mycotoxin) | source-verified |
| `storage-logistics.ts#binMixingSpoilageShare` | Night | extra loss on spread > 2 pts | source-verified |
| `elevator.ts#binMixingDockageCents` | settlement | extra dockage on spread > 2 pts | source-verified |
| `storage-logistics.ts#binMixingDecision` | intake/move | refuse wet-into-dry > 2 pts | source-verified |

## Trace

1. **Grain path (`market-system.ts` Night)**
   - builds `binMoistures`, `binHandlingClasses`, `binQuantities` from pre-shrink
     inventory;
   - skips root-weight units (`if (rootLot) return lot`) so the agronomy Night
     pass is the single root writer;
   - computes `prepMultiplier` (bin prep × failed-asset factor), the bin-mixing
     `spreadPct`, and `grainNightShrinkLoss({lot, prepMultiplier,
     moistureSpreadPct, stagedOutdoor, storageSensitive})`;
   - adds `siloHeatingLossBu` when the warm-wet predicate fires;
   - writes the new quantity/value; sets `storageQuality.storageLossPct` only
     for lots **without** a `storability` record ("the crop-quality sweep stays
     the single writer");
   - calls `grainGradeAfterAging` then `settlementGradeAfterStorage` and sets
     `lastMarketGradeAgeOrdinal` when it changes;
   - then `ageStoredGrainGradesNight` and `applyCoStoredRiskIndexesNight`.
2. **Crop-quality path (`agronomy.ts` Night)**
   - `advanceStoredCropQuality` handles flower, forage, produce, sugar-beet,
     potato and generic `storability` lots; for grain lots whose grade is
     `malting`/`feed` it regrades in place without shrinking quantity (the
     bushel shrink is already charged by the Night grain pass).
3. **One grade authority at sale** — every outlet reads
   `effectiveGradeForLot(lot)` (persisted refusal → sample; bruise/chilling;
   mycotoxin from `ownMycotoxinRiskIndexForCoStorage` +
   `coStoredMycotoxinRisk` of co-stored mates). Caller grade labels are
   ignored/echoed.
4. **Mixing dockage** — `binMixingSpoilageShare(spread)` = `min(0.25,
   (spread − 2) × 0.04)`; `binMixingDockageCents` prices the same share at
   settlement. `binMixingDecision` blocks wet-into-dry > 2 pts at intake/move.
5. **Observation** — `get_storage_status` lot rows expose `mycotoxinRiskIndex`,
   `sampleGradeSuspected`, `siloHeatingRisk`, `storageLossPct` (root) and the
   co-storage risk indexes are refreshed nightly by
   `applyCoStoredRiskIndexesNight`.

## Findings on this stage

- **F-07 (Medium, source-verified): duplicate shrink for a wet non-malting/feed
  barley lot.** Harvest stamps a `storability` record onto wet barley
  (`crop-completion-harvest.ts` `grainStorageQuality`). At Night both
  `advanceStoredCropQuality` (generic `storability` branch) and
  `grainNightShrinkLoss` shrink that same lot's quantity/value unless its grade
  is `malting`/`feed` (which early-returns from the crop-quality branch). A
  wet barley lot whose settled grade is `US No. 1`/`US No. 2` is decremented by
  both passes in one Night.
- **Root-weight conversions** — `rootQuantityCwt` / `rootQuantityFromCwt`
  convert cwt/t/short_ton for both capacity and spoilage; `binSpoilageLossByUnit`
  evaluates the shared decay math on hundredweight and converts back.
- **Storage-age thresholds** — `AERATION_EQUILIBRIUM_VALID_DAYS = 14` retires the
  aeration cap; `BIN_PREP_FRESH_DAYS = 180` (but see F-04 for the year gate).

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| One grade reader at outlets | `effectiveGradeForLot` | source-verified |
| Night grain grade aging | `grainGradeAfterAging` + `settlementGradeAfterStorage` | source-verified |
| Root lots single writer | market-system skips roots; agronomy writes roots | source-verified |
| Wet barley double shrink | **yes** for non-malting/feed grades (F-07) | source-verified |
| Mixing share shrinks quantity | yes | source-verified |
| Mixing share docks at settlement | yes (`binMixingDockageCents`) | source-verified |
| Wet-into-dry blocked | yes (>2 pts) | source-verified |
| Root unit conversion | yes (cwt/t/short_ton) | source-verified |
| Co-storage mycotoxin contagion | yes, stamped nightly | source-verified |
| Caller grade label ignored | yes | source-verified |

## Gate verdict for this stage

| Gate | Verdict |
|---|---|
| Exposed | pass |
| Reachable | pass |
| Executed | pass |
| Effective | partial (F-07 duplicate shrink edge) |
| Observable/recoverable | pass |
| Settled/durable | pass |
| Repeatable | pass |

**Stage verdict: mostly functional** with the F-07 edge.
