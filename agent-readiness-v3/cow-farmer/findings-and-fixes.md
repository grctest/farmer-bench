# Findings and fixes — cow-farmer v3 re-analysis

Severity: **Critical** blocks a 365-day season or the core cattle loop; **High** major advertised capability dead, unusable or misleading; **Medium** partial/dead mechanics or hidden state; **Low** schema/doc drift with small agent impact.

Status is **FIXED**, **partially-fixed**, **mostly-fixed**, **largely-resolved**, **still-open**, or **NEW**, re-derived from current source and seed-1 probes. Line numbers were re-verified; do not reuse v1/v2 line numbers. IDs match v1/v2 where the finding still exists.

---

## Critical

### N4 (NEW) — `buy_livestock adult:true` writes an invalid genetics birth date and crashes the next tick

**Evidence.** `src/farmbench/tools/livestock/registry-livestock-sales.ts:874-892` derives `ageDays` (`adult:true` -> 450). The new-herd branch writes `daysSinceBirth: ageDays` (`:963`). The genetics seed computes `bornOrdinal = yearIndex*365 + day - ageDays`, `bornYearIndex = Math.floor(bornOrdinal/365)`, `bornDay = bornOrdinal - bornYearIndex*365` and writes both to the record (`:989-1002`). On day 1 with `ageDays=450`, `bornOrdinal=-449` -> `bornYearIndex=-2`. `assertGeneticsRecord` requires `optionalDate(record.bornYearIndex, record.bornDay)` (`src/farmbench/engine/state/invariants-advanced-systems.ts:882`); `optionalDate` -> `isYear` requires `value >= 0` (`:1094-1104,1127-1129`). The next `end_phase` throws `TypeError: genetics record H-002-P0-1-1 is invalid` via `assertStateInvariants` -> `runScheduler` -> `runTick`.

**Probe.** Seed-1 `buy_livestock {speciesId:'dairy_cow',head:5,adult:true,bred:true,daysBred:270,housing:'range'}` returned OK, then the first `end_phase` threw at `invariants-advanced-systems.ts:887`. Because a breedable cow needs `ageDays >= 450` and a 365-day run's day never exceeds that, `adult:true` is *always* unsafe in year 0. This is a regression introduced by the post-v2 F3 fix that added mature/bred stock purchase.

**Impact.** The only advertised way to start with a mature cow hard-crashes the season. Buying `bred:true` *without* `adult` is the working alternative and was used to verify calving.

**Exact fix.** In `buyLivestock` (`registry-livestock-sales.ts:989-1002`), clamp the genetics birth date for purchased adults, e.g. `const bornYearIndex = Math.max(0, Math.floor(bornOrdinal/365)); const bornDay = bornYearIndex === 0 ? Math.max(1, bornOrdinal) : bornOrdinal - bornYearIndex*365;` or relax `isYear` to allow pre-run birth years. Add a dispatcher regression test: buy an adult cow, run one `end_phase`, assert no throw.

### F3 — Purchased cattle breeding/calving/colostrum — partially-fixed (was still-open in v2)

**v2 claim.** `daysSinceBirth` advanced 4x/day, purchased cattle could not breed/calve, colostrum reserve never seeded, `parturition` never consumed, `advanceGestation` dead.

**Current evidence (mostly fixed).**
- `buyLivestock` accepts `ageDays`/`daysSinceBirth`, `adult:true` and `bred`/`daysBred` (`registry-livestock-sales.ts:874-892,963-972`).
- `daysSinceBirth` increments once per Night (`livestock-tick.ts:399-401`).
- `breed` defaults `gestationDays` to `BREEDING_WINDOWS[expected].gestationDays` = 283 (`registry-livestock-husbandry.ts:227-231`).
- Night calving calls `advanceGestation`, records a birth, resets `daysSinceBirth`/lactation/mastitis/SCC and calls `recordHerdBirth` with `COLOSTRUM_LITRES_PER_CALF` (`livestock-tick.ts:965-998`).
- `parturition`/`calving` is a live `manage_livestock` action using `advanceGestation` and seeding a colostrum reserve (`registry-livestock-husbandry.ts:1278-1377,1386-1387`); `advanceGestation` is also called from `livestock-breeding.ts:246`.
- `get_herd_status` exposes `lactationDay`, `breeding`, `gestationDays`, `calvingDate` (`src/farmbench/tools/registry/foundation.ts:142-215`).

