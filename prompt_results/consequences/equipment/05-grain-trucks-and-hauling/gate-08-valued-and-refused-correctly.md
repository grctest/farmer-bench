# Gate 8 — Valued and refused correctly

**Status: Met for grain outlets and truck sale; one collateral gap.** Every grain outlet prices the same persisted
lot quality and the truck sale/collateral paths read the same condition basis, with an exception for an open machine
spill on sale (F-05) and a mild buyer-key fallback (F-08).

## One quality truth per lot

- `effectiveGradeForLot` (`src/farmbench/engine/drying.ts`) is the single grade authority, reading persisted
  moisture, `storageQuality`, DON, bin temperature and wet holding. `mycotoxinRiskIndex` ≥ 50 forces `sample`.
- `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts`) resolves persisted `donRiskPct` (≥ malting
  reject → `sample`), `germinationPct` (< 95 → `feed`), `bruisePct` (caps sound grades), severe moisture → `sample`,
  then `cropQualityRefusal`, then `GRADE_DISCOUNTS` via the canonical table (`grade-discounts.ts`).
  Caller grade is a label only; the lot fields override it.
- `settle_elevator` ignores caller `priceCentsPerBu`/`basisCentsPerBu`/`premiumCentsPerBu` (echoed in `ignoredArgs`)
  and re-derives the venue from the lot's `buyerId`/ranked offers.
- `storagePestBuyerGate` (`storage-logistics.ts`) refuses a pest-contaminated lot at haul and at sale with an
  enabling tool (`manage_storage` bait).
- `assertLotSaleable` (`elevator.ts`) refuses severe-moisture grain at the elevator gate (enabling
  `manage_storage` `dry_batch`); the shared `lotSettlementGuard` covers byproduct and lien parity.

## Truck valuation and collateral

- `machineSaleQuoteCents` = `realisticResaleValueCents(machine, condition, asOf)` — condition applied exactly once;
  `auctionSettlement` nets the 3% commission and transport.
- `fullConditionValueCents` is a stable basis, so `repairMachine`/`withRecomputedResale` cannot compound NAV.
- `eligibleCollateralCents` (`lender.ts`) resolves a machine by `machineId` or `equipmentId` to
  `resaleValueCents`, so a damaged or fire-worn truck pledges at its real value.
- `sell_machine` refuses leased, pledged (lien not released), in-use (order bound), herd-referenced and
  sprayer-contaminated machines.
- **Gap (F-05):** `sell_machine` does not check `machine.spill` — a truck with an open machine spill can be sold, so
  the sale/collateral path can skip the spill cleanup truth.
- **Gap (F-04):** CDL refusal never fires, so the "driver qualification" half of the safety truth cannot reject a
  haul.
- **Gap (F-08):** an unlisted `dest` string prices off the best ranked offer while `getBuyerStanding` resolves a
  neutral counterparty key (default reputation), so a caller can dodge an elevator's lowered standing by naming an
  unknown destination.

## Outlet parity

- Spot, elevator, direct, forward/HTA, specialty and donation all read `settledLotPriceCents` or the shared
  `lienSaleStatusForLot`, so a refused or discounted lot cannot be laundered through a weaker channel.
- `donationOutletDecision` and `lender.collateralOutletLotDecision` refuse a lot refused at the elevator.
- Certification premium is resolved once at `settle_elevator` (`resolveCertificationSale`), not re-derived per outlet.

Evidence class: **source-verified**.
