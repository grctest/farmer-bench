# Stage 9 — Interaction with the crop and implement

Verdict: **Not functional**. No crewed flower cut completes against crop state; the configure gate and qualification gate cannot jointly refuse a combine or an unqualified crew because no flower operation exists.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No flower cut operation |
| Reachable | Fail | No flower field/stand to cut |
| Executed | Fail | No completion call |
| Effective | Fail | No grade/bunch state |
| Observable and recoverable | Fail | No cut completion notice |
| Settled and durable | Fail | No persisted cut |
| Repeatable and economical | Fail | No second cut on the same stand |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Crop completion is live | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion:2394` | Known operations only | source-verified |
| Field operations are live | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion:1203` | Known operations only | source-verified |
| Configure gate is live | `src/farmbench/engine/machinery.ts#checkMachineConfigure:701` | No flower branch | source-verified |
| Qualification gate is live | `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation:270` | No flower operation | source-verified |
| Tick and observation are live | `src/farmbench/engine/tick.ts#runTick:80`, `src/farmbench/engine/observe.ts#buildObservation:2280` | Generic | source-verified |
| Design intent requires joint gates | `lat.md/scheduler.md:35`, `lat.md/machinery-labor.md:57` | Node: machine + operator gating documented generically | committed-artifact |

## Full trace

1. **Public tool/action + schema.** No flower cut tool.
2. **Registration / availability.** Generic registry only.
3. **Handler.** No flower completion handler.
4. **Engine mutation.** `applyCropWorkOrderCompletion:2394` cannot book a cut.
5. **Scheduler / Night caller.** No flower work order.
6. **Persisted state + invariants.** No cut/grade stamp.
7. **Observation / alert.** No cut notice.
8. **Ledger / NAV settlement.** No wage tied to a completed cut.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc rows **committed-artifact**.

## Findings

FCREW-03 and FCREW-04 (High). Fix: add the flower-cut operation, bind a qualified crew and crop-scoped cutter through `operatorQualifiedForOperation:270`/`checkMachineConfigure:701`, and complete through `applyCropWorkOrderCompletion:2394` with persisted grade and fatigue/skill carry-forward. See `findings-and-fixes.md`.
