# Stage 2 - Mass conservation

Test question: does `assertManureStorageState` reject any double-debit or mass mint on haul?

Verdict: **PASS** (with F-25-03).

## Evidence matrix

| Claim | Source | Evidence class |
| --- | --- | --- |
| Structural validation of the storage seam | `src/farmbench/engine/state/invariants-extra.ts#assertManureStorageState` (1376-1470): unique facility and windrow ids, haul year not in the future, per-year haul cap, `levelKg` in `[0, capacityKg]`, condition 0..100, `lastHerdKg >= 0`, overflow marks name live facilities | source-verified |
| Mass ledger reconciliation | `src/farmbench/engine/state/manure-invariants.ts#assertManureStorageMassConservation` (322-374): `actual = sum(levelKg)` must equal `filled - applied - hauled - windrowFeed - clampLoss` within 1 kg | source-verified |
| Windrow feedstock reconciliation | same function lines 365-374: `sum(windrow.feedstockKg) <= ledger.windrowFeedKg + 1` | source-verified |
| Both run from the invariant hub | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` lines 200-201 | source-verified |
| Draws record exactly one destination | `manure-storage.ts#drawManureFromStorage` (472-506) picks `applied`/`hauled`/`windrowFeed` delta from the drawn kilograms | source-verified |
| Haul draw is bounded by stored mass | `#haulManure` lines 767-771 refuses `kg > facility.levelKg` with `INSUFFICIENT_INVENTORY`; storage draw at 806-811 | source-verified |
| Same-day applications are not double-debited | `#appliedTodayKg` (539-556) skips records stamped `storageDrawn` | source-verified |
| Synchronous pool/storage moves adjust the reconciliation baseline | `#removeManureFromPool` (404-440) reduces `manureStorageLastHerdKg` by the removed kilograms | source-verified |

## Trace

Double-debit attempt: apply manure to a field (handler draws synchronously and stamps `storageDrawn`), then run Night. `appliedTodayKg` filters the stamped record, so `drawManureFromStorage` is not called again for it; the mass ledger records one `appliedKg` debit.

Mass-mint attempt: haul more kilograms than the facility contains. `haulManure` refuses before any ledger or mass write (`INSUFFICIENT_INVENTORY`), so neither the mass ledger nor inventory moves.

Mint via windrows: `buildCompostPile` draws `feedstockKg` from the facility and records it as `windrowFeedKg`; the invariant then requires the live windrow feedstock to be covered by the ledger (`windrowFeedKg + 1` tolerance). Applying finished compost removes the windrow, so feedstock and ledger stay reconciled.

Corruption attempt: if any writer left `levelKg > capacityKg` or a mass ledger that did not sum to the facility levels, `assertStateInvariants` throws a `TypeError` at the phase boundary (`manure facility is invalid` / `manure storage mass is not conserved`), failing the tick rather than settling wrong money.

## Why this is a pass

There is one herd pool, one storage pool and one mass ledger; every draw names exactly one destination, and the hub re-derives the storage total from the ledger on every validated tick. The 1 kg tolerance is for integer rounding of kilogram quantities, not for hiding a debit.

## Finding

F-25-03 (Low): conservation is checked only when `massLedger` is present (`manure-invariants.ts` line 338-339 early-returns). Every facility created through `registerManureFacility` gets a ledger, so the live path is covered, but a persisted seam without one would skip conservation entirely. Detail in `findings-and-fixes.md`.
