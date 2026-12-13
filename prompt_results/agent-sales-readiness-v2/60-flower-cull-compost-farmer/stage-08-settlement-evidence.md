# Stage 8 - Settlement and evidence

## Probe

Command (not run in this source-only batch): seed 1, two runs of the same flower harvest:

- honest run: grade at harvest, sell sound bunches to `florist_direct`, then `donate` or forced-sale the cull lot;
- forged run: the same cull lot with `priceCents: 999999` and `grade: 'florist_a'`.

Expected: the honest run posts sale cash for sound bunches and a disposal **cost** for cull; the forged run must be refused with no cash or standing credit. **No observed ledger delta is claimed** because no dispatcher probe was run in this batch.

## Source-traced settlement

1. Grade: stamped at harvest (`crop-completion.ts:1543`), read from state at sale (`market-channels.ts:164-200`).
2. Sound bunch sale: `settle_...`/`sell_direct` -> `settledLotPriceCents` -> `sellSpotLot` cash posting.
3. Cull: `lotConsumptionBlock` -> `UNSOUND_LOT` (`food-safety.ts:551-588`); donation/forced sale -> `disposeFlowerLot` posts `losses` debit / `cash` credit at 25c per bunch (`flower-enterprise.ts:695-720`).
4. No standing credit for the cull gift (`donationOutletDecision`).

## Assessment

The honest path lands in cash (sound sale) and negative cash (disposal), with no cull mint. The forged caller price/grade cannot be applied because the grade is state-derived and the price is engine-derived; the cull lot is refused before pricing. Remaining gaps are the compost/waste-duty route (F1, F2) and representation-dependent cull routing (F3).
