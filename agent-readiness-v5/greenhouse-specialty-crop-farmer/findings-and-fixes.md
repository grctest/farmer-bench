# Findings and fixes — greenhouse / specialty crop farmer (v5)

## Executive summary

**Verdict: not fully functional.** The public loop reaches direct cash sale, but core protected-yield, transplant-scale, harvest, postharvest integrity/unit and IPM-decision seams are broken or misleading. No protected-pure 365-day margin is established.

Open findings: **4 Critical, 6 High, 8 Medium, 2 Low**.

Current source was analyzed before v4/v3 consultation. All conclusions below are source-verified or source-derived unless explicitly labeled committed-artifact/historical. No new runtime evidence was produced.

---

## Critical

### V5-G01 — Critical — NEW — Pumpkin cannot be harvested

**Design:** `lat.md/crops#Nurseries and greenhouses`, `lat.md/crop-operations#Specialty post-harvest and protected cultivation`, `prompts/07...` §3.3–3.5.

**Evidence.** Pumpkin is a supported transplant crop (`src/farmbench/engine/transplants.ts:14-22`) and direct-channel crop (`src/farmbench/catalog/data/markets/markets.json:43-100`). No equipment row publishes `pumpkin` in `crop_scope`; the relevant headers cover other crops (`src/farmbench/catalog/data/equipment.json:658-717`), and the starting fleet has no pumpkin specialist (`equipment.json:881-941`). Harvest activation requires a harvest-capable header/specialist whose scope covers the crop (`src/farmbench/tools/registry-work-order-activation.ts:665-687`, `:840-860`).

**Impact.** The only transplant crop capable of filling the canonical 40-acre field can mature but cannot complete the public harvest stage.

**Exact fix.** In `src/farmbench/catalog/data/equipment.json`, add a pumpkin-capable harvest implement or expand an appropriate existing header's `crop_scope`; ensure `harvestImplementCoversCrop` accepts it. Add a public pumpkin plant → mature → harvest regression.

### V5-G02 — Critical — NEW — Fourth postharvest processing day invalidates state and crashes Night

**Design:** `lat.md/crop-operations#Specialty post-harvest and protected cultivation`, `lat.md/invariants#Invariant hub`.

**Evidence.** `processHarvestLot` adds a new day key to `postharvest.processedKg` without pruning (`src/farmbench/engine/postharvest.ts:197-205`, `:275-285`). `assertExpansionState` rejects more than three day keys (`src/farmbench/engine/state/invariants-extra.ts:110-124`). `buildPostharvestLine` also discards `processedKg` when it writes `{ lines }` (`postharvest.ts:168-171`). Generic tool invocation does not assert invariants immediately (`src/farmbench/runner/dispatcher.ts:1384-1527`), but the next Night `endPhase` does (`src/farmbench/engine/facade.ts:287-303`).

**Impact.** Processing on four distinct days returns success and then crashes the next Night; buying another line can instead silently reset daily capacity.

**Exact fix.** In `postharvest.ts#processHarvestLot`, retain only the current/recent bounded day keys and preserve unrelated history in `buildPostharvestLine`. In `invariants-extra.ts#assertExpansionState`, validate day-key shape and line references. Add a four-day processing regression and a build-after-processing capacity regression.

### V5-G03 — Critical — NEW — Repeat/partial processing duplicates IDs and mints repeat value

**Design:** `lat.md/crop-operations#Specialty post-harvest and protected cultivation`, `lat.md/invariants#Invariant hub`.

**Evidence.** Every output ID is `${lot.id}-GRADED` (`src/farmbench/engine/postharvest.ts:229-237`). Partially processing the same raw lot twice creates duplicate inventory IDs, which `assertUniqueIds` rejects (`src/farmbench/engine/state/invariants.ts:788-809`). A fully consumed graded lot can be processed again under a new suffixed ID; no source-lineage or processing-depth guard exists (`postharvest.ts:176-289`).

