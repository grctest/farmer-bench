# Findings and fixes — cow-farmer v2 re-analysis

Severity: **Critical** blocks a 365-day season or the core cattle loop; **High** major advertised capability dead, unusable or misleading; **Medium** partial/dead mechanics or hidden state; **Low** documentation/schema drift with small agent impact.

IDs match v1 where the finding still exists. Status is **FIXED**, **partially-fixed**, **still-open**, or **NEW** as verified against current source and seed-1 probes. Line numbers were re-verified; do not reuse v1 line numbers.

---

## Critical

### F1 — Winter stored-forage invariant crash — FIXED since v1

**v1 claim.** Fractional `take` subtracted from an integer inventory quantity threw `assertNonNegative` around day 301, so no stored-hay cattle season could finish.

**Current evidence (fixed).** `src/farmbench/engine/livestock-nutrition.ts:645` starts `remaining = Math.max(0, Math.round(wantKg))`; `:657` takes `Math.min(lot.quantity, remaining)` (both integers), `:660-663` round the value pro-rata, `:667-668` subtract integers. `tests/unit/engine/tier0-season-crash-fixes.test.ts` covers the winter path.

**Probe verification.** Financed-parlor, 20-cow dairy run with 200,000 kg of stored hay and daily feed/water/collect/sell reached `day=365`, `crashed=NO`. (Herd fell to 10 head and NAV declined; see N2.)

**Residual.** Feed/water/feedReserve values are still fractional inside the herd (`feedReserveKg=1980.79999999999`); that field is not subject to the integer invariant, so it is cosmetic. No fix required for the blocker.

### F3 — Purchased cattle cannot breed/calve, colostrum dead end — still-open (worse than v1 in one respect)

**Evidence.**
- `src/farmbench/tools/livestock/registry-livestock-sales.ts:733-746` (new-herd branch of `buyLivestock`) sets no `daysSinceBirth`, `ageDays`, `bred` or `daysBred`; genetics records use purchase day as `bornDay` (`:761-770`).
- `src/farmbench/engine/livestock-tick.ts:322` increments `daysSinceBirth` **once per phase tick** (4/day), while `lactationDay` advances only at Night (`:339-340`). `:884` writes the accelerated value.
- `src/farmbench/engine/livestock-breeding.ts:38` `BREEDING_WINDOWS.cow = { minAgeDays: 450, ..., gestationDays: 283 }`.
- `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:243-262` checks `rebreedingStatus` first; `:268-318` then checks the 450-day age floor. `breed` schedules a `parturition` item at `day + gestationDays` where `gestationDays` defaults to **150** (`:221`, `:448-457`).
- `parturition` appears exactly once in `src/` (that scheduling site) — nothing consumes it.
- `src/farmbench/engine/livestock-nutrition.ts:289-303` `recordHerdBirth` accepts `reserveL`, but its only live caller `src/farmbench/engine/livestock-tick.ts:918` calls it with two arguments, so `colostrum.reserveL` stays 0 and `giveColostrum` (`:306-369`) can only report "no colostrum reserve available".
- `src/farmbench/engine/livestock-breeding.ts:3` explicitly documents `advanceGestation` as having no callers.

**Probe verification.** Seed-1 `breed` on day 3 returned `REBREEDING_TOO_SOON { daysSinceBirth: 4, voluntaryWaitDays: 60, daysUntilEligible: 56 }`; after 365 days `daysSinceBirth=1452`, `lactationDay=363`, no calving.

