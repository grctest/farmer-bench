# Stage 2 — Purchase and inventory (`compost`)

The SKU can be ordered into inventory through `order_input`, but the application path debits cash directly and never consumes that lot, so the prompt's purchase→inventory→application premise does not exist for this input.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Purchase tool | `placeInputOrder` (engine/input-market.ts:534), `deliverDueInputOrders` (:985) | source-verified | present |
| Inventory lot | inventory lots created at due delivery with unique id | source-verified | present |
| Application inventory read | `applySoilAmendment` (soil-amendments.ts:142-240) reads only `state.finance.cashCents`, never `state.inventory` | source-verified | gap (F-02) |
| Cash debit | one balanced ledger posting (:206-218) | source-verified | present |
| Rejected purchase | insufficient funds returns `INSUFFICIENT_FUNDS` with state unchanged (:186-188) | source-verified | present |

## Complete trace

- **Public tool/action:** `order_input` with product id `compost` creates a dated order; `apply_soil_amendment` is a separate cash-charging action.
- **Registration/availability:** both are single registry entries exposed by `providerVisibleTools`/`exportToolSchemas` and gated by `availableToolsForState` (tools/registry.ts:741,807,715).
- **Handler:** `placeInputOrder` debits at order/lead-time terms; `applySoilAmendment` checks field, id, record cap, duplicate stamp, stacking and cash only.
- **Engine mutation:** order → scheduled delivery → inventory lot; application → ledger + field record. No lot quantity is reduced by application.
- **Scheduler/Night caller:** `deliverDueInputOrders` in the Night pass; Night agronomy consumes the field record.
- **Persisted state/invariants:** inventory quantity and cash survive `runTick` (tick.ts:80); `assertStateInvariants` (state/invariants.ts:115).
- **Observation/alert:** order status and `get_amendment_status` disclose the two independent states.
- **Ledger/NAV:** purchase posts its own expense; application posts a second fertilizer/cash expense. Nothing double-posts, but the inventory lot is never drawn down.

## Related findings

F-02 (catalog SKU has no inventory-consuming application path).

## Resolved / now-fixed

None newly resolved. Lead-time, integer quantity and rejected-purchase non-posting were re-verified as live and remain closed.

## Evidence class note

All claims **source-verified**; no runtime probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-operations.ts`, `fertilizer.ts`, `ledger.ts`. Open finding(s) carried here: `F-02`. No runtime provider or full suite was run.