**Impact.** Lot-targeted sale becomes ambiguous, the next invariant check can fail, and repeated grade/value premium is exploitable within daily line capacity.

**Exact fix.** In `postharvest.ts#processHarvestLot`, mint IDs from a monotonic sequence, persist `processedFromLotId`/processing depth, and reject disallowed repeat processing. Preserve lineage on the lot through sale. Add duplicate-ID and repeat-processing regressions.

### V5-G04 — Critical — NEW — Postharvest treats native units as kilograms

**Design:** `lat.md/core-primitives#Units`, `lat.md/crop-operations#Specialty post-harvest and protected cultivation`.

**Evidence.** Capacity/labour/energy are per kg, but `consumedKg = Math.min(lot.quantity, remaining)` uses native quantity (`src/farmbench/engine/postharvest.ts:202-207`) and output keeps `unit: lot.unit` (`:229-237`). Catalog lots may be `lb`, `cwt`, `t` or `bu`. Canonical converters exist in `src/farmbench/core/units.ts:91-148` but are unused here.

**Impact.** Capacity, cost, trim, premium and payback are wrong by crop-specific conversion factors. Root/grain lines appear artificially profitable; weight crops appear artificially expensive.

**Exact fix.** In `postharvest.ts#processHarvestLot`, convert supported native units to canonical kg for capacity/cost/trim/value math, reject unsupported units, and define the output unit explicitly. Add lb/cwt/t/bu parity tests against `core/units.ts`.

---

## High

### V5-G05 — High — NEW — Protected yield multiplier is clamped away

**Design:** `lat.md/crop-operations#Specialty post-harvest and protected cultivation`, `lat.md/crops#Yield and harvest`.

**Evidence.** `protectedYieldFactor` returns 1.06–1.35 (`src/farmbench/engine/protected-cultivation.ts:125-131`). Agronomy multiplies it into `physicalQualityRaw` and clamps the result to `[0,1]` (`src/farmbench/engine/agronomy.ts:973-1003`); quality samples are also clamped (`src/farmbench/engine/phenology.ts:518-536`). With other factors at 1, a 1.35 multiplier remains 1.

**Impact.** The headline capital benefit is a no-op on unstressed crops; it only offsets stress. Structure payback claims based on a 35% yield boost are false.

**Exact fix.** In `agronomy.ts#createAgronomySystem`, apply the protected multiplier to biological yield or a separate uncapped yield channel. Keep only stress buffering in the `[0,1]` physical-quality channel. Add unstressed and stressed protected/unprotected yield parity tests.

### V5-G06 — High — NEW — Covered footprint is not enforced; full-field transplants underpopulate three crops

**Design:** `lat.md/crops#Nurseries and greenhouses`, `lat.md/crop-operations#Specialty post-harvest and protected cultivation`.

**Evidence.** Structures cover 1/0.5/0.25 acres (`src/farmbench/engine/protected-cultivation.ts:15-52`) but attach to the whole field (`:181-189`). Standard planting/harvest require full field acreage (`src/farmbench/tools/registry-work-order-planting.ts:387-393`; `src/farmbench/tools/registry-work-order-harvest.ts:101-107`). `plant_transplants` passes `seedUnits: batch.cells` for the full field (`src/farmbench/tools/registry/crop-animal-expansion.ts:650-668`); population is capped by `cells / (rate × field.acres)` (`registry-work-order-planting.ts:447-452`). With 40 acres and a 20,000-cell cap, potato tops out at 0.2273, dry bean at 0.00476 and sugar beet at 0.00909.

**Impact.** A one-acre greenhouse/nursery cannot operate as a one-acre protected crop, and most transplant profiles cannot establish the opening field.

**Exact fix.** Add protected-bed/zone acreage to plant/harvest/transplant tools or split protected area into its own field. Enforce `protectedCoverAcres` in construction, work-order area, seed/cell scaling, observations and economics. Add footprint and per-acre cell-target tests.