**Probe.** A bred cow (`daysBred:270`) calved on day 14 with `colostrum.reserveL=2`, `lactationDay=0`, breeding reset to `open`. `rebreed` on day 17 correctly returned `REBREEDING_TOO_SOON {daysSinceBirth:3, voluntaryWaitDays:60}`.

**Residual.** The mature-stock route crashes (N4); `COLOSTRUM_WINDOW_DAYS = 1` (`livestock-nutrition.ts:21`) makes colostrum easy to miss; a second in-year calving is only theoretical (~day 357) and was not demonstrated.

**Exact fixes.** N4 fix above; widen the colostrum window to 2-3 days or count grace from `lastBirthDay`; name `give_colostrum` in the calving alert's `requires`; add a two-lactation-in-one-year regression probe.

### F1 — Winter stored-forage invariant crash — FIXED since v1

**Evidence.** `src/farmbench/engine/livestock-nutrition.ts:657-668` rounds `wantKg` and subtracts integer quantities; `consumeStoredForage` no longer writes fractional inventory lots.

**Probe.** The 365-day fed-dairy probe reached day 361 with ~56,000 kg of hay remaining and no invariant crash. No action needed.

### F4 — Four of five `sell_product` aliases could never settle — FIXED since v1

**Evidence.** `src/farmbench/tools/registry/animal-care.ts:761-907` `process_livestock` consumes head, enforces sale gates (`:803-833`), prices from the catalog (`:834-849`) and mints a saleable lot (`:881-891`). The collect-path relabel hole is closed by the per-species daily product allowlist.

**Probe.** `process_livestock {product:'cull-cow'}` + `sell_product {product:'cull-cow', quantity:1}` settled 148,680c with residue test and welfare multiplier. Fixed.

---

## High

### F2 / F9 — Undiscoverable / omitted tool arguments — FIXED at schema boundary; residual N5

**Evidence (fixed).** `src/farmbench/tools/input-schema-fallbacks.ts:24-152` merges `COMMON_TOOL_ARG_KEYS` (including `inventoryLotId`, `quantityKg`, `quantityL`, `species`, `head`, `focus`) into every generated schema; `registry.ts:224-236,431-437` uses it for closed validation.

**Residual (N5).** `registry-types.ts#TOOL_ARG_ALIASES` still maps `lot_id -> lotId`, not `lot_id -> inventoryLotId`, and has no `quantity -> quantityKg/quantityL` action-aware mapping. Handlers read non-obvious names: `order_input` -> `product`/`quantity` (`inputs.ts:38-43`), `mix_tmr` -> `grainLotId`/`grainKg`/`proteinLotId`/`proteinKg` (`inputs.ts:365-455`), health tools -> `kind`/`task` (`herd-health.ts:33-34,63-64`), `send_to_processing` -> `species` (`markets.ts:1371`). Probe failures with the obvious names are documented in stages 2/4/7.

**Exact fix.** Advertise these keys in schemas/descriptions and add aliases in `normalizeToolArgKeys` (`registry-types.ts:224`).

### F5 — Calibrated dairy stack dead on the live sale path — mostly FIXED

**Current evidence.** `dailyMilkKg` calls `woodLactationYieldLbPerDay` with `calibratedPeakYieldKg()` (`dairy-operations.ts:53-65`; callers `registry-livestock.ts:710`, `registry-livestock-sales.ts:400`, `livestock-tick.ts:105,798-823`). `milkSettlementMultiplier` uses `sccPriceAdjustmentCentsPerCwt`, protein/butterfat adjustments and a Class III base derived from `CALIBRATED_DAIRY` (`dairy-operations.ts:403-506`). The calibrated constants are therefore live for yield and price, contrary to v2.

