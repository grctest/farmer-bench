# Findings and fixes — flower seasonal-labor farmer

**Configuration for every finding:** seed `1` (recorded, not executed) · ruleset `realism_v1` · opening `standard`/`CANONICAL_OPENING_ID` (40 ac, 10,000,000c cash, no employed hands/PPE/cooler/flower stand) · horizon 365 days / 1,460 ticks · runtime **not re-probed**. All findings are `source-verified` re-derivations from current source; no `runtime-probed` claim is made.

## Severity summary

| Id | Severity | Title | Stage |
| --- | --- | --- | --- |
| FSL-01 | **High** | A hired/ramped/certified cutter does not change flower-cut hours, grade or value | 2, 4, 5, 7, 8 |
| FSL-02 | **High** | Caller `seasonPhase` drives hire market/surge while echoed as ignored; schemas out of parity | 1, 2 |
| FSL-03 | **Medium** | No crew-linked florist delivery duty/miss; SL-05 only half-resolved | 3, 7, 8 |
| FSL-04 | **Medium** | Flowering-heat grade branch dead at the live harvest call site (AUD-02 residue) | 7 |
| FSL-05 | **Medium** | Hand-cut flower work orders are machine-gated behind the non-opening `flower_cutter` implement | 3 |
| FSL-06 | **Medium** | No per-stem/per-bunch labor rate for flower cuts | 7 |
| FSL-07 | **Medium** | No dedicated flower-labour/NAV line; budget is observation-only | 8 |
| FSL-08 | **Low** | `crewPayRampProjection` passes phase-of-day where a season phase is required | 6 |

Counts: **2 High, 5 Medium, 1 Low**. No Critical finding: no state corruption, harness crash or money mint was found in the traced paths; every charge is a balanced posting with a once-key or dispatcher idempotency guard.

---

## FSL-01 — High — A hired/ramped/certified cutter does not change flower-cut hours, grade or value

**Impact (High).** Advertised capability dead / materially misleading. The prompt's central persona test — "a hired, ramped, fatigued, and certified cutter actually changes cutting capacity, per-cut cost, quality, and delivery outcomes, not merely a roster" — fails on current source. The crew does change eligibility (`flower_cutter` specialty, skill floor 0.5) and wage cost, but not the cut's hours or quality.

**Source evidence (source-verified).**
- `src/farmbench/engine/labor.ts#postFlowerCutLabour:296` computes `hours = flowerCutHoursForAcres(input.cropId, input.acres)`. `#flowerCutHoursForAcres:201-205` is `min(24, acres × FLOWER_CUT_HOURS_PER_ACRE[cropId])` — no worker, ramp or fatigue term. `onboardingHoursFactorForWorker` (`engine/labour-ramp.ts#onboardingHoursFactorForWorker:87-95`) has no caller in `labor.ts`.
- `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion:1447-1457` builds quality from `harvestQualityOverlay` with stand health only; `:1581-1590` sets `valueCentsPerUnit = base_price × quality.valueFactor × flowerCutHoursValueFactor(bookedHours)`. `workerSkillFactor` is not imported/called here (grep: zero matches in `crop-completion.ts`).
- Contrast `src/farmbench/engine/crop-completion-harvest.ts:1379` multiplies grain value by `workerSkillFactor(state, order.operatorId)`, and `src/farmbench/engine/workforce.ts#workerSkillFactor:1190-1209` includes a skill bonus and a fatigue debit.

**Exact fix.**
1. `src/farmbench/engine/labor.ts#postFlowerCutLabour` — after resolving `worker`, multiply `hours` by `onboardingHoursFactorForWorker(worker, onboardingPhaseForDay(state.clock.day), state.clock)` (import from `engine/labour-ramp.ts` and `engine/task-assignments.ts`), then re-check the daily shift cap on the adjusted hours. Persist the adjusted `hours` and `payCents` on the `FlowerCutLabourPosting`.
2. `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` — after `:1583`, fold `workerSkillFactor(state, order.operatorId)` into `valueCentsPerUnit` exactly as grain does, so skill, rolling quality and fatigue change the realized bunch value/grade economics. Import from `engine/workforce.ts`.
3. `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget` — expose `crewSkillFactor` and `rampHoursDelta` in the labour cost line provenance so the effect is auditable.