### V5-G07 — High — PARTIAL (G13) — Managed structures are double-billed and unpaid energy is silently free

**Design:** `lat.md/crops#Greenhouse climate and IPM`, `lat.md/simulation#Tick ordering`, `lat.md/finance#Night settlement`.

**Evidence.** Scheduler runs before labor (`src/farmbench/engine/tick.ts:26-43`). Scheduler calls `runNightAutomations` (`src/farmbench/engine/scheduler/index.ts:1271-1279`), which charges every protected structure through `advanceProtectedNight` (`src/farmbench/engine/automation.ts:358-368`; `src/farmbench/engine/protected-cultivation.ts:223-249`). Labor later calls `advanceGreenhouseNight` (`src/farmbench/engine/labor-system.ts:560`), which charges mode energy for the same field (`src/farmbench/engine/greenhouse-climate.ts:146-198`). Both helpers skip the charge when cash is insufficient (`greenhouse-climate.ts:130-132`; `protected-cultivation.ts:232`) without a payable or notice.

**Impact.** Managed greenhouse energy is base + mode every Night ($6,205 closed / $12,045 heat / $4,745 vent per 365 days), and broke Nights are free.

**Exact fix.** Choose one energy owner in `greenhouse-climate.ts`/`protected-cultivation.ts`: managed fields use mode energy, unmanaged fields use base energy, with one idempotent memo per field/Night. On insufficient cash, post a payable/arrears record and alert. The prior pre-loop cash-guard half is fixed: current calls pass accumulating `next` state.

### V5-G08 — High — NEW — Postharvest operating economics cannot repay capital

**Design:** `lat.md/crop-operations#Specialty post-harvest and protected cultivation`, `lat.md/validity-evidence#Baselines`.

**Evidence.** Line labour is hard-coded at 1,800¢/hour (`src/farmbench/engine/postharvest.ts:208-212`). With current premiums/trim/energy, unit-corrected operating contribution is negative for every listed line on pumpkin, potato, sunflower, corn and soybean. Dry-bean grader is only about +0.21¢/kg before its $5,000 capital (`POSTHARVEST_LINES`, `postharvest.ts:14-59`; dry-bean price `src/farmbench/catalog/data/crops/dry_bean.json:59-67`). Current false positive root/grain margins come from V5-G04.

**Impact.** The requested wash/pack/cool/grade enterprise cannot pay back line capital in 365 days under source constants, independent of structure cost.

**Exact fix.** After V5-G04, recalibrate `POSTHARVEST_LINES` labour, energy, premium, trim and capital using external data; derive labour from actual crew/phase capacity. Add per-crop unit-correct operating and capital-payback checks. Do not tune constants to force a positive result.

### V5-G09 — High — NEW — Specialty premiums cannot settle a postharvest-graded lot

**Design:** `lat.md/marketing-channels#Specialty contracts`, `lat.md/compliance-trade#Specialty contracts and identity preservation`.

**Evidence.** `processHarvestLot` changes the lot ID and copies only `seedLotId` (`src/farmbench/engine/postharvest.ts:229-237`). Normal harvest lots do not carry `seedLotId` (`src/farmbench/engine/harvest.ts:5-17`, `:407-419`). `seedChainForLot` needs `L-${order.id}` or `seedLotId` (`src/farmbench/tools/registry/markets-specialty.ts:208-247`), so graded lots lose provenance. `deriveIdentityRecord` cannot populate required identity fields (`markets-specialty.ts:250-340`), and gates fail closed (`src/farmbench/engine/specialty-contracts.ts:760-809`). Published programmes also contain no protected produce (`specialty-contracts.ts:584-693`).

**Impact.** Direct sale works, but the requested specialty-premium graded-lot path does not.

**Exact fix.** Preserve source-lot ID, harvest report, specialty identity, seed lineage and storage/quality metadata in `processHarvestLot`; make `sample_lot` follow the source chain. If protected-produce specialty sales are intended, add a published programme and catalog terms rather than overloading grain IP contracts.

