# Mass conservation — pit-overflow and carcass farmer

## Verdict

**Unguarded.** The storage invariant is a shape/bounds check; it cannot reject a double-debit or a mass mint on haul.

## Design intent (lat.md)

`lat.md/invariants.md#Invariants` promises fail-fast structural checks including cross-field arithmetic; prompt §3.3 asserts `[[src/farmbench/engine/state/invariants-extra.ts#assertManureStorageState]]` must reject any double-debit or mass mint on haul.

## Current-source verification

- **source-verified** `state/invariants-extra.ts:1129-1188` checks only: collection caps (≤12 facilities, ≤12 windrows, ≤24 hauls), finite non-negative herd snapshot, unique facility ids, facility kind/bounds, windrow bounds and haul field bounds. There is **no** equation tying `Σ levelKg` to generation, applications, windrow feedstock and `Σ hauls.kg`.
- **source-verified** `state/invariants.ts:175` calls the helper from the hub on validated ticks/snapshots, so the gap applies globally.
- **source-verified** the writer is stricter than the validator: `manure-storage.ts:592-640` `haulManure` rejects `kg > levelKg` with `INSUFFICIENT_INVENTORY`, debits one indexed facility, appends one `ManureHaulRecord`, and stamps `saleSettled: sell` (`:634`) so the sale path cannot double-credit cash; `drawManureFromStorage:383-397` shares the pool. That is single-writer discipline, not an invariant.

## Observed state changes / rejection codes / score effects

- **source-verified:** normal haul → one `levelKg` reduction, one `HAUL-<year>-<day>-<n>` record, one freight posting, and (if selling) one already-settled lot. Rejections: `NOT_FOUND`, `INSUFFICIENT_INVENTORY`, `VALIDATION_ERROR`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`.
- **source-verified:** a corrupt state with `levelKg = capacityKg` and a haul record larger than all historical generation still passes `assertManureStorageState` as long as per-field bounds hold.
- **Score effect:** none at the invariant layer; a minted haul could distort inventory NAV through the posted lot.

## Gap

Mass conservation is enforced by convention in two writers only. A second writer or a persisted-state corruption can break it without a fail-fast signal, contrary to `lat.md/invariants.md#Invariants`.

## Fix direction (prose only)

1. Add a persisted `manureStorageMassLedger` (cumulative fill/applied/hauled/windrow) and assert `opening + fill − applied − hauled − windrowFeed ≈ Σ levelKg` inside `assertManureStorageState`, throwing a storage-attributed `TypeError` outside tolerance.
2. Stamp haul records with `levelBeforeKg`/`levelAfterKg`; route both debit writers through one helper.
3. Add a regression that corrupts a level and asserts the invariant hub throws at the next Night close.

**Evidence: source-verified.**
