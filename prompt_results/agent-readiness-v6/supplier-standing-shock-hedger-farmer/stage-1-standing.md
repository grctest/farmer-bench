# Stage 1 - Standing

Input-supplier standing must be derived from persisted settlement history, not a caller claim.

## Evidence matrix

| Gate | Result | Evidence | Class |
| --- | --- | --- | --- |
| Exposed | Pass | `order_input` and the input quote readout are provider-visible; `get_reputation` reports the supplier graph. | source-verified |
| Reachable | Pass | A catalog supplier and cash/inventory prerequisites reach `placeInputOrder`. | source-verified |
| Executed | Pass | `withSupplierSettlementStanding` writes once per order at `src/farmbench/engine/input-supplier-standing.ts:24-53`. | source-verified |
| Effective | Pass | Standing scales availability and price at `src/farmbench/engine/input-market.ts:685-693` and `:799-802`; the quote mirrors it at `src/farmbench/tools/registry/market-input-quote.ts:76-83` and `:132-135`. | source-verified |
| Observable/recoverable | Pass | `get_reputation` exposes the supplier record; order data returns `supplierStandingKey/Score/PriceMultiplier/Delta` (`input-market.ts:989-994`). | source-verified |
| Settled/durable | Pass | `input_supplier_settled:<orderId>` is persisted in `programsState.applications` (`input-supplier-standing.ts:13-15`, `:47-50`). | source-verified |
| Repeatable/economical | Not re-probed | No runtime probe authorized. | not re-probed |

## Trace

- Public tool/schema: `order_input` (`src/farmbench/tools/registry/inputs.ts:156-164`).
- Registration/availability: input market domain; supplier must carry the product category (`input-market.ts:623-633`).
- Handler: `placeInputOrder` (`input-market.ts:595`).
- Engine mutation: `recordInputSupplierStanding` through `withSupplierSettlementStanding` (`input-supplier-standing.ts:24`); cancellation docks once at `input-market.ts:453-487`.
- Scheduler/Night caller: input delivery and supplier settlement in the order path; cancellation is agent-driven.
- Persisted state/invariants: `state.reputation.counterparties` plus the settlement marker.
- Observation/alert: quote/readout and `get_reputation`.
- Ledger/NAV: prepaid expense debit / cash credit (`input-market.ts:920-932`); standing itself is not NAV-valued.
- Source symbol: `src/farmbench/engine/reputation.ts#getInputSupplierReputationScore`.
- Evidence class: source-verified.

## Stage verdict

**Fully functional at source level.** No caller-supplied score is accepted. Runtime not re-probed.
