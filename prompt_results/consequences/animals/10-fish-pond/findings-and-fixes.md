# Findings and fixes - fish pond

## Resolved since prior audit
The three output directories under `prompt_results/consequences/animals/` were empty at audit start,
so no prior audit artifacts exist to mark resolved or still-open. Old prompt text was historical only.

---

## F1 - `fishLienSaleGuard` is exported but never called by the fish outlet
- **Severity:** High
- **Evidence class:** source-verified
- **File/symbol:** `lender.ts#fishLienSaleGuard` (834-844); re-export `public/engine.ts:962`;
  `animal-enterprises.ts#sellFish` (1574-1670) has no call.
- **Why it matters:** The guard's docstring requires every sale outlet to call it so pledged collateral
  cannot be realised before the lender is paid. `sellFish` is the sole fish outlet and never calls it,
  so a pledged fish lot can be sold without a lien release - an economically exploitable bypass.
- **Exact fix:** At the top of `sellFish`, call
  `fishLienSaleGuard(state.loanApplications ?? [], lots)` and return
  `{ ok:false, code: check.code, enablingTool: check.enablingTool }` on refusal.
- **Positive regression:** an unpledged fish lot sells normally.
- **Negative regression:** a pledged lot without `hasLienRelease` returns `SALE_REQUIRES_LIEN_RELEASE`
  and mutates nothing; after `pay_off_lien` it sells.

## F2 - Fish-outlet refusal readout omits harvested grade-C lots
- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `observe-alerts.ts#fishOutletRefusalAlerts` (2192-2234) uses
  `lotConsumptionBlock`; the sale uses `fishLotConsumptionBlock` (animal-enterprises.ts:1558-1571,
  1608-1611).
- **Why it matters:** A harvested grade-C fish lot is refused at sale with `UNSOUND_LOT`, but the
  readout reports nothing for it (it only flags live pond grade C), so the agent has no observation of
  the stranded lot.
- **Exact fix:** Use `fishLotConsumptionBlock(lot, clock)` in the lot loop of
  `fishOutletRefusalAlerts`.
- **Positive regression:** a grade-C fish lot produces a high-severity `UNSOUND_LOT` refusal alert.
- **Negative regression:** an A/B lot produces no alert.

## F3 - Grade-C fish lots have no lawful disposal or processing outlet
- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `sellFish`/`fishLotConsumptionBlock` (1558-1611); `CULL_PRODUCT_BY_SPECIES`
  (148-156) has no fish entry; `sellFish` is documented as the sole fish outlet.
- **Why it matters:** Grade C is refused at the only outlet, and no fish processing, donation or waste
  path exists. The lot stays in inventory indefinitely and may be carried in NAV at harvest value.
- **Exact fix:** Add a fish processing/waste outlet that consumes grade-C (or dead) lots at a
  discounted price, or refuse harvest of grade-C ponds until health recovers (the pond alert already
  suggests this).
- **Positive regression:** a grade-C lot is accepted by the processing outlet at the C multiplier and
  removed from inventory.
- **Negative regression:** a caller cannot relabel the C lot to A at the primary outlet.

## F4 - Pond structure wear can exhaust the capital basis in one grow-out
- **Severity:** Medium (economic)
- **Evidence class:** source-verified
- **File/symbol:** `advanceAquacultureNight` structure wear (animal-enterprises.ts:1007-1025);
  `POND_REPAIR_CENTS_PER_POINT = 400` (125); `POND_CAPITAL_CENTS_PER_ACRE = 400_000` (52).
- **Why it matters:** Wear is `clamp(2 + healthWear + shortageWear, 0..10)` per stocked Night. Even a
  healthy pond loses 2/night, reaching condition 0 in ~50 nights of a 120-day grow-out. The structure's
  resale basis is priced into NAV, so a normal cycle needs repair at up to 400c/point (40,000c per acre
  to restore 100 points) to avoid a large NAV write-down. This may be intended depletion but is
  aggressive relative to the capital and margin.
