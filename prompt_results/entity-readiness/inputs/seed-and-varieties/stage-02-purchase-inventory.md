# Stage 2 — Purchase and inventory (`seed-* / variety ids`)

Seed purchase is source-live end to end: deposit, lead time, delivery lot, crop-identity gate and at-most-once seed consumption all have live callers.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Purchase | `placeInputOrder` (input-market.ts:534), `seedOrderDepositCents`, `seedOrderRefugeCheck` | source-verified | present |
| Lead/delivery/lot | `deliverDueInputOrders` (:985), unique lot id | source-verified | present |
| Integer quantity | order quantity validated as integer | source-verified | present |
| At-most-once consumption | seed lot consumed once at planting | source-verified | present |
| Crop identity gate | seed SKU crop must match planted crop | source-verified | present |

## Complete trace

- **Public tool/action:** `order_input` with a `seed-*` product id; planting consumes the resulting lot.
- **Registration/availability:** shared registry/availability/dispatcher chain.
- **Handler:** `placeInputOrder` debits deposit/cash and schedules delivery; `deliverDueInputOrders` materializes the lot at Night.
- **Engine mutation:** inventory lot with unique id; planting consumes quantity once.
- **Scheduler/Night caller:** input-market Night delivery; crop-completion planting path.
- **Persisted state/invariants:** `runTick` (tick.ts:80), `assertStateInvariants` (state/invariants.ts:115).
- **Observation/alert:** order status and inventory reads disclose lot quantity.
- **Ledger/NAV:** expense posted once; `postLedgerEntry` (ledger.ts:141), `computeNav` (scoring.ts:757).

## Related findings

None. This stage passes in current source.

## Resolved / now-fixed

Deposit, lead time, integer quantities, lot creation, crop-identity gate and at-most-once consumption were re-verified live and remain closed.

## Evidence class note

All claims **source-verified**; no runtime probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-zones.ts`, `fertilizer.ts`, `ledger.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
