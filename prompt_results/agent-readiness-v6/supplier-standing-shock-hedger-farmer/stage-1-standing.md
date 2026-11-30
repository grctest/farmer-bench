# Stage 1 — Standing

Input-supplier standing is derived from persisted settlement history and prices/availability on the real order path; a caller cannot self-attest a score. Evidence: **source-verified**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `get_market_standing`, quote tools publish supplier standing |
| Reachable | Pass | settled input orders write the one-shot marker |
| Executed | Pass | `withSupplierSettlementStanding:24-54` credits once per settled order |
| Effective | Pass | `placeInputOrder:624-632` uses `getInputSupplierReputationScore` for availability and service-fee multiplier |
| Observable | Partial | quote readout omits standing factor (SUP-01, stage 2/4) |
| Settled/durable | Pass | marker persisted in `programsState.applications`, survives replay |
| Repeatable | Pass | re-delivered order cannot earn a second bump |

## Complete trace

- **Public tool / schema:** `get_market_standing`, `order_input` (market/quote tools), `get_input_market_quote`.
- **Registration / predicate:** `market-input-quote.ts` and finance-credit entries registered in `TOOL_REGISTRY`; `invokeTool`.
- **Handler:** `placeInputOrder` (engine/input-market.ts:610-709) reads supplier score via `inputSupplierReputationKey`/`getInputSupplierReputationScore:315`.
- **Engine mutation:** `withSupplierSettlementStanding` (input-supplier-standing.ts:24) → `recordInputSupplierStanding` (reputation.ts:333) with marker `input_supplier_settled:<orderId>`; `inputAvailability` (input-market.ts:158) scales by `0.8 + 0.2 × score/100`.
- **Scheduler / Night:** settlement writes standing at order completion; persisted across years.
- **Persisted state / invariants:** `state.reputation.counterparties['input_supplier:<id>']`, `programsState.applications`.
- **Observation / alert:** `get_market_standing` and quote `supplierId`/`priceMultiplier`.
- **Ledger / NAV:** order expense posted once; standing changes future availability/price only.
- **Source symbols:** `input-supplier-standing.ts#withSupplierSettlementStanding:24`, `#inputSupplierSettlementKey:13`; `reputation.ts#getInputSupplierReputationScore:315`, `#recordInputSupplierStanding:333`; `input-market.ts:624-632`.
- **Evidence class:** source-verified.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `inputMarketQuote`, `placeInputOrder`, `inputAvailability`, `getInputSupplierReputationScore`, `shockFrequencyMultiplier`. Historical stage analysis above is retained.
