# Findings and fixes - farm owner (`W-owner`, role `owner`)

Fixed context for every finding: seed `farmbench`, ruleset `standard`, opening `standard`, horizon 365 days / 1460 ticks. Evidence classes: **source-verified** (current code), **committed-artifact** (lat.md/README/CHANGELOG), **historical** (prior reports; never establishes current status). No finding here is **runtime-probed**.

Counts: Critical 0, High 4, Medium 8, Low 3.

---

## OWN-01 - Night-phase owner hours never enter the wellbeing ledger (High)

- Evidence (source-verified): `src/farmbench/engine/labor-system.ts#advanceOwnerWellbeingTick` (381-441). Only the non-Night branch adds `hoursByOperator.get(ORG_OWNER_ID)` (390-399). The Night branch settles from `wellbeing.workedHoursToday` alone (403-425) and then resets it to 0. `tick.ts#CANONICAL_SYSTEM_ORDER` runs `scheduler` before `labor`, so Night-dispatched owner order hours are present in `hoursByOperator` at that moment but discarded. `advanceOwnerWellbeing` supports `nightHours` (`wellbeing-system.ts` 43, 79-81, 96-97) but the caller never passes it.
- Fix: in `labor-system.ts#advanceOwnerWellbeingTick`, before the Night advance compute `nightOwnerHours` from the Night-phase progressed hours (or `hoursByOperator.get(ORG_OWNER_ID)`), add it to `workedHoursToday` clamped to 24, pass `nightHours: nightOwnerHours` to `advanceOwnerWellbeing`, and reset only after settlement. Better: settle the owner in a dedicated system after the scheduler with the progressed-hours list as input.
- Positive regression: owner works a 4 h Night order; the next morning's `wellbeing.fatigue`/`sleepDebt` reflect the 4 night hours (night penalty included), `workedHoursToday` is 0 only after that settlement.
- Negative regression: idle Night leaves fatigue/sleepDebt unchanged except the published recovery.

## OWN-02 - Owner hours are a flat 2 h-per-order proxy, not dispatched hours, and paused-weather orders are counted (High)

- Evidence (source-verified): `labor-system.ts` (585-622) counts `HOURS_PER_ORDER_PHASE_TICK` (`labor.ts` 528, value 2) for every `active`, `paused_weather` or `paused_operator` order with an operator. The scheduler dispatches `orderFieldHours` (up to a full phase window, `scheduler/index.ts` 838-841) and then calls `recordOperatorHoursWorked` (1567-1577), which returns unchanged for `W-owner` (`labor.ts` 596-604). `work-orders.ts#orderHoldsOperator` (1788-1795) excludes `paused_weather`, and `capacity.ts#ownerHoursAfterBinding` (570-581) uses that predicate, so three authorities disagree about the owner's day.
- Fix: charge the owner from the scheduler's `progressed[].hours` (the same number charged to hands) into one owner day seam, and count only orders that hold the operator. Remove the 2 h proxy from `advanceOwnerWellbeingTick` for the owner.
- Positive regression: a 5 h owner dispatch adds 5 h to the owner day; fatigue rises by the published formula for 5 h.
- Negative regression: a weather-paused owner order adds 0 h.

## OWN-03 - The 12 h cap does not govern auto-dispatch; the Night band admits 18 h (High)

- Evidence (source-verified): `scheduler/index.ts#availableOperatorIds` (1978-2010): `ownerHasRoom()` returns true in every interactive phase (`!overtime`), and at Night allows `ownerHoursUsed + 2 <= ownerHoursCap * ownerOvertimeMultiplier` = 18 h. The 12 h refusal exists only at `tools/registry-work-order-activation.ts` (302-315 `OWNER_HOURS_EXCEEDED`), and `capacity.ts#ownerHoursForState` (549-567) clamps the readout at 24 while `wellbeing-system.ts#advanceOwnerWellbeing` accepts up to 24.
- Fix: move the owner band check into `operatorQualifiedForOperation`'s owner branch (or into `availableOperatorIds` for all phases) with `OWNER_OPERATOR_BANDS.maxHoursPerDay` and the published band, returning the existing `OWNER_HOURS_EXCEEDED` code from the activation path.
- Positive regression: owner at 11.5 h used -> the next 2 h binding is refused in morning, afternoon, evening and Night, order stays queued.
- Negative regression: owner at 6 h used -> the same order binds and hours advance once.

