# Stage 2: Ordering — seed-supply-refuge-farmer

## Stage verdict

Fully functional

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | Single `order_input`/`cancel_input_order` with aliases | source-verified |
| Reachable | Cash, supplier, variety, delivery, phase locks | source-verified |
| Executed | `placeInputOrder` posts full prepaid + deposit | source-verified |
| Effective | Partial fills, refunds, persisted scheduled delivery | source-verified |
| Observable | Order id/details returned | source-verified |
| Settled | Double-entry ledger; cash from ledger | source-verified |
| Repeatable | Unique order ids; cancellation refunds | source-verified |

## Trace (source-verified)

`placeInputOrder` charges the full prepaid total with the seed deposit/restocking share, honours engine-derived partial fills (no caller stock override, SS-04 closed), and `deliverDueInputOrders` schedules next-morning delivery; cancellation refunds through `cancelInputOrder`.

## Positive path

An early full-price order schedules delivery and persists stock.

## Negative / guard path

A cancelled order refunds once; an over-cap order is refused.

## Exact source symbols

- `engine/input-market.ts#placeInputOrder#supplierOrderFill#seedOrderDepositCents#deliverDueInputOrders#cancelInputOrder`
- `tools/registry/inputs.ts#inputsToolEntries`

## Stage finding

- None.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/emergency-response.ts#REPLANT_SEED_UNITS`, `src/farmbench/engine/emergency-response.ts#REPLANT_YIELD_FACTOR`.
Changed files: `src/farmbench/engine/systems.ts`, `src/farmbench/engine/emergency-response.ts`, `src/farmbench/tools/registry-work-order-planting.ts`, `src/farmbench/engine/agronomy.ts`. Historical stage analysis above is retained; no runtime probe was run.
