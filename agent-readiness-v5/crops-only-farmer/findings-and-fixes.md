# Findings and fixes — crops-only farmer (v5)

## Executive summary

**Verdict: not fully functional.** The narrow persona can execute the standard crop core, but cannot complete the advertised logistics loop and has no demonstrated positive standard 365-day margin. Two settlement paths bypass core economics, and realism has seed-accounting and observability defects.

Open findings: **3 Critical, 5 High, 8 Medium, 1 Low**.

Evidence is current-source and seed-1 runtime-probed unless marked otherwise. Historical v2/v3/v4 material was consulted only after current findings were formed.

---

## Critical

### V5-01 — Critical — NEW — haul completion is applied twice and crashes

**Design:** `lat.md/scheduler#Scheduling loop`, `lat.md/crop-operations#Hauling and storage`, `lat.md/marketing-channels#Elevator and freight`.

**Evidence.** `applyFieldOperationCompletion` handles `haul_grain` at `src/farmbench/engine/crop-operations.ts:1007`. The scheduler then invokes `applyCropWorkOrderCompletion` for the same completed effect at `src/farmbench/engine/scheduler/index.ts:1610`; that function handles `haul_grain` again at `src/farmbench/engine/crop-completion.ts:1399`. The second call cannot find the moved source lot. `failCropSettlement` calls `failWorkOrder` on a `complete` order (`src/farmbench/engine/scheduler/index.ts:99`), while `complete: []` forbids the transition (`src/farmbench/engine/scheduler/work-orders.ts:367`).

**Runtime-probed.** `schedule_delivery` → `haul_load` → `activate_work_order` → `advance_one_day` throws `TypeError: invalid work order transition: complete -> failed`.

**Impact.** No legitimate haul can complete, so elevator settlement, freight-inclusive marketing and a complete crops-only year are blocked.

**Exact fix.** In `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`, dispatch each effect kind to exactly one completion owner. Preferred: keep haul in `applyFieldOperationCompletion` and delete the `haul_grain` branch in `applyCropWorkOrderCompletion`. In `failCropSettlement`, do not call `failWorkOrder` after completion; preserve the original exception and emit one typed failure notice. Add a public-path regression asserting one elevator lot, one handling fee and no crash.

### V5-02 — Critical — NEW/post-v4 regression — limit orders fill through an unconstrained raw sale

**Design:** `lat.md/events-markets#Markets and prices`, `lat.md/marketing-channels#Elevator and freight`, `lat.md/finance#Ledger`.

**Evidence.** `place_limit_order` returns `NOT_SIMULATED` and `fillSimulated:false` (`src/farmbench/tools/registry/markets.ts:233`). The Night pass nevertheless calls `settleLimitOrdersNight` (`src/farmbench/engine/market-system.ts:254`), which selects a bushel lot and calls `sellSpotLot` at raw market price (`src/farmbench/engine/market-system.ts:922`). It bypasses lot grade/value, moisture rejection, drying, shrink, delivery, freight and friction. The W4 test at `tests/unit/w4-inputs.test.ts:398` checks only the immediate call and misses the Night fill.

**Runtime-probed.** A 2,622 bu, 32.6%-moisture `US No. 3` lot with a 1¢ limit returned `NOT_SIMULATED`, then sold next Night for 1,208,742¢ with no drying/freight posting and no elevator state.

**Impact.** Material settlement exploit and false agent-facing contract; profitability and gameability evidence are invalid if this path is used.

**Exact fix.** Choose one behavior. Advisory: remove `settleLimitOrdersNight` from the Night pass. Functional: return a queued/pending code and route fills through the canonical graded-lot/elevator/freight path. Update `tests/unit/w4-inputs.test.ts` with place → Night cases for wet, low-grade and undelivered lots.

### V5-03 — Critical — PARTIAL/still-open — no positive standard crops-only year

**Design:** `lat.md/validity-evidence#Baselines`, `lat.md/scoring#NAV and outcomes`, `prompts/03-crops-only-farmer.md` §3.7.

**Evidence.** Seed-1 runtime results:

- shipped `crops_only`: −4,906,464¢;
- shipped `scripted_farm_year`: −470,673¢;
- full-cost standard crop probe: −4,265,125¢ before freight.

The full-cost probe includes seed, fertilizer, crop protection, fuel, repairs, drying, marketing friction, water right and rent. Freight is excluded only because V5-01 prevents legitimate completion.

**Impact.** The requested positive-margin crops-only strategy is not demonstrated. Broader scripted seeds 2–3 are profitable but include non-crop activity and do not answer this persona.

