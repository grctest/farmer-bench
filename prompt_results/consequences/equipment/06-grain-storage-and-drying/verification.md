# Verification

## Method

Source-only. No app, dispatcher probe, test, lint, typecheck, `lat check`, full
check chain or live provider was run (batch RULES). Runtime is **not re-probed**.

## Source-derived checks

| # | Check | Result | Evidence |
|---|---|---|---|
| V1 | Opening hopper bin is a 1,000 bu structure at condition 70 | Pass | [[src/farmbench/engine/scenario.ts#buildStartingState]] |
| V2 | `grain_bin` and `silo` are infrastructure assets with due days 160/210 | Pass | scenario `OPENING_INFRASTRUCTURE`, `infrastructureDueDay` |
| V3 | There is no dryer catalog id among the 36 machines | Pass | `equipment.json` |
| V4 | Wet-holding clocks advance each phase | Pass | `advanceWetHoldingClocks` in market-system |
| V5 | Prep multiplier is read at Night | Pass | `binPrepSpoilageMultiplier` in market-system |
| V6 | Failed bin raises spoilage and refuses new stores | Pass | `failedStorageSpoilageFactor`, `store_grain` |
| V7 | Mixing spread is priced/docked | Pass | `binMixingSpreadPct`, `settlementGradeAfterStorage` |
| V8 | Pest growth is bounded and baited with a stamp | Pass | `advanceStoragePestsNight`, `baitStoragePests` |
| V9 | Dust refusal gates entry | Pass | `storageDustStatus`, `binEntryAllowed` |
| V10 | Explosion applies bounded lot/structure/liability loss | Pass | `applyStorageExplosion` |
| V11 | Dust sweep can be recorded | **Fail** | `cleanStorageStructure` no caller |
| V12 | Dryer service/derate is reachable | **Fail** | `serviceDryer`, `dryerServiceAdjustedBatch` no callers |
| V13 | Drying is capacity-limited and once-keyed | Pass | `planDryerBatch`, `dryerBatchOnceKey`, `dryerBatchFeeOnceKey` |
| V14 | Drying clears the wet clock and loss share | Pass | `dryGrainLot` |
| V15 | Caller moisture/grade/capacity labels are ignored | Pass | storage tool handlers |
| V16 | Co-storage risk is refreshed and isolation is priced | Pass | `applyCoStoredRiskIndexesNight`, `CO_STORAGE_ISOLATION_COST_CENTS` |
| V17 | Entry safety is enforced from state inputs | Pass | `performBinEntry`, `resolveBinEntrySafety` |
| V18 | Heat damage above the ceiling is reachable from public tools | Guard-only | `effectiveDryingAirTempC` default 60 |

## Replay / year-boundary assertions (source-derived, not executed)

- Drying batch ids are deterministic and once-keyed; a replay returns `replayed`.
- Night decay is a pure state function; replay from a snapshot reproduces rather than compounds.
- Wet clocks, grade, prep/inspection stamps, failed flags, pest population and co-storage indexes have no year-rollover reset found.
- Explosion draws use the `events` stream with a structure-specific coordinate.

## Authorized probe evidence

None.

## Explicit non-re-probed statements

- Seeds 1/2/3 and 365/730-day outcomes.
- Seeded explosion, pest, heating and mixing draws.
- Buyer behavior for spoiled or contaminated lots.
- Agent observability of the notices.
