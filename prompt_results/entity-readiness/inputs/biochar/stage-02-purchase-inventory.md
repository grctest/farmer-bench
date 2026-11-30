# Stage 2 — Purchase and inventory (`biochar`)

The SKU is orderable into inventory, but the application path debits cash directly and never consumes the lot; the prompt's purchase→inventory→application premise is absent.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Purchase tool | `placeInputOrder` (input-market.ts:534), `deliverDueInputOrders` (:985) | source-verified | present |
| Inventory lot | unique dated lot at delivery | source-verified | present |
| Application inventory read | none in `applySoilAmendment` (soil-amendments.ts:142-240) | source-verified | gap (F-02) |
| Cash debit | one balanced posting (:206-218) | source-verified | present |
| Rejected purchase | `INSUFFICIENT_FUNDS`, state unchanged (:186-188) | source-verified | present |

## Complete trace

- **Public tool/action:** `order_input` (biochar SKU) vs separate `apply_soil_amendment`.
- **Registration/availability:** shared registry/availability/dispatcher chain (tools/registry.ts:579,741,807,715; runner/dispatcher.ts:901).
- **Handler:** `placeInputOrder` charges and schedules; `applySoilAmendment` charges again on application and does not touch `state.inventory`.
- **Engine mutation:** order → inventory lot; application → field record + ledger.
- **Scheduler/Night caller:** `deliverDueInputOrders` at Night; Night agronomy consumes the record.
- **Persisted state/invariants:** `runTick` (tick.ts:80), `assertStateInvariants` (state/invariants.ts:115).
- **Observation/alert:** order status and `get_amendment_status` are independent reads.
- **Ledger/NAV:** two distinct expenses, no inventory drawdown.

## Related findings

F-02 (no inventory-consuming application path).

## Resolved / now-fixed

None. Lead-time, integer quantity and rejected-purchase non-posting re-verified as live.

## Evidence class note

All claims **source-verified**; no runtime probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `products.ts`, `schemas.ts`, `seed-populations.ts`, `agronomy.ts`, `crop-operations.ts`, `fertilizer.ts`. Open finding(s) carried here: `F-02`. No runtime provider or full suite was run.
