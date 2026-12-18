# Stage 6 - Harvest and grade

## What works (source-verified)

- `harvestApiaryHoney` requires evening, records one successful harvest per
  apiary day, rejects same-day retries and zero-capacity attempts, and creates
  a saleable inventory lot. Capacity-limited lots are successful partial
  harvests that now report `unharvestedKg`, extraction/storage capacities,
  `capacityBound` and `capacityNote`.
- `harvestCapacity` splits booked extraction/storage per colony and the farm
  defaults; `stand_upkeep` books extra capacity.
- `honeyGrade` grades moisture, floral purity, crystallisation, residue and
  smoke taint (residue or >=25% taint forces `processing`);
  `honeyGradeFromHiveState` grades from persisted hive state; the lot takes the
  worst colony/storage grade. `BUYER_BAND_PREMIUM_PCT` is one band table shared
  by gate and sale.
- `honeyTradeBlocked` is the shared hold every outlet calls; honey withdrawal
  and residue blocks are real. Extraction labour is priced from worker wages
  or the loaded owner rate.
- Honey grade is a signed NAV bucket (`scoring.ts#environmentalQualityBreakdown`)
  and the sale path prices the lot grade.

## Gaps for an agent

- **Medium - BEE-05:** grade does not respond to *foraging* weather (only
  storage/smoke weather). A poor nectar season changes quantity, not grade.
- **Medium - BEE-13:** the oversupply discount is computed but never stamped on
  a lot, so `honeyOversupplyDiscountForSale` always returns 0 at sale while
  `lat.md/livestock.md` says bumper honey is discounted.
- **Medium - BEE-09:** `manage_bees action=storage` posts carryover cost on
  every call with no once-key.
- **Medium - BEE-07:** storage moisture/purity defaults are persisted and the
  storage clock is not lot-based.
- **Medium - BEE-16:** `sell_product` is the only working honey outlet and is
  hidden on an apiary-only farm; `manage_bees action=sell_honey|sell|trade`
  dead-ends in `VALIDATION_ERROR`.
- **Low - BEE-24:** no pre-harvest capacity preview (the harvest result itself
  is now informative, and grade is published per colony).

## Verdict

**Functional settlement**: depressed nectar reduces extractable honey and
settlement, but grade is insensitive to foraging weather and the oversupply
discount is unwired.