### V5-G10 — High — PARTIAL (G5) — No protected-pure 365-day payback evidence; rent/cost basis is misleading

**Design:** `lat.md/validity-evidence#Baselines`, `lat.md/scoring#NAV and outcomes`, `prompts/07...` §3.6.

**Evidence.** Current committed generic baseline is −470,673 / +883,993 / +1,511,275¢ for seeds 1–3 (`docs/reference/scripted-year-baseline.json:14-44`), not a protected driver. Source ceilings show high-tunnel + dry-bean + grader capital ($29,000) exceeds dry-bean gross ceiling ($28,000) before inputs; greenhouse + sunflower capital ($60,000) exceeds sunflower gross ceiling ($22,000). Nursery + potato is plausible only with normal seed and a bought harvester, not the broken transplant path. Starting rent is silently `catalog rate × acres × 0.12` (`src/farmbench/engine/scenario.ts:305-332`), charging $1,080 rather than $9,000, while household draw is zero (`scenario.ts:39`, `:483-488`).

**Impact.** There is no defensible fixed-seed answer to the persona's payback question, and current fixed costs are optimistic/inconsistent.

**Exact fix.** Remove or explicitly justify the 0.12 factor in `scenario.ts#buildStartingState`; disclose zero household draw. Add a protected-specialty lifecycle driver/reference artifact that includes real structure, line, transplant/seed, fertilizer, machinery, energy, harvest, processing and sale costs. Calibrate with external data; do not add arbitrary profitability floors.

---

## Medium

### V5-G11 — Medium — PARTIAL/still-open (G9) — Harvest frost gate ignores protected buffer

**Design:** `lat.md/weather#Field weather`, `lat.md/crops#Planting timing and weather losses`.

**Evidence.** Planting passes `protectedBufferC` (`src/farmbench/tools/registry-work-order-planting.ts:785-825`) and Night frost uses it (`src/farmbench/engine/agronomy.ts:1051-1058`). Harvest calls `frostHarvestGate` without it (`src/farmbench/tools/registry-work-order-harvest.ts:212-253`), though the helper supports it (`src/farmbench/engine/weather.ts:1082-1100`).

**Impact.** Protected harvest can still be blocked or discounted by open-field frost.

**Exact fix.** In `registry-work-order-harvest.ts`, import `frostBufferC` and pass it to `frostHarvestGate`; use the adjusted forecast in warnings/quality risk. Add a protected harvest frost regression.

### V5-G12 — Medium — PARTIAL (G8) — Sticky cards do not drive spray decisions and expose the pressure proxy

**Design:** `lat.md/crops#Greenhouse climate and IPM`, `lat.md/precision-agronomy#Pest pressure`.

**Evidence.** `scoutGreenhouse` writes only climate fields (`src/farmbench/engine/greenhouse-climate.ts:201-243`). `sprayThresholdBlock` reads `field.scoutingHistory` (`src/farmbench/tools/registry/field-work-resistance.ts:89-125`). `scout_field` omits greenhouse disease from its quality calculation (`src/farmbench/tools/registry/field-work.ts:443-460`), while settlement includes it (`src/farmbench/engine/agronomy.ts:889-920`). Status publishes exact `degreeHours` (`greenhouse.ts:131`), which is the pressure numerator in the count formula (`greenhouse-climate.ts:218-225`). No alert uses sticky count (`:262-300`).

**Impact.** The persona's IPM read is advisory and inconsistent with treatment/settlement; hidden pressure is algebraically recoverable.

**Exact fix.** Append a bounded greenhouse scouting/treatment record, connect it to spray gating, include greenhouse disease in `scout_field`, add high-count beneficial alerts, and publish only a coarse pressure band rather than exact degree-hours.

### V5-G13 — Medium — PARTIAL (G7/G10) — Beneficial suppression is crop-blind; invalid IDs default silently

**Design:** `lat.md/precision-agronomy#Beneficial insects`, `lat.md/crops#Greenhouse climate and IPM`.