## OWN-04 - Owner-executed chores and supervision book no owner hours (High)

- Evidence (source-verified): milking records hours only for a hired `boundMilker` (`tools/livestock/registry-livestock.ts` 1808-1834; owner leaves `boundMilker = null` at 1431-1434). Animal care's owner path returns `boundWorkerId: 'owner'`, wage 0 (`registry/animal-care.ts` 160-197), and records hours only for a non-owner (`812-823`). Supervision tools (`delegation.ts#verifyTask`, `#delegateWorkOrder`) never touch `wellbeing.workedHoursToday`, and `#supervisorAvailable` exempts the owner at any fatigue (68-74).
- Fix: add one shared owner-hours writer (e.g. `recordOwnerHoursWorked(state, hours, reason)` in `engine/wellbeing-system.ts` or `engine/labor.ts`) and call it from the owner branches of milking/care/verify/delegate, with the published task hours; charge `verify_task`/`delegate_work_order` a published supervision hours constant.
- Positive regression: an owner-only farm milks once -> `workedHoursToday` rises by the milking hours; owner verifies a task -> supervision hours rise.
- Negative regression: a hired milker or foreman leaves owner hours unchanged.

## OWN-05 - The owner bypasses the shared worker daily-hours seam (Medium)

- Evidence (source-verified): `labor.ts#recordOperatorHoursWorked` (596-604) returns state unchanged for `W-owner`; `#operatorHoursWorkedOnDay` (540-553) and `#withinOperatorDailyShiftCap` (569-589) read `workerSeams` only and are called with hired `WorkerState`s (activation 352-353, milking 1375, flower cut 305-311). The owner's day lives in `extendedSystems.wellbeing.workedHoursToday`.
- Fix: give the owner a persisted day seam visible to the same cap reader (or teach `withinOperatorDailyShiftCap` to resolve the owner from wellbeing), and document one owner-day authority.
- Positive regression: a 5 h owner order is visible to the same daily-cap function hands use.
- Negative regression: a forged `workerSeams` entry for `W-owner` is rejected by `assertOrgHierarchy`.

## OWN-06 - Owner-hour consumers enforce different daily caps (Medium)

- Evidence (source-verified): 12 h: `registry-work-order-activation.ts` 302-315, `registry/perennial-blocks.ts` 48-58, `registry/manure-storage.ts` 82-92. 16 h: `registry/storage.ts` 513-546 and 915-969, `registry/operations.ts` 598-639, `registry/structures.ts` 422-423/579-580, `registry/info-advice.ts` 499-505. 18 h: Night dispatch band (`scheduler/index.ts` 1989-1993). 24 h: `registry/scheduler-verification.ts` 64-66. No cap at the writer: `registry/machinery.ts#withEquipmentOwnerHours` (called under a 16 h check at 1046-1053, but the helper itself is uncapped), `engine/market-advice.ts#chargeAdviceHours` (171-196), and `registry/machinery-repair.ts` 392-413, which adds `REPAIR_YARD_LABOUR_HOURS` (4) to `workedHoursToday` and writes `fatigue` directly (a second fatigue authority outside `advanceOwnerWellbeing`).
- Fix: export one `ownerDailyHoursCap` authority from `engine/labor.ts` (the catalog band) and route every owner-hour writer through a shared `chargeOwnerHours` helper that enforces the cap and returns one rejection code.
- Positive regression: at 12 h used, every owner-hour tool refuses with the same code.
- Negative regression: at 10 h, each tool still accepts a 1 h charge.

## OWN-07 - No owner guard in `settleWorkerPay`; the Night owner branch is dead; the zero-cost constant is unused (Medium)

