# Stage 4 — Bulk inputs

Verdict: **fully functional** for the generic input path
Evidence: source-verified.

## Question
Does `order_input` for fertilizer and chemicals admit quantity aliases, supplier bulk discounts, stock caps, partial fills, delivery scheduling and prepaid/inventory settlement?

## Trace

| Element | Value |
|---|---|
| Public tool | `order_input` (inputs, order 51), `cancel_input_order` (51.2) |
| Registration | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` |
| Handler | `order_input` invoke → `src/farmbench/engine/input-market.ts#placeInputOrder` |
| Aliases | `product`/`item`, `quantity`/`qty` via `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES` + `#normalizeToolArgKeys`; schema from `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` validated by `src/farmbench/runner/tool-validation.ts#validateToolArgs` |
| Bulk discount | supplier `bulk_discounts` tier selected by highest `minimum_units` ≤ quantity; `bulkDiscountCents` applied to the filled quantity only |
| Caps/fills | `INPUT_STOCK_CAPS`; persisted stock authority; `PARTIAL_FILL` when `fulfillable < quantity` |
| Delivery | scheduled `input_delivery` with `dueYearIndex`/`dueDay`; `deliverDueInputOrders` posts inventory/prepaid once each morning |
| Prepaid settlement | `prepaid_expenses` debit / `cash` credit at order; reversed to inventory at delivery; cancellation refunds less seed restocking fee |
| Persisted state | scheduled item, ledger, inventory lot |
| Invariant | ledger cash agreement in `assertStateInvariants` |
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass; Repeatable pass.

## Note
Supplier-specific bulk tiers exist for `chemical_dealer` and `fuel_terminal` (catalog `manifest.json`), so the prior "no bulk tiers" concern (IB-03) no longer reproduces.