**Exact fix.** First fix the settlement/logistics/accounting blockers. Then update `src/farmbench/runner/lifecycle-drivers.ts#runCropsOnlyDriver` to buy real inputs, service machinery, dry, haul and settle; calibrate yield/fixed costs with external data; publish a crops-only reference band through `scripts/reference-year.ts` and `scripts/check-reference-year.ts`. Do not add arbitrary constants.

---

## High

### V5-04 — High — REGRESSED against N-01 — standard spot sale bypasses delivery; scripted driver does not haul

**Design:** `lat.md/marketing-channels#Elevator and freight`, `lat.md/runner-scripts#Scripted farm driver`.

**Evidence.** Engine delivery enforcement defaults standard to true (`src/farmbench/engine/market-system.ts:69`), but `sell_spot` locally disables it when `hasDeliveryOptIn` is false (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:63`, `:173`). `runScriptedFarmYears` passes `scheduleHaul:true` (`src/farmbench/runner/scripted.ts:721`) but the seed-1 final state has `elevator:null`, no booking and only plant/harvest orders.

**Runtime-probed.** Direct crop sale settled 733,704¢ without a haul. Final hash matched the committed reference.

**Impact.** Freight is omitted from the reference year and the N-01 “dry + haul” claim is false for current code.

**Exact fix.** Remove the local no-haul opt-out or make delivery an explicit run-level policy. Change `runScriptedFarmYears` to book, haul, activate, advance and settle; assert elevator tickets and freight/handling postings.

### V5-05 — High — NEW — drying price and throughput are caller-controlled

**Design:** `lat.md/crop-operations#Hauling and storage`, `lat.md/finance#Ledger`.

**Evidence.** `resolveDryer` accepts caller capacity/fuel (`src/farmbench/tools/registry/storage.ts:123`); the dry branch accepts caller `rateCentsPerBu` (`:416`) and uncapped `availableHours` (`:420`). No installed asset or positive price floor is required.

**Runtime-probed.** `rateCentsPerBu:0`, capacity 1,000,000 bu/h and 1,000,000 hours dried 2,622 bu to 2,079 bu at 15% for 0¢.

**Impact.** Drying cost/capacity can be erased, invalidating margin comparisons.

**Exact fix.** Derive capacity, fuel and price from catalog/state assets; cap hours to phase/day windows; reject caller pricing. Add zero-price/high-capacity exploit tests.

### V5-06 — High — NEW — realism crop stands are invisible to status and scouting

**Design:** `lat.md/spatial-realism#Field zones`, `lat.md/precision-agronomy#Scouting`.

**Evidence.** `get_field_status` and `get_zone_detail` read only `field.cropStand` (`src/farmbench/tools/registry/observability.ts:311`, `:468`). `scout_field` also reads only `field.cropStand` (`src/farmbench/tools/registry/field-work.ts:410`). Realism stores stands on zones.

**Runtime-probed.** After a successful zone plant, field crop was null, zone stage was null, and both whole/zone scouting returned `NO_CROP`.

**Impact.** A correct agent cannot discover stage, pressure or maturity in realism; zone behavior is not playable through normal reads.

**Exact fix.** Select zone stands in all readers; aggregate whole-field views explicitly; stamp zone scouting state; add realism plant → status → scout → spray tests.

### V5-07 — High — NEW — forward-contract settlement bypasses haul and freight

**Design:** `lat.md/marketing-channels#Forward contracts and collections`, `lat.md/marketing-channels#Elevator and freight`.

**Evidence.** `settleDueForwardContracts` consumes matching inventory directly with `sellSpotLot` (`src/farmbench/engine/marketing-contracts.ts:904`, `:948`, `:1040`). It never requires delivered storage or creates a haul/freight posting.

**Impact.** Contract delivery is an implicit teleport; required logistics cost cannot be verified.

**Exact fix.** Require buyer/elevator storage or create a real haul order before settlement. Reuse canonical freight/handling/drying settlement and document delivered versus farm-gate contract quotes. Source-verified; not runtime-probed end-to-end.

### V5-08 — High — NEW — zoned planting does not consume purchased seed

**Design:** `lat.md/crops#Nutrients and fertilizer`, `lat.md/spatial-realism#Field zones`, `lat.md/finance#Ledger`.

**Evidence.** The zoned branch computes provisional seed cost (`src/farmbench/tools/registry-work-order-planting.ts:1099`) and posts cash expense (`:1170`) but never consumes seed lots. The standard branch consumes lots at `:878`.

**Runtime-probed.** After realism planting, 1,340,000 seeds and 1,206,000¢ inventory remained; only 358,800¢ provisional expense posted.

**Impact.** Double-counted seed inflates realism NAV/profit and breaks inventory truth.

**Exact fix.** Extract standard seed selection/consumption/posting into a shared idempotent helper and call it from `createZonedPlantingWorkOrder`. Add inventory quantity/value and one-expense assertions.

---

## Medium

### V5-09 — Medium — NEW — proposed haul charges freight; cancellation does not refund

**Evidence.** `haul_load` posts freight immediately after creating a plain `proposed` order (`src/farmbench/tools/registry/logistics.ts:640`, `:658`). `cancel_work_order` only changes status (`src/farmbench/tools/registry/scheduler.ts:394`).

**Runtime-probed.** 9,990¢ charged; order remained `proposed`; lot unmoved; cancellation refunded 0¢.

**Fix.** Bind/queue before charging or charge on completion; key freight to order id and define reversal on cancellation. Add a proposed/cancel refund regression.

### V5-10 — Medium — NEW — crop guide omits planting windows and optimal dates

**Evidence.** `getCropGuide` promises planting windows (`src/farmbench/tools/registry/observability.ts:745`) but returns none at `:787`. The runtime `corn_early` guide had stages/GDD only; `plant_field` revealed optimal run days 51–66 after commitment.

**Fix.** Return catalog window, `plantingWindowsForCrop`, soil-temperature gate, final day, late tiers, harvest window and safe moisture. Add guide parity tests.

### V5-11 — Medium — PARTIAL/still-open (F-10 residual) — `corn_early` moisture forecast is missing

**Evidence.** `predictedHarvestMoistureFor` matches profile crop id exactly (`src/farmbench/tools/registry/w3-read-tools.ts:119`), but profiles use `corn`. Runtime standard status at emergence omitted `predictedHarvestMoisture`.

**Fix.** Use `marketCrop(stand.cropId)` in the lookup and add a `corn_early` forecast test.

### V5-12 — Medium — PARTIAL (F-15) — standard runs do not advance catalog-wide supply shocks

**Evidence.** `catalogSystemOptions` wires `supplyShocks` only for realism (`src/farmbench/engine/systems.ts:81`); `createStandardSystems` calls `createMarketSystem(options.grainHandling)` without market options (`:193`). Full standard runtime ended with zero active shocks. Per-order supplier shocks still execute in `placeInputOrder`.

**Fix.** Pass supply-shock options to the market system in standard, or explicitly document standard as supplier-order shocks only. Add a standard shock lifecycle test.

### V5-13 — Medium — PARTIAL (F-12) — advertised aliases missing from provider schemas

**Runtime-probed schema gaps:** `fertilise_field.growth_stage_at_application`, `harvest_field.header_id`, and `schedule_delivery.destination` are absent although descriptions/handlers advertise them. A documented fertilizer call failed validation.

**Fix.** Add aliases to `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`/normalization and generate per-tool schemas from accepted keys. Add schema/handler parity tests.

### V5-14 — Medium — PARTIAL (F-04) — automatic binding can use a chisel plow as planter

**Evidence.** `bindRunnableCropWorkOrder` iterates all serviceable machines (`src/farmbench/tools/registry-work-order-zones.ts:324`); activation accepts non-spray/non-harvest work when any capable fleet machine exists (`src/farmbench/tools/registry-work-order-activation.ts:561`).

**Runtime-probed.** No-argument planting activated with `chisel_plow_12ft`, contrary to the description's “stays proposed” claim.

**Fix.** Require an operation-compatible bound implement/self-propelled machine; queue with `missing_implement` otherwise. Align description and actual proposal/queue behavior.

### V5-15 — Medium — NEW — crop redirect is unavailable on livestock-free farms

**Evidence.** `sell_product` is livestock-gated (`src/farmbench/tools/registry.ts:467`, `:496`). Its handler has a useful unit-aware redirect (`src/farmbench/tools/registry/market-sale-redirect.ts:20`), but is never reached without livestock.

**Runtime-probed.** Starting flock: redirect returned. Livestock removed: `PHASE_NOT_ALLOWED`, no redirect.

**Fix.** Route crop products before livestock gating or expose an always-available crop-sale alias. Add livestock-free redirect tests.

### V5-16 — Medium — NEW — published profit prose is stale

**Evidence.** `docs/reference/scripted-year-baseline.json:14` reports −470,673 / +883,993 / +1,511,275¢; `README.md:3` and `lat.md/validity-evidence.md:11` report older values. Seed-1 runtime hash matches the artifact.

**Fix.** Generate prose numbers from the artifact or add a docs-vs-artifact gate. Update after the next reviewed baseline regeneration.

---

## Low

### V5-17 — Low — still-open (F-17/F-18/N-05) — schema bloat, dead aliases and unwired command logging remain

**Evidence.** Generated schemas merge hundreds of common keys (`src/farmbench/tools/input-schema-fallbacks.ts:346`, `:471`). Duplicate `gradeDiscountCents` and `dryGrainBatch`/`dryBatch` aliases remain. `src/farmbench/engine/commands.ts#executeCommand` has no live dispatcher caller.

**Fix.** Generate per-handler schemas, remove dead aliases after API-manifest review, and either wire command logging or document it as intentionally advisory.

---

## Prior-finding status table

| Prior ID | v4 status | v5 status | Current evidence |
|---|---|---|---|
| F-01 irrigation date crash | FIXED | **FIXED** | Runtime irrigation completed without the old invariant crash. |
| F-02 duplicate input notices | FIXED | **FIXED** | Same-day orders and deliveries completed; `uniqueNoticeId` remains. |
| F-03 no profitable crop year | PARTIAL | **PARTIAL / still-open** | Canonical and costed standard probes remain negative; freight path blocked. |
| F-04 charged unrun proposal | FIXED | **PARTIAL** | Crop tools bind/queue, but auto-bind can choose a chisel plow and description is false. |
| F-05 activation args ignored | FIXED | **FIXED** | Runtime crop orders carry machine/operator; alias gaps tracked separately. |
| F-06 `scheduleHaulBooking` unregistered | still-open | **PARTIAL** | Helper remains internal; public aliases exist, but actual haul completion crashes (V5-01). |
| F-07 dry-run mutation/phase bypass | FIXED | **FIXED** | Dispatcher gating preserved; no regression found in this scope. |
| F-08 settled value to cash | FIXED | **PARTIAL** | Spot/elevator use settled lot value; limit orders bypass it (V5-02). |
| F-09 grade table | FIXED | **FIXED** | Runtime dried lot retained grade and sale reported it. |
| F-10 moisture guidance | residual open | **PARTIAL** | Standard `corn` forecast exists; `corn_early` alias fails (V5-11). |
| F-11 input market calculator | still-open | **FIXED** | Runtime returned catalog-backed per-product quotes. |
| F-12 fallback schemas | FIXED | **PARTIAL** | Real arguments are present, but advertised aliases are missing and schemas remain broad. |
| F-13 effectless orders | FIXED | **FIXED** | Effect-bearing operation guards remain. |
| F-14 standard livestock detail | still-open | **FIXED** | `resolveLivestockDetail` rejects non-herd standard; runtime implicit/explicit standard hashes match. |
| F-15 realism supply shocks | FIXED | **PARTIAL** | Standard hashes remain stable, but standard catalog-wide shocks never advance. |
| F-16 live grade docs | FIXED | **FIXED** | Live rate-based settlement path remains correctly documented. |
| F-17 schema bloat | still-open | **still-open** | Runtime schemas still expose hundreds of generic keys. |
| F-18 dead/duplicate helpers | still-open | **still-open** | Drying/elevator aliases remain. |
| F-19 verified working reads | Info | **PARTIAL** | Standard reads work; realism stage/scouting reads fail. |
| N-01 scripted dry + haul | FIXED | **REGRESSED** | Current driver direct-sells with `elevator:null`; no haul order exists. |
| N-02 drying regrade | FIXED | **FIXED** | Runtime 32.6% lot dried to 15% and retained `US No. 3`. |
| N-03 auto-resume | FIXED | **FIXED** | Night scheduler and resume tools remain wired; relevant tests pass. |
| N-04 plan re-baseline | FIXED | **FIXED** | Amendment/revision implementation remains. |
| N-05 alias/unwired advice | still-open | **still-open** | Duplicate alias and unwired `executeCommand` remain. |
| N-06 plan amend crash | FIXED | **FIXED** | Revision/supersedes invariant reconciliation remains. |

New v5 findings V5-01, V5-02, V5-05, V5-06, V5-07, V5-08, V5-09, V5-10, V5-15 and V5-16 had no v4 crops-only finding. V5-02 is a post-v4 regression against the W4 “limit orders do not pretend to fill” contract.

## Recommended fix order

1. V5-01 haul double settlement; add a complete public logistics regression.
2. V5-02 limit-order bypass; choose advisory or canonical functional settlement.
3. V5-04 delivery opt-out/scripted haul; V5-07 contract delivery; V5-09 freight timing/refunds.
4. V5-05 drying economics; V5-08 zoned seed accounting.
5. V5-06 realism observability; V5-11 moisture alias; V5-13/V5-14 schema and binding parity.
6. Re-run crop-only profitability, then calibrate and publish a crop-only band (V5-03).
7. Close discovery/docs/hygiene residuals.

## Validation note

Relevant existing tests: **132 pass, 0 fail** across 14 files under Bun 1.4.5. The suite's green status does not cover the haul double-settlement, Night limit fill, zero-cost drying, zoned seed consumption or realism scouting gaps; each fix above includes the missing regression.