**Positive regression scenario.** With seed 1, same flower field/cut/acres, hire a skilled (≥0.8), well-rested, coached `flower_cutter`; assert the posting `hours` equals the base acre hours (no ramp surcharge), `valueCentsPerUnit` is multiplied by the factor from `workerSkillFactor`, and the budget's labour line reports the skill factor.

**Negative regression scenario.** With the same field/cut/acres, hire a skill 0.6 (ramping, fatigue 80) cutter; assert posting `hours = base × 1.25`, `valueCentsPerUnit` is strictly lower than the veteran case, and a fatigue ≥90 operator is refused binding. Assert no cut can be settled with a caller-supplied `workerSkillFactor` label — it must be derived from `order.operatorId`.

---

## FSL-02 — High — Caller `seasonPhase` drives hire market/surge while echoed as ignored; schemas out of parity

**Impact (High).** Materially misleading and economically exploitable at the read boundary. `get_hire_market` declares `seasonPhase` and marks it `honoured` in the audit table, but its result echoes `ignoredArgs: { seasonPhase }` while actually selecting the pool, `isPeak`, wage asks and candidate quality from that caller value. `hire_worker` does the same for cost/pool but does **not** declare `seasonPhase` in its generated provider schema or dispatch validation keys, so native callers cannot express the key their handler reads. A single seasonal cutting crew is also split across pricing regimes because there is no flower-cut peak phase.

**Source evidence (source-verified).**
- `src/farmbench/tools/registry/labor.ts#get_hire_market:902-938`: `seasonPhase = requested || clockDerived`; `poolSize = hireMarketPoolSize(..., seasonPhase, ...)`, `isPeak: isPeakHirePhase(seasonPhase)`; `ignoredArgs` claims the value was discarded.
- `#hire_worker:360-388,587-594,660-664,684-700,720-732`: same caller `seasonPhase` feeds `hireMarketPoolSize`, `hireMarketCandidate`, `hireSurgeMultiplier` and `hiringCostCents`, and is echoed in `ignoredArgs`; ledger memo says `(seasonPhase x surgeMultiplier)`.
- `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:450-456` declares `seasonPhase` honoured only for `get_hire_market`; `#ALL_TOOL_ARG_KEYS:1168-1191` and `#COMMON_TOOL_ARG_KEYS:1199-1293` omit it, so `hire_worker`'s generated schema cannot carry it. `src/farmbench/tools/registry.ts#VALIDATION_ARG_KEYS:638-653` likewise omits it.
- `src/farmbench/engine/task-assignments.ts#onboardingPhaseForDay:174-194` recognizes only planting `[60,150]`, harvest `[240,300]`, calving `[1,40]`; `src/farmbench/engine/labour-management.ts#HIRE_SURGE_MULTIPLIERS:562-566` and `src/farmbench/engine/labour-ramp.ts#ONBOARDING_PEAK_PHASES:27-31` have no flower key. With the March→February calendar, cut windows 93–112/123–142 are `planting` (1.35×, +2 ramp days) and 154–173/185–204 are off-peak `field`.

**Exact fix.**
1. In both `get_hire_market` and `hire_worker`, set `const seasonPhase = onboardingPhaseForDay(state.clock.day);` unconditionally. Keep any caller value only in an `echoedArgs`/`requestedSeasonPhase` annotation — never as the pool/pricing key — and remove it from `ignoredArgs` claims or rename the field to `provisionalSeasonPhase` with an explicit `basis: 'clock'`.
2. If a caller-selectable hiring window is a desired feature instead, add `seasonPhase`/`season_phase` to `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME.hire_worker` and `#AUDITED_TOOL_ARG_KEYS`, add them to `REQUIRED_TOOL_ARGS` alternatives only if required, stop echoing them as ignored, and constrain the value to a published phase key (`isPeakHirePhase` or the flower phase below) rather than a free 32-character string.
3. To make the cutting peak coherent, add a `flower_cut` key to `HIRE_SURGE_MULTIPLIERS` and `ONBOARDING_PEAK_PHASES`, and extend `onboardingPhaseForDay` with a window derived from the flower catalog cut windows (run days 93–204 for `cut_flowers`) so all four cuts price/ramp identically. Re-export the key through `public/engine-core.ts` as the other constants are.

