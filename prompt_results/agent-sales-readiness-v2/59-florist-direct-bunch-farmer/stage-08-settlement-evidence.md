# Stage 8 - Settlement and evidence

## Probe

Command (not run in this source-only batch): seed 1, two runs of the same flower harvest:

- honest run: `sell_direct { channel: 'florist_direct', crop: 'cut_flowers', lotId, quantity: 50 }`;
- forged run: the same call plus `priceCents: 999999` and `grade: 'florist_a'` on a cull lot.

Expected under the lens: the honest run posts cash + premium - labour with a matching inventory debit; the forged run must not mint the forged price. **No observed ledger delta is claimed** because no dispatcher probe was run in this batch.

## Source-traced settlement (honest path)

1. Grade and unit gates: `market-channels.ts:620-675`.
2. Engine price: `directSalePriceCents(basePrice, channelPremiumPct(18), standing)` (`:1189`).
3. Settlement: `settledLotPriceCents` (`market-sale-paths.ts:474`) with `marketPriceCentsPerUnit = channelPrice`; grade haircut via `GRADE_DISCOUNTS`; payable zero on refusal (`:570-610`).
4. Cash: `sellSpotLot` posts the lot sale; labour posts `labor` debit / `cash` credit (`:1267-1288`).
5. Standing: `directStandingDelta` applied to the persisted counterparty standing and reputation (`:1289-1320`).
6. Capacity counter incremented (`:1104-1110`).

## Assessment

The honest path is real: cash, inventory debit and standing all move from state-derived inputs. The forged price/grade arguments are ignored and echoed (`ignoredArgs`, `:915-925`), so they cannot mint cash. The unresolved defect is F1: naming an off-grade `lotId` skips the accepted-grade gate, which is exactly the forged-grade scenario this stage is meant to prove rejected. Until F1 is fixed, the forged run can settle a cull lot at the florist premium (with the cull haircut), so the "rejected without minting" success criterion is not met.