- Evidence (source-verified): `labor.ts#settleWorkerPay` (399-441) has no id check and would return a positive `amountCents` for a `W-owner` record. The only owner branch is `labor-system.ts` 695-708, which zeroes pay instead of settling and is unreachable because `delegation.ts#assertOrgHierarchy` (145-152) rejects an employed `W-owner` `WorkerState`. `OWNER_LABOR_COST_CENTS_PER_HOUR` (513) is read by nothing; `ownerLaborCostCents` (652-658) returns a literal 0.
- Fix: make `settleWorkerPay` explicitly return a zero settlement for `ORG_OWNER_ID` (no payable, no withholding), delete the contradictory Night branch, and compute `ownerLaborCostCents` from `OWNER_LABOR_COST_CENTS_PER_HOUR`.
- Positive regression: calling `settleWorkerPay` directly with a `W-owner` record carrying `payAccruedCents` posts 0 and adds no `wagesPayable`.
- Negative regression: a hired worker's settlement is unchanged (amount and withholding).

## OWN-08 - Owner skill/performance factor is neutral (Medium)

- Evidence (source-verified): `workforce.ts#workerSkillFactor` (1190-1208) returns 1 when `workerById` misses; `workerById` (235-237) reads `labour.workers` only. Live consumers: `crop-completion-harvest.ts` 1379, `tools/livestock/registry-livestock.ts` 1747.
- Fix: add an explicit owner branch derived from `wellbeing.fatigue` (and the published owner skill basis), or document the owner as intentionally neutral and remove the claim from the settlement sites.
- Positive regression: a fatigued owner settles a lower harvest lot factor than a rested owner.
- Negative regression: a hired hand's factor is unchanged.

## OWN-09 - Hire cap conflates headcount with owner span of control (Medium)

- Evidence (source-verified): `tools/registry/labor.ts` hire handler (332-341) refuses at `employed >= OWNER_SPAN_OF_CONTROL` with `HEADCOUNT_EXCEEDED`; `delegation.ts#spanFor` (88-91) uses the same 10 for the owner's direct reports and `#assignReport` (245-251) returns `SPAN_EXCEEDED`. With a 10-hand cap, the owner's span rejection cannot be reached through tools.
- Fix: split the constants (a total headcount limit versus `OWNER_SPAN_OF_CONTROL`) or make the hire cap count full-time equivalents separately from direct reports.
- Positive regression: 10 hands organised under two foremen + 1 new direct hire is allowed while `assign_report` to the owner still refuses at 10 direct reports.
- Negative regression: a foreman with 5 reports refuses the 6th with `SPAN_EXCEEDED`.

## OWN-10 - `ownerHoursAfterBinding` double-counts a `paused_operator` resume (Medium)

- Evidence (source-verified): `capacity.ts#ownerHoursAfterBinding` (570-581) counts all `orderHoldsOperator` owner orders and then adds `2 * (ownerOrders + 1)`. `orderHoldsOperator` includes `paused_operator`, so when that order is the one being resumed it is counted twice. The activation tool calls this before `resumeWorkOrder` (`registry-work-order-activation.ts` 302).
- Fix: project from orders excluding the candidate (`order.id !== candidate.id`) plus the 2 h reservation, or subtract the candidate's existing hold.
- Positive regression: owner at 9 h with one paused operator order -> resume projects 11 h and is allowed (current formula projects 13 h and refuses).
- Negative regression: a fresh queued order still projects +2 h.

## OWN-11 - An exhausted owner still counts as a crew slot (Medium)

- Evidence (source-verified): `capacity.ts#capacityResourcesForState` (389) sets `crew = 1 + employed`; `#crewSlotsAfterReserves` (751-759) returns `slots = effectiveCrew` whenever `crewHours > 0`, even if the owner is at fatigue >= 90 and `operatorQualifiedForOperation` (scheduler 282-298) would refuse them. `get_action_capacity` publishes `schedulableCrew` from that readout, while dispatch filters the owner out.
- Fix: derive the published schedulable slots from *available* operators (owner included only when fatigue < 90 and within band), or publish `ownerAvailable` and subtract it from the slot readout.
- Positive regression: owner-only farm at fatigue 95 -> `schedulableCrew` 0 and a queued order reports the fatigue rejection.
- Negative regression: fatigue 20 -> `schedulableCrew` 1.

