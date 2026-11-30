# Stage 2 — Purchase and inventory (`crop protection SKUs`)

Spray SKUs are ordered into inventory through `order_input`; a spray work order requires the SKU in inventory and debits it at settlement, with a rejected booking posting nothing.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Purchase tool | `placeInputOrder` (input-market.ts:534), `deliverDueInputOrders` (:985) | source-verified | present |
| Inventory prerequisite | `spray_field` requires product in inventory (registry/field-work.ts:218) | source-verified | present |
| Inventory debit at settlement | `applySprayWorkOrder` core consumes chemical | source-verified | present |
| Duplicate guard | `duplicateSprayForField` (:251-268) | source-verified | present |
| Rejected booking | specific code, unchanged state (:227-269) | source-verified | present |

## Complete trace

- **Public tool/action:** `order_input`, `spray_field`.
- **Registration/availability:** shared registry/availability/dispatcher chain; work order may be `QUEUED` with `activate_work_order` path.
- **Handler:** booking checks stock, label rate, threshold, duplicate; settlement debits inventory and writes residue.
- **Engine mutation:** inventory lot quantity reduced once; work order completed.
- **Scheduler/Night caller:** scheduler activates queued orders; `applySprayWorkOrder` runs at completion (crop-completion.ts:1449).
- **Persisted state/invariants:** `runTick` (tick.ts:80), `assertStateInvariants` (state/invariants.ts:115).
- **Observation/alert:** work-order status and scouting disclose pending/applied passes.
- **Ledger/NAV:** input purchase posts its own expense; spray consumes stored value once.

## Related findings

None. This stage passes in current source.

## Resolved / now-fixed

Label-rate, duplicate and stock gates re-verified live.

## Evidence class note

All claims **source-verified**; no runtime probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `LABEL_RATE_EXCEEDED`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