**Residual.** `peakYieldKg: 27` remains in `registry-livestock-husbandry.ts:138` and `livestock-cohorts.ts:320,986`; the live dry-off still uses `shouldDryOff(lactationDay)` default 305 rather than the calibrated 60-day dry period from `dairyDryOffDue` (`livestock-tick.ts:447,795`).

**Exact fix.** Replace the hardcoded peaks with `calibratedPeakYieldKg()`; call `dairyDryOffDue`/`shouldDryOff(days, CALIBRATED_DAIRY.dryPeriodDays)` in the tick.

### F6 — Beef growth / feedlot payout — partially-fixed (unchanged from v2)

**Evidence.** `GROWTH_SPECIES = ['feedlot','swine','broiler']` (`livestock.ts:31`) and the tick applies calibrated feed-conversion gain capped by cohort potential (`livestock-tick.ts:726-731`); no `beef_cow_calf`/`dairy_cow` curves. `send_to_processing` pays feedlot at `weightLb * 0.62 * graded-carcass` using a 500 kg fallback as a 14-day receivable (`markets.ts:1474-1490,1553-1564`). `manage_markets weight` now accepts cattle aliases (`market-rhythm.ts:64-70`; L3 fixed).

**Exact fix.** Add cow growth curves or route all detail levels through `weightAtAgeKg`; calibrate purchase price vs carcass price/dressing share.

### F7 / F19 — Processor mechanics and movement gates bypassed — partially-fixed

**Evidence (fixed).** `send_to_processing` (`markets.ts:1363-1612`) enforces quarantine (`:1398`), withdrawal (`:1409`), per-head sale gate (`:1426`), welfare/transport (`:1508-1535`), a persisted daily capacity counter `processorDeliveryUsage` read by `processorDeliverySlots` (`:1438-1454`) and books a 14-day receivable (`:1553-1594`).

**Evidence (still-open).** No `auctionFeeSchedule`/commission/yardage, no `arrivalStandstill`, no `issueMovementCertificate`, no `appendHerdMovement` in `markets.ts`; those live only in the depth handlers `registry-livestock-depth.ts:149-320,349-430`. `manageProcessorQueue` (`registry-livestock-depth.ts:57-70`, registered at `markets.ts:1656`) does not read `processorDeliveryUsage`. `sellLivestockProduct` also skips certificate/standstill checks.

**Exact fix.** Delegate `send_to_processing` to `processor_delivery` or call the fee/standstill/movement helpers directly; make `manageProcessorQueue` report used capacity; add certificate/standstill checks to both primary sale tools.

### F8 — Livestock mutation tools advertised before a herd exists — FIXED

**Evidence.** `src/farmbench/tools/registry.ts:458-466` defines `LIVESTOCK_ONLY_TOOLS` covering `schedule_sync_protocol`, `transfer_embryo`, `schedule_health_programme`, `run_herd_diagnostic`, `get_herd_health_status`, `manage_herd_work`, `mix_tmr`, `sell_product`, `send_to_processing`, and `availableToolsForState` filters by it and by `prerequisite` (`:471-488`). `herdHealthToolEntries` also carries per-tool `available`/`prerequisite` (`herd-health.ts:28-29,58-59,94-95`). Fixed.

### F10 — No dairy/calving alerts; herd status hides lactation — mostly FIXED

**Evidence (fixed).** `observe.ts:1786-1855` publishes tank-dump, dry-off (`shouldDryOff`), calving (`breeding.daysBred` vs `gestationDays`), attrition-risk and scheduled-`parturition` alerts. `foundation.ts#herdStatus` publishes `lactationDay`, `breeding`, `gestationDays`, `calvingDate`. Probe produced `calving:H-002:due:medium` and a herd-status payload with all dairy fields.

**Residual.** No dedicated feed-reserve or housing-capacity alert; `feedReserveKg` is only in the herd-status payload (`observe.ts:689-691`).

**Exact fix.** Add `feedReserveAlerts`/`housingAlerts` to `allAlerts` using `reserveCoverageDays`/`checkHousingCapacity`.

### F11 / N1 — Profit levers misroute cattle revenue; no herd lever in observation — FIXED

