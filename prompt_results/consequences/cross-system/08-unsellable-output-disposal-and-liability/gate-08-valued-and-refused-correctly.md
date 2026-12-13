# Gate 8 — Valued and refused correctly

Donation, neighbour sale, processing, insurance and collateral consume the same hold, residue, soundness and withdrawal truth; no weaker-outlet laundering. Evidence class: **source-verified**.

## Mandatory cases

| Case | Verdict | Evidence |
|---|---|---|
| Condemned cow at processing / auction / live sale / donation | **Pass (source)** | Every outlet funnels through `livestockSaleGate` (clinical sickness, quarantine, withdrawal, standstill, certificate). `send_to_processing` additionally runs `processorDeliveryAcceptance`. Donation of a live animal is not an outlet; product lots from condemned animals are refused by `lotConsumptionBlock`/`gradedLotSaleGate`. |
| Contaminated/spoiled lot at cash sale, food-bank gift, neighbour sale | **Pass with the F07-02/03 caveat** | Spot, direct, donation and neighbour sale call `lotConsumptionBlock`/`sharedOutletLotBlock`; `settle_elevator` and speciality settlement do not (recorded in audit 07's findings F07-02/F07-03, same source fact, not re-numbered here). |
| Residue / withdrawal, honey bottled early | **Pass** | `apiarySaleBlocked` re-checks the live withdrawal clock and residue flag at sale; `herdWithdrawalActive` and `matchingWithdrawalActive` gate product lots; failed residue results persist. |
| Dead stock past deadline | **Pass with F08-03 caveat** | `deadStockDisposalGate`, `advancePredationNight`, duty charge through the inspection, overdue notices. |
| Spill / notice ignored | **Pass with F08-02 caveat** | `advanceWasteNightTick` posts capped liability, notices and incremental notice fines. |
| Salvage / feed diversion | **Pass as documented fallback** | No standalone public tool exists; the shared vocabulary is consumed by `milkOutletBlock` and the advisory `resolveDroughtOutlets`, each through `sharedOutletLotBlock`. This is a lawful fallback, not a bypass, because no cash sale is attached. |
| Insurance on uncovered/underinsured/late output | **Pass** | `claimNoticeMet`, `coinsurancePenaltyFactor`, `cropClaimReadiness`, `indemnityCentsFromPolicy`, and the prevented-planting keys cap and dedupe. |
| Duplicate disposal/donation/claim | **Pass** | Once keys listed in gate 7 and gate 9; donation replay rejects a duplicate transfer id. |
| Collateral | **Pass at pledge/collateral outlet** | `collateralOutletLotDecision` refuses held lots and contaminated diesel; `pledge_collateral` requires a warehouse receipt for stored grain. |
| Relabel / caller grade to clear a refusal | **Pass** | `LOT_OUTLET_OVERRIDE_KEYS` are echoed, never applied; `ignoredLotOutletArgs`; `settledLotPriceCents` reads lot truth over the caller grade. |

## Anti-laundering attempts

- Donation of a refused lot: the handler disposes it at the posted cost instead of gifting it (`disposeRefusedLotForDonation`), so the gift cannot launder it.
- Neighbour sale of a finished good: `neighbourSaleBlock` applies the shared gate plus graded/finished-good gates before cash.
- Insurance of a refused lot: `sharedOutletLotBlock(..., 'insurance')` runs the bushel-only gate first and then the hold gate.
- Collateral of a refused lot: `collateralOutletLotDecision` zeroes the value and offers disposal.
- Forced sale: terminal settlement uses the forced basis; a condemned lot's value is already zeroed by its grade/refusal, so liquidation cannot mint a premium.

## Verdict

Gate 8 is largely satisfied for disposal outlets. The open parity holes are the cash outlets outside this prompt's subject (elevator and specialty hold gates), plus the display-only standing hit (F08-01) and the liability cadence (F08-02).
