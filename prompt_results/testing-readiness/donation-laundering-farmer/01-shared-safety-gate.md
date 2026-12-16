# Shared safety gate at the donation boundary

Covers `lat.md/compliance-trade.md#Food safety` (committed-artifact) against source
(source-verified).

## The gate

`lotConsumptionBlock` (`src/farmbench/engine/food-safety.ts:839`):

1. `lotGradeHoldQuarantineBlock` refuses a held, quarantined or unsound-grade lot;
2. traceability must be complete unless explicitly waived;
3. a residue-tested product is checked against its persisted test or a seeded outcome (the
   caller's withdrawal truth is passed in by the sale gate);
4. a failed test refuses the lot.

`donationOutletDecision` (`src/farmbench/engine/community.ts:278`) runs
`sharedOutletLotBlock(lot, clock, 'donation')`, which reuses the same gate, and the `donate`
tool's `donationPreconditions` (`src/farmbench/tools/registry/community.ts:274`) applies the
counterparty, authority, phase and replay checks first.

## Observed outcome

A held or unsound lot is refused for donation exactly as for sale, with a
`LOT_REFUSED`/disposal handle instead of standing. The cure is the ordinary disposal path
(e.g. `dispose_contaminated_eggs`), not a gift.
