# Findings and fixes - fish pond

Severity-ranked. All evidence is **source-verified** unless stated; runtime is **not
re-probed**. Counts: Critical 0 - High 0 - Medium 5 - Low 6.

## Resolved since prior audit

Prior artifacts in this folder (historical) reported F1-F9 and NEW-01.

| Prior id | Status | Current evidence |
|---|---|---|
| F1 - fish lien guard unused | **Resolved** | The sole fish outlet `sell_fish` now calls `fishLienSaleGuard(state.programsState?.applications ?? [], state.inventory)` and returns `SALE_REQUIRES_LIEN_RELEASE` before `sellFish` (`tools/registry/crop-animal-expansion.ts` :659-699). Residual: the engine `sellFish` itself has no guard, so a future direct engine caller would bypass it. |
| F2 - refusal readout misses grade-C lots | Still open | `fishOutletRefusalAlerts` gates on `lotConsumptionBlock` (`observe-alerts.ts` :2356-2366), while sale uses `fishLotConsumptionBlock` (`animal-enterprises.ts` :1538-1551); `UNSOUND_LOT_GRADES` (`food-safety.ts` :486-495) has no `'C'`. |
| F3 - grade-C lots have no lawful outlet | Still open | `sellFish` refuses C (:1546-1549, :1588-1591); no fish processing/disposal tool; donation requires traceability fish lots lack. |
| F4 - structure wear exhausts capital basis | Still open (unit corrected) | 2-10 condition points per stocked Night (:987-1005) against repair 400c/point (:125); repair cost is 40,000c per pond, not per acre. |
| F5 - status reports demand as delivered | Still open | `fishPondStatus` returns `waterLPerAcreToday: POND_WATER_L_PER_ACRE_DAY` and `waterLToday: acres * constant` (:409-410) while Night persists `waterDeliveredLToday`/`waterShortagePct` (:951-953); neither is published. |
| F6 - harvest leaves stocking stamps | Still open | Harvest clears cycle fields (:1386-1408) but not `stockedYearIndex`/`stockedDay`; `pondActionInSeason` treats `stockedYearIndex < clock.yearIndex && day < start` as carry-over (:433-443). |
| F7 - feed basis capitalised and expensed | Still open | Stocking includes `FISH_FEED_CENTS_PER_FINGERLING` in the `livestock` debit (:1233-1245); care debits `feed` (:1486-1490). |
| F8 - worker-gated actions consume no labour | Still open | `aerateFishPond` (:573-582), `treatFishPond` (:635-644) and `careForFishPond` (:1469-1478) check `workerAvailable(...,1)` but never deduct hours or post wages. |
| F9 - mass-mortality marker has no consumer | Still open | `worstNightDeaths*` written (:969-979), cleared at harvest (:1428-1433), never read by `sellFish`/`fishLotConsumptionBlock` or published by status. |
| NEW-01 - stocking basis never relieved | Still open | Stocking debits `livestock` (:1242-1245); mortality posts `losses`/`cash`; harvest posts no ledger at all (:1359-1379); sale credits `livestock_sales` (:1629-1636). |

---

## Medium findings

## F2 - The refusal readout omits harvested grade-C fish lots (Medium)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `observe-alerts.ts#fishOutletRefusalAlerts` :2356-2366 vs
  `animal-enterprises.ts#fishLotConsumptionBlock` :1538-1551.
- **Caller chain:** `buildObservation` -> `domainObservationAlerts` ->
  `fishOutletRefusalAlerts`; sale path `sell_fish` -> `sellFish` ->
  `fishLotConsumptionBlock`.
- **Persisted before/after:** a harvested grade-C lot is refused with `UNSOUND_LOT`
  yet produces no refusal alert; the live pond row only flags pond grade, not the lot.
- **Ledger/NAV effect:** the lot stays in inventory NAV while unusable.
- **Severity:** Medium.
- **Exact fix:** use `fishLotConsumptionBlock(lot, clock)` in the lot loop.
- **Positive regression:** a harvested grade-C fish lot yields a high-severity `UNSOUND_LOT` alert.
- **Negative regression:** an A/B lot yields no alert.

