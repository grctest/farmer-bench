# Findings and fixes

Re-derived 2026-12-29 for `prompts/sales-prompts/18-milk-components-scc-farmer.md` from the current tree with source tracing and fixed-seed (`seed 1`) dispatcher probes.

## Verdict summary

- **The suspected dead seam from the prompt is NOT dead in the current tree.** `sccPriceAdjustmentCentsPerCwt` is live-called through `milkSettlementMultiplier`/`milkComponentPricing`/`milkOutletBlock`, and `milkSpoilageShare`, `milkGrade`, `milkAndBlock`, `milkComponentPricing`, `milkSettlementMultiplier`, `sellLivestockProduct` all have live callers and real settlement effects.
- **The 365-day component-milk loop is nevertheless blocked** by structural defects, ranked below. A best-effort seed-1 season sells milk 14 times (107,355 c) then loses its herd and halts bankrupt on day 314.

Severity: Critical = run-time crash or loop-breaking; High = blocks the season's core value flow; Medium = wrong money/observation or unreachable band; Low = ergonomics.

## Findings

### F-01 — Critical — Any calving crashes the tick on `embryoDonorGenetics: undefined`

- **Where:** `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` returns `embryoDonorGenetics: undefined` in both the loss branch and the calving result (lines ~327, ~337). `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` spreads that result into the herd (`...gestation` in `finalHerd`, line ~1785), writing an own property with `undefined`. The next `assertStateInvariants` → `src/farmbench/engine/state/invariants-standing-reload.ts#assertStandingReloadRoundTrip` calls `canonicalStringify`, which throws `TypeError: Canonical JSON does not allow values of type undefined` (`src/farmbench/core/canonical.ts:152`). The Night tick always reaches `assertStateInvariants` from `src/farmbench/engine/effects.ts#applyEffects` and `src/farmbench/engine/tick.ts:122`.
- **Why it matters for the milk lens:** calving is the only way a freshly bought dairy herd can start lactation (F-03). The engine's own calving path therefore kills the run before any milk check is possible.
- **Evidence (seed 1):** buy 6 dairy cows with `daysBred: 275`, advance days — the run throws on the day-8 Night tick; the state before the throw has `livestock[1].embryoDonorGenetics` present with value `undefined` (isolated by running the systems individually: the `livestock` system introduces it).
- **Fix:** omit the key when unset (conditional spread `...(herd.embryoDonorGenetics === undefined ? {} : { embryoDonorGenetics: undefined })` is not enough — instead conditionally *delete* it or only include when a donor stamp exists), or build the gestating patch with `removeUndefined` before spreading. Add a regression test that advances a bred cow through calving under `assertStateInvariants` (already covered by the Night cadence) and checks `canonicalStringify` survives.

### F-02 — Critical — Mastitis treatment cannot escape the withdrawal → missed-milking → re-infection loop

- **Where:**
  - `src/farmbench/tools/registry/animal-care.ts` `manage_dairy action=treat_mastitis` → sets `mastitis: 0`, `scc: 80`, posts a 16-tick withdrawal (`ANTIBIOTIC_WITHDRAWAL_DAYS.milkDiscardMaxHours = 96` / `calibrated-livestock.ts:629` → `recordTreatment`).
  - `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock` → `checkLivestockSaleAllowed` blocks collecting during the withdrawal (`WITHDRAWAL_BLOCKED`), before any `milkingsToday` increment.
  - `src/farmbench/engine/livestock-tick.ts` (night, lines ~1050–1080): `missed = min(3, milkings − sessionsDone)` = 2 during withdrawal, then `mastitisRiskFromMissedMilking(missed, scc, health)` (`dairy-operations.ts:955`) returns `{ addedCases: 1, sccUplift: 380 }` for `missed = 2, scc = 80, health = 100` (threshold `MISSED_MILKING_CASE_SESSIONS = 2`, `dairy-operations.ts:942`). So the Night after treatment re-adds a case and SCC returns above 400.
  - Because `scc = max(80, round(scc * (mastitis > 0 ? 1 : 0.75)))`, an untreated case freezes decay. Treating again repeats the loop.