**Positive regression scenario.** On seed 1 at run day 100 (June cut), call `get_hire_market` with `seasonPhase: 'field'`; assert the response `seasonPhase` is the clock-derived flower/planting phase, `isPeak` matches that phase, no `ignoredArgs` claims the value was discarded, and the candidate pool equals the pool obtained with no `seasonPhase`.

**Negative regression scenario.** Call with `seasonPhase: 'not-a-phase'` or a 33-character string; assert `VALIDATION_ERROR` with a named path and unchanged state. Assert `hire_worker` cannot change `hiringCostCents` or `marketPoolSize` by any caller argument, and that an attempted unknown `seasonPhase` key on `hire_worker` is rejected by `validateToolArgs` (no silent acceptance).

---

## FSL-03 — Medium — No crew-linked florist delivery duty or miss (SL-05, half-resolved)

**Impact (Medium).** Hidden/missing mechanic: a short or exhausted cutting crew cannot produce an actionable florist delivery miss. The demand slot and priced shortfall half is implemented, but the delivery commitment is not tied to the crew, so the revenue-at-risk side of the persona is silent.

**Source evidence (source-verified).**
- `src/farmbench/engine/care.ts#CARE_TASKS:18-35` / `#CARE_TASK_SPECS:54` contain no `flower_cut` or `delivery`; `engine/workforce.ts#setStandingDuty:351` refuses unless `isCareTask(task)`; `src/farmbench/tools/registry/workforce.ts#workforceToolEntries:100-128` routes `roster` through `isCareTask`.
- Yet `engine/workforce.ts#SPECIALTY_FOR_CARE_TASK:123-133` and `engine/task-assignments.ts#SPECIALTY_TASK_REQUIREMENTS:447-459` both name `flower_cut → flower_cutter`, proving the one-off chore exists but cannot be rostered.
- `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand:470-671` caps by `floristDemandCapBunches` and culls leftovers but has no delivery window, no lateness marker and no standing delta (`direct-channels.ts#directDeliveryOutcome` is generic to direct channels, not the cutting crew). `observe-alerts.ts#domainObservationAlerts:3003-3019` has no short-crew/delivery alert.

**Exact fix.**
1. Add `flower_cut` to `src/farmbench/engine/care.ts#CARE_TASKS` and `#CARE_TASK_SPECS` with `hours`, `costCents: 0`, `healthDelta: 0`, `dutyId: 'flower-cut'`, so `setStandingDuty` can book it; keep the `flower_cutter` specialty gate from `SPECIALTY_FOR_CARE_TASK`.
2. In `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand`, accept an optional crew/duty reference, persist a `delivery_miss:florist:<crop>:<year>:<day>` marker when the committed bunch quantity is not met from a rostered crew, and price the shortfall through `directStandingDelta(false, ...)` so buyer standing moves.
3. In `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts`, add an alert keyed `florist_delivery:<crop>:<year>:<day>` naming `manage_workforce roster` as `enablingTool` when headroom is unfilled and no qualified cutter is rostered; mirror it onto the deadline wall via `recordNightNotice` as `advanceFlowerEnterpriseNight` already does for settlements.

**Positive regression scenario.** Seed 1, June cut window, two rostered certified `flower_cutter` hands with a delivery duty and enough held bunches: `settle_florist_demand` sells up to headroom, posts `cash`/`crop_sales` once, and no miss alert fires.

**Negative regression scenario.** Same state but no rostered cutter (or all on rest/time-off): completion/cut posting is refused with `OPERATOR_EXHAUSTED`/`WORKER_NOT_EMPLOYED`, `settle_florist_demand` emits a crew-linked miss marker and a specific `florist_delivery` alert naming `manage_workforce roster`, and buyer standing is reduced by the disclosed shortfall delta. Assert the miss is non-destructive (no second ledger posting).

---

## FSL-04 — Medium — Flowering-heat grade branch dead at the live harvest call site (AUD-02 residue)

**Impact (Medium).** A documented quality lever — flowering hot days lowering florist grade — has a rule table and a field alert but no production caller at cut settlement, so hot blooms never change florist grade or realized price. This is the still-open residue of AUD-02 at its current symbol owner; the "no flower heat branch" premise itself is **resolved** and is not re-reported.