**Evidence.** Unknown/missing beneficial IDs become `lady_beetle` (`src/farmbench/tools/registry/greenhouse.ts:94-98`). `fieldPestSuppression` takes the minimum across all beneficial target pest IDs (`src/farmbench/engine/agronomy.ts:298-311`) and applies it to aggregate crop pest quality (`:913`). `greenhouseDiseaseFactor` generically mitigates disease for any release count (`greenhouse-climate.ts:109-120`) and divides the whole pest channel (`agronomy.ts:915-920`).

**Impact.** Irrelevant predators affect unrelated crops, and any organism can reduce generic disease; agent choice is misleading.

**Exact fix.** Reject unknown IDs in `greenhouse.ts`; aggregate only crop-relevant pest profiles/channels in `agronomy.ts#fieldPestSuppression`; separate named field releases from climate-disease mitigation. Add crop/pest matrix tests.

### V5-G14 — Medium — NEW — Queued transplants lose their bonus and seed is charged twice

**Design:** `lat.md/crops#Nurseries and greenhouses`, `lat.md/scheduler#Work orders`.

**Evidence.** `plant_transplants` returns any non-`OK` result before consuming the batch (`src/farmbench/tools/registry/crop-animal-expansion.ts:660-676`). A queued order then blocks another attempt (`src/farmbench/tools/registry-work-order-planting.ts:377-385`). Raising charges cells (`src/farmbench/engine/transplants.ts:131-159`), and normal planting consumes seed or posts provisional seed cost (`registry-work-order-planting.ts:481-526`, `:865-941`).

**Impact.** A capacity queue silently drops the transplant advantage unless the agent cancels/retries, and transplant seed is paid twice.

**Exact fix.** Bind `batchId` to the work-order effect; consume/bank bonus transactionally on accepted activation/completion and skip ordinary seed charging. Preserve the bonus through queue/cancel lifecycle. Add busy-capacity and seed-inventory regressions.

### V5-G15 — Medium — NEW — Transplant batch IDs collide and bonus is not crop/order-bound

**Design:** `lat.md/crops#Nurseries and greenhouses`, `lat.md/invariants#Foundation and extra`.

**Evidence.** Batch IDs use current array length (`src/farmbench/engine/transplants.ts:142-144`), while consumption filters entries (`:223`), allowing reuse. The invariant checks no uniqueness or expiry fields (`src/farmbench/engine/state/invariants-extra.ts:137-150`). `transplantBonusPct` stores only a number (`transplants.ts:204-213`); settlement clears it on a later planting (`src/farmbench/engine/crop-completion.ts:566-570`, `:712-729`).

**Impact.** Batches can become ambiguous/inaccessible; cancelled or different crops can inherit a bonus.

**Exact fix.** Use monotonic IDs, enforce uniqueness/full date bounds, prune expired batches, and store crop/batch/expiry with the bonus. Clear it on cancel/terminate/year rollover. Add ID-reuse and wrong-crop bonus regressions.

### V5-G16 — Medium — PARTIAL (G11/schema residual) — Orientation and schemas omit decision-critical protected data

**Design:** `lat.md/tools#Observations`, `lat.md/tool-domains#Schema fallbacks`.

**Evidence.** Protected tools are not in `REQUIRED_TOOL_ARGS` (`src/farmbench/tools/registry.ts:255-310`); `toolArgSchema` lacks precise mode/cell/setpoint/kind contracts (`src/farmbench/tools/input-schema-fallbacks.ts:700-818`). `FieldObservation` and `get_field_status` omit protected/climate/transplant details (`src/farmbench/engine/observe.ts:123-192`; `src/farmbench/tools/registry/observability.ts:249-361`). The compact protected view is count/IDs only (`src/farmbench/engine/observe-views.ts:2026-2059`). `get_climate` is global regime history (`src/farmbench/tools/registry/advanced-systems.ts:1667-1697`), not greenhouse history.

