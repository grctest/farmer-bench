# Stage 5 — Sale gates

Stage verdict: **Partially functional**. Evidence: **source-verified**.

## Scope
`manage_livestock action=sell`, `sell_product`, `send_to_processing`, processor queues, direct/finished-good sales, grain inspection; withdrawal, quarantine, standstill, movement certificate, traceability, failed-test parity.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | sale tools registered once across market/livestock groups. | source-verified |
| Reachable | each outlet checks live lot/herd state. | source-verified |
| Executed | gates run before inventory removal at each outlet. | source-verified |
| Effective | `finishedGoodSaleGate` now called at four outlets; raw-lot species fallback remains. | source-verified — H-37-1 |
| Observable/recoverable | specific block codes; non-destructive rejection. | source-verified |
| Settled/durable | cash/receivables once per completed sale. | source-verified |
| Repeatable/economical | parity across outlets largely holds. | source-verified — partial |

## Complete trace
- **Tool/action and schema:** `manage_livestock action=sell`, `sell_product`, `send_to_processing`, direct/finished-good sales.
- **Handler:** `registry-livestock-sales.ts#sellLivestockProduct`, `registry-livestock.ts#sellLivestock`, `registry/markets.ts#marketsToolEntries`.
- **Engine mutation:** `livestock-sale-gate.ts#livestockSaleGate` and `value-added-processing.ts#finishedGoodSaleGate` gate removal.
- **Scheduler/Night caller:** `market-system.ts#settleDueProcessing` / `#applyDeliveryWindowMisses`.
- **Persisted state/invariants:** `assertStateInvariants` on inventory/head counts.
- **Observation/alert:** `buyer-standing.ts` gates blacklisted buyers.
- **Ledger/NAV:** cash posted once per sale.
- Exact symbols: src/farmbench/engine/food-safety.ts#finishedGoodSaleBlock:342; src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate:417 / #gradedLotSaleGate:332; src/farmbench/engine/market-system.ts:1180; src/farmbench/tools/registry/markets.ts:171; src/farmbench/tools/registry/market-channels.ts:638,675; src/farmbench/tools/registry/markets-specialty.ts:995.

## Positive path
Sell a clean raw lot and a clean finished good; assert both settle with lineage intact.

## Negative / guard path
Sell a blocked processed lot at every outlet; assert all refuse (parity now source-supported) and a raw lot with a treated same-species herd does not wrongly pass (H-37-1).

## Findings raised in this stage
H-37-1 (High). M-37-3 fixed (outlet parity).

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