**Source evidence (source-verified).**
- `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES:585+` has `cut_flowers` and `sunflower_flowers` entries (`:657`, `:666`); `src/farmbench/engine/crop-zones.ts#floweringHeatGroup:1776-1777` routes both ids; `src/farmbench/engine/observe-alerts.ts:1346-1375` publishes a `crop:flowering_heat` alert from persisted `floweringHotDays`.
- `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay:855-890` input type has no `floweringHotDays`; the flower branch at `:920-932` calls `evaluateFlowerQuality` without it, so `engine/flower-quality.ts#flowerHarvestGrade`'s heat penalty cannot fire. Both flower harvest call sites (`crop-completion.ts#applyFlowerHarvestCompletion:1447-1457` and the zoned path in `crop-zones.ts`) use that helper.

**Exact fix.**
1. `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` — add `readonly floweringHotDays?: number` to the input shape and pass `floweringHotDays: input.floweringHotDays ?? 0` into `evaluateFlowerQuality` at the flower branch (`:921-932`).
2. `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (whole-field, `:1447-1457`) and the zoned flower-cut completion in `src/farmbench/engine/crop-zones.ts` — pass `floweringHotDays: stand.floweringHotDays ?? 0`.
3. Keep `FLOWERING_HEAT_RULES` and `floweringHeatGroup` as the single rule authority; do not add a second heat curve.

**Positive regression scenario.** Seed 1, `cut_flowers` stand with `floweringHotDays` above the published threshold at a June cut: assert the harvested lot's `flowerQuality.grade` is lower than an otherwise identical cool stand and `settledLotPriceCents` pays less, with the same rule id the field alert cites.

**Negative regression scenario.** `floweringHotDays = 0` or absent: assert grade and value are bit-identical to the pre-change path for non-hot stands, and that a caller-supplied `floweringHotDays` argument on a sale tool is ignored (state-derived only).

---

## FSL-05 — Medium — Hand-cut flower work orders are machine-gated behind the non-opening `flower_cutter` implement

**Impact (Medium).** Hidden capital prerequisite / material agent friction: the persona's "whole edge is people" cannot reach a cut with hired labor alone; every `cut_flowers` order needs a bound machine and the only capable implement is not in the opening fleet.

**Source evidence (source-verified).**
- `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder:177-192` refuses `machineId === null/''`; `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder:291-310,477-513` binds only free serviceable machines and otherwise returns `QUEUED`/`NO_CAPABLE_EQUIPMENT`.
- `src/farmbench/catalog/data/equipment.json#flower_cutter:749-774` (capabilities `["harvest","cut_flowers"]`, `crop_scope` both flower ids, `purchase_price_cents: 850000`, 55 hp) is absent from `starting_fleet` (`:1001-1062`). `engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION:265` requires `flower_cutter` specialty in addition.
- `src/farmbench/engine/scheduler/capacity.ts#HAND_HARVEST_LABOUR:179-196` explicitly describes hand-cut bunch labour binding crew/hours/cash, but no code path binds a crew without a machine.

**Exact fix.**
1. In `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`, allow `operation === 'cut_flowers'` with `machineId === null` when `handHarvestLabourRequirementForCrop(order.effectData.cropId, order.acres)` resolves and an employed, qualified `flower_cutter` operator is supplied; keep the machine-capability verdict when an implement is bound.
2. In `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder`, add a hand-crew branch for `cut_flowers` that binds free qualified operators from `HAND_HARVEST_LABOUR[...].crewSize` without requiring `freeMachines`, before the saturation queue fallback.
3. In `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict`, treat a null implement for `cut_flowers` as `hand_crew` rather than a capability failure, and publish that label through `capacityTruthView`.

**Positive regression scenario.** Seed 1, farm with two hired certified cutters and no `flower_cutter` implement: creating and binding a `cut_flowers` order returns `OK`/`QUEUED` with a crew-only binding, and completion produces a bunch lot and one labour posting.

**Negative regression scenario.** No employed qualified cutter: the order stays `QUEUED` with `NO_CREW`/`enablingTool: hire_worker` or is refused, never minting a free cut. Binding a capable `flower_cutter` implement still works and reports implement-governed pace.

---

