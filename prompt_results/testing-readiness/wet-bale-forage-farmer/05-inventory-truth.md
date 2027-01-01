# Inventory truth

## Scope

Quantity and quality must be integer-safe and conserved after the loss.

## Sources

- `lat.md/crops.md#Forage enterprise` — the provenance lot and ordinary `hay` inventory lot are one seam; `assertForageState` validates it.
- `src/farmbench/engine/forage.ts#advanceForageNight` — spoilage and combustion writes.
- `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` — prorated quantity/value removal.
- `src/farmbench/engine/state/invariants-extra.ts#assertForageState` — lot/inventory validation.
- `src/farmbench/engine/ledger.ts#postLedgerEntry` — balanced loss postings.

## Observed (seed `1`)

Dry 16% case, after 90 nights:

- provenance `quantityKg` = 18,987 → 16,882; inventory `quantity` = 16,882 (equal).
- inventory `valueCents` shrinks with quantity via `consumeInventoryQuantity`
  (round-reduction on the book value); the provenance `valueCentsPerKg` stays 18.
- Every night with a loss posts one balanced ledger entry: `losses` debit /
  `inventory` credit of `round(lossKg × valueCentsPerKg)`.
- After 180 nights: field `quantityKg` = `invQty` = 15,010; barn = 18,447.

Wet 20% case, after 90 nights:

- field `quantityKg` = `invQty` = 38; barn = 40; both integers.
- combustion `burnedKg` is floored and capped (`min(floor(remainingKg), floor(held.quantity), floor(lot.quantityKg × share))`), so a lot can never go negative or overdraw its row.
- ledger postings: 49 field / 31 barn for spoilage before combustion; 74/52 total after 90 nights.
- `assertStateInvariants` passed on the field and barn states at day 30 and day 90.
- `sell_forage` on the spoiled field lot settled 38 kg for 494 c (= 38 × 13 c/kg book value),
  leaving the provenance lot synced.

## Representation / conservation caveats

- `assertForageState` requires `Number.isFinite(item.quantityKg)` but does **not** assert
  `Number.isSafeInteger` or equality with the backing inventory quantity; the latter is
  reconciled only when `advanceForageNight` next runs.
- `consumeStoredForage` (livestock ration) reduces a hay/silage inventory row without
  updating the provenance lot; the next Night pass reconciles `trackedKg = min(lot, held)`.
  No invariant failure was observed, but the seam can be temporarily stale between feeding
  and the Night close.

## Status

- Evidence class: `runtime-probed` (seed `1`) plus `source-verified`
- Outcome: **enforced in observed runs** — quantities and cents stay integer-safe and
  conserved, invariants pass; the invariant does not yet assert provenance↔inventory
  equality (finding F-05).


**Post-fix (2026-12-31):** *enforced* — `assertForageState` now requires an integer
`quantityKg` and equality with the backing inventory row, and `syncForageProvenance`
reconciles a provenance lot right after a ration draw.
