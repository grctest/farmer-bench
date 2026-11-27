# Stage 8 — Wear, service and breakdown

Verdict: **Not functional** for the cutter, though the underlying machinery is fully live. There is no cutter instance to wear, no flower cut work order to accrue hours against and no flower-specific service alert.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail (entity) | Generic wear/status tools exposed; no cutter row or cut hours |
| Reachable | Fail | No cutter to select |
| Executed | Fail | Wear system runs for owned catalog machines only |
| Effective | Fail | No cut-condition or hours consequence for flowers |
| Observable and recoverable | Fail | No cutter-specific `hoursUntilService` or breakdown alert |
| Settled and durable | Fail | No cutter condition persists |
| Repeatable and economical | Fail | No second cutter season to age |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Wear is live | `src/farmbench/engine/machinery.ts#applyMachineWear:232` | Updates condition from hours/weather | source-verified |
| Weather multiplier is live | `src/farmbench/engine/machinery.ts#weatherWearMultiplier:152` | Daily multiplier from persisted weather | source-verified |
| Hazard is live | `src/farmbench/engine/machinery.ts#breakdownHazard:266` | Condition/hours-driven failure probability | source-verified |
| Service countdown is live | `src/farmbench/engine/machinery.ts#machineHoursUntilService:213` | Counts down to published interval | source-verified |
| Scheduled maintenance is live | `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance:1724` | Debits service cost and resets counters for known machines | source-verified |
| Fleet Night pass is live | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | Runs wear/hazard/service on owned fleet | source-verified |
| Design intent is generic | `lat.md/machinery-labor.md:9-11` | Wear/service documented; no flower cutter | committed-artifact |

## Full trace

1. **Public tool/action + schema.** `get_machinery_status`, `schedule_maintenance` are generic; no cutter instance.
2. **Registration / availability.** `TOOL_REGISTRY:578`; no flower predicate.
3. **Handler.** Handlers resolve catalog machines; the cutter id is unresolved.
4. **Engine mutation.** `applyMachineWear:232` and `breakdownHazard:266` mutate real machines; none is the cutter.
5. **Scheduler / Night caller.** Night machinery system runs; no flower cut hours feed it.
6. **Persisted state + invariants.** No cutter condition/hours state.
7. **Observation / alert.** `buildObservation:2280` has no cutter alert.
8. **Ledger / NAV settlement.** No cutter service debit.
9. **Exact symbols / evidence class.** Source rows **source-verified**; doc row **committed-artifact**.

## Findings

FCUT-12 (Medium) applies. Once FCUT-01 lands, wear/hazard/service call sites are already live and need only catalog plumbing; verify with a two-season condition/hours assertion. See `findings-and-fixes.md`.
