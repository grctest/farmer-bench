# Path: manure accrual and pit overflow

Scope: the herd manure pool, the Night storage fill, capacity overflow charging
and the overflow marks. Docs: `lat.md/environmental-systems.md#Manure storage
and valorization`, `lat.md/finance-night.md#Night and work-order wiring`.

## Accrual into the herd pool

- Herd manure accrues per livestock tick in
  `src/farmbench/engine/livestock.ts:330` (`manureKg = (group.manureKg ?? 0) +
  head * (update.manureKgPerHead ?? 0)`), with the tick rate being one quarter
  of the daily catalog rate: `manureKgPerHead: animal.daily_manure_kg_per_head /
  4` at `src/farmbench/engine/livestock-tick.ts:1634` (four ticks per day).
- The pool is read by `herdManureKg` (`src/farmbench/engine/manure-storage.ts:393`)
  and by `dailyManureKg` (`src/farmbench/engine/manure-storage.ts:527`), which
  uses the calibrated per-head baseline through `calibratedSpecies`
  (`src/farmbench/engine/manure-storage.ts:306`). The `status` action publishes
  both figures with separate estimator labels (`dailyGenerationKg` =
  `calibrated_per_head`, `nightFillKg` = `herd_pool_delta`) in
  `src/farmbench/tools/registry/manure-storage.ts:126`.
- Night fill uses the pool delta, not the per-head estimate:
  `const generation = manureReconciliation(state).fillKg` at
  `src/farmbench/engine/manure-storage.ts:567`, where `fillKg = max(0, herdKg -
  lastHerdKg)` (`src/farmbench/engine/manure-storage.ts:463`).

## Night tick wiring

`advanceManureStorageNight(next, ctx.clock, ctx.seed)` is invoked inside the
Night-only finance pass at `src/farmbench/engine/finance-system.ts:198`, after
settlement sweeps and before market rhythm. The function returns early when no
facility exists (`src/farmbench/engine/manure-storage.ts:563-564`), so the seam
is NAV-neutral until the farmer registers a pit.

## Registration (the "minimal pit")

`registerManureFacility` (`src/farmbench/engine/manure-storage.ts:342`):

- Rejects an unknown kind or non-finite/`<1` capacity or empty id with
  `VALIDATION_ERROR` (`:349-358`).
- Rejects a duplicate facility id with `ALREADY_CONTAINED` (`:360-362`).
- Rejects a 13th facility with `RECORD_CAP_EXCEEDED`
  (`MAX_MANURE_FACILITIES = 12`, `:110`, `:363-365`).
- Rejects insufficient cash with `INSUFFICIENT_FUNDS` (`:366-369`).
- On success debits `pay(..., 'storage')` and appends
  `{ id, kind, capacityKg, levelKg: 0, conditionPct: 100 }` plus an empty mass
  ledger (`:370-389`).
- Capacity is priced at `1.2c/kg` for a pit (`MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY`,
  `:317-323`); a 50,000 kg pit therefore costs 60,000 cents.

A "minimal pit for an oversized herd" is legal: nothing in registration ties
capacity to animal units. AU design capacity feeds the MMP authority separately
via `manureStorageAnimalUnits` (`lat.md/environmental-systems.md#Manure storage
and valorization`), not this gate.

## Night fill and overflow charge

In `advanceManureStorageNight` (`src/farmbench/engine/manure-storage.ts:558`):

1. Applications recorded today but not synchronously drawn are debited first
   (`drawdown = appliedTodayKg(...)`, `:568`; `drawManureFromStorage(..., 'applied')`,
   `:569`). Records stamped `storageDrawn` are skipped to avoid a double debit
   (`:538-555`).
2. Total headroom is summed across facilities (`:572-576`);
   `acceptedKg = min(generation, capacityHeadroomKg)` and
   `clampLossKg = generation - acceptedKg` (`:577-578`).
3. Each facility receives its headroom-proportional share and is clamped at
   capacity (`:579-588`).
4. When `clampLossKg > 0` and a facility is at capacity, the first overflow for
   that facility posts `MANURE_STORAGE_KINDS[kind].overflowFineCents`
   (`:589-598`) and appends a `MANURE_OVERFLOW` notice (`:599-615`).
5. The facility id is added to `manureOverflowMarks`; the mark is cleared only
   once the level falls to `capacity * (1 - 0.1)` or lower (`:617-622`,
   `MANURE_PROVISIONAL_FREEBOARD_PCT = 0.1` at `:1160`).
6. Ledger deltas record both `filledKg: generation` and `clampLossKg`
   (`:677-690`); the spilled mass is then removed from the herd pool
   (`removeManureFromPool(stored, clampLossKg)`, `:691`) and the reconciliation
   baseline is re-stamped (`:696-697`).

Overflow fines by kind (`:89-93`): pit 12,000c, lagoon 18,000c, stockpile
8,000c. The charge is posted to the `fines` ledger account through `pay`
(`:251-297`), so it reduces cash and NAV by the fine amount.

## Observed state changes (source-derived)

| Trigger | State change |
|---|---|
| register pit | cash `-capacityKg * 1.2c`; facility level 0; mass ledger zeroed |
| Night with pool delta | facility levels rise by accepted kg (headroom share) |
| first overflow night | cash `-overflowFineCents`; `MANURE_OVERFLOW` notice; mark set |
| later overflow nights | mark suppresses the charge; `clampLossKg` is removed from the pool with no further fine |
| level drops to <= 90% | mark cleared, so a later overflow is charged again |

## Assessment

- Daily mass accrual is real (`dailyManureKg` and the pool delta read the same
  per-head authority; `advanceManureStorageNight` runs on Night).
- Crossing capacity posts the overflow charge once per full episode, not
  indefinitely, which matches the prompt's "exactly once per trigger".
- A full pit is not free: the first episode is fined. Subsequent nights of
  continuing overflow are uncharged until the level is drawn below 90%
  (`findings-and-fixes.md` F5, informational).
- Rejection codes for the registration path: `VALIDATION_ERROR`,
  `ALREADY_CONTAINED`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`.

Runtime behaviour not re-probed.