## OWN-12 - `get_owner_status` under-publishes the owner day; injury/illness notices lack the recovery tool (Medium)

- Evidence (source-verified): `tools/registry/observe.ts` 1699-1711 returns only `ownerStatusPayload` (`wellbeing-system.ts` 389-451) - no hours used/budget/cap, remaining hours, overtime band, span or enabling tool - while `observe.ts` 4650-4663 publishes hours and span. `labor-system.ts` 841-848 and 867-875 emit `WORKER_INJURY`/`WORKER_ILLNESS` with no `enablingTool` even though `rest_worker`/`delegate_work_order` are the recovery paths.
- Fix: extend `get_owner_status` with `ownerHoursForState`, `ownerHoursStatusForState`, `spanUsed/spanLimit` and `enablingTool` where blocked; add `enablingTool: 'rest_worker'` (injury/illness) and `'delegate_work_order'` (reassign) to the notices.
- Positive regression: at 11 h used with 3 reports, the tool returns remaining 1 h and span 3/10; an illness notice names `rest_worker`.
- Negative regression: with no wellbeing seam the payload stays neutral and invents no hours.

## OWN-13 - The owner overtime band is economically inert and has no remaining-band readout (Low)

- Evidence (source-verified): `capacity.ts#ownerHoursForState` (565) publishes `ownerOvertimeHours = max(0, used - 12)`; `OWNER_OPERATOR_BANDS.overtimeMultiplier` is used only in the Night capacity gate (`scheduler/index.ts` 1989-1993) and for hired-worker overtime (`labor-system.ts` 164-196, 778-782); owner hours cost 0 (`labor.ts` 513).
- Fix: publish `overtimeBandHours` and `remainingOvertimeHours` in the owner readout and document the band as a scheduling bound only (or remove the multiplier from the owner view).
- Positive regression: at 13 h the readout shows 2 h overtime used and 3 h of band remaining (band 18 h).
- Negative regression: owner overtime never posts a ledger entry.

## OWN-14 - `hire_worker` reserves only the exact owner id (Low)

- Evidence (source-verified): `registry/labor.ts` 325-331 compares `requestedWorkerId === ORG_OWNER_ID` exactly; 622-641 accepts any other string as a worker id (duplicate check is exact too). `CONTRACTOR` is a scheduler sentinel (`scheduler/index.ts` 593, 1569) and `registry/labor-payroll.ts` 237 rejects it for comp, yet hire accepts it; `W-owner ` (trailing space) or `W-OWNER` pass the guard and `assertOrgHierarchy`.
- Fix: validate worker ids against `core/ids.ts#ID_PREFIXES` (`W-###`) and reserve the full sentinel namespace (`W-owner`, case/whitespace variants, `CONTRACTOR`) in `hire_worker`.
- Positive regression: `workerId: 'W-owner '` returns `WORKER_ID_RESERVED`.
- Negative regression: `workerId: 'W-101'` is accepted.

## OWN-15 - Documentation drift about the owner lifecycle and fatigue owner (Low)

- Evidence (committed-artifact vs source-verified): `lat.md/scheduler.md` 63 says the scheduler refuses "retired/deceased owners"; no owner retirement/death state exists in source (`grep retired|deceased|retirement` finds no owner lifecycle). `lat.md/tools.md` 23 claims an "owner-injury capability" guard in `invokeToolCore`; `runner/dispatcher.ts` has no such guard. `lat.md/machinery-labor.md` 41 says `updateWorkerDay` advances owner fatigue and 47 says the owner settles through the Night wellbeing advance inside the night pass; source has `updateWorkerDay` never called for the owner and `advanceOwnerWellbeingTick` called from `createLaborSystem` before `runNightDomainPasses` (`labor-system.ts` 1172-1175).
- Fix: correct those lat.md sentences to the current symbols (`wellbeing-system.ts#advanceOwnerWellbeing`, `labor-system.ts#advanceOwnerWellbeingTick`), and state explicitly that owner injury/illness/retirement are out of scope rather than refused by a gate.
- Positive regression: every owner claim in lat.md resolves to a current symbol via `lat locate`.
- Negative regression: none (documentation only).