**Evidence.** `profit-opportunities.ts:126-132,336-345` now includes `dairy`, `livestock_processing`, `bootstrap_herd`, `herd`, `health`; `observe.ts:1092-1143` ranks by active domain. Probe: opportunities went from `poultry,crop,livestock_processing,herd` to `dairy,poultry,crop,livestock_processing` after buying a dairy herd. Fixed (four-slot cap remains at `observe.ts:43`).

### F18 — Component/SCC multiplier applied twice; tank ambient inert — FIXED

**Evidence.** Collect books a ledger-neutral lot at catalog value (`registry-livestock.ts:769-783`); sale applies `milkSettlementValueCents(baseRevenue, netMultiplier)` once plus `milkSpoilageShare` (`registry-livestock-sales.ts:548-599`); `dairyTankTick` receives `ambientC: runWx.tMaxC` (`livestock-tick.ts:734-741`); `milkSpoilageShare` now has live callers. Fixed.

---

## Medium

- **F12 — Starvation mortality effectively disabled — still-open.** `dailyMortality` (`livestock-reserves.ts:176`) reachable only via superseded `mortalityCheck` (`livestock.ts:141-142`, labelled stub at `livestock-tick.ts:3-5`). Live tick mortality uses `cohortDailyMortalityRate`, thermal, disease, condition and grazing terms (`livestock-tick.ts:770-783`). `rollupCohortHungerThirst` still has no callers. Fix: feed `feedSufficiency` into the live tick rate and call the rollup.
- **F13 — Vaccine fridge cold chain cosmetic — still-open.** `vaccineEfficacy` (`herd-work.ts:339`) read only by tool displays (`herd-work.ts:121`, `animal-care.ts:258,461`); `vaccinateHerd`/`advanceHerdDisease` ignore it. Fix: multiply coverage by efficacy.
- **F14 — `hoof_trim` paid dead end — FIXED.** `manage_herd_work action=trim` calls `runHoofTrimSession` (`herd-work.ts:78-88`); probe scheduled/completed a weigh session and the trim action exists.
- **F15 — Cattle ration phases inert — FIXED.** `FEED_PHASES` imported and used (`registry-livestock.ts:48,383-386`).
- **F16 — Grazing rotation dead — FIXED.** `checkRotation`/`grazePaddock` called from `registry/housing.ts:388-397,455-496`.
- **F17 — MMP applicability disconnected from herd — partially-fixed.** Herd AU now derived and used (`manure-management.ts:93-102`); `manage_manure register` writer exists (`manure-storage.ts:38-62`). Residual: 500-AU threshold unreachable within head caps (probe: 20 dairy = 20.3 AU, effective 400, `safo_exempt`); no MMP alert in observation; the `register` action writes storage facilities, not `compliance.manureFacilities` used by `manureManagementStatus`. Fix: lower threshold or let storage registration contribute design AU, add an MMP observation alert, and add a compliance-facility writer.
- **F20 — Residue fine provisional / species maps disagree — partially-fixed.** The fine is now posted to the ledger (`registry-livestock-sales.ts:284-302`). Residual: `food-safety.ts#PRODUCT_RESIDUE_SPECIES` maps `cull-cow -> ['dairy_cow','beef_cow_calf']` (`:27-35`) vs `speciesForLivestockProduct -> 'beef_cow_calf'` (`:58-73`). Fix: align the maps.
- **F21 — Dead/duplicate helpers — partially-fixed.** `advanceGestation` now live (`livestock-breeding.ts:246`, `registry-livestock-husbandry.ts:1318`); `milkSpoilageShare` now live; `FEED_PHASES` live. `replacementRate` (`livestock-genetics.ts:251`) still has no callers and `sizeWater` remains duplicated inline in `herdDiscipline`. Fix: wire or delete.
- **F22 — `realism_v1` tick cost — still-open (not re-benchmarked).** No source change found reducing grid/cohort cost; default `standard` ruleset unaffected. Fix: optimize or document a coarser `cellM` default.
- **N2 — Herd attrition under a fed dairy season — still-open.** Fed probe: 20 -> 16 by day 31, 16 -> 10 by day 361 despite hay remaining; cause not isolated (age cap 10,000, disease or health drift candidates). Fix: instrument death notices by cause and assert head trajectory in a regression probe.
- **N5 (NEW) — Handler argument vocabulary undiscoverable — NEW.** `order_input` (`product`/`quantity`), `mix_tmr` (`grainLotId`/`grainKg`/`proteinLotId`/`proteinKg`), health tools (`kind`/`task`), `send_to_processing` (`species`, not `herdId`). Fix: advertise keys and add aliases (see F2/F9).

