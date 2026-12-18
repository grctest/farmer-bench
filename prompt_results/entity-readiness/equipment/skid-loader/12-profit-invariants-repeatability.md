# Stage 12 — Profit, invariants and repeatability

**Stage verdict: Not verifiable** (source supports the mechanics; no fixed-seed 365-day dispatcher run was executed, and operator constraints forbid one here).

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Result |
|---|---|---|---|
| Invariants run on post-invoke state | `src/farmbench/runner/dispatcher.ts` line 1620 `assertStateInvariants(nextState)` | source-verified | Pass (resolved) |
| Tick ordering persists loader/structure/NAV state | `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/machinery-system.ts#createMachinerySystem` night pass (lines 663–688) | source-verified | Pass |
| Ledger settlement posts once and reconciles | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#assertLedgerBalanced`, `#hasLedgerOnceKey`, `#postOnceKeyedLedgerEntry` | source-verified | Pass |
| Scoring includes machinery and structure NAV | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeNav` (machinery bucket line 780–781), `FORCED_LIQUIDATION_HAIRCUTS.machinery = 0.75` (line 1056) | source-verified | Pass |
| Observation discloses loader/relevant state | `src/farmbench/engine/observe.ts#buildObservation` (`infrastructure.machines/structures`, `fuel`, `assetWatch`) | source-verified | Pass |
| 100 h / 500 km clocks and condition persist across seasons | persisted `engineHours`, `lastServiceEngineHours`, `odometerKm`, `condition`, `resaleValueCents` read by `machineHoursUntilService`, `machineServiceOverdue`, `withRecomputedResale` | source-verified | Pass |
| A fixed-seed 365-day year can reach terminal state without harness faults | requires a runtime dispatcher probe | — | **Not re-probed (operator constraint)** |
| Technical support and economic viability reported separately | this document + README | source-verified | Pass |

## Complete loop trace

- **Exposed.** Terminal-state reasoning uses `scoreFarmRun`, `get_nav_breakdown`, `get_observation`, `get_machinery_status`; none is gated behind loader-specific prerequisites beyond the machinery domain.
- **Reachable.** A loader season is reachable by the documented path: acquire → configure owned attachment → start/activate a `construct` work order → complete construct (structure condition +10) → repair structure → refuel/service/repair/lay up as needed → sell or auction. Each step has an `enablingTool` on refusal.
- **Executed.** `runTick` runs the scheduler and machinery system; `applyFieldOperationCompletion` is called from `src/farmbench/engine/scheduler/index.ts` line 2616 on completion; machinery Night pass runs fuel delivery, repair completion, wear/breakdown, calibration consequences, odometer, scheduled maintenance, lay-up, cold exposure and lease repossession in a fixed order. `assertStateInvariants` runs after each successful tool call and at phase boundaries.
- **Effective.** Cash, receivables, inventory, condition, hours, resale and NAV are all persisted in `FarmState` and read by scoring; structure construct/repair changes flow into the `structures` NAV bucket; sale/auction changes flow into cash and `equipment` ledger accounts.
- **Observable and recoverable.** `get_observation` publishes alerts/deadlines/opportunities; alerts name enabling tools; refusals are specific and non-destructive (stage 11).
- **Settled and durable.** Double-entry `postLedgerEntry`, once-keys, idempotent buy/repair/auction status machines and monotonic `POST-` ids survive rollback/replay; `assertLedgerBalanced` guards every state check. Scoring reads only posted balances. Year rollover preserves machine/structure seams (`layUpThroughYearIndex`, `coldExposureCount` year scoping).
- **Repeatable and economical — separate results.**
  - **Technical support:** source-verified pass. The full loader loop, its guard paths and persistence seams exist.
  - **Economic viability:** **not established.** No runtime year was executed; the only source-derived economic fact is the used-mint NAV gap (stage 10 / SKL-USED-NAV). Generic reference profitability (e.g. seed-3 lens baselines in `scoring.md`) is explicitly not evidence for this entity, and seed 1 profitability is not assumed. A fixed-seed construction-year reconciliation remains future work.
  - **Repeatability:** source-level pass (hours/condition/service clock persist); runtime repeatability is not verified.

## Fixed-seed probe status

Per operator instruction, no fixed-seed dispatcher probe was performed; runtime behavior was **not re-probed**. This stage therefore does not claim that a 365-day loader construction season reaches terminal state without harness faults, nor that it is profitable on the recorded seed `skid-loader-audit-2026`. All claims here derive from current source and published constants.

**Bottom line:** The mechanics needed for a repeatable, invariant-safe loader season are present, but terminal-run success and profitability are unverifiable without the (forbidden) runtime probe.
