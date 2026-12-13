# Path: mass conservation and single-writer debits

Scope: the storage invariants that must reject a double debit or a mass mint on
haul/apply/compost. Docs: `lat.md/invariants.md#Sensing, water, waste, manure`.

## Two validators

1. `assertManureStorageState` - `src/farmbench/engine/state/invariants-extra.ts:1251`.
   Checks haul years/ids, collection caps (`MAX_MANURE_HAULS` per year and in
   total, `:1274-1277`), the non-negative `manureStorageLastHerdKg` snapshot
   (`:1281-1289`), unique facility ids (`:1290-1293`), overflow marks that name
   live facilities and are unique (`:1294-1301`), facility field ranges
   (`:1302-1314`), windrow shape (`:1315-1331`), windrow feedstock <= ledger
   windrow feed + 1 kg (`:1332-1343`) and haul record shape (`:1344-1354`).
2. `assertManureStorageMassConservation` -
   `src/farmbench/engine/state/manure-invariants.ts:322`, reached from the hub at
   `src/farmbench/engine/state/invariants.ts:195`. With a storage seam and mass
   ledger it requires
   `sum(levelKg) == filledKg - appliedKg - hauledKg - windrowFeedKg - clampLossKg`
   within 1 kg (`:326-342`), caps collections (`:343-350`) and reconciles
   windrow feedstock (`:351-360`). It returns early when either the storage or
   the ledger is absent (`:323-325`).

## Why a double debit is rejected

- Application records drawn synchronously are stamped `storageDrawn`; the Night
  pass skips them (`appliedTodayKg`, `src/farmbench/engine/manure-storage.ts:538-555`)
  so the same kilograms are not debited twice.
- `drawManureFromStorage` records exactly the drawn kilograms
  (`drawnKg = requestedKg - remainingKg`) into the mass ledger
  (`src/farmbench/engine/manure-storage.ts:494-504`), never more than the
  facilities contained (`:482-486`).
- `haulManure` draws the pool and the facility together and records the haul in
  the ledger via `drawManureFromStorage(..., 'hauled', facilityId)`
  (`src/farmbench/engine/manure-storage.ts:801-810`); the sale lot is minted
  with `valueCents: 0` and `saleSettled: true` (`:833-847`) so a later bulk sale
  cannot pay the same lot twice.
- The Night fill records `filledKg: generation` and `clampLossKg` together
  (`:677-690`), which keeps the conservation identity exact even though only
  `acceptedKg` enters the facilities.

## Rejection codes on the draw paths

- `haulManure` (`src/farmbench/engine/manure-storage.ts:746`): `NOT_FOUND`
  (unknown facility, `:760-762`), `VALIDATION_ERROR` (non-integer kg, negative
  distance or price, `:763-776`), `INSUFFICIENT_INVENTORY` (`kg > facility.levelKg`,
  `:768-770`), `RECORD_CAP_EXCEEDED` (24 hauls this crop year, `:777-780`),
  `INSUFFICIENT_FUNDS` (freight exceeds cash plus revenue, `:784-786`).
- `registerManureFacility`: see `manure-accrual-and-overflow.md`.

## Findings

- F3 (low): the facility shape check accepts non-finite values because it uses
  comparisons only - `capacityKg < 1`, `levelKg < 0`, `levelKg > capacityKg`,
  `conditionPct < 0 || > 100` are all false for `NaN`
  (`src/farmbench/engine/state/invariants-extra.ts:1304-1310`). If no mass ledger
  exists the conservation check returns early
  (`src/farmbench/engine/state/manure-invariants.ts:325`), so a persisted `NaN`
  level would survive both validators. Every current writer validates
  finiteness, so this is defence-in-depth only.
- F4 (low): mass conservation is skipped when `massLedger` is absent
  (`src/farmbench/engine/state/manure-invariants.ts:323-325`). The registration
  path always seeds a ledger (`src/farmbench/engine/manure-storage.ts:386`), so
  the gap only matters for hand-written or migrated state.

No double-debit or mass-mint path was found in the current writers: each draw
kind increments exactly one ledger counter and the conservation identity spans
all of them.

Runtime behaviour not re-probed.
