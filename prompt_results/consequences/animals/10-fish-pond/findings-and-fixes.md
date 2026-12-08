# Findings and fixes - fish pond

## Resolved since prior audit
The three output directories under `prompt_results/consequences/animals/` were empty at audit start,
so no prior audit artifacts exist to mark resolved or still-open. Old prompt text was historical only.

---

## [INVALIDATED] F1 - `fishLienSaleGuard` is exported but never called by the fish outlet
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
- **Invalidation reason (enhancement pass):** the sole fish outlet is the `sell_fish` tool handler, and
  it now calls `fishLienSaleGuard(state.programsState?.applications ?? [], state.inventory)` and
  returns `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: release_lien` before invoking `sellFish`
  (crop-animal-expansion.ts:668-689). The engine function itself still has no guard, but no live
  caller bypasses it; the reported exploit is closed (source-verified).
- **Residual note (not a finding):** because the guard sits in the tool layer rather than `sellFish`,
  a future direct engine caller would bypass it; keep the outlet test authoritative.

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
- **Re-verified:** `fishOutletRefusalAlerts` still gates lots on `lotConsumptionBlock(lot, clock,
  { requireTraceability: false })` (observe-alerts.ts:2195-2214), while the sale additionally
  refuses grade C through `fishLotConsumptionBlock` (animal-enterprises.ts:1558-1571,
  1608-1611). It does flag a live pond whose `fishGrade` is C (observe-alerts.ts:2215-2231) but not
  a harvested grade-C lot (source-verified).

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
- **Re-verified:** `CULL_PRODUCT_BY_SPECIES` still has no fish entry
  (animal-enterprises.ts:148-156); `sellFish` still refuses grade C (animal-enterprises.ts:1567-1569,
  1608-1611); no fish disposal/processing tool exists (registry search for `dispose|compost|discard`
  finds only expired finished goods and contaminated eggs). Donation is not a lawful outlet either:
  the `donate` handler runs `lotConsumptionBlock` with the default traceability requirement
  (community.ts:1424-1437) and fish lots carry no origin fields, so they fail
  `traceabilityComplete` (food-safety.ts:382-405) (source-verified).

## F4 (Medium, economic; unit corrected) - Pond structure wear can exhaust the capital basis in one grow-out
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
- **Re-verified:** `wear = clamp(2 + healthWear + shortageWear, 0..10)` per stocked Night
  (animal-enterprises.ts:1007-1025) against `POND_REPAIR_CENTS_PER_POINT = 400` (:125) and
  `POND_CAPITAL_CENTS_PER_ACRE = 400_000` (:52) (source-verified).
- **Correction (enhancement pass):** the repair figure is **40,000c per pond** (100 points x 400c),
  not per acre - one structure is created per pond with the full capital resale basis and a
  single condition value regardless of acreage (animal-enterprises.ts:1202-1212), while wear is
  charged once per stocked pond, not per acre. The economic concern stands (50 nights to
  condition 0), but on multi-acre ponds it is proportionally smaller than stated.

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
- **Re-verified:** `fishPondStatus` still returns `waterLPerAcreToday: POND_WATER_L_PER_ACRE_DAY`
  and `waterLToday: acres * POND_WATER_L_PER_ACRE_DAY` (animal-enterprises.ts:429-430), while the
  Night writes the real `waterDeliveredLToday`/`waterShortagePct` (:971-973). The status object
  exposes neither delivered litres nor shortage at all (source-verified).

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
- **Re-verified:** harvest clears fingerlings, growth, health, survival, care, water, ration, oxygen,
  disease, condition, aeration/treatment stamps, worst-death stamps and maturity, but not
  `stockedYearIndex`/`stockedDay` (animal-enterprises.ts:1403-1459); `pondActionInSeason` still
  treats `stockedYearIndex < clock.yearIndex && day < POND_SEASON_START_DAY` as carry-over
  (:453-463); stocking stamps the current year (:1271-1282) (source-verified).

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
- **Re-verified:** stocking still debits `livestock` for
  `fingerlings x (FINGERLING_COST_CENTS + FISH_FEED_CENTS_PER_FINGERLING)`
  (animal-enterprises.ts:1253-1265) while pond care debits `feed` (1506-1510) (source-verified).

