# Findings and fixes — feedlot finishing farmer

Severity-ranked, fully re-derived from current source on 2026-11-28. Regression scenarios are **proposed, not executed**. All claims are **source-verified**.

| ID | Sev | Stage | Grounded finding (current source) | Exact source path / symbol | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| F103-01 | High | 5 | `breedable('feedlot') === 'cow'` (`advanced-reproduction.ts:116-126`) and `breedingSpeciesForHerd('feedlot') === 'cow'` (`registry-livestock-sales.ts:1342-1357`), so a bought-in finishing herd can calve via `manage_livestock action=breed`, `schedule_sync_protocol` or `transfer_embryo`; `advanceHerdGestation` adds calves and `livestockSaleGate` can pay a `weaned_calf` premium. No `FEEDLOT_NOT_BREEDABLE` guard exists. | `src/farmbench/engine/advanced-reproduction.ts#breedable:116`, `#scheduleSyncProtocol`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#breedingSpeciesForHerd:1342`; `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` | Return `null` for `feedlot` in both species mappers (or gate only herds carrying a breeding-enterprise flag), add `FEEDLOT_NOT_BREEDABLE` rejection, and keep `weanedHead`/calf premium zero for feedlot at the sale gate. | Buy feeders and assert `breed`/`schedule_sync_protocol` return `FEEDLOT_NOT_BREEDABLE` with unchanged state. | Breed a `beef_cow_calf` herd and assert the existing calving path still works. |
| F103-02 | Medium | 2,3 | `rationSwitchPenalty` returns `healthPenaltyPerDay:0.6` for the 7-day acidosis window (`livestock-ration.ts:374-391`); `herdDiscipline:372-378` adds it only to `healthPenalty`, leaving `gainMultiplier` untouched, so documented switch loss cannot lower finishing sale weight in-season. | `src/farmbench/engine/livestock-ration.ts#rationSwitchPenalty:380`, `#RATION_TRANSITION_DAYS:374`; `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline:372` | Multiply `gainMultiplier` by a bounded acidosis output factor during the active window and keep the health penalty; expose the active factor in discipline notices. | Switch ration and assert both health falls and Night weight gain is reduced versus a no-switch control. | After 7 days assert the penalty clears and gain returns to baseline. |
| F103-03 | Medium | 3 | `manage_livestock action=feed` persists a caller-supplied `phase` on `feedLot.phase` (`registry-livestock.ts:533-538,770`), and `herdDiscipline:348-361` grades that label against `cattlePhaseForAgeDays`, so a convenient phase avoids the age-derived gain discount. | `src/farmbench/tools/livestock/registry-livestock.ts:533-538,770`; `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline:348` | Derive `feedLot.phase` from `cattlePhaseForAgeDays(herd.daysSinceBirth)` in the feed handler; ignore/echo caller `phase` in `ignoredArgs`, leaving `herdDiscipline` as the single grader. | Feed a finisher while declaring a wrong phase and assert the nightly gain penalty still applies. | Feed with no phase declared and assert the same state-derived phase and penalty. |

## Now-fixed / resolved since prior audit (source + committed-artifact)

- Wave-1 feeder defaults: `buyLivestock` stamps a valid purchase age and `FEEDLOT_PURCHASE_WEIGHT_KG` opening weight (`registry-livestock-sales.ts:1540-1560`).
- One authoritative `livestockSaleGate` enforces standstill/quarantine/withdrawal/movement certificate across all outlets (`lat.md/remediation-state.md#Agent-readiness v4 remediation sweep`).
- `removeHeadAndValue` caps write-downs at book value and asserts balance (`src/farmbench/engine/livestock-value.ts`), closing a prior value-mint path at the sale leg.

## Checked non-findings

- `feedConversionAtWeight`/`dailyGainCeilingKg` are live and drive real liveweight; a poor ration lowers sale weight.
- `evaluateRation` completeness is state-derived and reduces gain through `rationOutput`.
- A second feedlot batch holds invariants and NAV.