**Impact.** Agents must guess tool/argument contracts and cannot plan footprint, climate or line throughput from normal reads.

**Exact fix.** Add hand-written closed schemas with required args/enums in `registry/greenhouse.ts` and `registry/crop-animal-expansion.ts`. Extend field/observation views with structure kind, footprint, energy, bounded climate history, batch details and remaining line capacity.

### V5-G17 — Medium — still-open (G18) — Direct-channel capacity can strand harvest volume

**Design:** `lat.md/marketing-channels#Direct channels`.

**Evidence.** CSA capacity is 600 units/day and food hub 2,500 (`src/farmbench/catalog/data/markets/markets.json:54-100`). `sell_direct` rejects an oversized remaining quantity and names no alternate/partial route (`src/farmbench/tools/registry/market-channels.ts:399-413`). Postharvest can create 4,000–8,000 kg in one line/day (`src/farmbench/engine/postharvest.ts:14-59`).

**Impact.** Saleable inventory can exceed a channel's daily cap; late-season dry-bean volume may not clear within 365 days.

**Exact fix.** Support partial direct sales, publish remaining channel/line capacity in status/observation, and return alternate channel/`sell_spot` guidance on `CAPACITY_EXCEEDED`. Align postharvest batch size with channel throughput.

### V5-G18 — Medium — NEW — `seasonExtensionDays` is dead

**Design:** `lat.md/crop-operations#Specialty post-harvest and protected cultivation`.

**Evidence.** `seasonExtensionDays` is defined for every structure (`src/farmbench/engine/protected-cultivation.ts:23`, `:32`, `:41`, `:50`) and has no production caller.

**Impact.** Published season-extension benefits do not affect planting, harvest, frost or GDD.

**Exact fix.** Wire the field into protected planting/harvest windows and frost logic in `registry-work-order-planting.ts`, `registry-work-order-harvest.ts` and agronomy, or remove it from published profiles.

---

## Low

### V5-G19 — Low — PARTIAL (G14) — Some pest helpers remain dead; threshold helper is now live

**Design:** `lat.md/precision-agronomy#Pest pressure`.

**Evidence.** `pestDegreeDayPressure`, `pestDailyGrowth` and `projectResistanceTrajectory` have no production callers (`src/farmbench/engine/pests.ts:298-320`, `:437-487`, `:565-606`). `economicThresholdPressure` is live through `pestTreatmentDecision` (`pests.ts:339-395`) and wildlife (`src/farmbench/engine/wildlife.ts:271`, `:313`), so the v4 blanket dead-helper claim is too broad.

**Impact.** Some advertised pest dynamics remain advisory only; no current crash or settlement blocker.

**Exact fix.** Wire the helpers into production epidemiology/resistance or mark/remove them as provisional. Keep the now-live threshold helper documented as live.

### V5-G20 — Low — PARTIAL/still-open (G16) — Baseline prose is stale

**Design:** `lat.md/validity-evidence#Baselines`, root `README.md`.

**Evidence.** Current artifact reports −470,673 / +883,993 / +1,511,275¢ (`docs/reference/scripted-year-baseline.json:14-44`), while `README.md:3` and `lat.md/validity-evidence.md:11` report older values. `scripts/check-reference-year.ts:12` also says every seed must clear a positive floor although its logic is bidirectional (`:39-55`).

**Impact.** Readers can quote obsolete profitability numbers; v4's G5 evidence is historical, not current.

**Exact fix.** Generate prose from the artifact or add a docs-vs-artifact gate; update the script comment. No `lat.md/` edit was made in this audit.

---

## Prior-finding status table

