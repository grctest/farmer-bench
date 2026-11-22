# Findings and fixes — dairy-cull and replacement farmer (v3 fresh audit)

Severity: **Critical** blocks a 365-day season or the core buy-cull-replace loop; **High** major advertised capability dead, unusable or misleading; **Medium** partial/dead mechanics or hidden state; **Low** schema/doc drift with small agent impact.

Status is **NEW** (first audit for this scenario) or **still-open** (inherited from related v3 audits and re-verified here); **FIXED** marks a post-v2 remediation verified in current code. All line numbers were re-verified against the current tree; no v1/v2 line numbers were reused.

---

## Critical

### DCR-01 (NEW) — `buy_livestock` cannot buy a mature productive replacement

**Evidence.** `buyLivestock` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:874-892`) sets `adult:true -> ageDays >= 450`. The new-herd branch writes `daysSinceBirth: ageDays` (`:963`) and the genetics seed computes `bornOrdinal = day - (ageDays ?? 0)`, `bornYearIndex = Math.floor(bornOrdinal/365)`, `bornDay = bornOrdinal - bornYearIndex*365` (`:989-1002`). On day 1 any `ageDays > 1` produces a negative `bornYearIndex`; `assertGeneticsRecord` requires `optionalDate(bornYearIndex, bornDay)` (`src/farmbench/engine/state/invariants-advanced-systems.ts:882`) and `isYear` requires `>= 0` (`:887`). The next `end_phase` throws `TypeError: genetics record H-002-P0-1-1 is invalid` via `assertStateInvariants` → `runScheduler` → `runTick`.

**Probe.** Seed-1 `buy_livestock {speciesId:'dairy_cow',head:5,adult:true,bred:true,daysBred:270}` returned OK; the first `end_phase` threw. `ageDays:2000` reproduced the crash. Because the run day never reaches 450 inside 365 days, there is **no** safe way to state a mature age. Buying `bred:true` without `adult` works but seeds an age-0 heifer.

**Impact.** The buy half of buy-cull-replace cannot source a productive milker; the documented adult path is a crash.

**Exact fix.** Clamp the birth date in `buyLivestock`: `const bornYearIndex = Math.max(0, Math.floor(bornOrdinal / 365)); const bornDay = bornYearIndex === 0 ? Math.max(1, bornOrdinal) : bornOrdinal - bornYearIndex * 365;` (or relax `isYear` to permit pre-run years). Seed `daysSinceBirth` from `ageDays` and a starting lactation curve from `calibratedPeakYieldKg()` when `adult` is requested. Add a regression test: buy adult, run one `end_phase`, assert no throw and a productive `lactationDay`.

### DCR-02 (NEW) — Age-less purchased stock is a newborn cohort that dies out

**Evidence.** With no `ageDays`, `registry-livestock-sales.ts:963` omits `daysSinceBirth`, so the herd is age 0. Live mortality in `src/farmbench/engine/livestock-tick.ts` uses cohort age/condition terms, not the mature-cow baseline.

**Probe.** Seed-1, unfed: 20 dairy head → 6 by day 2 → 7 by day 4 → 0 by day 7; health 100 → 82 → 46 → 12.5. Fed 400 kg/day from the opening `layer-ration` lot: 10 head → 0 by day 60. The season probe logged `lactationDay: 305` with `head: 0` at day 360.

**Impact.** No strategy can keep a stall filled with a productive milker for a season; replacement purchases are sunk cost.

**Exact fix.** Give purchased stock an honest adult age/lactation baseline (DCR-01), make `daysSinceBirth` mandatory on cattle buys, and add a 30-day survival assertion for a bought adult at baseline feed. Add a death-cause notice so attrition is attributable.

---

## High

### DCR-03 (NEW) — Arrival standstill bypassed by `cull_livestock` and `send_to_processing`

**Evidence.** `arrivalStandstill` (`src/farmbench/engine/livestock-husbandry.ts:856-897`, 6 days) is called by `manage_livestock sell` (`src/farmbench/tools/livestock/registry-livestock.ts:1250-1264`) and `manage_livestock auction` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:215-228`). `cull_livestock` checks only `saleGateForHerd` (`src/farmbench/tools/registry/animal-care.ts:627-636`); `send_to_processing` checks quarantine/withdrawal/`saleGateForHerd` (`src/farmbench/tools/registry/markets.ts:1398-1437`) but not standstill.

**Probe.** Same-day after purchase: `sell` and `auction` returned `STANDSTILL_BLOCK {daysRemaining:6}`; `cull_livestock` returned `OK` (127,741c) and `send_to_processing` returned `OK` (145,460c).

