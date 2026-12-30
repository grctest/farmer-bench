# Gate 03 — Progressive and bounded

## Verdict

**Partial** (source-verified). Prevalence, health, mortality, quarantine countdown, withdrawal and zone clocks progress under published clamps and never reset from a caller flag. The material-vector episode has no end stamp or clearance writer, so that hold is unbounded.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action and schema | No single "advance" tool; progression is driven by `end_phase`/`end_day`/dispatcher clock (`src/farmbench/tools/registry/clock.ts#clockToolEntries`), plus `manage_livestock action:treat` which starts a bounded withdrawal, `quarantine_herd`, and `manage_bees action:treat`. |
| Registration and availability predicate | Night systems always run; terminal user tools are phase-gated `M/A/E` or `evening` (harvest). |
| Handler | `advanceHerdForTick` (`src/farmbench/engine/livestock-tick.ts:731`); `advanceHerdDetail` (`src/farmbench/engine/livestock-detail-tick.ts:219`); `advanceAnimalsSeir` (`src/farmbench/engine/livestock-cohorts.ts:560`); `settleMortality` (`src/farmbench/engine/livestock-tick-helpers.ts:383`). |
| Engine mutation | `advanceHerdDisease` decrements `daysRemaining` by 1/night and removes disease at `<= 0` (`src/farmbench/engine/livestock-disease.ts:288-296`), clamps severity floor `0.1` (`:293`), recovers prevalence by `WITHIN_HERD_RECOVERY_DECAY = 0.1` (`:37`, `:280-287`); `advanceAnimalsSeir` progresses healthy→exposed→infected→recovered with treated shortcut and 2% infected death (`src/farmbench/engine/livestock-cohorts.ts:581-625`). |
| Scheduler / Night caller | `createLivestockSystem` (`src/farmbench/engine/livestock.ts:417-580`); `advanceDiseaseControlZonesNight` (`src/farmbench/engine/livestock-reportable.ts:205`); `advanceWasteNightTick` (`src/farmbench/engine/waste-system.ts:487`). |
| Persisted state | `HerdState.disease.daysRemaining`, `withinHerdPrevalencePct`, `tickMortalityDebt`; `HerdState.treatments[].withdrawalTicks`; `quarantineUntilDay`; `healthEpisodes`; `diseaseControlZones[].daysRemaining`; `apiary[].honeyWithdrawalUntilTick`. |
| Observation / alert | `herdDecisionProjection.outbreak` (`src/farmbench/engine/observe-alerts.ts:5382-5398`); `HERD_PREVALENCE` and `HERD_INFECTION` notices (`src/farmbench/engine/livestock-tick.ts:1167-1190`, `:1212-1228`). |
| Recovery action | `manage_livestock action:treat`, `manage_livestock action:call_vet`, `manage_livestock action:depopulate`, `husbandry_task action:dispose`. |
| Buyer / disposal gate | `livestockSaleGate` checks `herd.disease.quarantined`, `quarantineUntilDay > ordinal`, and withdrawal clocks. |
| Ledger / NAV settlement | Mortality write-down via `removeHeadAndValue` (`src/farmbench/engine/livestock-value.ts:140`) and `settleHerdBookValue` (`src/farmbench/engine/livestock.ts:377`). |
| Exact source symbols | `WITHIN_HERD_RECOVERY_DECAY`, `WITHIN_HERD_QUARANTINE_FACTOR`, `WITHIN_HERD_INCIDENCE_CAP_PCT`, `WITHIN_HERD_CONTACT_CAP`, `tickMortalityDebt`, `withdrawalTicksRemaining`, `advanceDiseaseControlZonesNight`. |
| Evidence class | `source-verified` |

## Published clamps verified

- `WITHIN_HERD_INCIDENCE_CAP_PCT = 2` per night (`src/farmbench/engine/livestock-cohorts.ts:628`).
- `WITHIN_HERD_CONTACT_CAP = 2`; quarantine treatment factor `0.5` (`src/farmbench/engine/livestock-disease.ts:31-34`).
- `boundedPrevalencePct` clamps 0..100 (`src/farmbench/engine/livestock-disease.ts:39-44`).
- Mortality debt clamped `[-0.999, 0.999]` (`src/farmbench/engine/livestock-tick-helpers.ts:480`).
- Withdrawal countdown `Math.max(0, startedTick + withdrawalTicks - currentTick)` (`src/farmbench/engine/livestock-health.ts:185`).
- Control zone days decremented and dropped at `<= 0` (`src/farmbench/engine/livestock-reportable.ts:205-224`).

## Boundedness gap

- `appendMaterialVectorEpisode` (`src/farmbench/engine/livestock-movements.ts:607`) writes `startedYearIndex`/`startedDay` but no code in `src/` ever writes `endedYearIndex`/`endedDay`. `activeMaterialVectorEpisode` (`:704`) therefore returns the episode forever for that herd id, and `livestockSaleGate` blocks with `QUARANTINE_BLOCK` indefinitely. That is fail-closed but not recoverable or bounded.
- The `livestock_disease` event adds health/mortality every active night without a persisted countdown, so it is not bounded by state either.

