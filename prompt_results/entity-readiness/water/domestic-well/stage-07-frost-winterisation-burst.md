# Stage 7 — Frost, winterisation and burst pipe

**Verdict: Fully functional.** Each hazard is seeded/dated, gated, persisted, priced and recoverable, with one cost authority and a non-double-charge repair.

## Evidence matrix

| Element | Detail | Symbol (file:line) | Evidence |
|---|---|---|---|
| Winterisation deadline | day 280 | `engine/water-rights.ts:927` | source-verified |
| Winterisation status | winterised / overdue / dueDay from stamps | `engine/water-rights.ts:959` | source-verified |
| Winterisation completion | stamps `winterisedYearIndex/Day`; live callers in crop-completion and work-order tool | `engine/water-rights.ts:1139`; `engine/crop-completion.ts:1698`; `tools/registry-work-orders.ts:2411` | source-verified |
| Winterisation fee | 6,000¢, posted once by the work-order tool | `engine/water-rights.ts:938`; `tools/registry-work-orders.ts:2340-2424` | source-verified |
| Frost planting gate | tender crops; severe ≤0 °C → 0.65 failed-stand risk, else 0.3; override required | `engine/water-rights.ts:1230-1282`; `tools/registry-work-order-planting.ts:137` | source-verified |
| Frost protection | 18,000¢; lift 0.35 (≤0 °C) / 0.2; survival ≤ 0.85 | `engine/water-rights.ts:1290`, `:1335` | source-verified |
| Frost arm → Night | arm in Evening, resolve at Night via `advanceWaterOpsNight` | `engine/water-operations.ts:322`, `:417`; `engine/labor-system.ts:512` | source-verified |
| Guard predicate | previous-night guard still active | `engine/water-rights.ts:1959`; `engine/water-operations.ts:434` | source-verified |
| Burst outcome | unwinterised + overdue + cold snap → 65,000¢ and `burstUntilDay = day + 21` | `engine/water-rights.ts:991`, `:941`, `:944` | source-verified |
| Burst write | Night collects, stamps `burstUntilDay`, marks `burstCostPosted` | `engine/agronomy-field-weather.ts:253-302`; `engine/agronomy.ts:2123-2136` | source-verified |
| Burst billing | one balanced entry per burst field at Night | `engine/agronomy-charges.ts:11-63` | source-verified |
| Physical gate | `PIPE_BURST_ACTIVE` blocks order and settlement | `engine/water-rights.ts:1077`, `:1093`, `:1616` | source-verified |
| Repair | `repair_burst_pipe` clears stamp; charges only if Night has not | `tools/registry/infrastructure.ts:599-693`; `engine/water-rights.ts:1051` | source-verified |

## Trace

The burst is deterministic (not seeded): it fires at Night only when the field has an irrigation system, is overdue past day 280, and the night is freezing (frost event or `tMinC < 0`). A per-field-year notice id (`NOTICE-BURST-PIPE-<field>-<year>`) bounds it to one burst per field-year. The repair tool re-derives the cost from `burstPipeOutcome` but reads `burstCostPosted` so a second call cannot charge twice; `clearBurstFromField` removes both the stamp and the marker. Irrigation is refused with the registered `PIPE_BURST_ACTIVE` code and `enablingTool: repair_burst_pipe` until cleared.

## Notes

- The agent sees the deadline, `daysUntil`, `burstActive`, `burstUntilDay` and `enablingTool` through `get_water_status` and the infrastructure status tool (`tools/registry/infrastructure.ts:563-590`).
- Winterisation (60) is deliberately cheaper than a burst (650), so the priced close-out is rational.