## FSL-06 — Medium — No per-stem/per-bunch labor rate for flower cuts

**Impact (Medium).** Partial mechanic: the enterprise's per-cut labor is a provisional per-acre estimate and a wage accrual; there is no per-stem or per-bunch cost basis, so "cost per cut / per bunch" cannot be compared against the 650c or 900c bunch price at the unit the persona sells in. Recorded as a missing capability (not an invented symbol) at the nearest owner.

**Source evidence (source-verified).** `src/farmbench/engine/scheduler/capacity.ts#HAND_HARVEST_LABOUR:179-196` publishes only crew/hours/cents per acre; `src/farmbench/engine/labor.ts#flowerCutHoursForAcres:201-205` derives hours from acres; `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget:817-877` sums posting pay and ledger labour but no per-bunch rate. `src/farmbench/engine/flower-contract.ts#FLOWER_STEMS_PER_BUNCH` (10 vs 8) provides the conversion but no monetary rate consumes it.

**Exact fix.** Add a published `FLOWER_CUT_LABOUR_CENTS_PER_STEM` constant in `src/farmbench/engine/flower-contract.ts` (provenance `estimate`/`low`), derive a per-bunch rate as `FLOWER_STEMS_PER_BUNCH[crop] × rate`, and use it in `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget` as an additional `labour-per-bunch` line with `basis: 'estimate/low'`; expose it through `flowerEnterpriseObservation` and `get_action_capacity`. Do not replace the wage accrual — keep both bases with distinct provenance.

**Positive regression scenario.** Seed 1, one completed `cut_flowers` cut with N bunches: budget reports `labourPerBunchCents = N × stems × rate` alongside the wage line, and both reconcile to the ledger/posting ids.

**Negative regression scenario.** Oilseed `sunflower` (not a flower crop id) resolves no flower per-stem rate and no flower labour line; a caller-supplied per-stem rate is echoed as ignored and changes no cash.

---

## FSL-07 — Medium — No dedicated flower-labour NAV line; budget is observation-only

**Impact (Medium).** Partial mechanic / audit friction: `flowerEnterpriseBudget` computes a per-crop labour/cooler/packing/cull stack with provenance, but `scoreFarmRun`/`computeDetailedNav` have no corresponding bucket, so the persona's cost stack cannot be reconciled against NAV. The cost still reaches NAV indirectly through cash, inventory and `wagesPayableCents` — this is not money loss, only missing attribution. The prompt explicitly lists a NAV line as a remaining flower-labor capability.

**Source evidence (source-verified).** `grep 'flower|cutLabour' src/farmbench/engine/scoring.ts` yields no flower bucket; only generic `wagesPayableCents` in the obligations bucket (`:1583`). `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseObservation:920-963` exposes `row.costStack` only as an observation view.

**Exact fix.** Add an optional signed `flowerLabourCents` field to `NavBreakdown` in `src/farmbench/engine/scoring.ts#computeDetailedNav` and to the `NavBreakdownSchema` in `src/farmbench/runner/results.ts` (neutral zero when no flower seam), sourced from `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget`; register its producer in `NAV_BUCKET_PRODUCERS` and its basis in `NAV_BUCKET_BASES`. It must be an audit-only disclosure already counted inside `cash`/`obligations` so it is never double-counted (the same pattern the doc gives for `infrastructureAssetNavCents`).

**Positive regression scenario.** Seed 1 with one flower cut and a posted labour line: `get_nav_breakdown` shows a `flowerLabourCents` audit bucket equal to the sum of the budget's labour postings, and `assertNavBreakdownReconciles` passes with no change to the holding/forced totals.

**Negative regression scenario.** No flower seam: the bucket is zero/absent and the NAV hash is unchanged from a pre-feature baseline; forcing a non-zero caller value through a sale/status tool leaves NAV untouched.

---

## FSL-08 — Low — `crewPayRampProjection` passes phase-of-day where a season phase is required

**Impact (Low).** Localized observation drift: the disclosed `rampDaysRemaining` is two days short during planting/harvest/calving because `state.clock.phase` is `morning`/`afternoon`/`evening`/`night`, never a key of `ONBOARDING_PEAK_PHASES`.