**Exact fix.** Add `arrivalStandstill`, `herdQuarantined` and `checkLivestockSaleAllowed` to both handlers before mutation, returning the published codes.

### DCR-04 (NEW) — Standstill clock invisible to the agent

**Evidence.** `foundation.ts#herdStatus:180` uses `standstillStatus(herd)` (reportable-disease standstill), not `arrivalStandstill`. `get_livestock_movements` reports the purchase movement but a `standstill:false` flag. No `buildObservation` alert names the block.

**Probe.** On the arrival day, `get_herd_status` reported `standstill:{active:false,daysRemaining:0}` and `get_livestock_movements` reported `standstill:false` while `sell`/`auction` returned `daysRemaining:6`.

**Exact fix.** Publish `arrivalStandstill(...)` in `herdStatus` and the movements view; add a `arrival_standstill` observation alert naming the blocked outlets and clear day.

### DCR-05 (NEW) — No housing/empty-stall observability; cap only fires with explicit `housingId`

**Evidence.** No registered tool returns housing inventory or occupancy. `buyLivestock` (`registry-livestock-sales.ts:842-873`) checks `checkHousingCapacity` (`src/farmbench/engine/housing.ts:334-351`) only when `housingStruct` is found; otherwise the species cap applies.

**Probe.** After `create_housing {kind:'freestall',capacityHead:5}`, an explicit `housingId:'HSG-1'` buy of 6 returned `HOUSING_FULL` and a buy of 5 succeeded; a separate bare buy after housing creation reached 20 head.

**Exact fix.** Add `get_housing_status` publishing `capacityHead`, `housingOccupancy(state.housings, state.livestock)` and free stalls; include a `housing` projection in `buildObservation`; default `buy_livestock` to the single active facility when one exists.

### DCR-12 (NEW) — Turnover is cash-negative and not rewarded

**Evidence / probe.** Seed-1 fed 365-day turnover vs hold: both NAV $265,860 → ~$220,000, both 0 head by day ~60; turnover cash $0 after ~38 head bought vs hold ~$26,057; zero cull revenue because head was gone before cull days. Household draw is 300,000c/month plus property tax/interest/upkeep, with no profitability floor (`lat.md/validity-evidence#Baselines`). Parlor costs 9,000,000c of 10,000,000c starting cash.

**Exact fix.** Resolve DCR-01/DCR-02 first, then recalibrate fixed costs/yield with external data and publish a profitability floor; add a cheaper milking path; add a `cull_cycle_profit` readout that nets purchases, cull receipts, feed and attrition.

### DCR-14 (still-open, F7/F19) — Processor path skips movement gates and pays a delayed receivable

**Evidence.** `send_to_processing` (`markets.ts:1363-1614`) never calls `arrivalStandstill`, `issueMovementCertificate` or `appendHerdMovement`, and books a `receivables` item due 14 days later (`:1553-1594`). `sellLivestockProduct` also skips certificate/standstill checks.

**Exact fix.** Call the movement helpers and standstill gate; offer a priced early-settlement factor for processor receivables.

---

## Medium

- **DCR-06 (still-open, BG-12/F21) — `replacementRate` dead.** `DEFAULT_REPLACEMENT_RATES` (`src/farmbench/engine/livestock-genetics.ts:18-23`) and `replacementRate` (`:251-267`) have no callers; no tool publishes a replacement target. Fix: wire into `getGeneticsStatus`/`get_herd_status` and `buildObservation` as `replacementTargetHead` with a `replacement_due` alert.
- **DCR-07 (still-open, F5) — Dry-off uncalibrated.** `shouldDryOff(days, dryPeriodDays = 0)` (`src/farmbench/engine/dairy-operations.ts:335`) and all live callers (`livestock-tick.ts:447,795`; `observe.ts:1809`; `livestock-breeding.ts:239`) use the 305-day default; `dairyDryOffDue` (`src/farmbench/engine/calibrated-livestock.ts:228-235`, day 245) is imported but unused. Fix: pass `CALIBRATED_DAIRY.dryPeriodDays` at all live sites.
- **DCR-08 (NEW) — Fee/bid-spread mechanics only on the auction path.** `auctionFeeSchedule`/`auctionSale`/`auctionBidsFromPrice` (`src/farmbench/engine/livestock-processing.ts:47,95,354`) are called only from `registry-livestock-depth.ts:296-324`; `cull_livestock` and `send_to_processing` settle at flat catalog cull value. Fix: share one `cullSettlementCents` seam and report fees/spread on every outlet.
- **DCR-09 (NEW) — Processor capacity and acceptance gates inert for dairy.** `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD = 500` (`livestock-processing.ts:24`) vs a probe `remainingToday: 499`; `processorDeliveryAcceptance` (`:306-351`) has no callers in `send_to_processing`. Fix: scale capacity to herd size and enforce the welfare/weight gate.
- **DCR-10 (NEW) — Cull signals absent from observation.** `buildObservation` `herds` carries only id/species/head/feedReserve/health/water/productUnits/lactation; no condition, SCC, cull value, standstill clock or feed-reserve days. No dry-run for livestock tools (`src/farmbench/tools/dry-run.ts#DRY_RUN_DOMAINS`). Fix: enrich the projection and add `preview_cull`.
- **DCR-11 (NEW) — Cull sale is an undiscoverable two-step chain.** Bare `sell_product {product:'cull-cow'}` → `INSUFFICIENT_INVENTORY`; bare `process_livestock {product:'cull-cow'}` → `UNKNOWN_HERD {herdId:''}`; with `herdId` it mints a lot that `sell_product` settles. Fix: add `enablingTool: 'process_livestock'` to the rejection and require/validate `herdId` clearly.