| Prior ID | v4 status | v5 status | Current exact evidence / residual |
|---|---|---|---|
| G1 protected-yield crash | FIXED | **FIXED** for crash; **NEW residual V5-G05** | `[0,1]` clamps still prevent `RangeError`, but also erase the advertised >1 yield benefit (`agronomy.ts:973-1003`). |
| G2 graded lot minted | FIXED | **FIXED** for minting; **NEW residuals V5-G02–G04** | Positive `*-GRADED` lot and returned ID remain (`postharvest.ts:229-289`). |
| G3 owner-only Night climate | FIXED | **FIXED** | `createLaborSystem` runs Night domains when `state.labour` is absent (`labor-system.ts:593-610`). |
| G4 specialist root harvesters | FIXED | **FIXED** for potato/beet; **NEW V5-G01** | `harvestImplementCoversCrop` accepts specialists (`registry-work-order-activation.ts:846-859`); pumpkin has no scoped implement. |
| G5 structure affordability/profit | PARTIAL | **PARTIAL** | Footprint capital/full holding NAV fixed; current generic artifact is 2/3 profitable, seed 1 negative; no protected band and V5-G10 remains. |
| G6 direct settled sale | FIXED | **FIXED** | `sell_direct` uses `settledLotPriceCents` and `sellSpotLot` (`market-channels.ts:545-609`). |
| G7 greenhouse disease wiring | FIXED | **PARTIAL** | Factor reaches settlement, but applies to all pest channels and generic beneficial count (V5-G13). |
| G8 sticky-card scouting | FIXED (partial) | **PARTIAL** | Fee/count fixed; no spray-gate record, no count alert, pressure proxy exposed (V5-G12). |
| G9 frost buffer | still-open/partial | **PARTIAL/still-open** | Planting/Night buffer fixed; harvest call still omits it (V5-G11). |
| G10 beneficial target specificity | FIXED | **PARTIAL** | Helper is pest-specific, but `fieldPestSuppression` is crop-blind in production (V5-G13). |
| G11 structured observations | FIXED | **PARTIAL** | Compact views exist; footprint, climate history, batch/line detail and schemas remain incomplete (V5-G16). |
| G12 transplant expiry/bonus | FIXED | **PARTIAL** | Expiry and clearing fixed; queue, double charge, ID reuse and bonus binding remain (V5-G14/G15). |
| G13 energy/cash hygiene | still-open/partial | **PARTIAL** | Current cash guard uses accumulating `next`; `degreeHours` feeds scouting. Double billing/nonpayment remain (V5-G07). |
| G14 dead pest helpers/invariant split | still-open | **PARTIAL** | Threshold helper is live; three helpers remain dead. Current `lat.md/invariants.md` correctly places protected validation in extra. |
| G15 prompt visibility | FIXED | **FIXED** | Protected tools remain in `EXPANSION_TOOL_NAMES` (`providers/prompt.ts:181-214`). |
| G16 documentation drift | still-open | **PARTIAL/still-open** | Night/postharvest prose is current; baseline numbers and script comment are stale (V5-G20). |
| G17 processed lot ID returned | FIXED | **FIXED** | Tool data includes `lotId: result.lotId` (`crop-animal-expansion.ts:106-114`). |
| G18 direct capacity mismatch | still-open | **still-open** | Capacity rejection still lacks partial/alternate flow and status hints (V5-G17). |

No prior finding is classified as a confirmed regression. The new critical/high items above were not present in the v4 finding set or were missed by its source interpretation.

## Recommended fix order

1. **V5-G01–G04:** restore a crash-free, unit-correct harvest/postharvest path before any economics claim.
2. **V5-G05–G07:** make protected footprint/yield/climate effects real and single-billed.
3. **V5-G14–G15:** make transplant queue/payment/identity transactional.
4. **V5-G12–G13:** connect under-cover scouting/beneficials to actual treatment decisions.
5. **V5-G08–G10/G17:** correct economics, channel flow, rent basis and publish a protected-pure 365-day reference.
6. **V5-G11/G16/G18–G20:** close frost, schema/observation, dead-code and documentation residuals.

## Validation note

No fix was implemented and no regression was run. Every proposed fix names the intended source symbol and the missing public-path check so implementation can be verified later without treating this audit as runtime evidence.
