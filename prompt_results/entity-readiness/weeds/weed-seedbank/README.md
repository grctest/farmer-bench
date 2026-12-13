# Weed seedbank - individual-entity readiness audit

Prompt: `prompts/plan-prompt/weed-01-weed-seedbank.md`
Target: `prompt_results/entity-readiness/weeds/weed-seedbank/`
Evidence base: **source-only**. No dispatcher probe, test suite or model provider was run.
Probe configuration reserved but **not executed**: seed `farmbench`, ruleset `realism_v1`, standard opening scenario, 365-day horizon. Runtime behavior is "not re-probed".

## Overall verdict

**Partially functional.**

The weed seedbank is a real persisted 0..1 soil field (`FieldState.weedSeedbank`, `src/farmbench/engine/state/field-state.ts` 114), bounded by `assertFieldChemicalState` (`src/farmbench/engine/state/invariants.ts` 629-650), advanced every agronomy tick by `advanceWeedSeedbank` (`agronomy.ts` 1453-1461), written back at `agronomy.ts` 1543, consumed by pest quality (`agronomy.ts` 1686) and by `soilMemoryYieldFactor` (`agronomy.ts` 1786; `yield.ts` 373-382), controlled by completed weed/spray work orders (`crop-operations.ts` 1182-1201, 1789-1806), suppressed by active cover crops, disclosed by `get_field_status` (raw value, stage, three-season projection and alerts), and projected by the advisory `projectWeedSeedbank` (`soil.ts` 1273-1322). One Medium defect (WS-01) keeps it from fully functional: the documented `controlled` branch of `advanceWeedSeedbank` has no production caller - the nightly caller always passes `false` - while the advisory projection passes `true`, so the projection and the live path model control differently. Economic return is **not established** without a fixed-seed run.

## Stage matrix

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity and state | Fully functional | [stage-1-identity-and-state.md](stage-1-identity-and-state.md) |
| 2 | Dynamics and live callers | Partially functional | [stage-2-dynamics-and-live-callers.md](stage-2-dynamics-and-live-callers.md) |
| 3 | Advisory separation | Fully functional (advisory by design) | [stage-3-advisory-separation.md](stage-3-advisory-separation.md) |
| 4 | Control decision and economics | Fully functional | [stage-4-control-decision-and-economics.md](stage-4-control-decision-and-economics.md) |
| 5 | Cross-season persistence | Fully functional | [stage-5-cross-season-persistence.md](stage-5-cross-season-persistence.md) |
| 6 | Observation and alerts | Fully functional | [stage-6-observation-and-alerts.md](stage-6-observation-and-alerts.md) |
| 7 | Failure modes and recovery | Fully functional | [stage-7-failure-modes-and-recovery.md](stage-7-failure-modes-and-recovery.md) |
| 8 | Profit, invariants and repeatability | Not established (economics); technically supported | [stage-8-profit-invariants-and-repeatability.md](stage-8-profit-invariants-and-repeatability.md) |

## Findings at a glance

| ID | Severity | Finding |
|---|---|---|
| WS-01 | Medium | `advanceWeedSeedbank`'s `controlled` branch (-0.18) has no production caller: `agronomy.ts` always passes `controlled: false`, while `projectWeedSeedbank` passes `true`. The advisory projection therefore assumes a control law that production does not use (production control is multiplicative in `mechanicalSeedbankAfter` and the spray kernel). |
| WS-02 | Low | The same weed state is published three ways: `get_field_status` returns the raw `weedSeedbank`, the observation tail publishes only a stage band labelled "never the hidden raw seedbank value", and `scout_field` omits it entirely. |
| WS-03 | Low | The nightly growth flag treats any standing crop without a weed pass in 21 days as "escaped" (0.06/day), so a season with no weeding saturates the seedbank in about 15 days; the alert only fires at the medium/large stage. |

Details and fixes: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
