# Stage 5 — Spoilage: does `EXPIRED_PRODUCT` reject an out-of-date lot before cash?

## What the docs promise

`lat.md/compliance-trade.md` § *Food safety* and `lat.md/finance-night.md` § *Settlement trust
boundaries*: finished dairy/livestock goods face the same withdrawal and traceability gate at every
outlet, and `finishedGoodSaleGate` blocks spoiled processed lots at every outlet. `lat.md/
crop-operations.md` § *Value-added processing*: the Night pass applies one shelf-life haircut to
expired lots and posts the matching cash-neutral write-down, and `dispose_expired_finished_good`
then removes a spoiled lot and batch at the standard disposal cost.

## What the code does

- `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate` (`:625-666`) returns
  `EXPIRED_PRODUCT` when `batch.spoiled` is true (`:634`) or when the clock day
  `now >= produced + shelfLifeDays` (`:636-640`); otherwise it checks traceability and inherited /
  herd withdrawal.
- `EXPIRED_PRODUCT` live callers:
  - `markets.ts#sellFinishedGoodLot` → `sell_product` (`:239-250`);
  - `market-channels.ts` `sell_direct` (`:876-894`);
  - `markets-specialty.ts` specialty settlement (`:962-979`);
  - `community.ts#neighbourSaleBlock` / donation (`:414-439`);
  - `market-system.ts#limitFillHandling` for resting orders (`:1611-1623`).
- `src/farmbench/engine/value-added-processing.ts#advanceProcessingNight` (`:1196-1305`) is the only
  writer of `batch.spoiled`: on expiry it cuts the lot value by `SHELF_LIFE_SPOILAGE_SHARE = 0.6`
  and posts a cash-neutral `losses`/`inventory` entry, then writes expiry/deadline notices.
- `#disposeExpiredFinishedGood` (`:1308-1382`) requires `batch.spoiled === true` (`:1324`), writes
  off the remaining lot value, posts `LOT_DISPOSAL_COST_CENTS`, removes lot and batch.

## What works

- The sale gate runs **before** any cash movement at every cash outlet, and the probe proves it:
  at day 63 the expired cheese sale returned `EXPIRED_PRODUCT` (`status rejected`) with
  `expiredSaleCashDelta: 0` and no inventory change.
- The Night pass really settles: probe `lotValueBefore 110400 → lotValueAfter 44160`,
  `batchSpoiled: true`.
- Disposal after the Night pass settles: `OK`, `disposeCashDelta −2500`,
  `disposeWrittenOffCents 44160`, lot and batch removed.

## What is broken or missing for an AI agent

1. **Disposal is refused exactly when the agent is told to dispose.** Between the expiry day and the
   next Night close the lot is already unsaleable (the gate refuses it) but `batch.spoiled` is still
   false, so `dispose_expired_finished_good` returns `PRECONDITION_FAILED` (probe). The status tool
   even shows `spoilageSharePct: 60` with no enabling tool in that window. An agent must idle a
   phase before it can clean up.
2. **Recovery tools disagree across outlets for the same code.** `sell_product` names none;
   `sell_direct` names `get_food_safety_status` (a read-only status tool, not a cure);
   specialty and the Night limit path name `process_value_added_batch` (which would also refuse an
   expired lot); only the community outlet names `dispose_expired_finished_good`.
3. **Quarantine/hold can be laundered through processing.** `processValueAddedBatch` never calls
   `lotGradeHoldQuarantineBlock`, and `finishedGoodSaleGate` does not either. A dairy product spill
   stamps `quarantined: true` on milk lots (`dairy-operations.ts:1687`); the seed-1 probe processed
   such a lot (`OK`), the output lot was **not** quarantined, and `sell_product` paid
   `+112,200c`. The lawful cure (`clean_dairy_product_spill`) is bypassed.
4. **Collateral does not apply the spoilage gate.** `lender.ts#collateralOutletLotDecision`
   (`:205-235`) reads only `lotGradeHoldQuarantineBlock`, so an expired finished good can still be
   valued at book for a pledge/borrowing base (no direct cash, but a credit effect).
5. The 60% haircut is bookkeeping only: the lot remains blocked from sale at 40% of value, and the
   remaining value can only be destroyed by disposal.

## Fixes

- Let `dispose_expired_finished_good` accept `expired || spoiled`, and have the disposal itself post
  the shelf-life write-down when the Night pass has not run yet.
- Standardise `enablingTool: 'dispose_expired_finished_good'` (with an outlet-specific alternate)
  for every `EXPIRED_PRODUCT` refusal.
- Call `lotGradeHoldQuarantineBlock` at processing intake, carry `quarantined`/`refusalReason` onto
  the output lot, and add the same check to `finishedGoodSaleGate`.
- Include the finished-good gate in collateral valuation.
