# Stage 7 — Frost, winterisation and burst pipe

**Verdict: Fully functional.** Dated, gated, persisted, priced and recoverable.

## Evidence matrix

| Element | Detail | Symbol (file:line) | Evidence |
|---|---|---|---|
| Deadline | day 280 | `engine/water-rights.ts:927` | source-verified |
| Status | winterised / overdue / dueDay | `engine/water-rights.ts:959` | source-verified |
| Completion | stamps year/day; live callers | `engine/water-rights.ts:1139`; `engine/crop-completion.ts:1698`; `tools/registry-work-orders.ts:2411` | source-verified |
| Fee | 6,000¢ once | `engine/water-rights.ts:938`; `tools/registry-work-orders.ts:2340-2424` | source-verified |
| Frost planting gate | severe ≤0 → 0.65 else 0.3; override required | `engine/water-rights.ts:1230`; `tools/registry-work-order-planting.ts:137` | source-verified |
| Frost protection | 18,000¢; lift 0.35/0.2; survival ≤0.85 | `engine/water-rights.ts:1290`, `:1335` | source-verified |
| Frost Night | `advanceWaterOpsNight` resolves arms | `engine/water-operations.ts:417`; `engine/labor-system.ts:512` | source-verified |
| Burst | overdue + cold snap → 65,000¢, 21-day disable | `engine/water-rights.ts:991`, `:941`, `:944` | source-verified |
| Burst write | Night stamps, marks posted | `engine/agronomy-field-weather.ts:253`; `engine/agronomy.ts:2123` | source-verified |
| Burst billing | once | `engine/agronomy-charges.ts:44` | source-verified |
| Gate/repair | `PIPE_BURST_ACTIVE`; `repair_burst_pipe` clears, no double charge | `engine/water-rights.ts:1093`, `:1051`; `tools/registry/infrastructure.ts:599` | source-verified |

## Trace

A surface right counts as an irrigation system via `hasIrrigationSystem` (`engine/water-rights.ts:1114`), so it is subject to the same winterisation/burst cycle as a well. The burst is deterministic at Night after day 280 on a freeze; the bill posts once; the repair tool reads `burstCostPosted` to avoid a second charge; irrigation is refused until cleared.