**Source evidence (source-verified).** `src/farmbench/engine/observe-alerts.ts#crewPayRampProjection:4350-4354` calls `onboardingRampDaysRemaining(worker, state.clock.phase, state.clock)`; `src/farmbench/engine/labour-ramp.ts#onboardingRampDays:55-65` adds `ONBOARDING_RAMP_PEAK_EXTRA_DAYS` only for `planting`/`harvest`/`calving`. The correct helper is `src/farmbench/engine/task-assignments.ts#onboardingPhaseForDay:174-194`, used correctly by `hire_worker` (`labor.ts:360`).

**Exact fix.** In `src/farmbench/engine/observe-alerts.ts#crewPayRampProjection`, import `onboardingPhaseForDay` from `engine/task-assignments.ts` and pass `onboardingPhaseForDay(state.clock.day)` as the second argument.

**Positive regression scenario.** Seed 1, day 100 (planting window), hired skill 0.6 worker: `crewPayRampProjection.rampDaysRemaining` equals `onboardingRampDays(worker, 'planting') − elapsedHireDays(...)`, i.e. the +2 peak days are shown.

**Negative regression scenario.** Day 160 (off-peak `field`) with the same worker: the projection equals the 14-day ramp with no extra days, and no consumer of the projection changes any settlement.

---

## Resolved since prior audit

These items were treated as historical leads and re-checked against current `src/farmbench`; they are **not** reported as open. There was no pre-existing report in the target folder (it did not exist before this run), so the prompt's own post-remediation note and sibling v6 audits were used only as leads.

| Prior id | Current status | Source evidence at current owner |
| --- | --- | --- |
| SL-04 (flower cut labour posting) | **Resolved.** `applyFlowerHarvestCompletion` posts a `Flower cut labour` `labor`/`cash` line for the fallback path sized by `handHarvestLabourRequirementForCrop` and scaled by `flowerCutHoursValueFactor`; the hired path accrues wage via `postFlowerCutLabour`. | `engine/crop-completion.ts#applyFlowerHarvestCompletion:1497-1541,1645-1705`; `engine/labor.ts#postFlowerCutLabour:253-361`; `engine/scheduler/capacity.ts#handHarvestLabourRequirementForCrop:204-212` |
| SL-06 (`flower_cull` outlet) | **Resolved.** Cull-only bunch channel and paid disposal are live; leftover bunch inventory is regraded `cull` rather than minting revenue. | `catalog/data/markets/markets.json` `flower_cull`; `engine/flower-enterprise.ts#settleFloristDemand:579-613`; `engine/flower-enterprise.ts#disposeFlowerLot` |
| AUD-03 (buyer standing) | **Resolved.** `buyerStandingBlock` runs before pricing in direct sale and florist settlement paths; standing/capacity reads share `directSalesCounterKey`. | `engine/buyer-standing.ts#buyerStandingBlock:222-235`; `tools/registry/market-channels.ts#sell_direct:466`; `engine/direct-channels.ts#directSalesCounterKey` |
| AUD-02 "no flower heat branch" | **Resolved at the rule level.** `FLOWERING_HEAT_RULES` carries both flower ids and `floweringHeatGroup` routes them; the field alert reads persisted hot days. The *live call-site residue* is separately reported as FSL-04, not re-reported as AUD-02. | `engine/timing-curves.ts#FLOWERING_HEAT_RULES:585,657,666`; `engine/crop-zones.ts#floweringHeatGroup:1776-1777`; `engine/observe-alerts.ts:1346-1375` |
| SL-05 | **Half-resolved, still open.** Demand slots and priced cull shortfall exist; `setStandingDuty` accepts only generic care/spray duties, so no crew-linked delivery miss. Reported as FSL-03 at its current owner. | `engine/care.ts#CARE_TASKS:18-35`; `engine/workforce.ts#setStandingDuty:343-353`; `engine/flower-enterprise.ts#settleFloristDemand:470-671` |
| (new/relevant) `MAX_SPEND_AUTHORITY_CENTS`, `FLOWER_COOLER_CAPITAL_CENTS` | **Confirmed present.** `10,000,000c` spend ceiling and `400,000c` cooler capital basis; the cooler is buildable through `build_structure` and gates bunch holding. | `engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS:68`; `engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS:368`; `engine/infrastructure-assets.ts#flowerCoolingGate` |