---

## Low

- **L1 — Parlor gate ignores lead time — FIXED.** `registry-livestock.ts:602-606` now checks `machineDelivered(m, yearIndex, day)`.
- **L2 — Robotic milker unreachable — FIXED.** `automation-assets.ts:74` `robotic_milker.minScale = 40`, matching the dairy cap.
- **L3 — `manage_markets weight` vocabulary — FIXED.** `market-rhythm.ts:64-70` accepts `feedlot`/`beef_cow_calf`/`dairy_cow`.
- **L4 — `get_herd_health_status` bare call — partially-fixed.** Now defaults to first herd (`H-001`) rather than an empty result; targeting a specific herd still needs `herdId`.
- **L5 — Stale docs — not re-audited.** Advisory drift only; no new evidence gathered.
- **N3 — Lactation runs past dry-off — largely-resolved.** Year probe `lactationDay` plateaued at 305 and production stops at dry-off; the v2 "363 and rising" observation no longer reproduced.

---

## Current status of every v1/v2 finding (quick index)

| ID | v1 | v2 | v3 (current) |
|---|---|---|---|
| F1 | open (crash) | FIXED | FIXED |
| F2 | open | FIXED (residual alias) | FIXED; residual N5 |
| F3 | open | still-open | partially-fixed; N4 regression |
| F4 | open | FIXED | FIXED |
| F5 | open | still-open | mostly FIXED; residual hardcoded peak/dry-off |
| F6 | open | partially-fixed | partially-fixed (unchanged) |
| F7 | open | still-open | partially-fixed (gates/capacity live; fees/standstill open) |
| F8 | open | still-open | FIXED |
| F9 | open | FIXED | FIXED; residual N5 |
| F10 | open | still-open | mostly FIXED; no feed/housing alerts |
| F11 | open | still-open | FIXED |
| F12 | open | still-open | still-open |
| F13 | open | still-open | still-open |
| F14 | open | still-open | FIXED |
| F15 | open | still-open | FIXED |
| F16 | open | still-open | FIXED |
| F17 | open | still-open | partially-fixed |
| F18 | open | still-open | FIXED |
| F19 | open | still-open | partially-fixed (with F7) |
| F20 | open | still-open | partially-fixed (fine posted; maps differ) |
| F21 | open | still-open | partially-fixed |
| F22 | open | still-open | still-open (not re-benchmarked) |
| L1 | open | still-open | FIXED |
| L2 | open | still-open | FIXED |
| L3 | open | still-open | FIXED |
| L4 | open | still-open | partially-fixed |
| L5 | open | partially-fixed | not re-audited |
| N1 | (v2 NEW) | NEW | FIXED |
| N2 | (v2 NEW) | NEW | still-open |
| N3 | (v2 NEW) | NEW | largely-resolved |
| N4 | — | — | NEW (Critical) |
| N5 | — | — | NEW (Medium) |

## Recommended fix order

1. **N4** — make mature-stock purchase invariant-valid; add the one-tick regression test (unblocks the advertised adult-cow path).
2. **F3 residual** — widen the colostrum window and demonstrate a second in-year lactation; **N2** — instrument and stop herd attrition.
3. **N5 / F2 residual** — advertise and alias the real handler keys so a schema-driven agent can complete acquisition, feeding, health and processing without guessing.
4. **F7/F19** — settle processor fees, standstill and movement certificates on the primary sale tools; **F17** — make MMP reachable and observable.
5. **F5/F6 residual** — live calibrated dry-off and cow growth curves; then recalibrate fixed costs with external data before adding any profitability floor.
6. Leave F12/F13/F21/F22/L5 as tracked residuals unless they surface in a fresh probe.
