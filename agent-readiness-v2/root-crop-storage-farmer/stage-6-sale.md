# Stage 6 — Sale of the stored lot

**Question:** can the agent sell a stored, graded potato/sugar-beet lot through spot/direct/specialty channels for grade-adjusted cash, with freight handled?

## Design intent

`lat.md/events-markets.md#Markets and prices` says `sell_spot` settles an explicitly graded lot by id through `sellSpotLot`. `lat.md/marketing-channels.md#Direct channels` and `#Specialty contracts` describe premium channels. `lat.md/enterprise-economics.md#Chains and sale paths` names `qualityAdjustedPriceCents`; the current doc says sale paths resolve settled lot value and extended grade tables. `lat.md/tool-catalog.md#Markets and logistics` describes the crop redirect on `sell_product`.

## What works now (verified, seed 1)

- **`sell_spot` settles a stored root lot to cash.** Registered at `src/farmbench/tools/registry/markets.ts` (`phase:'E'`), with `lotId`/`crop`/`qty`/`scheduleHaul`/`enforceDelivery` in its schema. Probe: selling a decayed 5,492 cwt potato lot returned `OK`, `grossQuantity:5492`, `dryingFeeStatus:'not_applicable'`, `+6,606,025¢` cash; `crop_sales` ledger `+6,759,684¢`. Synthetic probes settled both potato (cwt) and beet (t) lots to cash.
- **RC8 settlement half is FIXED.** `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:104-172`) resolves the lot's settled value from `valueCents`/`valueCentsPerUnit`/factors and applies the extended `GRADE_DISCOUNTS` table (`:21-36`); `sell_spot` calls it at `markets.ts:430-463` and settles the **same** lot by id via `sellSpotLot` (`:508-528`). Caller price marks cannot mint revenue. Grade and cure/sugar quality therefore reach cash.
- Roots are not forced through grain drying/moisture docks (gates are `unit === 'bu'`-scoped; `grain-handling.json` root profiles have null elevator fields). Probe confirmed.
- Direct channels include potato (`direct_local`, `direct_csa`, `food_hub` in `markets.json:43-92`); `settle_specialty_contract` accepts a `lotId`, consumes inventory and posts cash. `manage_storage` weight-unit moves now redirect to `['sell_spot','sell_direct']` (`storage.ts:189`).

## What is still broken or missing

1. **`sell_product` redirect still points at an unreachable branch (RC8b).** Crop products return `VALIDATION_ERROR` with `redirect:['sell_spot','settle_elevator']` (`markets.ts:997-1006`). But `settle_elevator` requires elevator storage/quantityBu and `haul_load` refuses non-`bu` lots (`src/farmbench/tools/registry/logistics.ts:266-286`). A root lot in a ventilated cellar can only use `sell_spot`; the second redirect is a dead end. (`scheduleHaulBooking` is registered as `schedule_delivery`-adjacent helper but still not a standalone tool per the sibling crops audit.)
2. **`sell_direct` cannot target the cured lot (RC8b).** It selects the **first** matching lot by `productId` (`src/farmbench/tools/registry/market-channels.ts:305-310`), has no `lotId` selector, and prices from `marketPrice × channel premium` (`:493-523`) rather than `settledLotPriceCents`/grade. The premium for a carefully cured lot may go to a different lot, or the grade premium may be ignored.
3. **Grade freeze at settlement (RC8b).** Because nightly decay never regrades the lot (stage 5), a long-held lot keeps its original `grade` at the `sell_spot` price lookup (`markets.ts:424-463`). Storage risk is reflected only through reduced quantity, not a quality downgrade.
4. **Specialty settlement is not a root program.** Terms are corn/soy/barley/processor-shaped; default grade is the literal `'grade_1'`. It is a mechanical cash path, not a root-marketing edge. Sugar beet has no direct channel.
5. **Evening-only sale window.** `sell_spot` is `phase:'E'`; missing the evening costs another night of shrink. Acceptable pressure, but it interacts badly with NEW-1 on beets.
6. **RC7 prompt half still open.** `providers/prompt.ts:120` advertises `sell_spot: ['crop','qty']`, omitting `lotId` and `scheduleHaul`; a text-only agent may not target its stored lot. (`crop` must equal `lot.productId` or settlement throws.)

## Exact fixes

- Make the crop redirect root-aware in `sell_product` (`markets.ts:997-1006`): return `redirect:['sell_spot']` (and note `sell_direct` where a channel carries the crop) instead of advertising the unreachable `settle_elevator`.
- Add an optional `lotId` selector to `sell_direct` (`market-channels.ts:293-310`) that validates `productId`/grade, and price via `settledLotPriceCents` so the cured lot's grade and settled value earn the direct premium.
- Write a decayed grade in `advanceStoredCropQuality` (stage 5 fix) and keep `sell_spot` reading `lot.grade`.
- Update `providers/prompt.ts:120` to advertise `sell_spot: ['crop','lotId','qty','scheduleHaul']` and note the `crop === lot.productId` requirement.
- If specialty beet marketing is in scope, add a root programme with root grade mappings; otherwise document that beet has only spot/coop paths.

## Verdict

**The spot sale works and pays real cash.** The surrounding channel surface remains grain-shaped: a dead elevator redirect, a `sell_direct` that cannot target the graded lot, a frozen grade, and a prompt cheat sheet that hides `lotId`. None of these block the primary sale, so they are Medium, but they prevent the persona's "graded, cured lot earns a premium" story from being fully realizable.