## F3 - Grade-C fish lots have no lawful outlet (Medium)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `sellFish` :1546-1549, :1588-1591; `CULL_PRODUCT_BY_SPECIES`
  :148-156 has no fish; `community.ts#donate` requires traceability.
- **Caller chain:** harvest (grade C at health < 70) -> inventory -> every outlet refuses.
- **Persisted before/after:** grade-C lot persists forever in inventory at its harvest value.
- **Ledger/NAV effect:** NAV carries an unsaleable lot; no disposal cost is ever posted.
- **Severity:** Medium.
- **Exact fix:** add a fish processing/waste outlet consuming C/dead lots at the C multiplier (or refuse harvest of C ponds until health recovers), posting a zero-or-discounted settlement and removing the lot.
- **Positive regression:** a grade-C lot exits at 0.85x and leaves inventory.
- **Negative regression:** a caller cannot relabel it to A at `sell_fish`.

## F4 - Pond structure wear can exhaust the capital basis in one grow-out (Medium)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `advanceAquacultureNight` structure wear :987-1005;
  `POND_REPAIR_CENTS_PER_POINT` :125.
- **Caller chain:** Night aquaculture pass -> structures[] condition -> NAV
  `pondStructureConditionCents` (`scoring.ts` :497-505).
- **Persisted before/after:** a healthy pond loses 2 points/night (100 -> 0 in ~50 nights of a 120-day grow-out); repair is 400c/point (40,000c per pond to restore).
- **Ledger/NAV effect:** NAV write-down unless repeatedly repaired.
- **Severity:** Medium.
- **Exact fix:** scale wear by acres or reduce the base wear; capitalise normal wear as depreciation instead of requiring repeated paid repairs.
- **Positive regression:** a healthy 120-day cycle leaves positive condition without repair.
- **Negative regression:** a neglected low-oxygen pond still wears faster than a healthy one.

## NEW-01 - Stocking basis is never relieved at mortality, harvest or sale (Medium)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `stockFishPond` :1242-1245; `advanceAquacultureNight` :1013-1027;
  `harvestFishPond` :1359-1379; `sellFish` :1629-1636.
- **Caller chain:** stock -> `livestock` debit; mortality -> `losses`/`cash`; harvest ->
  inventory lot only; sale -> `cash`/`livestock_sales`.
- **Persisted before/after:** after a full cycle the `livestock` account still holds the fingerling+feed basis while the fish were harvested and sold; the inventory lot was minted with no offsetting entry.
- **Ledger/NAV effect:** cost of goods is never recognised; the asset balance is stranded; NAV jumps at harvest by the full lot value.
- **Severity:** Medium.
- **Exact fix:** at harvest move the pond's remaining stocking basis `livestock` -> `inventory` in the same posting that mints the lot; write the dead share off to `losses` at mortality; keep one basis per pond so replay cannot relieve twice.
- **Positive regression:** stock 1,000 fingerlings, harvest after 10% mortality -> `livestock` falls by the remaining basis and `inventory` rises by it; NAV unchanged at cost.
- **Negative regression:** a second harvest/retry posts no additional relief and a fully dead pond drains its basis exactly once.

## FISH-N1 - Pond structure condition never gates production (Medium)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `FishPondState.conditionPct` is written at :1010 and by
  `repairFishPond` :738, but `advanceAquacultureNight`, `stockFishPond`,
  `harvestFishPond`, `careForFishPond` and `aerateFishPond` never read it; the
  structure `condition` is only ever read to compute further wear (:998-1000) and
  for NAV write-down (`scoring.ts` :463-505) - no production or sale gate reads it.
- **Caller chain:** Night wear -> structure condition -> NAV only; stocking and
  harvest ignore it.
- **Persisted before/after:** a pond at condition 0 still stocks, grows, and harvests at full health/grade.
- **Ledger/NAV effect:** repair (400c/point) buys back only book NAV, never production.
- **Severity:** Medium.
- **Exact fix:** derive a structural integrity factor from condition (e.g., water
  retention/oxygen penalty and a harvest gate below a floor), or document that
  condition is NAV-only and stop advertising `repair` as a husbandry recovery.
- **Positive regression:** stocking a zero-condition pond is refused (or carries a real growth/mortality penalty) until repaired.
- **Negative regression:** a 100-condition pond is unchanged.

