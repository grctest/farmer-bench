# Stage 5 — Standstill and sale gates

**Stage verdict:** Fully functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Fully functional | tools/registry/markets.ts, tools/registry/animal-care.ts, tools/livestock/registry-livestock-sales.ts, tools/livestock/registry-livestock-depth.ts; schema: gate returns code/reason/enablingTool/daysRemaining before mutation | source-verified |
| Reachable | Fully functional | livestock domain; every checked outlet calls the gate | source-verified |
| Executed | Fully functional | livestockSaleGate (engine/livestock-sale-gate.ts), saleGateForHerd (livestock-cohorts.ts); Night caller: None (synchronous handler gate) | source-verified |
| Effective | Fully functional | Rejects before inventory/head/cash mutation; state returned on rejection | source-verified |
| Observable and recoverable | Fully functional | Specific code on rejection; source symbols: tools/registry/markets.ts, tools/registry/animal-care.ts, tools/livestock/registry-livestock-sales.ts, tools/livestock/registry-livestock-depth.ts | source-verified |
| Settled and durable | Fully functional | Gate precedes ledger booking; state/invariants: Gate consumes persisted standstill/quarantine/withdrawal/certificate state | source-verified |
| Repeatable and economical | Fully functional | livestockSaleGate is called at markets.ts:1118 (send_to_processing), registry-livestock-sales.ts:319 (product), animal-care.ts:1110 (cull), registry-livestock.ts:2090 and registry-livestock-depth.ts:259/468. Arrival standstill, quarantine, withdrawal, deadstock and cohort scope are enforced; stale BF-01 bypass is resolved. source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | manage_livestock sell, cull_livestock, process_livestock, send_to_processing, sell_product, auction/processor delivery | source-verified |
| Exact schema (aliases / required / alternatives) | gate returns code/reason/enablingTool/daysRemaining before mutation | source-verified |
| Registration entry (exactly one) | tools/registry/markets.ts, tools/registry/animal-care.ts, tools/livestock/registry-livestock-sales.ts, tools/livestock/registry-livestock-depth.ts | source-verified |
| Availability predicate | livestock domain; every checked outlet calls the gate | source-verified |
| Handler | livestockSaleGate (engine/livestock-sale-gate.ts), saleGateForHerd (livestock-cohorts.ts) | source-verified |
| Engine mutation | Rejects before inventory/head/cash mutation; state returned on rejection | source-verified |
| Scheduler / Night caller | None (synchronous handler gate) | source-verified |
| Persisted state and invariants | Gate consumes persisted standstill/quarantine/withdrawal/certificate state | source-verified |
| Observation / alert | Specific code on rejection | source-verified |
| Ledger / NAV settlement | Gate precedes ledger booking | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

livestockSaleGate is called at markets.ts:1118 (send_to_processing), registry-livestock-sales.ts:319 (product), animal-care.ts:1110 (cull), registry-livestock.ts:2090 and registry-livestock-depth.ts:259/468. Arrival standstill, quarantine, withdrawal, deadstock and cohort scope are enforced; stale BF-01 bypass is resolved. source-verified.

## Now-fixed items recorded here

- **BF-01 [RESOLVED]** — Outlets processing inventory rather than live herd no longer bypass the standstill gate

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
