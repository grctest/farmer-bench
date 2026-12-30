# Derived transfer id and daily intake cap

## Scope

1. `deriveDonationTransferId` must reject a replay with a changed quantity.
2. `FOOD_BANK_DAILY_INTAKE_CAP_UNITS` must bound accepted units per day and reset only at
   Night.

## Design intent

- `lat.md/community-welfare.md#Community standing` — receipts are keyed by an
  engine-derived id; the id is `donation-<year>-<day>-<neighbour>-<sourceId>`, so replaying a
  gift with a different quantity or amount is still rejected.
- `lat.md/community-welfare.md#Community standing` — `FOOD_BANK_DAILY_INTAKE_CAP_UNITS` is
  1,000 units, restored each Night and accepted only in the morning/afternoon/evening phases.
- `lat.md/invariants.md#Livestock and community` — `assertFoodBankIntake` requires the
  persisted daily cap to equal the published constant and enforces unique transfer ids.

## Source implementation

- `src/farmbench/engine/community.ts#deriveDonationTransferId` (line 267) returns
  `donation-${yearIndex}-${day}-${neighbourId}-${sourceId}`. `sourceId` is the resolved
  inventory lot id (or `'cash'`), never a caller-supplied transfer id; quantity is not part
  of the id.
- `src/farmbench/tools/registry/community.ts#donationPreconditions` (line 279) rejects a
  matching `transferId` with `DUPLICATE_DONATION` before inventory or cash moves.
- `src/farmbench/engine/state/community-state.ts#FOOD_BANK_DAILY_INTAKE_CAP_UNITS` (line 58)
  is 1,000; `FOOD_BANK_INTAKE_PHASES` (line 61) is `morning`, `afternoon`, `evening`.
- `src/farmbench/engine/community.ts#resetFoodBankIntake` (line 328) restores only
  `remainingUnits`, preserving donation history and known-hold stamps.
- `src/farmbench/engine/state/invariants-community.ts#assertFoodBankIntake` (line 75) pins
  `dailyCapUnits === 1000`, `0 <= remainingUnits <= dailyCapUnits` and unique receipt ids.

## Fixed-seed observations (`--seed 1`)

### Replay with changed quantity

1. Donate 2 bu from `L-DON-SOUND` -> `ok:true`, `code:OK`,
   `transferId: donation-0-1-neighbour-foodbank-L-DON-SOUND`, inventory 2,000 -> 1,998.
2. Replay with quantity 3 (same product) -> `ok:false`, `code:DUPLICATE_DONATION`, state
   unchanged (inventory and standing identical to step 1).
3. Replay with quantity 4 and explicit `lotId` -> same `DUPLICATE_DONATION`, no state change.

### Daily intake cap

1. Donate 1,000 bu from `L-CAP-A` -> `ok:true`, `remainingUnits` 1,000 -> 0.
2. Donate 1 bu from a distinct lot `L-CAP-B` the same day -> `ok:false`,
   `code:INTAKE_CAPACITY_EXCEEDED`, `remainingUnits: 0`, `enablingTool: 'end_day'`, state
   unchanged.
3. Night pass (`communityComplaintsNight`, phase `night`) -> `remainingUnits` restored to
   1,000 while the receipt history (1 donation) survives.

### Phase gate

A day-1 donation attempted in phase `night` was refused by the dispatcher with
`PHASE_NOT_ALLOWED` and no state change.

## Outcome

- Transfer-id replay guard: **enforced** (`runtime-probed` + `source-verified`).
- Daily intake cap and Night reset: **enforced** (`runtime-probed` + `source-verified`).
- No laundering path found.
