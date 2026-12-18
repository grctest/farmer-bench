# Gate 03 - Progressive and bounded

**Verdict: Fail** (source-verified)

Pressure, mortality, withdrawal and quarantine do progress under published clamps, but the disease episode has no effective persisted end: the cleared result is discarded each Night. This is F-04-04 (Critical).

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `manage_livestock action=report_disease`, `treat`, `call_vet`; `manage_bees action=treat` |
| Registration and availability predicate | Livestock domain prerequisite; `call_vet` requires a vet script (`src/farmbench/engine/livestock-husbandry.ts#vetScriptFor`) |
| Handler | `reportDiseaseFollowup`; `manageLivestockHusbandry` (`treat`); `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` |
| Engine mutation | `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` decrements `daysRemaining`, decays `severity` by `0.01` to a floor `0.1`, grows `withinHerdPrevalencePct` via `src/farmbench/engine/livestock-cohorts.ts#withinHerdIncidencePct` and subtracts `WITHIN_HERD_RECOVERY_DECAY`; `src/farmbench/engine/livestock-tick.ts#withinHerdMortalityFor` caps mortality at `WITHIN_HERD_MORTALITY_CAP` 0.0005 |
| Scheduler/Night caller | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Persisted state | `HerdState.disease.daysRemaining`, `severity`, `withinHerdPrevalencePct`; `HerdState.treatments[].startedTick/withdrawalTicks` |
| Observation/alert | `HERD_PREVALENCE` only when prevalence rises; `HERD_INFECTION` on a new infection; no countdown alert for disease |
| Recovery action | Vet clears the object; treatment does not clear disease, only records withdrawal |
| Buyer/disposal gate | `livestockSaleGate` quarantine/withdrawal codes |
| Ledger/NAV settlement | Mortality head loss through `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` and `updateLivestock`; health penalty through `diseasePenalties` |
| Exact source symbol | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` |
| Evidence class | source-verified |

## Proof

- **Clamps are real**: severity decays to `0.1`, prevalence is bounded 0..100 and rounded to three decimals, incidence is capped at `WITHIN_HERD_INCIDENCE_CAP_PCT` 2 points/Night, contact is capped at `WITHIN_HERD_CONTACT_CAP` 2, quarantine and treatment each halve spread, recovery decay is at least `0.1`, and prevalence-attributable mortality is capped at `0.0005`.
- **No instant reset**: nothing clears `disease` from a caller flag; `clearHerdDisease` is reached only through the paid vet path, and `migrateHerdHealthStamps` deliberately carries quarantine unless `veterinaryCleared`.
- **The bound fails**: on the Night when `daysRemaining` reaches 0, `advanceHerdDisease` returns a herd without `disease`, but `advanceHerdForTick` spreads the original `herd` (still carrying `daysRemaining: 1`) into `updateLivestock`, whose result is `{ ...group, ... }`. The persisted value therefore stays at 1 (or at a prevalence-only ghost) forever. See F-04-04.
- **Material episodes are unbounded**: no writer sets `HealthEpisodeState.endedYearIndex/endedDay`, and `activeMaterialVectorEpisode` treats that as active forever (F-04-05).
- **Clinical latch**: `clinicalSick` survives the disease object and is only released by a completed treatment course (F-04-07).

## Gate-specific regressions

- Positive: `daysRemaining: 1` -> one Night -> `disease` absent.
- Negative: `daysRemaining: 2` -> one Night -> `daysRemaining: 1`, still quarantined; a second Night clears it.

Result: the progression machinery is bounded by design but the persisted outcome is not, so the gate fails.
