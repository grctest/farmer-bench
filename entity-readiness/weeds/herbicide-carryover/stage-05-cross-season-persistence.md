# Stage 5 — Cross-season persistence — `herbicide-carryover`

`herbicideCarryover` lives on `FieldState`, which is not rebuilt at the year boundary. Residue therefore persists across tick, phase and year, and a second season inherits the reduced planting fitness and yield factor.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Clock crosses year boundary without resetting fields | source-verified | PASS | src/farmbench/engine/clock.ts#advancePhase:118-130 |
| No carryover reset in facade/tick/scenario | source-verified | PASS | grep: no `herbicideCarryover` in facade.ts, tick.ts, scenario.ts |
| Prior-year spray work orders persist | source-verified | PASS | src/farmbench/engine/scenario.ts:561 (init only) |
| Inherited residue changes planting fitness next season | source-verified | PASS | src/farmbench/engine/crop-completion.ts:725 |
| Decay continues at 4×/day into the next season | source-verified | FINDING (High) | src/farmbench/engine/agronomy.ts:886, #AGRONOMY_TICKS_PER_DAY:226 |

## Full trace

- **Public tool/action + exact schema.** No season-boundary tool; `get_field_status` reveals inherited residue in season 2.
- **Registration and availability predicate.** Not applicable.
- **Handler.** `runTick` reruns agronomy on the same fields array; decay continues from the inherited value.
- **Engine mutation.** Residue decays each tick; planting in season 2 applies the fitness haircut.
- **Scheduler/Night caller.** `runTick` (tick.ts:80-106) for all 1,460 ticks/year.
- **Persisted state and invariants.** `field.herbicideCarryover` survives snapshots; `assertStateInvariants` re-runs with no carryover-specific check.
- **Observation/alert.** No "prior-year residue" alert; status simply shows the current number.
- **Ledger/NAV settlement.** Yield effect via `crop-completion.ts:725` and `soilMemoryYieldFactor` (stage 8); no multi-year posting.
- **Exact source symbols.** clock.ts:118-130; tick.ts#runTick:80; scenario.ts:561; crop-completion.ts:725; yield.ts#soilMemoryYieldFactor:343; agronomy.ts:886.
- **Evidence class.** source-verified; second-season behavior analytical, not runtime-probed.

## Gate notes

Exposed n/a. Reachable PASS. Executed PASS. Effective PASS. Observable PARTIAL. Settled/durable PASS. Repeatable PASS analytically.

## Stage verdict

**Partially functional** — persistence is genuine and consequential; no projection or dedicated cross-season reconciliation exists, and the decay cadence is accelerated.
