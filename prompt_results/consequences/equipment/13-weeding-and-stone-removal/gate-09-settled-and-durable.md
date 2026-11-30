# Gate 09 — Settled and durable

Treatments, repairs, sales, receivables, liabilities and NAV post once and survive replay and rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Ledger once | Single-post entries | src/farmbench/engine/ledger.ts#postLedgerEntry |
| NAV | Write-down math | src/farmbench/engine/scoring.ts#computeNav |
| Score | Terminal scoring | src/farmbench/engine/scoring.ts#scoreFarmRun |
| Invariants | Replay assertions | src/farmbench/engine/state/invariants.ts#assertStateInvariants |
| Completion once | Order completion idem | src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion |
| Field-op once | Operation completion | src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion |
| Tillage once | Policy settlement | src/farmbench/engine/tillage-policy.ts#tillagePolicySettlement |
| Spill once | Night spill settlement | src/farmbench/engine/machinery-system.ts#settleMachineSpills |
| Fire once | Per-fire cleanup | src/farmbench/engine/emergency-response.ts#settleMachineFireCleanup |
| Tick | State carried forward | src/farmbench/engine/tick.ts#runTick |

Verdict: Pass — settlement is once-only and replay-durable by source chain.

Evidence class: source-verified
