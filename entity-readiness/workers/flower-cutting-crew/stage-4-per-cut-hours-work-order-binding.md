# Stage 4 — Per-cut hours and the work-order binding

Verdict: **Not functional**. The labour cycle is live, but no stem-rate/acreage calculation produces cut hours; a flower cut would consume zero hours, which is a Critical-class failure under the prompt's rubric.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No stem-rate or cut-hours argument |
| Reachable | Fail | No flower work order to bind |
| Executed | Fail | `dailyLaborCycle:134` receives no cut hours |
| Effective | Fail | `updateWorkerDay:112` sees no cut hours |
| Observable and recoverable | Fail | No hours readout |
| Settled and durable | Fail | No per-cut wage stamp |
| Repeatable and economical | Fail | No four-cut hour reconciliation |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Daily labour cycle is live | `src/farmbench/engine/labor-system.ts#dailyLaborCycle:134` | Caps hours, 8-hour fatigue threshold, overtime premium | source-verified |
| Worker-day mutation is live | `src/farmbench/engine/labor.ts#updateWorkerDay:112` | Advances fatigue and pay | source-verified |
| Per-tick hours are fixed | `src/farmbench/engine/labor.ts#HOURS_PER_ORDER_PHASE_TICK:295` | Flat constant; no stem-rate derivation | source-verified |
| Owner-hour bands are published | `src/farmbench/engine/labor.ts#OWNER_OPERATOR_BANDS:289` | Bounds owner work | source-verified |
| Source search | `src/` search for `stemCutRate`/`cut_flowers` | Zero matches | source-verified |
| Design intent requires per-cut hours | `lat.md/machinery-labor.md:23`, `lat.md/crops.md:17` | Crew hours documented generically | committed-artifact |

## Full trace

1. **Public tool/action + schema.** No cut-hours argument.
2. **Registration / availability.** Generic registry only.
3. **Handler.** No flower work-order handler.
4. **Engine mutation.** `dailyLaborCycle:134`/`updateWorkerDay:112` receive no cut hours.
5. **Scheduler / Night caller.** `createLaborSystem:719` runs generically.
6. **Persisted state + invariants.** No per-cut hours row.
7. **Observation / alert.** No hours disclosure.
8. **Ledger / NAV settlement.** `settleWorkerPay:169` posts no cut wage.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc row **committed-artifact**.

## Findings

FCREW-02 (Critical). Fix: derive cut hours from `acres / stemCutRate` scaled by machine rate/condition, feed `dailyLaborCycle:134` and `updateWorkerDay:112`, bound by `OWNER_OPERATOR_BANDS:289` and the daily shift cap, and reconcile with `HOURS_PER_ORDER_PHASE_TICK:295`. See `findings-and-fixes.md`.
