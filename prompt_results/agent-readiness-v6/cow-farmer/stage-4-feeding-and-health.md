# Stage 4 — Feeding and health

**Question:** Do ration evaluation, TMR, reserve cover, BCS, health programmes, herd-work days and biosecurity consume persisted state rather than caller labels, with non-destructive recovery?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| Ration evaluation and switch penalty exist | `src/farmbench/engine/livestock-ration.ts#evaluateRation` line 194, `#rationSwitchPenalty` line 380 | source-verified | Pass |
| `mix_tmr` registered and gated by catalog components | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`; `RATION_PRODUCTS`/`TMR_COMPONENTS` in `livestock-ration.ts` lines 20,97 | source-verified | Pass |
| Reserve cover and mortality are engine-derived | `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays` line 272, `#dailyMortality` line 194 | source-verified | Pass |
| Health programme scheduling/diagnostics are real | `src/farmbench/engine/herd-health-programme.ts` lines 97,200; `MAX_HEALTH_TASKS_PER_HERD = 12` | source-verified | Pass |
| Herd-work days (weigh/drench/trim) are registered | `src/farmbench/tools/registry/herd-work.ts` | source-verified | Pass |
| Routine procedures ignore caller skill | `engine/routine-husbandry.ts#routineOperatorSkill` (v4 wave-1 fix in `remediation-state.md`) | source-verified | Pass |
| Movement/biosecurity gates are shared | `engine/livestock-sale-gate.ts#livestockSaleGate` line 274 | source-verified | Pass |

## Trace

- **Tools/actions:** `mix_tmr`, `manage_livestock feed|water|minerals|treat|call_vet`, `schedule_health_programme`, `run_herd_diagnostic`, `manage_herd_work schedule|weigh|drench|trim`, species-appropriate `dehorn|castrate|tag_id|hoof_trim|dental`.
- **Handler:** layered livestock router; ration phases from `cattlePhaseForAgeDays` (`livestock-ration.ts:129`), transition penalty over `RATION_TRANSITION_DAYS = 7`.
- **Engine mutation:** ration stamp, reserve drawdown, BCS drift (`conditionDrift`), health task records, procedure fees.
- **Night caller:** health/reserve consequences in `advanceHerdForTick` (`livestock-tick.ts:663`) and `labor-system.ts` passes; `advanceLabourComplianceNight` for PPE.
- **Observation:** `get_herd_health_status`, reserve alerts naming `manage_livestock action:feed`.
- **Ledger/NAV:** feed inputs and vet fees post to cash; herd value reflects condition.

## What works

Ration and health decisions reach persisted truth: phase changes affect gains via `cattlePhaseGainFactor`, reserve shortfalls drive mortality and condition drift, and health programmes are bounded records with a live diagnostic. Caller-supplied skill and vaccination efficacy labels are not trusted.

## What is broken or missing

`hoof_trim` sessions are noted in `lat.md/agent-readiness.md` as unable to complete (historical finding); the current source registers the action but no runtime probe confirmed completion. Two feed-cover readouts (reserve vs forage) can diverge (stage 2). Health-task due dates are published through a separate tool from herd care, so an agent must poll both.

## Fix

Verify `hoof_trim` completion in a fixed-seed probe and expose the session state in `get_herd_health_status`; merge ration phase, feed cover and due health tasks into the `cattleReadiness` observation proposed in stage 1.

## Regression scenarios

- **Positive:** switching a ration phase posts `rationSwitchPenalty` for 7 days and weight gain changes accordingly.
- **Negative:** a caller supplies `skill: 1` to `dehorn`; the engine derives skill from worker state and the fee matches the state-derived rate.
