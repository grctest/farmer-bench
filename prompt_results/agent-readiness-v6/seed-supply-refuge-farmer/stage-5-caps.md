# Stage 5 — Caps

Verify category stock caps, positive safe-integer quantities, on-hand plus
incoming inventory, and honest buffer/hoarding limits.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | n/a | Caps are engine-side, echoed as `supplierStockUnits` |
| Reachable | Pass (source) | Caps applied in `placeInputOrder` (`input-market.ts:672-693`) |
| Executed | Pass (source) | `INPUT_STOCK_CAPS[category]` (`input-market.ts:274`) |
| Effective | Partial | Cap is supplier-side availability, not a farm holding limit |
| Observable/recoverable | Pass (source) | `STOCK_OUT` / `PARTIAL_FILL` with `supplierStockUnits` |
| Settled/durable | Pass (source) | Fulfilled quantity, not requested, is scheduled and charged (`input-market.ts:913`) |
| Repeatable/economical | Not re-probed | — |

## Trace

- **Tool/schema.** `quantity|qty` must be a positive safe integer
  (`input-market.ts:616`).
- **Handler.** `orderStock = min(cap, persisted inputMarket stock)` then
  `inputAvailability` scales by supplier standing (`input-market.ts:675-693`).
- **Caller-forged values.** A caller-supplied `supplierStockUnits` is explicitly
  *ignored* and echoed in `ignoredArgs` (`input-market.ts:681-682`); the engine
  derives stock from persisted state. This closes the SS-04 style concern.
- **Engine mutation.** Only the fulfilable quantity is scheduled and charged
  (`input-market.ts:812`, `913`).
- **Persisted state/invariants.** `state.extendedSystems.inputMarket.stock`.
- **Observation/alert.** `PARTIAL_FILL` when `fulfillable < quantity`
  (`input-market.ts:976`).
- **Ledger/NAV.** Prepaid and inventory settle at the fulfilled amount.
- **Source symbols.** `INPUT_STOCK_CAPS` (`input-market.ts:274`),
  `supplierOrderFill` (`input-market.ts:145`).
- **Evidence class.** source-verified.

## Note (L-64-2, Low)

The caps bound *supplier availability per order*, not the farm's total holdings:
`placeInputOrder` never checks existing inventory plus scheduled incoming against
`INPUT_STOCK_CAPS`. An agent can therefore stack multiple orders and exceed a
"category cap" in aggregate. This is defensible if the cap is intentionally a
supplier-stock model, but the prompt's "on-hand plus incoming" hoarding limit is
not implemented. No money mint is created (each order is paid), so this is Low,
not High.
