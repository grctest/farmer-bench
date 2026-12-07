# Gate 08 — Valued and refused correctly

Donation, neighbour sale, processing, insurance and collateral consume the same hold, residue,
soundness and withdrawal truth; no weaker-outlet laundering.

- `lotConsumptionBlock` and `sharedOutletLotBlock` share the first check
  (`lotGradeHoldQuarantineBlock`, `food-safety.ts:547-580,816,904`).
- `SharedConsumptionOutlet` covers cash, donation, neighbour, insurance, water
  (`food-safety.ts:904`; callers listed in gate-04).
- Donation resolves a sound lot by preference but re-checks at gift time
  (`resolveDonationLot`, `community.ts:306-326`).
- Livestock/processing: `livestockSaleGate`, `processorDeliveryAcceptance`.
- Honey: `apiarySaleBlocked` (`food-safety.ts:954`).
- Insurance: `claimPayoutCents` caps at policy limit and pays once per key
  (`non-crop-insurance.ts:120`, `insurance-engine.ts:425,464`).

Verdict: **pass** (source-verified outlet parity).
