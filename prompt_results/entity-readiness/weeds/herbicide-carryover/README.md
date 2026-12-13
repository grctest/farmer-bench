# Herbicide carryover - individual-entity readiness audit

Prompt: `prompts/plan-prompt/weed-02-herbicide-carryover.md`
Target: `prompt_results/entity-readiness/weeds/herbicide-carryover/`
Evidence base: **source-only**. No dispatcher probe, test suite or model provider was run.
Probe configuration reserved but **not executed**: seed `farmbench`, ruleset `realism_v1`, standard opening scenario, 365-day horizon. Runtime behavior is "not re-probed".

## Overall verdict

**Fully functional** (technical support); **economic result not established**.

Herbicide carryover is a persisted 0..1 soil residue (`FieldState.herbicideCarryover`, `src/farmbench/engine/state/field-state.ts` 118), increased by completed sprays (`crop-operations.ts` 1158-1163), decayed every agronomy tick by `decayHerbicideCarryover` (`soil.ts` 1324-1343, called at `agronomy.ts` 1465-1469), bounded by `assertFieldChemicalState` (`invariants.ts` 629-650), consumed by the live `plant_field` plant-back gate (`field-work.ts` 320-360 through `carryoverPlantBackDays`/`carryoverPlantBackMet`, `application-constraints.ts` 428-445), by planting fitness (`crop-completion.ts` 830) and by `soilMemoryYieldFactor` (`yield.ts` 377), and disclosed by `get_field_status` plus a carryover alert (`observability.ts` 975; `observe-alerts.ts` 2328-2342). The previously reported missing planting gate (WD-01) does not reproduce: the gate is live. Three Low findings remain (HC-01..HC-03).

## Stage matrix

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity and state | Fully functional | [stage-1-identity-and-state.md](stage-1-identity-and-state.md) |
| 2 | Dynamics and live callers | Fully functional | [stage-2-dynamics-and-live-callers.md](stage-2-dynamics-and-live-callers.md) |
| 3 | Advisory separation | Fully functional (gate present) | [stage-3-advisory-separation.md](stage-3-advisory-separation.md) |
| 4 | Control decision and economics | Fully functional | [stage-4-control-decision-and-economics.md](stage-4-control-decision-and-economics.md) |
| 5 | Cross-season persistence | Fully functional | [stage-5-cross-season-persistence.md](stage-5-cross-season-persistence.md) |
| 6 | Observation and alerts | Fully functional | [stage-6-observation-and-alerts.md](stage-6-observation-and-alerts.md) |
| 7 | Failure modes and recovery | Fully functional | [stage-7-failure-modes-and-recovery.md](stage-7-failure-modes-and-recovery.md) |
| 8 | Profit, invariants and repeatability | Not established (economics); technically supported | [stage-8-profit-invariants-and-repeatability.md](stage-8-profit-invariants-and-repeatability.md) |

## Findings at a glance

| ID | Severity | Finding |
|---|---|---|
| HC-01 | Low | The plant-back gate measures elapsed days from the last completed spray order only; with persisted carryover but no spray order in state, `elapsed` is 0 and planting is blocked until decay lowers `requiredDays` to 0, while the rejection's `enablingTool: 'advance_one_day'` resolves it only indirectly through decay. |
| HC-02 | Low | Carryover is published raw by `get_field_status` and the observation alert (threshold 0.4), but `scout_field` omits it, so the scouting surface cannot show the residue that gates planting. |
| HC-03 | Low | The same residue is penalised twice: planting fitness `(1 - 0.15 x carryover)` and harvest `soilMemoryYieldFactor` `(1 - 0.10 x carryover)`, a combined ~23.5% reduction at 1.0; documented as one soil-memory effect, not two. |

Details and fixes: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
