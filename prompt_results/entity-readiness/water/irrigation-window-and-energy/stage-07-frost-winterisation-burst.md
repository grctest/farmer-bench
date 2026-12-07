# Stage 7 — Frost, winterisation and burst pipe

**Verdict: Fully functional.** Dated, gated, persisted, priced and recoverable.

## Evidence matrix

| Element | Detail | Symbol (file:line) | Evidence |
|---|---|---|---|
| Deadline | day 280 | `engine/water-rights.ts:927` | source-verified |
| Status | winterised/overdue/dueDay | `engine/water-rights.ts:959` | source-verified |
| Completion | stamps; live callers | `engine/water-rights.ts:1139`; `engine/crop-completion.ts:1698`; `tools/registry-work-orders.ts:2411` | source-verified |
| Fee | 6,000¢ once | `engine/water-rights.ts:938`; `tools/registry-work-orders.ts:2340` | source-verified |
| Frost planting gate | 0.65/0.3; override | `engine/water-rights.ts:1230`; `tools/registry-work-order-planting.ts:137` | source-verified |
| Frost protection | 18,000¢; lift 0.35/0.2 | `engine/water-rights.ts:1290`, `:1335` | source-verified |
| Frost Night | arms resolved | `engine/water-operations.ts:417`; `engine/labor-system.ts:512` | source-verified |
| Burst | 65,000¢, 21 days | `engine/water-rights.ts:991`, `:941`, `:944` | source-verified |
| Burst write/bill | Night stamp + one charge | `engine/agronomy-field-weather.ts:253`; `engine/agronomy-charges.ts:44` | source-verified |
| Gate/repair | `PIPE_BURST_ACTIVE`; repair clears, no double charge | `engine/water-rights.ts:1093`, `:1051`; `tools/registry/infrastructure.ts:599` | source-verified |

## Trace

A held right or pivot uniformity state marks an irrigation system. After day 280 on a freeze an unwinterised system bursts at Night; the bill posts once; `repair_burst_pipe` clears the stamp and never charges twice; irrigation is refused until repaired. Winterisation (60) is cheaper than the burst (650), so the close-out is rational.