- **Exact fix:** Reduce base wear to a fraction of a point per night (or scale by acres), or capitalise
  normal wear into depreciation rather than requiring repeated paid repair.
- **Positive regression:** a healthy 120-day cycle leaves positive structure condition without repair.
- **Negative regression:** a neglected, low-oxygen pond still wears faster than a healthy one.

## F5 - Pond status reports water demand as if it were delivered
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `fishPondStatus` (animal-enterprises.ts:429-430) vs Night delivered litres
  (971-973).
- **Why it matters:** `waterLPerAcreToday` is the constant `POND_WATER_L_PER_ACRE_DAY` and `waterLToday`
  is `acres * demand`, while actual delivery is `waterDeliveredLToday`. Under drought the status can
  show full water alongside a high `waterShortagePct`.
- **Exact fix:** Report `waterDeliveredLToday` (and keep demand in a separate `waterDemandLToday`).
- **Positive regression:** in a shortage, `waterLToday` matches `waterDeliveredLToday`.
- **Negative regression:** a fully supplied pond reports delivered == demand.

## F6 - Harvest leaves `stockedYearIndex/Day`, weakening the season gate
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `harvestFishPond` field clearing (animal-enterprises.ts:1406-1452);
  `pondActionInSeason` (453-463); `stockFishPond` (1271-1282).
- **Why it matters:** Harvest removes most cycle fields but not the stocking stamps. A fresh restock
  before the season opens can then be treated as a legal carry-over because
  `stockedYearIndex < clock.yearIndex && clock.day < POND_SEASON_START_DAY`.
- **Exact fix:** Clear `stockedYearIndex`/`stockedDay` (and `matured*`) at harvest, or key the
  carry-over exception to `fingerlings !== undefined`.
- **Positive regression:** a pond stocked last season and not harvested can still finish early next
  season.
- **Negative regression:** a freshly restocked pond before season start is refused `OUT_OF_SEASON`.

## F7 - Feed basis is both capitalised and expensed
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `stockFishPond` ledger (animal-enterprises.ts:1253-1265, includes
  `FISH_FEED_CENTS_PER_FINGERLING` into `livestock`); `careForFishPond` ledger (1506-1510, `feed`).
- **Why it matters:** The upfront feed charge is capitalised as a livestock asset while ongoing feeding
  is expensed, so the same feed basis is treated two ways, distorting NAV and expense.
- **Exact fix:** Split the stocking charge into fingerling capital and feed expense, or treat care as
  drawing down the capitalised feed reserve.
- **Positive regression:** total feed cost to the pond equals fingerling feed reserve + care draws.
- **Negative regression:** a harvested pond leaves no unexpired feed asset.

## F8 - Aeration and treatment require a worker but consume no labour
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `aerateFishPond` (animal-enterprises.ts:593-613); `treatFishPond` (655-676).
- **Why it matters:** Both check `workerAvailable(candidate, 1)` but never deduct hours or wages, so the worker requirement is a gate without cost and the action can repeat every day at only fuel/vet cost.
- **Exact fix:** Deduct worker hours (or post a wage) consistent with care, or drop the worker gate if it is not meant to bind.
- **Positive regression:** performing aeration reduces that worker's available hours for the day.
- **Negative regression:** without a worker the action still returns `WORKER_UNAVAILABLE`.

## F9 - Mass-mortality marker is written but not consumed by any sale guard
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `worstNightDeaths*` writes (animal-enterprises.ts:989-999, 1073-1087);
  `sellFish` (1574-1670) reads no pond state.
- **Why it matters:** The comment says the marker is stamped "for the sale guard", but `sellFish`
  operates only on lots and never reads `worstNightDeaths`, so the marker is advisory.
- **Exact fix:** Either consume the marker in a harvest/sale guard (e.g. refuse harvest of a pond in a mass-mortality state) or correct the comment to advisory.
- **Positive regression:** a pond flagged with mass mortality has a consequential refusal until treated.
- **Negative regression:** a healthy pond harvests normally.