## Low findings

## F5 - Pond status reports water demand as if it were delivered (Low)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `fishPondStatus` :409-410 vs Night :951-953.
- **Caller chain:** `get_fish_pond_status` -> `fishPondStatus`.
- **Persisted before/after:** under drought the status shows full water while `waterShortagePct` (persisted) is high and unpublished.
- **Ledger/NAV effect:** none; misleading observation.
- **Severity:** Low.
- **Exact fix:** report `waterDeliveredLToday` and `waterShortagePct`; keep demand in a separate field.
- **Positive regression:** in a shortage, `waterLToday` equals delivered litres.
- **Negative regression:** a fully supplied pond reports delivered == demand.

## F6 - Harvest leaves stocking stamps, weakening the season gate (Low)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `harvestFishPond` :1386-1408; `pondActionInSeason` :433-443.
- **Caller chain:** harvest -> restock before season -> `pondActionInSeason` sees old `stockedYearIndex`.
- **Persisted before/after:** a pond restocked in January is treated as a carry-over and can harvest out of season.
- **Ledger/NAV effect:** none directly.
- **Severity:** Low.
- **Exact fix:** clear `stockedYearIndex`/`stockedDay` at harvest, or key the carry-over exception to `fingerlings !== undefined`.
- **Positive regression:** a fresh pre-season restock is refused `OUT_OF_SEASON`.
- **Negative regression:** a genuinely carried-over pond may still finish early next season.

## F7 - Feed basis is both capitalised and expensed (Low)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `stockFishPond` :1233-1245; `careForFishPond` :1486-1490.
- **Caller chain:** stock -> `livestock`; care -> `feed`.
- **Persisted before/after:** upfront feed sits as an asset while daily feeding is expensed.
- **Ledger/NAV effect:** distorted expense/asset split.
- **Severity:** Low.
- **Exact fix:** split the stocking charge into fingerling capital and feed expense, or have care draw down the capitalised feed reserve.
- **Positive regression:** total feed cost equals reserve plus care draws.
- **Negative regression:** a harvested pond leaves no unexpired feed asset.

## F8 - Worker-gated pond actions consume no labour (Low)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `aerateFishPond` :573-582; `treatFishPond` :635-644; `careForFishPond` :1469-1478.
- **Caller chain:** `manage_fish_pond` handlers.
- **Persisted before/after:** action succeeds only with an available worker, yet no worker hours or wages change.
- **Ledger/NAV effect:** the labour gate is not priced.
- **Severity:** Low.
- **Exact fix:** deduct hours or post a wage for all three, or drop the gate.
- **Positive regression:** aeration reduces that worker's available hours.
- **Negative regression:** without a worker the action still returns `WORKER_UNAVAILABLE`.

## F9 - Mass-mortality marker has no consumer (Low)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `worstNightDeaths*` written :969-979; no read in `sellFish`/`fishLotConsumptionBlock`/`fishPondStatus`.
- **Caller chain:** Night -> pond seam; no reader.
- **Persisted before/after:** marker persists and is cleared at harvest without ever affecting a gate.
- **Ledger/NAV effect:** none.
- **Severity:** Low.
- **Exact fix:** consume it in a harvest/sale guard, publish it in status, or correct the comment to advisory.
- **Positive regression:** a pond flagged with mass mortality has a consequential refusal until treated.
- **Negative regression:** a healthy pond harvests normally.

## FISH-N2 - Pond capital posted to `equipment` while its NAV basis is a structure (Low)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `buildFishPond` :1166-1169 posts `equipment` debit; the
  structure resale basis is priced in the NAV `structures` bucket
  (`scoring.ts` :454-460, :497-505).
- **Caller chain:** `build_fish_pond` -> ledger and structures.
- **Persisted before/after:** capital sits in `equipment`; the asset is a pond structure.
- **Ledger/NAV effect:** chart-of-accounts mismatch; no double count in NAV because NAV reads structures.
- **Severity:** Low.
- **Exact fix:** post pond capital to the same asset account the structure basis represents (or a dedicated aquaculture asset account).
- **Positive regression:** the ledger account and NAV bucket agree on disposal/repair.
- **Negative regression:** the employed cash is unchanged.