- **Evidence (seed 1):** full-season probe (v7) treated 11 times, saw 25 `WITHDRAWAL_BLOCKED` and 13 `CLINICAL_SICK` sale attempts and 44 withdrawal collection blocks; the herd never recovered. Pure check: `mastitisRiskFromMissedMilking(2, 80, 100)` = `{addedCases: 1, sccUplift: 380}`. Background random mastitis (`0.004/tick`, `livestock-tick.ts` ~1101) makes a case near-certain over 365 days (~99.7 %).
- **Fix options (any one):**
  1. In `collectLivestock`, allow a withdrawal-active collection as a *discard-draw*: decrement the bucket, set `milkingsToday`/lastMilkingOrdinal and record a dumped loss — so `missed` does not accrue during withdrawal and the case cannot re-add.
  2. In `livestock-tick.ts`, do not derive `addedCases` from missed milking while a withdrawal is active (the animal is being milked and discarded in reality).
  3. Clear `mastitis`/`clinicalSick` when the treatment withdrawal elapses and no new exposure exists.
  Add a regression: treat → 4 days with no collection → `mastitis === 0`, `scc < 400`, a sale succeeds.

### F-03 — High — A first dairy herd cannot be bought lactating; the documented start is a no-op

- **Where:** `src/farmbench/tools/livestock/registry-livestock.ts#buyLivestock` (line 3539) strips `lactating`/`lactationDay` when `targetHerd === undefined` (`stripCallerLactation`), echoing them as ignored, and reports `lactationDay: 0`. `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` (line 1943) only honors them when `existingIndex >= 0`.
- **Why it matters:** a day-0 open dairy cow produces no milk (`dailyMilkKg`/Wood curve at day 0 = 0). The only alternative is `daysBred` → calving → F-01 crash.
- **Evidence (seed 1):** `buy_livestock { species:'dairy_cow', head:6, lactating:true, lactationDay:100 }` → `OK`, herd `lactationDay` 0, `ignoredArgs: ["lactating","lactationDay"]`.
- **Fix:** either allow a first-herd purchase to seed `lactationDay` through `purchaseLactationDay` + `dairyReplacementValuation` (the existing priced-lactation seam) or make the cow's first milk reachable without a crash (F-01). Update `lat.md/livestock.md` if the strip is intended.

### F-04 — High — Automatic winter lay-up blocks the milking parlor and bulk tank for days 1–45 and 330–365

- **Where:** `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` (around line 2600) lays up every idle machine when `isFreezingSeason(clock.day)` (`machinery.ts#isFreezingSeason`: `day <= 45 || day >= 330`). The parlor/tank are not "busy" work orders, so they are laid up every Night; `machineLaidUpForYear(machine, yearIndex)` then blocks `registry-livestock.ts#collectLivestock` with `MACHINE_OUT_OF_SERVICE` (line 1441) and `bulkTankServiceable`.
- **Evidence (seed 1):** buy used `milking_parlor` on day 1; after the first Night `laidUp: true, layUpYearIndex 0, layUpThroughYearIndex 1`; `collect` → `MACHINE_OUT_OF_SERVICE { condition: 58 }`. The full-season probe needed **90** `draw_machine_from_layup` calls to keep milk alive.
- **Fix:** exclude daily-use dairy equipment (`milking_parlor`, `bulk_tank`) from automatic winter lay-up, or make the lay-up skip a machine with a dairy herd bound to it (`herd.milkingParlorMachineId` / `tankMachineId`), or only lay up machines that were not used that day. Regression: collect succeeds on day 2 in the freezing season without an explicit draw.

### F-05 — High — `sales.saleableLots` hides and misquotes milk lots

