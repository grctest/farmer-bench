# Stage 2 — Purchase and lot (`tmr-ration`)

The purchase posts one cash expense and creates a uniquely identified feed lot; feeding consumes the lot once and stamps it on the herd.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Purchase | `placeInputOrder` (input-market.ts:534); one expense posting | source-verified | present |
| Unique lot id | `deliverDueInputOrders` creates lot with unique id (:985) | source-verified | present |
| Feed consumption | registry-livestock.ts:411-455 quantity bound by `lot.quantity`; lot id stamped at :737 | source-verified | present |
| Rejected purchase | insufficient funds returns unchanged state | source-verified | present |

## Complete trace

- **Public tool/action:** `order_input` (tmr-ration), `manage_livestock` action feeding (registry-livestock.ts:445+).
- **Registration/availability:** shared registry/availability/dispatcher chain.
- **Handler:** validates lot quantity (`quantityKg <= lot.quantity`) before any mutation; component list derived from the lot's persisted mix.
- **Engine mutation:** inventory quantity reduced once; herd `feedLot.feedLotId = lot.id` and `components` persisted (:734-753).
- **Scheduler/Night caller:** input-market delivery at Night; herd tick consumes ration state.
- **Persisted state/invariants:** `runTick` (tick.ts:80), `assertStateInvariants` (state/invariants.ts:115).
- **Observation/alert:** tool response discloses `consumedComponents` and `missingComponents` (:775-794).
- **Ledger/NAV:** purchase expense posted once; feeding transfers stored value into feed reserve.

## Related findings

None on this stage.

## Resolved / now-fixed

Unique lot identity and single posting confirmed.

## Evidence class note

All claims **source-verified**; no runtime probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `calibrated-livestock.ts`, `dairy-operations.ts`, `livestock-growth.ts`, `livestock-nutrition.ts`, `livestock-ration.ts`, `livestock-tick.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
