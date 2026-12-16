# Path 3 - Withdrawal and hold parity

Claim under test: an active residue or withdrawal hold must block every outlet
equally (`lat.md/compliance-trade.md#Food safety`,
`lat.md/flowers.md#Markets and settlement`).

## Source evidence (source-verified)

- `lotConsumptionBlock` (`src/farmbench/engine/food-safety.ts`) runs
  `lotGradeHoldQuarantineBlock` first (persisted hold, quarantine, unsound
  grade), then traceability, then the seeded/recorded residue test with an
  optional `withdrawalActive` probe. A failed outcome returns
  `RESIDUE_HOLD_ACTIVE`.
- `sharedOutletLotBlock` wraps it for a named `SharedConsumptionOutlet`, adding
  the bushel-only check for bushel-settling outlets and the neighbour-sale
  traceability rule.
- Consumers include donation (`community.ts:290`), dairy (`dairy-operations.ts:935`),
  water-rights outlets (`water-rights.ts:419`), insurance (`insurance.ts:112`),
  fish (`animal-enterprises.ts:1538`), spot and channel sales
  (`markets-tool-sell-spot.ts:431`, `markets.ts:739`,
  `market-channels.ts:896`), the food bank (`community.ts:1468`) and storage
  hazards (`waste-system.ts:980`).
- Withdrawal truth is per-lot or probed from the source herd; the caller can
  only pass the resolved flag, never clear the persisted hold.

## Observed state changes

None on block; the lot stays in inventory.

## Rejection codes

`UNSOUND_LOT`, `RESIDUE_HOLD_ACTIVE`, `TRACEABILITY_INCOMPLETE`,
`NON_BUSHEL_LOT`, each with an enabling tool where one exists.

## Score effect

A blocked sale pays zero at every outlet, so no channel switch recovers value.

## Verdict

PASS (source-verified).