- **Where:** `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (line 1574):
  - `[...state.inventory].filter(qty>0).sort(byId).slice(0, SALES_SLICE_LIMIT)` with `SALES_SLICE_LIMIT = 4` (`observe-views-slices.ts`). Milk lots are `LIV-<herd>-...` and sort after the four opening `L-00x` lots → dropped.
  - `basePriceCentsPerUnit = market?.pricesCents[lot.productId] ?? 0` — no milk price → 0.
  - `gradeDiscountResolution(quality.grade)` applies the crop grade table to the milk label `standard` → `gradeDiscountRate 0.28`; `netQuoteCentsPerUnit` clamps to `Math.max(1, ...)` = 1 c/lb.
  - `enablingTool: 'sell_spot'` (grain) instead of `sell_product`.
- **Evidence (seed 1):** after a 500 lb milk collect `sales.saleableLots` contained 0 milk lots (only the opening diesel lot); a synthetic milk-only inventory returned `{cropId:'milk', basePriceCentsPerUnit:0, gradeDiscountRate:0.28, netQuoteCentsPerUnit:1, enablingTool:'sell_spot'}`; the real sale quote was 19 c/lb × 0.963.
- **Fix:** in `buildSalesObservationSlices`, branch on `productId === 'milk'` (as `sellLivestockProduct` does with `productGrade = null`) and compute the readout from the lot's frozen `netPriceMultiplier` × the catalog `base_price` (19 c/lb), with `enablingTool: 'sell_product'`; surface `grade`, `scc`, `fatPct`, `proteinPct`. Do not let opening inventory crowd livestock lots out of the slice.

### F-06 — Medium — `milkSpoilageShare` is clocked from the herd, not the lot

- **Where:** `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (lines ~1395–1417): `daysUncollected = todayOrdinal − max(herd.lastMilkDay/year)` over dairy herds, then `milkSpoilageShare(tankTempC, daysUncollected * 24)`. `herd.lastMilkDay` is the last collect day (`registry-livestock.ts:1890`).
- **Consequence:** a lot held for days while the herd is milked daily gets `daysUncollected = 0` → 0 spoilage. A fresh lot inherits the herd's last-milking gap. The lot carries `origin.day/yearIndex` that is ignored.
- **Evidence (seed 1):** holding a lot 1 extra day at 5 °C → `milkSpoilageShare 0.4` (revenue 4,541 vs 9,542 clean); 2 days at 6.4 °C → 1.0 → `INVALID_SALE` revenue 0. (The mechanism works, but only because the herd was not milked in between.)
- **Fix:** compute the age and temperature per sold lot from the lot's own `origin` and a persisted lot storage temperature (or the max across lots), weighted by sold quantity; keep the herd clock only as a fallback.

### F-07 — Medium — The collect-time 4 °C hard gate dumps the whole bucket; the graded 4–9 °C band is unreachable at collect

- **Where:** `src/farmbench/engine/dairy-operations.ts#milkAndBlock` uses `tankCoolingOk(tankTempC)` (`tankTempC <= 4`, line 103) and returns `saleBlocked: true` for any warm reading. `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock` (line 1682) then decrements the whole bucket and returns `COOLER_FAILURE`. Meanwhile `sellLivestockProduct` uses `tankDumpShare` (graded 0–1 over 4–9 °C) and `milkOutletBlock` advertises only a full dump at ≥9 °C.
- **Evidence (seed 1):** tank 5 °C at collect → `COOLER_FAILURE { dumpedUnits: 200 }`, `unitsAfter: 0`; sale at 5 °C would retain 80 % (`tankDumpShare 0.2`).
- **Fix:** in `collectLivestock`, compute `dumpShare = tankDumpShare(tankTempC)`; discard `round(stockUnits * dumpShare)` (and price the loss via `dumpedMilkLossCents`), mint a lot for the retained portion; return `COOLER_FAILURE` only for `dumpShare >= 1`. Also unify the multi-herd tank temperature authority (`bulkTankObservation`) between collect and sale.

