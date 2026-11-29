# Stage 5 — Culling — breeding and genetics farmer

**Stage verdict: Fully functional by source.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Public tool / action | Registration | Handler → engine mutation | Sale-gate parity | Evidence class |
|---|---|---|---|---|
| `manage_livestock action=sell\|auction`, `send_to_processing`, processor queues | `tools/livestock/registry-livestock.ts`, `tools/registry/markets.ts#marketsToolEntries` | `engine/livestock-cohorts.ts#saleGateForHerd`, `engine/livestock-sale-gate.ts#livestockSaleGate` | state-derived cull class/value, genetics premium/discount, standstill, quarantine, withdrawal, movement certificate, welfare, fees across all outlets | source-verified |

## Complete trace

All-outlet gate parity, state-derived cull value, caller-price rejection, head-count integrity and receivable settlement are source-supported. No stage-5 finding is open.

No findings raised in this stage. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
