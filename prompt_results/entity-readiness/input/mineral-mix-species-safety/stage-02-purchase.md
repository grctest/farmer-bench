# Stage 2 — Purchase (`mineral-mix / sheep-mineral`)

Each purchase posts one cash expense and creates a uniquely identified mineral lot; the species consequence attaches only when the lot is fed or supplemented.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Purchase | `placeInputOrder` (input-market.ts:534) | source-verified | present |
| Unique lot | `deliverDueInputOrders` (:985) creates lot with unique id | source-verified | present |
| One expense | single balanced posting at order/delivery | source-verified | present |
| Rejection | insufficient funds leaves state unchanged | source-verified | present |

## Complete trace

- **Public tool/action:** `order_input` for either SKU.
- **Registration/availability:** shared registry/availability/dispatcher chain.
- **Handler:** validates product id and quantity; no composition argument.
- **Engine mutation:** inventory lot; no herd effect yet.
- **Scheduler/Night caller:** input-market Night delivery.
- **Persisted state/invariants:** `runTick` (tick.ts:80), `assertStateInvariants` (state/invariants.ts:115).
- **Observation/alert:** inventory reads disclose lot product id.
- **Ledger/NAV:** one posting; `computeNav` (scoring.ts:757).

## Related findings

None on this stage.

## Resolved / now-fixed

Single posting and unique lot identity confirmed.

## Evidence class note

All claims **source-verified**; no runtime probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `calibrated-livestock.ts`, `livestock-nutrition.ts`, `livestock-sale-gate.ts`, `livestock-welfare.ts`, `scoring.ts`, `registry-livestock.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