**Exact fixes.**
1. `buyLivestock` (`registry-livestock-sales.ts:624`): accept `ageDays`/`daysSinceBirth` and `bred`/`daysBred` and write them to the new herd so mature or already-bred cows can be bought.
2. `livestock-tick.ts:322`: move the increment under `if (night)` (or into `advanceHerdForTick`'s Night-only block), so `daysSinceBirth` advances once per day like `lactationDay`.
3. `registry-livestock-husbandry.ts:221,450`: default `gestationDays` to `BREEDING_WINDOWS[expected].gestationDays` (283 for cow) instead of 150, and store `calvingDate` on `herd.breeding`.
4. Consume or delete the `parturition` scheduled item; make the real calving in `advanceHerdGestation` the single source of the due date.
5. `livestock-tick.ts:918`: pass a per-species colostrum reserve (or add a `store_colostrum` action) so `giveColostrum` has stock inside `COLOSTRUM_WINDOW_DAYS`.

### F4 — Four of five `sell_product` aliases can never settle — FIXED since v1

**Current evidence (fixed).** `src/farmbench/tools/registry/animal-care.ts:735-907` registers `process_livestock` (`available: state.livestock.length > 0`, `prerequisite: 'livestock'`) which consumes head, enforces sale gate/quarantine/withdrawal (`:803-833`), prices from the catalog (`:834-849`), posts a balanced inventory/livestock entry (`:860-876`) and mints a saleable lot (`:881-891`). The advertised description names `spent-hens, meat-chicken, lamb, pork, graded-carcass, cull-cow or beef-calf` (`:745`). The old collect-path relabel hole is closed: `registry-livestock.ts:150-156` restricts `collect` to one daily product per species, and `:475-489` rejects cull/meat aliases with `enablingTool: 'process_livestock'`.

**Probe verification.** `process_livestock { herdId, product }` minted lots and `sell_product` settled `graded-carcass` (838 lb, 181,963c), `cull-cow` (1 head, 144,760c) and `beef-calf` (1 head, 155,100c), each with catalog `priceSource` and welfare/residue gates.

**Residual.** The per-product unit seam is only partially exercised: `productUnitsByProductId` buckets are decremented (`registry-livestock.ts:185-202`) but night ticks accrue only the shared `productUnits` pool (`:177-181` comment). Today each species has exactly one daily collectable product, so relabeling is blocked by the allowlist, not by the buckets. **Status for the brief's "collect shares one productUnits pool" item: FIXED for the current catalog; keep the allowlist gate if a second daily product is ever added.**

---

## High

### F2 / F9 — Undiscoverable/omitted tool arguments — FIXED (schema boundary), residual alias gap

**Evidence (fixed).** `src/farmbench/tools/input-schema-fallbacks.ts:24-142` `COMMON_TOOL_ARG_KEYS` includes `inventoryLotId`, `quantityKg`, `quantityL`, `species`, `speciesId`, `head`, `headCount`, `focus`, `lotId`; `:145-152` `fallbackArgKeysFor` merges them into every generated schema; `src/farmbench/tools/registry.ts:224-236,431-437` uses that schema for closed validation and state filtering. `tests/unit/tools/wave-a-schema-fallbacks.test.ts` covers it.

**Probe verification.** `manage_livestock { action:'feed', inventoryLotId, quantityKg }` and `{ action:'water', quantityL }` were accepted by the dispatcher and mutated state; `get_profit_levers { focus }` is expressible.

**Residual.** `src/farmbench/tools/registry-types.ts:196-217` `TOOL_ARG_ALIASES` still maps `lot_id -> lotId`, not `lot_id -> inventoryLotId`, and has no `quantity -> quantityKg/quantityL` mapping. An agent guessing v1's naive key names still fails; one reading the advertised schema succeeds. Exact fix: add action-aware aliases in `normalizeToolArgKeys` (`registry-types.ts:224`) for feed/water, or read `lotId`/`quantity` as fallbacks in `feedLivestock`/`waterLivestock`.

### F5 — Calibrated dairy stack is dead on the live sale path — still-open

**Evidence.** `src/farmbench/engine/calibrated-livestock.ts:119-136` defines `CALIBRATED_DAIRY` (85-100 lb peak, 3.1% protein / 3.8% butterfat bases, 100k/350-500k/750k SCC bands, Class III 1750-1950c/cwt), with `woodLactationYieldLbPerDay` (`:143`), `sccPriceAdjustmentCentsPerCwt` (`:191`) and `dairyDryOffDue` (`:228`). Their only importer is `src/farmbench/engine/dairy-operations.ts:3-10`, which merely re-exports them. Live code uses `lactationCurveFraction = 1-exp(-5d/305)` (`dairy-operations.ts:31-39`), hardcoded `peakYieldKg: 27` at both `registry-livestock.ts:600` and `registry-livestock-sales.ts:316`, provisional component grid at `dairy-operations.ts:344-414`, and `shouldDryOff` 305-day default (`:321-326`).

**Exact fix.** In `dailyMilkKg`/`registry-livestock.ts:600`/`registry-livestock-sales.ts:316`, derive peak from `CALIBRATED_DAIRY.peakYieldLbPerDay` and use `woodLactationYieldLbPerDay`; use `sccPriceAdjustmentCentsPerCwt` in `milkComponentPricing` after normalizing SCC units (live 0-1000 vs calibrated cells/mL); use `dairyDryOffDue` (day 245) in `shouldDryOff` and the Night tick. If the values stay advisory, delete the re-export so it stops implying live use.

### F6 — Beef growth / feedlot payout — partially-fixed

**Evidence.** `src/farmbench/engine/livestock.ts:392-405` now supplies `GROWTH_RATIO.feedlot = 7.0`, `START_WEIGHT_KG.feedlot = 380`, `CAP_WEIGHT_KG.feedlot = 650`; `src/farmbench/engine/livestock-tick.ts:738-758` applies `feedConversionGainKg` capped by `cohortGrowthPotentialKg` (`livestock-health.ts:199-212`, ceiling 1.5 kg/day, target 650). There are still **no** `beef_cow_calf`/`dairy_cow` entries, so those species have no gain. `src/farmbench/tools/registry/markets.ts:1342-1375` pays feedlot at `weightLb * 0.62 * graded-carcass price` (fallback 500 kg) as a 14-day receivable.

**Probe verification.** A fed feedlot herd rose from `avgWeightKg=380` to `382.57` in 25 days (gain is real but slow and capped); v1's "static forever in herd detail" is no longer accurate.

**Exact fix.** Add `beef_cow_calf`/`dairy_cow` growth curves or route all species through `weightAtAgeKg`; calibrate feedlot purchase price vs carcass price/dressing share and document `send_to_processing` as a 14-day receivable.

### F7 / F19 — Processor mechanics and movement gates bypassed — still-open (pricing/gates partially fixed)

**Evidence.** `src/farmbench/tools/registry/markets.ts:1263-1440` `send_to_processing` now enforces quarantine (`:1298`), withdrawal (`:1309`) and per-head `saleGateForHerd` (`:1326`), and prices meat species by weight x head (`:1354-1374`) — the v1 caller-price exploit is fixed. It still never calls `processorDeliverySlots`, `processorDeliveryAcceptance`, `auctionFeeSchedule`, `arrivalStandstill` or `appendHerdMovement`. Those live only in undocumented `manage_livestock` depth actions (`src/farmbench/tools/livestock/registry-livestock-depth.ts:149-320` auction, `:349-430` processor_delivery). `manageProcessorQueue` (`:44-66`) is read-only and uses `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD` (500) with no persisted daily usage, so capacity can never fill against herds capped at 60. Neither `sellLivestockProduct` (`registry-livestock-sales.ts:103-479`) nor `send_to_processing` checks movement certificates/standstill; those gate `sellLivestock` (`registry-livestock.ts:1130`) and the depth actions only.

**Exact fix.** Delegate `send_to_processing` to the `processor_delivery` handler; persist accepted head per `(yearIndex, day)` inside `processorDeliverySlots`; apply commission/yardage and `arrivalStandstill`; add dedicated `auction_livestock`/`deliver_to_processor` tools with closed schemas; add certificate/standstill checks to both primary sale tools.

### F8 — Livestock mutation tools advertised before a herd exists — still-open

**Evidence.** `src/farmbench/tools/registry.ts:431-437` `availableToolsForState` filters only `available`; `src/farmbench/runner/dispatcher.ts:869-888` enforces `prerequisite` only at invoke. Current registration scan: `manage_livestock` (`livestock.ts:18-19`), `process_livestock` (`animal-care.ts:742-743`) and `cull_livestock` (`animal-care.ts:560`) have both; `buy_livestock` (`livestock.ts:26-33`), `schedule_sync_protocol`/`transfer_embryo` (`advanced-reproduction.ts:21,49`), `schedule_health_programme`/`run_herd_diagnostic`/`get_herd_health_status` (`herd-health.ts:22,50,83`), `manage_herd_work` (`herd-work.ts:28`), `mix_tmr` (`inputs.ts:325`), `sell_product` (`markets.ts:935`) and `send_to_processing` (`markets.ts:1263`) have neither.

**Probe note.** Seed-1 opens with a 60-head layer herd (`H-001`), so the predicate is moot on the default scenario; the schema/dispatcher disagreement is real on a herd-free opening.

**Exact fix.** Add `available: s => s.livestock.length > 0` plus `prerequisite: 'livestock'` to those definitions, or make `availableToolsForState` also honor `prerequisite`.

### F10 — No calving/dry-off/tank/feed/housing alerts; herd status hides lactation — still-open

**Evidence.** `src/farmbench/engine/observe.ts:679-713` `allAlerts` includes herd-health, advanced-reproduction, forage, manure, herd-work and predation alerts but no dairy/calving/dry-off/feed-reserve/housing helper. `tankDumpNotice` is used only at `livestock-tick.ts:810-828` to push a `notice`. `src/farmbench/tools/registry/foundation.ts:155-181` `herdStatus` base payload has `colostrum`, `standstill`, `care` but no `lactationDay`, `breeding.daysBred`, `calvingDate` or `feedReserveKg` (only `detail:'individual'` adds a per-cow dairy view at `:190-205`). `pregnancy_check` returns due-date data (`registry-livestock-husbandry.ts:556-589`) but is a separate paid tool.

**Probe verification.** Cattle-specific alert ids in observation = `[]`.

**Exact fix.** Add `dairyAlerts`/`calvingAlerts`/`dryOffAlerts`/`feedReserveAlerts`/`housingAlerts` helpers to `observe.ts#allAlerts`, reusing `tankDumpNotice`, `shouldDryOff`, `checkHousingCapacity`, `colostrumStatus` and `herd.feedReserveKg`; extend `herdStatus` with lactation/gestation/calving fields.

### F11 / N1 — Profit levers misroute cattle revenue; observation never shows a herd lever — still-open + NEW

**Evidence.** `src/farmbench/engine/profit-opportunities.ts:15-142` has `herd -> manage_livestock`, `health -> schedule_health_programme`, `processing -> build_processing_line` (value added), `automation -> buy_automation`; no milk/parlor/cull/`send_to_processing` lever. `src/farmbench/engine/observe.ts:29` caps `MAX_OBSERVED_OPPORTUNITIES = 4` and `:841-848` slices the catalog in order, whose first four are crop, value_added_line, direct_sale, perennial.

**Probe verification.** `get_profit_levers` levers `["crop","value_added_line","direct_sale","perennial","storage",...,"herd","health","processing",...,"automation"]`; observation `opportunities` = `["crop","value_added_line","direct_sale","perennial"]` **both before and after buying three cattle herds**. A cattle-only agent's first-screen observation never mentions cattle.

**Exact fix.** Add levers in `profit-opportunities.ts` naming `buy_machine(milking_parlor, financed)`, `manage_livestock collect`, `sell_product milk`, `process_livestock`, `cull_livestock`, `send_to_processing` with real prerequisites; rank opportunities by active domain (livestock-first when `state.livestock.length > 0` and no crop stand) rather than slicing a fixed catalog prefix, or raise the cap for the native tool surface.

### F18 — Component/SCC multiplier applied twice; tank ambient inert — still-open

**Evidence.** Collect prices the lot with `milkPricing.netMultiplier` at `src/farmbench/tools/livestock/registry-livestock.ts:659-665`; sale multiplies base price by `milkPricing.netMultiplier` again at `src/farmbench/tools/livestock/registry-livestock-sales.ts:464-471`. `src/farmbench/engine/livestock-tick.ts:640-646` calls `dairyTankTick` without `ambientC`, so `nextTankTempC` uses the fixed `TANK_TEMP_AMBIENT_C = 20` (`dairy-operations.ts:79-92`) rather than weather. `milkSpoilageShare` (`dairy-operations.ts:179-195`) has **no callers** anywhere in `src/`.

**Exact fix.** Apply the multiplier at settlement only (collect books ledger-neutral lot value), or stop re-deriving it at sale; pass `dailyWeather(...).tMaxC` into `dairyTankTick`; call `milkSpoilageShare` from the collect/sale product calculation.

---

## Medium

### F12 — Starvation mortality effectively disabled — still-open
`src/farmbench/engine/livestock-reserves.ts:176` `dailyMortality` is called only by `livestock.ts:111-119` `mortalityCheck`, which `livestock-tick.ts:3-5` explicitly labels a superseded stub; live mortality rides `discipline.mortalityRate` (`livestock-tick.ts:285`). `rollupCohortHungerThirst` (`livestock-cohorts.ts:1285`) has no callers. Fix: feed `feedSufficiency` into the live tick's mortality rate and call the hunger/thirst rollup from `advanceHerdDetail`.

### F13 — Vaccine fridge cold chain cosmetic — still-open
`vaccineEfficacy` (`herd-work.ts:303`) is read only by `tools/registry/herd-work.ts:12,109` for display; `vaccinateHerd`/`advanceHerdDisease` ignore it. Fix: multiply vaccine coverage by the efficacy factor.

### F14 — `hoof_trim` herd-work session is a paid dead end — still-open (confirmed by probe)
`HERD_WORK_KINDS` includes `hoof_trim` (`herd-work.ts:17`), so `manage_herd_work action=schedule kind=hoof_trim` succeeds, but the tool switch at `tools/registry/herd-work.ts:43-116` has only `schedule`, `weigh`, `drench`, `status`. Probe: booking returned `HERDWORK-0-H-002-hoof_trim-0`; `action='trim'` returned `VALIDATION_ERROR {"action":"trim"}`. Fix: add a completion case (or remove the paid kind).

### F15 — Cattle ration phases inert — still-open
`FEED_PHASES` exists only in `engine/state/foundation-seams.ts:55-57`; the feed handler hardcodes phases and the phase→gain check applies to broilers only. Fix: import the constant in `registry-livestock.ts#feedLivestock` and add a cattle phase→gain/bunk check.

### F16 — Grazing rotation dead — still-open
`grazing.ts#checkRotation` (`:335`) and `#grazePaddock` (`:209`) have no callers. `tools/registry/housing.ts:362-383` `rotate_pasture` sets destination `restDays: 0` and `parasiteLoad + 0.05` without depleting destination forage; the vacated paddock is rested via `restHousingPaddock` (`:45-75`). Fix: call `checkRotation`/`grazePaddock` in the tool.

### F17 — MMP applicability disconnected from herd — still-open (probe confirmed)
`src/farmbench/engine/manure-management.ts:67-95` derives AU from `state.extendedSystems.compliance.manureFacilities` or config defaults; no tool writes that field (only `types.ts:252`, `manure-management.ts:73`, `invariants.ts:294-299` reference it). Probe with 20 dairy + 6 feedlot + 6 beef cows: `get_mmp_status` returned `animalUnitCapacity: 400, thresholdAu: 500, classification: 'safo_exempt'` — unchanged from the opening. Fix: derive AU from live herd head x catalog `au_factor`, or add a `manage_manure register_facility` action, and surface MMP status in `buildObservation`.

### F20 — Residue fine provisional; species maps disagree — still-open
`registry-livestock-sales.ts:230-260` `RESIDUE_REJECTED` returns `fineCents` but only calls `recordViolation`; no cash posting. `food-safety.ts:27-35` `PRODUCT_RESIDUE_SPECIES` maps `cull-cow -> [dairy_cow, beef_cow_calf]`, while `speciesForLivestockProduct` (`registry-livestock-sales.ts:51-73`) maps `cull-cow -> beef_cow_calf` only, so the welfare/quarantine herd filter and the residue withdrawal check see different herds. Fix: post the fine (or rename it `provisionalInspectionFineCents`) and align the two maps.

### F21 — Dead/duplicate helpers — still-open
`advanceGestation` (`livestock-breeding.ts:62`, dead per the file comment at `:3`), `replacementRate` (`livestock-genetics.ts:251`, no callers), `rollupCohortHungerThirst` (`livestock-cohorts.ts:1285`), `checkRotation`/`grazePaddock`, `FEED_PHASES`, `milkSpoilageShare`, `sizeWater` duplicated inline in `herdDiscipline`. Fix: wire or delete each; share `sizeWater`.

### F22 — `realism_v1` tick cost — still-open (not re-benchmarked)
No source change found that would reduce per-tick grid/cohort cost. v1 measured ~3-5 s per `endPhase` at `cellM:10` (1.2-2.2 h/season). Fix: optimize or document a coarser default for long runs.

### N2 — NEW: herd attrition under a fed, watered dairy season — still-open
**Probe.** 20 cows bought; head was 19 by day 3 and 10 at day 365, despite daily feed/water and 200,000 kg of hay on hand, healthPct 100 in the final samples. Cause not isolated by this audit (could be age/health/disease accumulation, not starvation). Impact: milk revenue and NAV are materially below the 20-cow projection. Fix: instrument mortality/death notices in observation and verify whether `daysSinceBirth` reaching the 10,000 cap or aggregate health drift drives the loss.

### N3 — NEW: lactation clock runs past dry-off — still-open
`livestock-tick.ts:339-340` increments `lactationDay` every Night regardless of `shouldDryOff`, so the year probe ended at `lactationDay=363` even though production stops at 305. Cosmetic inconsistency between the reported clock and production. Fix: freeze or mark the dry-off state in the herd view.

---

## Low

- **L1** Parlor gate ignores lead time: `registry-livestock.ts:492-497` checks only `machinery.machines.some(m => m.equipmentId === 'milking_parlor')`; probe bought `delivered:false, availableDay:29` and collected milk on day 3. Fix: require `delivered === true` and `availableDay <= clock.day`.
- **L2** Robotic milker unreachable: `automation-assets.ts:67-76` `robotic_milker.minScale = 60` vs `HERD_CAPACITY_CAPS.dairy = 40`. Fix: lower `minScale` to <= 40 or qualify the lever.
- **L3** `manage_markets weight` vocabulary: `tools/registry/market-rhythm.ts:63-67` accepts only `cattle`/`hog`; probe `{species:'feedlot'}` -> `VALIDATION_ERROR`. Fix: accept `feedlot`/`beef_cow_calf`/`dairy_cow` aliases.
- **L4** `get_herd_health_status` bare call: `tools/registry/herd-health.ts:83-104` filters by `herdId`; probe `{}` -> `{"herdId":"","tasks":[],"due":[],"coveragePct":100}`. Fix: default to first owned herd.
- **L5** Stale docs partially fixed: `src/farmbench/engine/README.md:100` now describes MMP as implemented (v1 complaint resolved); `prompts/13-swine-pork-farmer.md:24` still names nonexistent `get_market_status`. Fix: update that prompt.

---

## Cross-cutting fixes already landed (verified; no action needed here)

- Husbandry fee cash derives from freshly posted ledger (`registry-livestock-husbandry.ts` `accountBalanceCents` at `:395,577,738,801,1123,1194`); regression suite `tests/unit/engine/livestock-husbandry-cash.test.ts`.
- `uniqueNoticeId` dedup in livestock bedding (`livestock.ts:381`) and across markets/bees/finance/etc.; `GENETICS_LEDGER_CAP = 400` (`livestock-cohorts.ts:75`); forage rounding (`livestock-nutrition.ts:645-668`); owner-only night passes (`labor-system.ts:535,595,927`).
- Tool-surface hygiene: water-system rejection now names the self-repair action (`registry-livestock.ts:775`), dead placeholders removed, transcript caps tightened.
- Value-added/processed-lot path and premium-to-cash path (`market-sale-paths.ts`) are live; caller price overrides are rejected (`registry-livestock-sales.ts:75-123`).

## Recommended fix order

1. **F3** (buy mature/bred stock, once-per-day age clock, correct due date, colostrum reserve) — unlocks the cow-calf loop.
2. **N1 + F10 + F11** (livestock-first opportunity ranking, dairy/calving/tank alerts, real cattle levers) — makes the loop discoverable.
3. **F18 + F5** (single multiplier, live calibrated dairy) — makes milk economics representative.
4. **N2** (herd attrition), then **F7/F17/F14**, then the remaining Medium/Low items.
5. Re-run the 365-day probe and add a profitability floor only after calibration; the current reference and probe both lose money.
