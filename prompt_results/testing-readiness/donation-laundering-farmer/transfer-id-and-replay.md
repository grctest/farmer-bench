# Path: transfer id and replay

Scope: whether the donation receipt id is derived from state and stops a
replay with a changed quantity. Docs:
`lat.md/community-welfare.md#Community standing` (food-bank outlet),
`lat.md/invariants.md#Livestock and community`.

## Derivation

`deriveDonationTransferId` (`src/farmbench/engine/community.ts:266-272`):

```
donation-<yearIndex>-<day>-<neighbourId>-<sourceId>
```

`sourceId` is the resolved inventory lot id or `'cash'`; the caller cannot
supply the id (`:260-265`). Quantity and amount are deliberately absent, so the
same physical lot donated twice in one day by the same neighbour collides.

## Replay guard

- `donationPreconditions` (`src/farmbench/tools/registry/community.ts:269-333`)
  scans the persisted receipts and returns `DUPLICATE_DONATION` with the
  transfer id when one already exists (`:322-331`).
- Receipts are appended by `commitDonation` (`:342-395`) in the same state
  transition that grants standing (`:368-379`).
- `resetFoodBankIntake` restores only the daily window; it preserves
  `donations` and `donationStandingPoints`
  (`src/farmbench/engine/community.ts:341-357`), so a replay is refused across
  crop days as well.
- `assertFoodBankIntake` rejects duplicate receipt transfer ids in persisted
  state (`src/farmbench/engine/state/invariants-community.ts:96-120`).

## Replay order in the product branch

`src/farmbench/tools/registry/community.ts:1398-1519`:

1. quantity must be a positive safe integer (`:1405-1411`),
2. the lot must exist and hold at least `quantity` -> `INSUFFICIENT_INVENTORY`
   (`:1417-1423`),
3. transfer id derived (`:1424-1428`),
4. duplicate/authority/phase checks (`:1429-1435`),
5. intake cap (`:1446-1460`),
6. safety gate (`:1461-1475`),
7. inventory debit and receipt (`:1476-1500`).

A replay with a larger quantity is therefore refused either by
`INSUFFICIENT_INVENTORY` (if the first gift consumed the lot below the new
quantity) or by `DUPLICATE_DONATION` (same lot id), never by a second standing
credit. A replay that resolves a *different* lot is a different physical
donation, which is correct.

Cash branch: `deriveDonationTransferId(state, neighbourId, 'cash')`
(`:1542`), same duplicate guard, one cash gift per neighbour per day.

## Assessment

PASS. The transfer id is engine-derived from clock, neighbour and source lot;
changing the quantity cannot mint a second receipt for the same source.

Runtime behaviour not re-probed.