## Low

- **DCR-13 (NEW) — Handler argument vocabulary undiscoverable.** `buy_livestock` needs `species`/`speciesId`, `head`; `manage_livestock feed` needs `inventoryLotId`/`quantityKg` (`registry-livestock.ts:275-276`); `collect` needs `product` (`:552`); `order_input` needs `product`/`quantity` (`registry/inputs.ts:38-41`); `send_to_processing` needs `species`/`headCount`. Tool descriptions and fallback schemas do not advertise these consistently. Fix: advertise keys and add aliases in `normalizeToolArgKeys`.

---

## Fixed and verified in current code

- Cull pricing is engine-derived and caller price marks are ignored and reported in `ignoredArgs` (`registry-livestock.ts:1191-1201,1222-1225`; `animal-care.ts:677-706`).
- `process_livestock` mints all cull/meat product lots; `sell_product` settles them with residue test, welfare and friction (`registry/animal-care.ts:761-907`; `registry-livestock-sales.ts:145`).
- Auction path fully wires standstill, quarantine, withdrawal, commission, yardage, seeded bid spread and reserve (`registry-livestock-depth.ts:199-324`).
- `buy_livestock` halts at `HOUSING_FULL` when a housing facility is named (`registry-livestock-sales.ts:849-866`).
- Livestock-first opportunity ranking and herd-gated tool availability are live (`lat.md/agent-readiness`, verified in seed-1 `get_profit_levers` and `get_observation`).

## Current status index

| ID | v1/v2 equivalent | Current (v3 fresh) |
|---|---|---|
| DCR-01 | — | NEW (Critical) |
| DCR-02 | cow-farmer N2 (partial) | NEW (Critical, sharper form) |
| DCR-03 | cow-farmer F7/F19, BG-08 | NEW (re-verified) |
| DCR-04 | cow-farmer F10 residual | NEW (re-verified) |
| DCR-05 | cow-farmer F10 residual | NEW (re-verified) |
| DCR-06 | BG-12/F21 | still-open |
| DCR-07 | F5 residual | still-open |
| DCR-08 | — | NEW |
| DCR-09 | F7/F19 residual | NEW |
| DCR-10 | F10/N5 residual | NEW |
| DCR-11 | F4-adjacent | NEW |
| DCR-12 | cross-persona economic residual | NEW (scenario-specific evidence) |
| DCR-13 | N5 | NEW |
| DCR-14 | F7/F19 | still-open |

## Recommended fix order

1. **DCR-01/DCR-02** — make adult replacement purchase invariant-valid and productive; add the one-tick and 30-day survival regression tests. This unblocks the entire strategy.
2. **DCR-03/DCR-04** — close all four outlets with the same standstill gate and surface the countdown; otherwise turnover discipline is unenforceable and invisible.
3. **DCR-05/DCR-10** — expose housing/empty stalls and cull value in observation so the agent can plan a replacement before a stall sits empty.
4. **DCR-06/DCR-07** — publish replacement pressure and move dry-off to the calibrated threshold.
5. **DCR-08/DCR-09/DCR-11/DCR-14** — unify outlet pricing/gates and make the cull-product chain discoverable.
6. **DCR-12** — recalibrate economics with external data; do not patch with arbitrary constants.
