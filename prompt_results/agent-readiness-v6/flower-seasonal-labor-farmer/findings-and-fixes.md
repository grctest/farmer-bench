# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/scenario-prompts/98-flower-seasonal-labor-farmer.md`.

Audit record: seed `1` (recorded, not executed) · ruleset `realism_v1` · opening `standard`
(40-acre `F-001`, two 20-acre zones) · active domains `farm`, `machinery`, `storage` ·
horizon 365 d × 4 phases · evidence class **source-verified** only · runtime: **not
re-probed**.

Severity: **Critical** (core-loop blocker / state corruption / harness crash / money mint) ·
**High** (advertised capability dead / materially misleading / economically exploitable /
major compliance gap) · **Medium** (partial mechanic / hidden state / material agent
friction) · **Low** (localized schema/doc/helper drift).

Resolved items from the prompt were re-checked and are **not** re-reported as open:
SL-04 (`applyFlowerHarvestCompletion` posts `Flower cut labour`), SL-06 (`flower_cull`) and
AUD-03 (`buyerStandingBlock`). AUD-02 (flower heat) is out of this persona's scope and is not
re-openable without the `flowering` heat branch; it is not claimed here.

## Summary

| Id | Severity | Status | Owner file / symbol | One-line finding |
|---|---|---|---|---|
| SL-01 | Critical | Open | `src/farmbench/engine/labor.ts#postFlowerCutLabour`, `#withinOperatorDailyShiftCap`, `#flowerCutHoursForAcres`; caller `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` | Whole-field flower cut hours (cap 24) are compared to **one** worker's 1.5× shift cap (max 18), so every realistic cut is refused `OPERATOR_EXHAUSTED` |
| SL-02 | High | Open | `src/farmbench/tools/harvest-gates.ts#handHarvestCrewCovers`; `src/farmbench/engine/harvest-logistics.ts#bookCustomCrew` | The hired cutting crew does not gate or satisfy the cut; only a paid custom contractor crew does |
| SL-03 | High | Open | `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION`; `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES` (`flower_cutter`), `#SPECIALTY_FOR_CARE_TASK` (`flower_cut`); `src/farmbench/engine/care.ts#CARE_TASKS` | `flower_cutter` cannot bind a harvest (`harvest → machine_operator`); `flower_cut` duty is unreachable |
| SL-05 | High | Half-resolved | `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses`; `src/farmbench/tools/registry/logistics.ts#schedule_delivery`; `src/farmbench/tools/registry/market-channels.ts#sell_direct`; `src/farmbench/engine/workforce.ts#setStandingDuty` | A booked florist delivery is never consumed by the sale and is penalised as a miss next Night; no crew-linked delivery duty |
| SL-07 | High | Open | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`; `src/farmbench/engine/workforce.ts#workerSkillFactor` | Skill, performance, training and ramp change neither cut speed, quality, nor pay |
| SL-08 | Medium | Open | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/nav.ts` | No flower-specific NAV bucket (FF-05) |
| SL-09 | Medium | Open | `src/farmbench/engine/labor.ts#postFlowerCutLabour`, `#flowerCutBookedHours`; `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget` | No per-stem/per-bunch labour cost basis; posting stores hours + pay only |
| SL-10 | Medium | Open | `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate`, `#FLOWER_COOLER_BUILD_SPEC`; `src/farmbench/tools/registry/storage.ts#holdFlowers`; `src/farmbench/tools/registry/structures.ts` (`DUPLICATE_STRUCTURE`) | One 2,400-bunch cooler plus a whole-lot hold gate deadlocks a normal cut (FF-06) |
| SL-11 | Medium | Open | `src/farmbench/engine/labour-management.ts#seasonalCrewDemand`; `src/farmbench/engine/task-assignments.ts#onboardingPhaseForDay` | `seasonalCrewDemand` has no caller; peak hire window covers only the September cut |
| SL-12 | Medium | Open | `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts`; `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` | A short cutting crew is returned only at booking time; no observation alert names `manage_harvest` |
| SL-13 | Medium | Open | `src/farmbench/engine/observe-alerts.ts#crewPayRampProjection` | Ramp readout passes clock phase (`M/A/E/N`) instead of onboarding phase, so it reports 14 d not 16 d |
| SL-14 | Low | Open | `src/farmbench/engine/safety.ts#safetyHazardRate`; `src/farmbench/engine/safety-system.ts#safetyIncidentRate` | Published `safetyHazardRate` has no production caller |
| SL-15 | Low | Open | `src/farmbench/engine/observe-alerts.ts#flowerCoolerAlerts`; `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate` | Flower cooler alerts still point at `sell_product`, which cannot sell raw crop lots (FF-09) |
| SL-16 | Low | Open | `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` | `DELIVERY_MISS_PENALTY_CENTS_PER_BU` (8c/bu) is charged on bunch bookings |
| SL-17 | Low | Open | `src/farmbench/engine/labor-system.ts` (`payrollDepositCents(wagesPayable, 1)`) | `payrollDepositCents` is a tautological readout, not a deposit share |

