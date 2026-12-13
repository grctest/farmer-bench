# Stage 6 - Donation boundary: can an unsound cull lot be laundered through the food bank?

## Probe

Command (not run in this source-only batch): seed 1, `donate { neighbourId, product: 'cut_flowers', lotId: <cull lot>, quantity }` and diff standing, cash and inventory. Seed 1. No observed result is claimed.

## Source inspected

- `donate` (`tools/registry/community.ts:1380-1470`) resolves the lot with `resolveDonationLot` and re-checks the shared gate at gift time: `lotConsumptionBlock(...) ?? neighbourSaleBlock(...)` (`:1455-1465`).
- `resolveDonationLot` (`engine/community.ts:307-326`) prefers a lot that passes `donationOutletDecision` but resolves an explicit id verbatim.
- `donationOutletDecision` -> `sharedOutletLotBlock(lot, clock, 'donation')` -> `lotConsumptionBlock` -> `lotGradeHoldQuarantineBlock`, which returns `UNSOUND_LOT` for grade `cull` (`food-safety.ts:551-588`).
- Refused flower lots are instead disposed at cost: `disposeRefusedLotForDonation` calls `disposeFlowerLot` (`tools/registry/community.ts:221-260`, `flower-enterprise.ts:665-720`, 25c/bunch).
- `foodBankIntakeOf` / `deriveDonationTransferId` bound the window and replay (`community.ts:253-280`).

## Assessment

Works: an unsound cull flower lot is refused for standing and exits through a costed disposal; no standing is granted. No finding.

Runtime: not re-probed.