### F-08 — Medium — SCC ladder gaps and collect-vs-sale threshold mismatch

- **Where:** `src/farmbench/engine/calibrated-livestock.ts#sccPriceAdjustmentCentsPerCwt` (line 411): premium at ≤100k cells/mL (+40 c/cwt), penalty 350–500k (−75 c/cwt), reject ≥750k; 100–350k and 500–750k are `0`. `collectLivestock` passes `sccLimit: 400` to `milkAndBlock` (line 1682) so a lot is always ≤400k; the sale-side reject at 750k is unreachable for fresh lots.
- **Evidence (seed 1):** `scc 500` and `scc 800` at collect → `SCC_DUMPED`; pure scc 150 → `sccDiscount 1.0` (same as baseline), scc 400 → 0.959, scc 800 → rejected.
- **Fix:** use one SCC ladder across collect and settlement (or raise the collect cap to the calibrated reject); extend the adjustment to a monotone band so 100–350k is not a dead zone. Regression: boundary values 100k, 350k, 500k, 750k.

### F-09 — Medium — `manage_livestock` schema rejects the documented `feed` opt-ins

- **Where:** `manage_livestock` has no `inputSchema` (`src/farmbench/tools/livestock/livestock.ts:131`), so it uses the closed generated fallback (`src/farmbench/tools/input-schema-fallbacks.ts` / `.json`), which does not include `allowIncompleteRation`, `components`, `rationId`, `bunkCmPerHead`, `transitionDays`, `moldRisk` — all documented in the tool description and read by `feedLivestock` (`registry-livestock.ts:519`). Only `inventoryLotId` + `quantityKg` validate.
- **Evidence (seed 1):** `manage_livestock { action:'feed', herdId, inventoryLotId, quantityKg:500, allowIncompleteRation:true }` → `VALIDATION_ERROR { issues: [{ path:'', message:'must NOT have additional properties' }] }`; the same call without the flag is `OK`.
- **Fix:** add the documented feed keys to the `manage_livestock` fallback schema (or give the tool an explicit schema) so the ration opt-in is reachable.

### F-10 — Low — Arrival standstill and movement certificate block milk sales with no pre-sale signal

- **Where:** `src/farmbench/engine/livestock-sale-gate.ts` → `arrivalStandstill` (`livestock-husbandry.ts:1420`, `ARRIVAL_STANDSTILL_DAYS = 6`) and `certificateForHerd` (`livestock-movements.ts:437`). A herd bought with `buy_livestock` has a purchase movement without a certificate; the sale returns `STANDSTILL_BLOCK` then `CERTIFICATE_REQUIRED` (`enablingTool: 'manage_livestock action:movement'`).
- **Evidence (seed 1):** day-2 milk sale → `STANDSTILL_BLOCK` ("arrival 1 days ago"); after the standstill → `CERTIFICATE_REQUIRED`; issuing `manage_livestock action=movement` unblocks selling.
- **Fix:** surface the standstill end day and certificate status in the dairy herd observation and allow issuing the certificate up front (or auto-issue at purchase). Not a defect in the gate itself.

### F-11 — Low — `milkGrade` is presentational and collides with the crop grade table

- **Where:** `src/farmbench/engine/dairy-operations.ts#milkGrade` returns a label over the priced multiplier; `sellLivestockProduct` intentionally sets `productGrade = null` for milk. `buildSalesObservationSlices` does not, so it looks up the canonical crop grade table (`standard` → 0.28 discount).
- **Fix:** skip the canonical grade table for milk in the observation (F-05) and document that the milk grade is a label, not a separate price step.

### F-12 — Info — Prompt-flagged "suspected dead seam" verified live