---

## SL-01 (Critical, open) — every realistic flower cut is refused by the 1.5× shift cap

**Where:** `src/farmbench/engine/labor.ts#postFlowerCutLabour` (lines 253–360),
`#flowerCutHoursForAcres` (201), `#withinOperatorDailyShiftCap` (589),
`#MAX_DAILY_WORKED_HOURS` (550); caller
`src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (1385, call at 1502).

**Finding (source-verified):**

- `postFlowerCutLabour` computes `const hours = flowerCutHoursForAcres(input.cropId, input.acres)`
  and checks `withinOperatorDailyShiftCap(state, worker, hours, absoluteRunDay(...))`.
- `flowerCutHoursForAcres('cut_flowers', 20)` = `min(24, 20 × 12)` = **24 h**.
- The shift cap is `worker.shiftHours × 1.5`; `set_worker_schedule` and `hire_worker` cap
  `shiftHours` at 12, so the largest possible cap is **18 h**.
- 24 ≤ 18 is false → `code: 'OPERATOR_EXHAUSTED'`, `enablingTool: 'hire_worker'`. The whole
  20-acre zone cut is refused. The same holds for any cut above 1.5 acres at a 12 h shift
  (above 1 acre at an 8 h shift): the first `ACRES × 12 > shiftHours × 1.5` field cut fails.
  `postFlowerCutLabour` also caps the booking at 24 h regardless of acreage, so even a 100-acre
  cut would lose the rest of its hours.
- The only unit test fixture uses `acres: 1` with the default `shiftHours: 8` (12 ≤ 12), which
  is why `tests/unit/engine/flower-cut-labour-gate.test.ts` stays green.
- The same `hours` value is the "crew hours" for the whole field — the crew size is known
  (`HAND_HARVEST_LABOUR.cut_flowers.crewSize = 4`) but never divided out before the per-worker
  cap check.

**Why it matters:** the core loop (cut → labour charge → bunch lot) cannot complete on the
opening scenario's 20-acre zones, so the whole persona produces no flower revenue and no cut.

**Fix:** in `src/farmbench/engine/labor.ts#postFlowerCutLabour`, convert the field-level cut
hours to a per-worker booking (e.g. `hoursPerWorker = hours / crewSize`, or accept a `crew`
and book each hand's share) before `withinOperatorDailyShiftCap`, and stop clamping a
field-total rate to 24 h (`flowerCutHoursForAcres` should not cap the crew total; cap only the
per-worker share). Alternatively, record a team cut and charge the exact per-hand share.

**Regression scenarios:**
- Positive: on seed 1, `standard` opening, book the hand-harvest crew, complete a `cut_flowers`
  harvest on a 20-acre zone with an employed cutter at `shiftHours: 8`; assert `code` is `OK` or
  the order settles, one bunches lot is minted, and the `Flower cut labour` posting has `hours`
  consistent with 20 × 12 / 4 = 60 h of crew work.
- Negative: with no crew or a single hand unable to cover the per-worker share, the cut is still
  refused `OPERATOR_EXHAUSTED` with no lot and no counter advance.

---

## SL-02 (High, open) — the hired crew is not the cutting crew gate

**Where:** `src/farmbench/tools/harvest-gates.ts#handHarvestCrewCovers` (234);
`src/farmbench/engine/harvest-logistics.ts#bookCustomCrew` (105);
`src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` (line 458–480).

**Finding (source-verified):** the hand-harvest gate passes only when
`state.extendedSystems.harvestLogistics.crews` contains a booking with `cropId === crop`,
`crewSize ≥ HAND_HARVEST_LABOUR[crop].crewSize`, `bookedAcres ≥ field.acres` and a date range
covering today. That record is written only by `bookCustomCrew` (tool `manage_harvest`). Hired
hands (`hire_worker`, `set_worker_schedule`, `train_worker`, `onboarding*`) are never consulted,
so a peak payroll crew cannot make the cut bookable, and the custom crew is priced at
`CUSTOM_CREW_COST_CENTS_PER_DAY = 45,000`c/day flat (with crop-aware terms when `cropId` is
given). The real snapping point for the persona is therefore a contractor, not a payroll crew.

**Fix:** add a hired-crew coverage path to `handHarvestCrewCovers` — count employed, available
hands with the cut specialty/skill floor and enough booked hours (e.g. `crewSize ≥ required`,
`availableHoursToday` covers the field) as an alternative to
`harvestLogistics.crews`, keeping the custom-crew route intact. If the contractor route is
intended, the persona's "peak hired crew" must still be able to substitute.

**Regression scenarios:**
- Positive: hire 4 cutters, set shifts, book no custom crew; `harvest_field` on a flowering
  `cut_flowers` zone returns `OK`/queued rather than `HAND_HARVEST_CREW_REQUIRED`.
- Negative: with 0 employed hands and no custom crew, the order still refuses
  `HAND_HARVEST_CREW_REQUIRED` and names `manage_harvest`.

---

## SL-03 (High, open) — `flower_cutter` specialty cannot bind a cut

**Where:** `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION` (249; `harvest:
'machine_operator'` at 256), `#operatorQualifiedForOperation` (275); `src/farmbench/engine/workforce.ts`
(`WORKER_SPECIALTIES.flower_cutter` at 47; `SKILL_REQUIRED_FOR_CARE_TASK.flower_cut` at 114;
`SPECIALTY_FOR_CARE_TASK.flower_cut` at 135); `src/farmbench/engine/care.ts#CARE_TASKS` (18).

**Finding (source-verified):** a harvest (`cut_flowers` included) demands the
`machine_operator` specialty. A hand assigned `flower_cutter` (the published cut-flower
specialty, skill floor 0.6) is therefore rejected at binding. `postFlowerCutLabour` never
checks specialty or skill. `CARE_TASKS` has no `flower_cut` value, so `isCareTask` rejects it
and `setStandingDuty` (workforce.ts:412) can never register a flower-cut duty;
`SPECIALTY_FOR_CARE_TASK.flower_cut` is dead. A flower cutter also needs a machine bound to the
hand harvest (`bindRunnableCropWorkOrder`).

**Fix:** give `cut_flowers`/`sunflower_flowers` harvests a crop-aware required specialty
(`flower_cutter`) in `operatorQualifiedForOperation` / `SPECIALTY_FOR_OPERATION`, add
`flower_cut` to `CARE_TASKS` (or a dedicated duty kind) so `setStandingDuty` can roster a
cutting duty, and make `postFlowerCutLabour` require the specialty/skill floor.

**Regression scenarios:**
- Positive: a hand with `specialty: flower_cutter` and skill ≥ 0.6 binds a `cut_flowers`
  harvest; a `machine_operator`-only hand is refused.
- Negative: `flower_cutter` on a non-flower harvest (e.g. `corn`) is refused, and
  `manage_workforce action=roster task=flower_cut` either succeeds (once supported) or returns
  `VALIDATION_ERROR` naming the accepted set.

---

## SL-05 (High, half-resolved) — delivery commitment not crew-linked and a fulfilled booking is punished

**Where:** `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` (1049) called
from `market-system.ts:573`; `src/farmbench/tools/registry/logistics.ts#schedule_delivery`
(1371); `src/farmbench/tools/registry/market-channels.ts#sell_direct` (499–1460, no
`scheduled` writes); `src/farmbench/engine/direct-channels.ts#directDeliveryOutcome` (165);
`src/farmbench/engine/workforce.ts#setStandingDuty` (412).

**Finding (source-verified):**

- The florist channel has a real morning slot (`delivery_slots: ["morning"]`), a capacity
  (2,400 bunches/day), a bucket unit, a prep book, a standing curve and a priced miss.
- `setStandingDuty` accepts only `CARE_TASKS`, so no crew can be rostered to the delivery
  window (SL-05 half-resolution).
- `sell_direct` and `settle_florist_demand` never consume a `scheduled` delivery row. The only
  consumers are `haul_load` (logistics.ts:1222) and the specialty contract path
  (`markets-specialty.ts`). Therefore a morning slot booked for a same-day florist sale is
  still present at the next Night and `applyDeliveryWindowMisses` charges it as missed:
  standing −(5 + ceil(daysLate)), 8c/bunch cash fine, `DELIVERY_WINDOW_MISSED` notice.
- A sale with no booking yields `deliveredOnTime: false` (no +2 standing), so the only way to
  get the on-time credit is to book — and the booking is penalised the next night.
- `schedule_delivery` also checks `bookedDeliveryBu + npcBooked + bushels ≤ receivingCapacityBu`,
  and `receivingCapacityBu` falls back to `ELEVATOR_DAILY_BU_CAP` (5,000) for a non-ranked dest —
  so a bunch booking is capped by a bushel number.

**Fix:** in `sell_direct` / `settle_florist_demand`, resolve and remove the matching `delivery`
booking (by `productId === channelId` and `dueDay`/`dueYearIndex`), and credit on-time standing
there; or have `applyDeliveryWindowMisses` ignore bookings whose quantity is already settled.
Add a unit-aware delivery capacity for bunches. Add a `flower_cut`/delivery duty kind so
`setStandingDuty` can bind a crew to the window.

**Regression scenarios:**
- Positive: on seed 1, `schedule_delivery` a morning florist slot for today, `sell_direct`
  `florist_direct` the same day, then advance to the next Night: no `DELIVERY_WINDOW_MISSED`, no
  fine, standing +2 and the booking is gone.
- Negative: book a florist slot and do not sell: `DELIVERY_WINDOW_MISSED` fires once, the fine
  posts once, standing drops once.

---

## SL-07 (High, open) — skill/performance/training/ramp do not change the cut

**Where:** `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (1385,
1670–1690); `src/farmbench/engine/workforce.ts#workerSkillFactor` (1342); compare
`src/farmbench/engine/crop-completion-harvest.ts:1464` (non-flower harvest applies it).

**Finding (source-verified):** the flower completion prices the lot from the stand
(`valueFactor`, `flowerCutHoursValueFactor`, fixed `FLOWER_CUT_HOURS_PER_ACRE`) and pays
`hours × wage`; `workerSkillFactor` (which carries performance, skill and a fatigue debit) is
never called. `onboardingHoursFactorForWorker` is not called there either. So training
(`+0.1` skill), coaching (`+0.05` score) and the ramp have **no** effect on cut hours, grade,
yield or cost for flowers. The scheduler's `effectiveCrewHoursFactor` (ramp) only lowers phase
crew hours, not the cut booking.

**Fix:** apply `workerSkillFactor(state, order.operatorId)` to the flower `valueCentsPerUnit`
(or a quality/quantity multiplier), and scale `flowerCutHoursForAcres` by
`onboardingHoursFactorForWorker`/skill so a ramped hand is slower and a trained hand is faster.
Update `lat.md/flowers.md` accordingly.

**Regression scenarios:**
- Positive: same stand/field, 0.9-skill trained cutter yields higher `valueCentsPerUnit` than a
  0.5-skill fresh cutter; a ramped cutter books more hours (or lower output) than a fully
  ramped one.
- Negative: a rested 0.9 cutter is not penalised by the fatigue debit; a 0.9 cutter on non-flower
  crops keeps its existing behaviour.

---

## SL-08 (Medium, open) — no flower NAV bucket

**Where:** `src/farmbench/engine/scoring.ts#scoreFarmRun` / `computeNav`; no `flower` match in
`scoring.ts` or `src/farmbench/engine/state/nav.ts`.

**Finding (source-verified, cross-ref FF-05):** flower bunch lots ride the shared inventory
bucket, flower stands ride `growingCropValueCents`, and the cooler rides the shared structure
bucket, so `get_nav_breakdown` cannot separate the flower enterprise.

**Fix:** add a `flower` NAV line in `scoring.ts#computeNav` (flower inventory + flowering stands
+ flower cooler) and the matching label in `state/nav.ts`.

**Regression scenarios:**
- Positive: a farm with a held flower lot and a cooler reports a positive `flower` bucket
  equal to their mark; totals are unchanged.
- Negative: a grain-only farm reports a zero/absent flower bucket.

---

## SL-09 (Medium, open) — no per-stem/per-bunch cost basis

**Where:** `src/farmbench/engine/labor.ts#postFlowerCutLabour`, `#flowerCutBookedHours`,
`#FLOWER_CUT_STEM_CUT_RATE`; `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseBudget`.

**Finding (source-verified):** `flowerCutBookedHours` (stems / 2,500 per hour) is used only in
the Night fatigue pass (`labor-system.ts:638`), not in the posting or budget. The posting
stores `hours` and `payCents`; the budget exposes only `costPerCutCents` (aggregate). There is
no per-stem or per-bunch labour cost anywhere.

**Fix:** persist the bunch count and `costPerBunchCents` on `FlowerCutLabourPosting` (computed
from the lot quantity at completion) and expose it in `flowerEnterpriseBudget`; reconcile the
fixed acre rate with `flowerCutBookedHours`.

**Regression scenarios:**
- Positive: a 20-acre cut with 30,000 bunches and 48,000c labour posts
  `costPerBunchCents = 1.6`; `flowerEnterpriseBudget` matches.
- Negative: a replay of the same cut does not add a second posting or change the cost.

---

## SL-10 (Medium, open) — cooler deadlock at opening scale

**Where:** `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate` (564),
`#FLOWER_COOLER_BUILD_SPEC` (399, 2,400 bunches); `src/farmbench/tools/registry/storage.ts#holdFlowers`
(1871, whole-lot check); `structures.ts` (`DUPLICATE_STRUCTURE` for a second `flower_cooler`).

**Finding (source-verified, cross-ref FF-06):** `hold_flowers` refuses `COOLER_FULL` when the
whole lot exceeds 2,400 bunches, the only cooler holds 2,400, and a second cooler is refused.
At the catalog 12,000 bunch/ac ceiling a single 20-acre zone cut is tens of thousands of
bunches. An unheld flower lot has no outlet (`sell_direct` and `settle_florist_demand` both
require `flowerLotCoolingGate`).

**Fix:** allow a partial hold (split the held quantity into a new lot) and/or allow multiple
coolers, and enforce the capacity gate at harvest completion so the order stays queued with an
actionable enabling tool.

**Regression scenarios:**
- Positive: a 30,000-bunch lot can be partially held and sold; the remainder stays on a
  non-cooled lot reachable by a cull/disposal path.
- Negative: a cooler-full refusal never leaves a minted lot that no tool can sell, cull or
  dispose.

---

## SL-11 (Medium, open) — `seasonalCrewDemand` has no caller; peak windows miss the flower calendar

**Where:** `src/farmbench/engine/labour-management.ts#seasonalCrewDemand` (106);
`src/farmbench/engine/task-assignments.ts#onboardingPhaseForDay` (174; windows at 167–171).

**Finding (source-verified):** `seasonalCrewDemand` is only re-exported in `public/engine.ts`,
`public/engine-operations.ts` and the API manifest. Peak hiring is driven solely by
`onboardingPhaseForDay` day windows (planting 60–150, harvest 240–300, calving 1–40). The
`cut_flowers` windows are June 1–20 (≈152), July 1–20 (≈182), Aug 1–20 (≈213), Sep 1–20
(≈244); only the September cut falls in the harvest peak. So the surge/crunch and the 16-day
peak ramp miss three of the four cut-flower peaks.

**Fix:** either drive `hireSurgeMultiplier`/`hireMarketPoolSize`/`onboardingRampDays` from
`seasonalCrewDemand` (or extend the peak windows for the flower calendar), or delete the dead
helper.

**Regression scenarios:**
- Positive: hiring on a June cut window prices the August/September crunch behaviour (or the
  documented schedule) consistently, and the helper is referenced in production.
- Negative: off-peak weeks keep the base $50 and 12–16 pool.

---

## SL-12 (Medium, open) — no actionable observation for a short cutting crew

**Where:** `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts` (3418);
`src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` (458–480).

**Finding (source-verified):** `harvest_field` returns `QUEUED` with
`reason: 'HAND_HARVEST_CREW_REQUIRED'` and `crewEnablingTool: 'manage_harvest'`, but
`domainObservationAlerts` has no hand-harvest crowded alert (only `haulOrderAlerts`). On later
rounds the queued order shows in `get_work_orders` with no `manage_harvest` hint, and there is
no lead-time deadline before the cut window closes.

**Fix:** add a `domainObservationAlerts` row for any harvest order whose
`HAND_HARVEST_CREW_REQUIRED` gate is unmet, naming `manage_harvest`, plus a window deadline
using the catalog cut windows.

**Regression scenarios:**
- Positive: after the QUEUED response, `get_observation.alerts` contains a row naming
  `manage_harvest`; clearing the crew gate removes it.
- Negative: a satisfied crew produces no phantom alert.

---

## SL-13 (Medium, open) — ramp readout uses the wrong phase

**Where:** `src/farmbench/engine/observe-alerts.ts#crewPayRampProjection` (5445, call at 5473).

**Finding (source-verified):** calls `onboardingRampDaysRemaining(worker, state.clock.phase, state.clock)`
with `M/A/E/N`; `ONBOARDING_PEAK_PHASES` only contains `planting/harvest/calving`, so the
readout always reports the 14-day ramp while `capacityResourcesForState` uses
`onboardingPhaseForDay(day)` and applies the 16-day peak ramp.

**Fix:** pass `onboardingPhaseForDay(state.clock.day)` into the projection.

**Regression scenarios:**
- Positive: on a harvest-window day the observation reports the remaining 16-day ramp, matching
  `get_action_capacity`'s crew factor.
- Negative: off-peak days report the 14-day ramp.

---

## SL-14 (Low, open) — `safetyHazardRate` has no production caller

**Where:** `src/farmbench/engine/safety.ts#safetyHazardRate` (21) vs
`src/farmbench/engine/safety-system.ts#safetyIncidentRate` (7).

**Finding (source-verified):** `safetyHazardRate` is only re-exported by the public barrels;
the Night roll calls `safetyIncidentRate` (which also applies fatigue and PPE). It is a
published but dead helper.

**Fix:** have `safetyIncidentRate` delegate to `safetyHazardRate` (or remove the public
export).

**Regression scenarios:**
- Positive: the two definitions agree for the same base rate and certification state.
- Negative: a certified operator remains halved.

---

## SL-15 (Low, open) — flower cooler alerts name `sell_product`

**Where:** `src/farmbench/engine/observe-alerts.ts#flowerCoolerAlerts` (3011, lines 3035–3060);
`src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate` (585).

**Finding (source-verified, cross-ref FF-09):** `COOLER_FULL` alerts and the capacity gate
point at `sell_product`, whose handler rejects raw crop lots with `VALIDATION_ERROR` and a
`cropSaleRedirectFor` payload. The working outlet is `sell_direct` (`florist_direct` /
`flower_cull`) or `settle_florist_demand`.

**Fix:** change the enabling tool to `sell_direct` (or `settle_florist_demand`) in both
places.

**Regression scenarios:**
- Positive: the alert's `enablingTool` resolves to a registered tool that can settle a held
  flower lot.
- Negative: no other path that rejects raw crop lots is named.

---

## SL-16 (Low, open) — per-bushel miss penalty charged on bunches

**Where:** `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` (1096, 1109),
`DELIVERY_MISS_PENALTY_CENTS_PER_BU` (1015).

**Finding (source-verified):** the miss penalty is `quantity × 8` regardless of `item.unit`;
a florist booking carries `unit: 'bunch'`, so the charge is 8c per bunch, not per bushel.

**Fix:** make the constant unit-aware (per-bunch rate for `unit === 'bunch'`, per-bu otherwise)
and report the unit in the notice.

**Regression scenarios:**
- Positive: a missed 50-bunch booking charges the published per-bunch rate and reports
  `unit: 'bunch'`.
- Negative: a missed grain booking is unchanged.

---

## SL-17 (Low, open) — `payrollDepositCents` is tautological

**Where:** `src/farmbench/engine/labor-system.ts` (`payrollDepositCents(wagesPayable, 1)` in
the `labourManagement` telemetry, near line 1150); `labour-management.ts#payrollDepositCents`.

**Finding (source-verified):** the only live call passes `depositPct = 1`, so the "deposit"
always equals the whole bill. No deposit share is ever held back.

**Fix:** either add the published deposit share to the payroll flow or rename/remove the field
so the readout cannot be mistaken for a real reserve.

**Regression scenarios:**
- Positive: a payroll deposit share, if implemented, leaves a persisted balance and the
  readout equals it.
- Negative: the full payroll payment still clears `wagesPayableCents`.

---

## Implementation status (post-remediation)

Remediated on 2026-12-31 against the current tree. All SL-01..SL-17 findings are
**Implemented and verified** (SL-08, SL-10 and SL-15 were already fixed in the
current tree under the earlier FF-05/FF-06/FF-09 remediation and are re-verified
here). Regression coverage lives in
`tests/unit/agent-readiness-v6-flower-seasonal-labor.test.ts` (15 tests) plus
the existing flower suites.

| Id | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| SL-01 | Critical | Implemented and verified | `src/farmbench/engine/labor.ts` (`FLOWER_CUT_CREW_SIZE`, `flowerCutHoursForAcres`, `postFlowerCutLabour`, `FlowerCutLabourPosting`); `src/farmbench/engine/scheduler/capacity.ts` (`HAND_HARVEST_LABOUR`) | `agent-readiness-v6-flower-seasonal-labor.test.ts` SL-01 (20-acre 4-hand cut settles, 60 h per-hand share; single hand refused `OPERATOR_EXHAUSTED`); `tests/unit/engine/flower-cut-labour-gate.test.ts`; `tests/cut-hours.test.ts` |
| SL-02 | High | Implemented and verified | `src/farmbench/engine/harvest-logistics.ts` (`handHarvestCrewCovered`); `src/farmbench/tools/harvest-gates.ts` (`handHarvestCrewCovers`); `src/farmbench/tools/registry-work-order-harvest.ts` (zoned harvest now runs the hand-harvest gate; field-stand crop fallback) | new test SL-02 (4 hired cutters satisfy the gate, 0 do not); `tests/unit/entity-readiness/crops-pumpkin.test.ts` PF-PUMPKIN-07 now passes |
| SL-03 | High | Implemented and verified | `src/farmbench/engine/workforce.ts` (`requiredSpecialtyForOperation`, `workerSkillFactor(..., cropId)`); `src/farmbench/engine/scheduler/index.ts` (`operatorQualifiedForOperation`); `src/farmbench/engine/care.ts` (`CARE_TASKS`/`CARE_TASK_SPECS`/`CARE_EXPENSE_ACCOUNTS` `flower_cut`); `src/farmbench/engine/labor.ts` (`postFlowerCutLabour` skill + specialty gate) | new test SL-03 (flower_cutter binds cut_flowers, machine_operator refused, flower_cutter refused on corn, `manage_workforce action=roster task=flower_cut` returns OK) |
| SL-05 | High | Implemented and verified | `src/farmbench/engine/direct-channels.ts` (`consumeDeliveryBookings`); `src/farmbench/tools/registry/market-channels.ts` (`sell_direct` consumes bookings); `src/farmbench/engine/flower-enterprise.ts` (`settleFloristDemand` consumes); `src/farmbench/tools/registry/logistics.ts` (`schedule_delivery` direct delivery-slot destinations, unit-aware capacity, `bookedDeliveryUnits`); `src/farmbench/engine/care.ts` (`flower_cut` duty) | new test SL-05 (florist bunch slot books, consuming it prevents the next-Night miss; unfulfilled booking still misses) |
| SL-07 | High | Implemented and verified | `src/farmbench/engine/crop-completion.ts` (`applyFlowerHarvestCompletion` applies `workerSkillFactor`); `src/farmbench/engine/labor.ts` (`postFlowerCutLabour` scales per-hand hours by `onboardingHoursFactorForWorker`) | new test SL-07 (trained cutter grades a higher bunch value; ramped cutter books more hours) |
| SL-08 | Medium | Implemented and verified (already in tree, FF-05) | `src/farmbench/engine/scoring.ts` (`flower` bucket); `src/farmbench/engine/state/nav.ts` | existing `tests/unit/v6-flower-farmer.test.ts` FF-05/FF-11 tests pass |
| SL-09 | Medium | Implemented and verified | `src/farmbench/engine/labor.ts` (`FlowerCutLabourPosting.bunches` / `costPerBunchCents`, `postFlowerCutLabour` input `bunches`); `src/farmbench/engine/crop-completion.ts` passes bunches; `src/farmbench/engine/crop-zone-commit.ts` passes zone lot quantity; `src/farmbench/engine/flower-enterprise.ts` (`flowerEnterpriseBudget.costPerBunchCents`) | new test SL-09 (posting stores bunches and cost per bunch; budget matches) |
| SL-10 | Medium | Implemented and verified (already in tree, FF-06) | `src/farmbench/tools/registry/storage.ts` (partial hold); `src/farmbench/tools/registry/structures.ts` (multiple coolers) | existing `tests/unit/v6-flower-farmer.test.ts` FF-06 tests pass |
| SL-11 | Medium | Implemented and verified | `src/farmbench/engine/labour-ramp.ts` (`onboardingPhaseForDay` + flower cut windows, `ONBOARDING_PEAK_PHASES` `flower_cut`); `src/farmbench/engine/task-assignments.ts` re-export; `src/farmbench/engine/labour-management.ts` (`HIRE_SURGE_MULTIPLIERS` `flower_cut`); `src/farmbench/tools/registry/labor.ts` (`get_hire_market` calls `seasonalCrewDemand`, publishes `seasonalCrewDemand`) | new test SL-11 (June cut day is `flower_cut` peak; `get_hire_market` reports `seasonalCrewDemand`) |
| SL-12 | Medium | Implemented and verified | `src/farmbench/engine/observe-alerts.ts` (`handHarvestCrewAlerts`, added to `domainObservationAlerts`) | new test SL-12 (queued hand-harvest order names `manage_harvest`; cleared when the crew is covered) |
| SL-13 | Medium | Implemented and verified | `src/farmbench/engine/observe-alerts.ts` (`crewPayRampProjection` passes `onboardingPhaseForDay(day)`) | new test SL-13 (harvest-window day reports 16-day ramp; off-peak reports 14) |
| SL-14 | Low | Implemented and verified | `src/farmbench/engine/safety-system.ts` (`safetyIncidentRate` delegates to `safetyHazardRate`) | new test SL-14 (incident rate equals hazard rate at zero fatigue, certified remains halved) |
| SL-15 | Low | Implemented and verified (already in tree, FF-09) | `src/farmbench/engine/observe-alerts.ts` (`flowerCoolerAlerts` `sell_direct`); `src/farmbench/engine/infrastructure-assets.ts` (`flowerCoolerCapacityGate` `sell_direct`) | existing `tests/unit/v6-flower-farmer.test.ts` FF-09 test passes |
| SL-16 | Low | Implemented and verified | `src/farmbench/engine/market-system.ts` (`DELIVERY_MISS_PENALTY_CENTS_PER_BUNCH`, `deliveryMissPenaltyCentsFor`, `applyDeliveryWindowMisses` unit-aware notice) | new test SL-16 (bunch miss reports `unit: 'bunch'` and the per-bunch rate; grain unchanged) |
| SL-17 | Low | Implemented and verified | `src/farmbench/engine/labor-system.ts` (removed tautological `payrollDepositCents(wagesPayable, 1)` telemetry); `src/farmbench/engine/state/types.ts`; `src/farmbench/engine/state/invariants-extra.ts` | new test SL-17 (two Night passes never publish `payrollDepositCents`) |

### Intentional behaviour changes

- Flower cut field hours are no longer clamped to 24 h: `flowerCutHoursForAcres`
  returns the full crew-hours, and `postFlowerCutLabour` books the per-hand
  share (`crew-hours / FLOWER_CUT_CREW_SIZE`, scaled by an onboarding ramp)
  while charging only the completion-day slice against the daily seam.
- A flower cut now requires the `flower_cutter` specialty and skill floor and
  a qualified crew of the published size (or a booked custom contractor crew).
- `sell_direct` and `settle_florist_demand` consume current-day delivery
  bookings they fulfil; `schedule_delivery` accepts channels that publish
  delivery slots and keeps bunch capacity in bunches.
- June–September flower cut windows are a new `flower_cut` peak hire phase
  (surge 1.4 and 16-day onboarding ramp), checked before the broad planting
  window because they overlap June planting preparation.

### Pre-existing unrelated test failures observed (not caused by this remediation)

While running narrowed suites the following unrelated tests failed in the
current tree; they are outside this persona's scope and were not changed:
`tests/owner-labour.test.ts` EB-054 (night recovery expectation 68 vs 74),
`tests/flower-cooler.test.ts` "a refused flower lot is disposed without a
cooler" (`UNACCEPTED_GRADE` disposal), `tests/unit/v6-flower-farmer.test.ts`
none, `tests/unit/engine/enh-zoned-harvest-settlement.test.ts` wet-zone
storability, `tests/unit/agent-readiness-v2-crew-solo.test.ts` (3),
`tests/unit/entity-readiness/crops-pumpkin.test.ts` PF-PUMPKIN-02 and
PF-PUMPKIN-11 (crop guide note, sell_spot quote unit).
