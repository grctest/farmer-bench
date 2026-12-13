# Stage 5 - Switch discipline

Changing to or from the TMR must incur the published penalty on the documented transition days and cannot be evaded by relabelling.

**Verdict: Partial.**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Change is detected from persisted state | Pass | source-verified | `src/farmbench/tools/livestock/registry-livestock.ts:676-688` compares `components` and `rationId` against `priorLot.components` |
| Abrupt switch stamps the clock | Pass | source-verified | `registry-livestock.ts:689-696`, `983-988` writes `lastRationChangeYearIndex/Day` |
| Feed-time acidosis hazard exists | Pass | source-verified | `src/farmbench/engine/livestock-ration.ts#assessFeedHazard:425-431` returns `ACIDOSIS_RISK`, 4 health points, `valueFactor 0.85` |
| Nightly penalty is stamp-based | Pass | source-verified | `src/farmbench/engine/livestock-husbandry.ts:365-380` reads the stamp and applies `rationSwitchPenalty`; `src/farmbench/engine/livestock-ration.ts#RATION_TRANSITION_DAYS:454` = 7, `#rationSwitchPenalty:460-472` charges 0.6 health/day while elapsed < 7 |
| Transition is proven, not declared | **Fail** | source-verified | `transitionDays` is read straight from the tool arguments (`registry-livestock.ts:689-693`); `abrupt = rationChanged && transitionDays < 7` (`:696`). No persisted step-down feeding, work order or clock interval is checked |
| Penalty cannot be evaded by relabelling | **Fail** | source-verified | Passing `transitionDays: 7` on an abrupt switch suppresses both the acidosis hazard and the stamp, so `rationSwitchPenalty` never activates (`livestock-husbandry.ts:373-380`) |
| Penalty is multi-leg | Partial | source-verified | The night penalty is health-only (`healthPenaltyPerDay: 0.6`); gain and milk are not docked by `rationSwitchPenalty` itself |

## Full trace

- **Public tool:** `manage_livestock action=feed`.
- **Handler:** `registry-livestock.ts:520-1148`.
- **Mutation:** `feedLot.lastRationChangeYearIndex/Day` only when `abrupt` (`:983-988`); `feedLot.components` always (`:970-989`).
- **Night caller:** `herdDiscipline` (`livestock-husbandry.ts:365-380`) from `livestock-tick.ts:821-832`.
- **Observation:** "abrupt ration switch still settling: acidosis watch" notice (`livestock-husbandry.ts:379`); `hazard: ACIDOSIS_RISK` and `hazardNote` in the feed result (`registry-livestock.ts:1103-1105`).
- **Ledger effect:** none directly; the health penalty feeds condition/welfare/mortality downstream, and the hazard cuts the fed lot's credited value (`registry-livestock.ts:892-931`).
- **Source symbols:** `rationSwitchPenalty`, `RATION_TRANSITION_DAYS`, `assessFeedHazard`.
- **Evidence class:** source-verified.

## Analysis

The mechanism is real and state-backed once stamped: the Night pass measures elapsed days from persisted dates and charges for seven days. The weakness is the entry condition. `transitionDays` is an unverified caller assertion, so an agent that switches the whole ration in one call but writes `transitionDays: 7` gets no acidosis hazard, no stamp and no nightly penalty. Nothing in state records that a step-down actually occurred, and no work order or multi-day sequence is required. The penalty is also health-only, so a switch costs condition but not directly gain or milk.

## Stage findings

- **TMR-01 (High):** a caller-declared `transitionDays >= 7` evades the switch penalty and the acidosis hazard with no persisted transition evidence.
