# Stage 7 - Profit

Goal: identify every public outlet for a finished-good lot, reconcile raw cost, capital, labour/energy, spoilage, channel friction, receivables, inventory and NAV over a fixed-seed year; repeat a batch/sale cycle.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Effective | **not established** | no fixed-seed value-added/direct margin; line capital payback unmeasured. The mixed reference is unprofitable on seeds 1-3 | committed-artifact |
| Observable / recoverable | pass | status, NAV breakdown, cash-flow statement | committed-artifact |
| Settled / durable | not verified | invariants exist; no replay run | not re-probed |
| Repeatable / economical | **not verifiable** | second batch cycle plausible, unmeasured | - |

## Trace

- Outlets: `sell_product`, `sell_direct`, specialty settlement, market-system finished-good path, donation (zero value).
- Engine: `src/farmbench/engine/scoring.ts#scoreFarmRun`; `finishedGoodSaleGate` shared.

## Findings

- **VA-01 (High)** no fixed-seed processing/direct margin; payback of line capital unproven.