## F8 (Low; scope corrected) - Aeration and treatment require a worker but consume no labour
- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `aerateFishPond` (animal-enterprises.ts:593-613); `treatFishPond` (655-676).
- **Why it matters:** Both check `workerAvailable(candidate, 1)` but never deduct hours or wages, so the worker requirement is a gate without cost and the action can repeat every day at only fuel/vet cost.
- **Exact fix:** Deduct worker hours (or post a wage) consistent with care, or drop the worker gate if it is not meant to bind.
- **Positive regression:** performing aeration reduces that worker's available hours for the day.
- **Negative regression:** without a worker the action still returns `WORKER_UNAVAILABLE`.
- **Correction (enhancement pass):** the same pattern exists in `careForFishPond`
  (animal-enterprises.ts:1489-1498): it requires `workerAvailable(candidate, 1)` but the returned
  state changes only ledger/finance/notices/pond - no worker hours or wage is consumed
  (animal-enterprises.ts:1499-1547). `repairFishPond` is not worker-gated. Scope is therefore
  aeration, treatment **and** care (source-verified).
- **Improved fix:** deduct hours (or post a wage) for all three actions from the same worker
  helper care uses elsewhere, or drop the worker gate from all three so the requirement is honest.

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
- **Re-verified:** `worstNightDeaths*` are written at Night (animal-enterprises.ts:989-999) and
  cleared at harvest (:1424-1426); the only other mention is the comment at :1073-1077, and
  `sellFish`/`fishLotConsumptionBlock` never read them (source-verified). The marker is also not
  published by `fishPondStatus`, so it is advisory at best.

## New findings (enhancement pass)

### NEW-01 - Stocking basis is never relieved at mortality, harvest or sale
- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `stockFishPond` (:1253-1265); `advanceAquacultureNight` (:1034-1046);
  `harvestFishPond` (:1379-1465); `sellFish` (:1649-1656).
- **Why it matters:** Stocking debits the `livestock` account for the full fingerling+feed basis.
  No path credits it back: Night mortality posts only `losses`/`cash`; harvest mints the fish lot
  into inventory with no ledger entry at all; the sale credits `livestock_sales`. The pond's
  carried cost therefore stays on the books after the fish are dead or sold, and harvest books no
  cost of goods - revenue is recognised against an asset that was never relieved. Whatever reads
  the livestock balance double-counts, and the P&L misses the harvest expense.
- **Exact fix:** at harvest, move the pond's remaining stocking basis from `livestock` to
  `inventory` (debit inventory, credit livestock) in the same posting that mints the lot; at
  mortality, write the dead share off from `livestock` to `losses`. Keep one basis per pond so a
  replay cannot relieve twice.
- **Positive regression:** stock 1,000 fingerlings (300,000c basis), harvest after 10% mortality:
  `livestock` falls by the remaining basis and `inventory` rises by it; NAV is unchanged at cost
  and the subsequent sale books revenue against the relieved lot.
- **Negative regression:** a second harvest/retry on the same pond cycle posts no additional
  relief (no double credit), and a fully dead pond drains its basis through `losses` exactly once.

## Enhancement pass summary

| ID | Disposition |
|---|---|
| F1 | Invalidated - `sell_fish` now calls `fishLienSaleGuard` (crop-animal-expansion.ts:674-684) |
| F2 | Confirmed (observe-alerts.ts:2197 vs animal-enterprises.ts:1608) |
| F3 | Confirmed (no fish cull/disposal outlet; donation blocked by traceability) |
| F4 | Corrected (repair is 40,000c per pond, not per acre) |
| F5 | Confirmed (status reports demand, not delivered litres) |
| F6 | Confirmed (stocking stamps survive harvest) |
| F7 | Confirmed (feed capitalised and expensed) |
| F8 | Corrected (scope includes `careForFishPond`) |
| F9 | Confirmed (mass-mortality marker has no consumer) |
| NEW-01 | New (stocking basis never relieved) |
