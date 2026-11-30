# Stage 2 — Processor path (processing/auction farmer)

**Stage verdict: Partially functional.** Requested-day capacity, finite usage, species pricing and receivables are live, but the handler cannot target a specific herd (PA-01).

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| `send_to_processing` species/headCount/pickupDay; capacity and slots | `markets.ts:1089-1260`; `processorDeliverySlots:601`, `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD:45` | source-verified | pass |
| Both processor paths share capacity | `processorCapacityForState`/`processorDeliverySlots` called by both handlers | source-verified | pass (refutes suspicion) |
| Species-specific pricing and receivables | `livestock-processing.ts#processorTransportSettlement:834`, `processorPickupFromSale:283` | source-verified | pass |
| No caller `herdId`; first species-matching herd | `markets.ts:1106-1133` (`find(herd => species && head>=headCount)`) | source-verified | PA-01 (Medium) |

## Complete trace

- **Public tools / exact schema:** `send_to_processing` reads `species`, integer `headCount`/`head`, optional `pickupDay`; older `manage_livestock action=processor_delivery`.
- **Registration / availability predicate:** `marketsToolEntries:223`, `livestockToolEntries:81`; `availableToolsForState:715`.
- **Handler:** `headCount = numberArg(input,'headCount',0)` validated safe integer (`:1106-1111`); `find` first matching herd (`:1133`).
- **Engine mutation → settlement:** `processorDeliverySlots:601` → `processorTransportSettlement:834` → receivable; `removeHeadAndValue`.
- **Scheduler / Night caller:** `settleDueProcessing` `market-system.ts:324`.
- **Persisted state / invariants:** usage counters, receivables; `assertStateInvariants:115`.
- **Observation / alert:** `NO_DELIVERY_SLOT` with enabling tool.
- **Ledger / NAV:** fee once, receivable once; NAV via `scoreFarmRun:968`.
- **Repeatability:** second delivery cycle uses new slots.

**PA-01 (Medium):** accept `herdId`/`herd_id` via `stringArgAny`, require species/head match, return `UNKNOWN_ID` when absent/ambiguous. Positive: a caller-specified clean herd is debited and booked. Negative: an unknown/ambiguous `herdId` is rejected without state change.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) PA-01 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#settleDueProcessing`.
Changed files: `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/markets.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/tools/registry/markets.ts`. Historical stage analysis above is retained; no runtime probe was run.