- `src/farmbench/engine/calibrated-livestock.ts#sccPriceAdjustmentCentsPerCwt` has live callers: `dairy-operations.ts#milkSettlementMultiplier` → `#milkComponentPricing` → `collectLivestock`/`sellLivestockProduct`; `#milkSccDiscountFactor`; `#milkOutletBlock`.
- `milkSpoilageShare`, `milkGrade`, `milkAndBlock`, `milkComponentPricing`, `milkSettlementMultiplier`, `milkSpoilageShare` all resolve to live callers — no dead helper found. See [verification.md](verification.md) for the anchor table.


---

## Implementation status (2026-12-30)

Every finding was re-checked against the current tree before editing. Several
items (F-06 spoilage clock, F-07 collect graded dump, the unified SCC collect
threshold, and the calving-tick donor-stamp strip) had already been repaired in
the shared tree; the remaining defects were fixed here, and every fix has a
regression test in `tests/unit/engine/agent-sales-readiness-v2-milk-scc.test.ts`
(or the updated `enh-dairy-cull` / `livestock-dairy-depth` tests).

| Finding | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F-01 | Critical | Implemented and verified | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` (`assistBirthLivestock`, `parturitionLivestock` drop the donor stamp by destructuring instead of writing `embryoDonorGenetics: undefined`); the Night path in `livestock-tick.ts` (`clearsDonorStamp` + delete) already stripped the tick result. | Test `F-01 calving a bred herd survives the Night canonical-JSON invariant`; probe `/tmp/probe18/probe3.ts` (bred herd calved, head 7, no canonical-JSON throw). |
| F-02 | Critical | Implemented and verified | `src/farmbench/engine/livestock-tick.ts` (`advanceHerdForTick` — missed-milking mastitis risk skipped while a treatment withdrawal is active via `isWithdrawalComplete`). | Test `F-02 an active withdrawal does not re-seed mastitis from missed milkings`; probe `/tmp/probe18/probe3.ts` (after a Night with active withdrawal: mastitis 0, scc 80, missed 0). |
| F-03 | High | Implemented and verified | `src/farmbench/tools/livestock/registry-livestock.ts#buyLivestock` (first-herd lactation claim honored through `purchaseLactationDay` and priced with `dairyReplacementValuation`; `lactationValueSource: 'purchase_claim'`); stale test contract updated in `tests/unit/engine/enh-dairy-cull.test.ts`. | Tests in `enh-dairy-cull.test.ts` (`a first dairy herd can be bought lactating at a priced lactation premium`); probe `/tmp/probe18/probe.ts` (`lactationDay 100`, premium 596154). |
| F-04 | High | Implemented and verified | `src/farmbench/engine/machinery-system.ts` (`DAIRY_DAILY_USE_EQUIPMENT` + skip in `applyAutomaticMachineLayUp`). | Test `F-04 automatic winter lay-up skips the milking parlor in a freezing night` (parlor kept, sprayer laid up); probe `/tmp/probe18/probe5.ts` (day 330: parlor laidUp false, sprayer true). |
| F-05 | High | Implemented and verified | `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (milk ranked first, catalog base 19 c/lb, no crop grade table, frozen `netPriceMultiplier` quote, `enablingTool: 'sell_product'`, milk fields); `src/farmbench/engine/observe.ts#SaleableLotObservation`. | Test `F-05 saleable lots quote a settled milk lot off component pricing`; probe `/tmp/probe18/probe.ts` (base 19, gradeDiscountRate 0, netQuote 18, sell_product, grade/scc/fat/netMult surfaced). |
| F-06 | Medium | Implemented and verified (in-tree fix re-verified) | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (spoilage age from the oldest unsold lot `origin`, herd clock only as fallback). | Probe `/tmp/probe18/probe7.ts` (lot origin day 1 sold day 3 at 5 °C → `milkSpoilageShare 0.8`, dump 0.2, revenue 1516). |
| F-07 | Medium | Implemented and verified (in-tree fix re-verified) | `src/farmbench/tools/livestock/registry-livestock.ts#collectLivestock` (`tankDumpShare` partial dump; only a full dump refuses). | Probe `/tmp/probe18/probe6.ts` (5 °C collect OK with `tankDumpShare 0.2`; sale settles 0.2 → revenue 7655). |
| F-08 | Medium | Implemented and verified | `src/farmbench/engine/calibrated-livestock.ts#sccPriceAdjustmentCentsPerCwt` (continuous monotone ladder: premium ≤100k, 100–350k ramp, 350–500k band, 500–750k ramp, reject ≥750k); collect/sale thresholds already unified at `MILK_SCC_THRESHOLDS.limit` 750. | Test `F-08 SCC adjustment closes the 100-350k and 500-750k dead zones`; stale `enh-dairy-cull`/`livestock-dairy-depth` assertions updated. |
| F-09 | Medium | Implemented and verified | `src/farmbench/tools/input-schema-fallbacks.ts` (`CROSSFIX_HANDLER_ARG_KEYS.manage_livestock` feed keys; `allowIncompleteRation`/`allowHazard` typed boolean). | Test `F-09 manage_livestock accepts the documented feed opt-ins`; probe `/tmp/probe18/probe.ts` (`allowIncompleteRation: true` accepted). |
| F-10 | Low | Implemented and verified | `src/farmbench/engine/observe-views.ts` (`milkSaleReadiness` on `parlourCrew` and the dairy herd observation); `src/farmbench/engine/observe.ts#HerdObservation`. | Test `F-10 the dairy observation discloses the arrival standstill and certificate`; probe `/tmp/probe18/probe2.ts`. |
| F-11 | Low | Implemented and verified | Folded into F-05 (milk grade is a label; the crop grade table is skipped for milk lots). | Test `F-05`. |
| F-12 | Info | No code change needed | `sccPriceAdjustmentCentsPerCwt` etc. verified live in the current tree. | Source trace (unchanged). |
| 02-echo | Medium | Implemented and verified | `src/farmbench/engine/state/storage-state.ts` (`componentMultiplier`/`sccDiscount` lot fields); `registry-livestock.ts#collectLivestock` writes them; `registry-livestock-sales.ts#settledMilkPricingFromLots` aggregates and echoes instead of hard-coded 1/1. | Test `F-13 sale echoes the frozen component and SCC split, not 1/1`; probe `/tmp/probe18/probe2.ts` (comp 0.943, sccD 1.022). |
| 01/04-predict | Medium | Implemented and verified | `src/farmbench/tools/registry/animal-care.ts#dairyStatusData` (predicted `milkGrade`, `componentMultiplier`, `sccDiscount`, `netPriceMultiplier`, `milkRejected`); `observe-views.ts` herd observation (`milkPricing`); `observe.ts#HerdObservation`. | Test `F-14 get_dairy_status publishes predicted grade and multiplier`; probe `/tmp/probe18/probe.ts`. |
| 05-disposal | Medium | Implemented and verified | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (fully spoiled lot disposed with `livestockSaleBookValueEntries` write-off and `dumpedMilkLossCents` foregone value instead of `INVALID_SALE` with stock stuck). | Test `F-15 a fully spoiled milk lot is disposed with a priced write-off`; probe `/tmp/probe18/probe5.ts` (disposed, revenue 0, milk removed, loss 9500). |

### Intentional behavior changes

- A first dairy herd purchase now honours the advertised `lactating` /
  `lactationDay` fields and charges the priced lactation premium (previously
  stripped and echoed). `buy_livestock` now returns `lactationValueSource:
  'purchase_claim'` for that case.
- `sccPriceAdjustmentCentsPerCwt` is now a monotone ramp rather than a
  three-step table. The documented anchors (≤100k +40, 350–500k −75, ≥750k
  reject) are unchanged; 100–350k and 500–750k now move the price instead of
  returning 0.
- Automatic winter lay-up leaves `milking_parlor` and `bulk_tank` operating.
  An explicit `lay_up_machine` request still lays them up.
- A fully spoiled milk sale now disposes the lot at zero proceeds and posts an
  inventory write-off instead of refusing with `INVALID_SALE`.
