# Findings and fixes - solo do-it-yourself farmer

Ranked Critical / High / Medium / Low. Every finding is **source-verified** in the current tree unless marked otherwise. No tests were run (operator constraint). Regression scenarios are proposals, not executed tests.

Summary: **0 Critical, 4 High, 6 Medium, 4 Low.**

---

## F-01 - High - No fixed-seed no-hire margin; the committed no-hire year is unprofitable on every seed

- **Evidence (committed-artifact):** `docs/reference/scripted-year-baseline.json` (schemaVersion 2, driver `scripted_farm_year`, 365 days, seeds 1-3) reports profit of **-23,045,970**, **-27,508,202** and **-16,597,981** cents against a 35,110,638-cent opening NAV, `profitable: false` on all three. The scripted driver is a genuine no-hire driver (`src/farmbench/runner/scripted.ts#runScriptedFarmYears` never calls `hire_worker`, `assign_task` or `delegate_work_order`). `lat.md/validity-evidence.md#Counterfactual lens harness` also records all three candidate lens seeds as unprofitable.
- **Why it matters for solo:** the persona's goal is to run a profitable farm alone. The only committed no-hire season loses 47-78% of opening NAV, and no profitable no-hire evidence exists. Owner labour is unpriced in the ledger (`OWNER_LABOR_COST_CENTS_PER_HOUR = 0`, `src/farmbench/engine/labor.ts:513`), so the loss is before imputing any wage for the owner.
- **Exact fix:** two parts.
  1. Gate: `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS` only checks flag consistency. Add a separate no-hire margin gate that fails when every published no-hire seed is unprofitable (and keep `reference:check` from being satisfied by regenerating a negative artifact).
  2. Economics: recalibrate the opening terms or revenue authority until at least one fixed seed clears the gate - e.g. `src/farmbench/engine/scenario.ts#STARTING_CASH_CENTS` / the starting lease rent in `src/farmbench/engine/scenario.ts#buildStartingState` (lines 558-582), or the crop price/yield authority in `src/farmbench/catalog/data/crops/*.json`. Choose one calibration input and document it; do not hide the loss by lowering the floor.
- **Positive regression scenario:** fixed-seed no-hire scripted year on seed 1 produces `profitCents >= 1` and the gate passes; the same attempt hash is reproducible.
- **Negative regression scenario:** a run that hires a worker, assigns a task or delegates an order must not count as no-hire evidence (the driver must stay hire-free); a seed that loses money must still make the margin gate fail.

---

## F-02 - High - The committed reference year records zero harvested crop lots, so it cannot evidence a harvest-sale cycle

- **Evidence (source-verified + committed-artifact):** `docs/reference/scripted-year-baseline.json` reports `harvestedCropLots: 0` on all three seeds. `src/farmbench/runner/scripted.ts#runScriptedFarmYears` throws at year end unless the year is weather-killed or work-stalled, or `planted && harvestStarted && yearCropLots.length > 0` with every remaining lot sold/rejected (lines 583-624). `yearCropLots` comes from `harvestedLotRecords`, populated only by `src/farmbench/runner/scripted-day-loop.ts#recordNewHarvestLots`. A completed year with zero lots therefore implies the weather-kill/work-stall bypass was taken, or the artifact predates the guard.
- **Why it matters for solo:** this is the only committed 365-day no-hire artifact. A zero-lot year cannot show that a solo farmer can plant, harvest, sell and settle - the core loop the audit is about - and the negative profit in F-01 may simply be a failed crop plus fixed costs.
- **Exact fix:** `src/farmbench/runner/scripted.ts#runScriptedFarmYears` - make the outcome explicit: record `weatherKilled`/`workStalled` in `ScriptedRunResult` and the artifact instead of reporting a plain `completed`, and require a non-zero harvest for a `completed` reference year. `src/farmbench/runner/scripted.ts#buildScriptedRunResult` - publish the crop-rotation lot counts and sold/rejected counts. Regenerate `docs/reference/scripted-year-baseline.json` only through the sanctioned script after the fix.
- **Positive regression scenario:** a clean seed produces `completedYears >= 1`, `harvestedCropLots >= 1`, and at least one lot sold or explicitly rejected with a recorded reason; the artifact stores those fields.
- **Negative regression scenario:** a weather-killed year must not be published as `completed`; an artifact with zero harvested lots must fail `scripts/check-reference-year.ts`.

---

## F-03 - High - T2/T3 machine acquisition is unreachable for a no-hire farm

- **Evidence (source-verified):** `src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor` allows T2/T3 only when `state.machinery.operatorQualifiedTiers` includes the tier, or an employed worker holds `equipment_training`. `operatorQualifiedTiers` has **no writer** in `src/farmbench` (only the `types.ts` declaration and this reader). The recovery hint in `src/farmbench/tools/registry/machinery.ts:853-864` (buy) and `1703-1714` (lease) is `manage_workforce certify equipment_training`, but `src/farmbench/engine/workforce.ts#attemptCertification` requires a `state.labour.workers` record that is `employed` (lines 1032-1043), and the standard opening has no labour record (`src/farmbench/engine/scenario.ts#buildStartingState`). The catalog has 6 T2 and 3 T3 machines (`src/farmbench/catalog/data/equipment.json`), including the class-9 combine, 16-row planter, self-propelled sprayer, irrigation pivot, 300-hp tractor and potato kit.
- **Why it matters for solo:** the only scale-up path for a one-person farm is bigger/better machines, and every T2/T3 unit is permanently unbuyable and unleasable without hiring - directly contradicting the persona.
- **Exact fix:** give the owner a certification path. E.g. add an owner record or owner branch in `src/farmbench/engine/workforce.ts#attemptCertification` for `W-owner`, have it write `state.machinery.operatorQualifiedTiers` (a writer for the existing seam), and make the `TIER_NOT_QUALIFIED` hint in `machinery.ts` name that owner action when `employed === 0`. Alternatively let `machineTierAllowedFor` accept the owner's own training/certifications seam.
- **Positive regression scenario:** a solo farm with no workers completes the owner certification and then can buy/lease one T2 machine; the tier gate returns true.
- **Negative regression scenario:** an uncertified solo farm is still refused T2/T3 with `TIER_NOT_QUALIFIED`; a hired worker's certification still does not silently qualify the owner for a different tier.

---

## F-04 - High - Published pumpkin hand-harvest cost and hours are never settled

- **Evidence (source-verified):** `src/farmbench/engine/scheduler/capacity.ts#HAND_HARVEST_LABOUR` publishes pumpkin `{crewSize: 3, hoursPerAcre: 8, costCentsPerAcre: 12_000}`. The only completion consumer of `costCentsPerAcre` is `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (lines 1645-1658), which handles `cut_flowers`/`sunflower_flowers` only. `src/farmbench/tools/registry-work-order-harvest.ts#handHarvestCrewCovers` (lines 173-186) only checks booked custom crews and the booking path returns a soft `QUEUED` hint (lines 577-601) without activating. `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` has no crew-size gate, so a solo owner can activate the harvest manually; the generic harvest completion never charges the hand cost or records the hours.
- **Why it matters for solo:** the docs say hand-picked crops "bind cash and hours instead of settling as a free machine pass" (`lat.md/scheduler.md#Capacity`), but a solo farmer gets the pumpkin harvest for free after a warning, which is both an unimplemented advertised mechanic and an economic exploit.
- **Exact fix:** either (a) consume `HAND_HARVEST_LABOUR` in the generic harvest completion (`src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`) - post `costCentsPerAcre * acres` to `labor`/`cash` and record the hours - or (b) make the booking a hard refusal when `handHarvestCrewCovers` is false in `src/farmbench/tools/registry-work-order-harvest.ts:577-601`, and add the same gate to `activateOperationWorkOrder`. Option (a) keeps the crop reachable solo.
- **Positive regression scenario:** a solo pumpkin harvest completes and the ledger shows the published hand-labour debit (12,000c/ac) and the owner-hours charge; or, under option (b), the harvest is refused with `HAND_HARVEST_CREW_REQUIRED` and no lot is minted.
- **Negative regression scenario:** a booked 3-person crew covers the harvest and is charged the crew cost once (not twice); a non-hand-harvest crop (corn) is unaffected.

---

## F-05 - Medium - Owner-hour authorities disagree (12 h, 18 h, capacity slots, two hour currencies)

- **Evidence (source-verified):**
  - `src/farmbench/tools/registry-work-order-activation.ts:302-315` refuses when `ownerHoursAfterBinding > OWNER_OPERATOR_BANDS.maxHoursPerDay` (12).
  - `src/farmbench/engine/scheduler/index.ts#availableOperatorIds` (1978-2010) applies the owner band only at Night and only at `cap * overtimeMultiplier` (18 h).
  - `src/farmbench/tools/registry/scheduler.ts:220-225` publishes `schedulableCrew: crewAfterReserve.slots`, which is `crewHours > 0 ? effectiveCrew : 0` and ignores `ownerHoursUsed`.
  - `src/farmbench/engine/scheduler/capacity.ts#phaseCapacity` charges the owner `windowHours * fatigue`, while `src/farmbench/engine/labor-system.ts:585-614` charges `HOURS_PER_ORDER_PHASE_TICK` (2 h) per bound order per phase.
  - `src/farmbench/tools/registry/scheduler.ts#resume_work_order` (1312-1476) re-checks qualification but not the 12 h band.
- **Why it matters for solo:** the owner is the entire crew, so which hour authority binds decides what a solo day can do. Today the capacity tool can promise a slot that `activate_work_order` refuses, and a resume can exceed the cap the activation path enforces.
- **Exact fix:** one authority. Have `capacityTruthView` (`src/farmbench/engine/scheduler/capacity.ts:1039-1083`) subtract the owner's used hours from `dispatchSlots` (or publish `ownerGatedSlots`), apply the 12 h band in `availableOperatorIds` in every phase, route `resume_work_order` through the same owner gate as `activateOperationWorkOrder`, and make `phaseCapacity` and `advanceOwnerWellbeingTick` charge owner hours in the same unit (`HOURS_PER_ORDER_PHASE_TICK`).
- **Positive regression scenario:** with `ownerHoursUsed = 11`, `get_action_capacity` reports zero dispatchable owner slots and both `activate_work_order` and `resume_work_order` refuse with `OWNER_HOURS_EXCEEDED`; with 8 h used, one order binds.
- **Negative regression scenario:** night overtime is still refused past the 18 h band; a hired hand's shift cap is unchanged; a weather-released pause does not count as owner hours.

---

## F-06 - Medium - A paused operator order holds the owner, accrues hours without progress, and blocks the only slot

- **Evidence (source-verified):** `src/farmbench/engine/scheduler/work-orders.ts#orderHoldsOperator` counts `paused_operator`; `src/farmbench/engine/labor-system.ts:585-614` includes it in wellbeing hours (2 h per phase, 24 h/day cap); `src/farmbench/engine/scheduler/index.ts` uses `boundOperatorIds(nonActiveOrders)` so the paused order consumes the only crew slot; `registry-work-order-activation.ts:1036-1038` returns `OPERATOR_BUSY` with `{operatorId}` and no enabling tool. `nightlyOperatorRelease` clears the operator each Night, so it is day-scoped but real.
- **Why it matters for solo:** one exhaustion or breakdown pause can stall the whole farm for the rest of the day while making the owner more tired for doing nothing.
- **Exact fix:** `src/farmbench/engine/scheduler/work-orders.ts#orderHoldsOperator` (or its slot-accounting callers) should not count a non-progressing `paused_operator` order against the crew slot while keeping its pause stamp; `src/farmbench/engine/labor-system.ts:585-614` should charge hours only for orders that progress; and `registry-work-order-activation.ts:1036-1038` should add `enablingTool: 'resume_work_order'`.
- **Positive regression scenario:** with one paused operator order bound to the owner, a second order can still be activated and dispatched the same day; the paused order's wellbeing charge is zero until it progresses.
- **Negative regression scenario:** two *active* orders still cannot share the owner; resume still refuses an exhausted owner.

---

## F-07 - Medium - Solo owner chore and care hours are never recorded

- **Evidence (source-verified):** `src/farmbench/engine/labor.ts#recordOperatorHoursWorked` returns `state` unchanged when `operatorId === 'W-owner'` (lines 602-604). `choreHoursToday` is written only by `assign_task` (`src/farmbench/tools/registry/labor.ts:1366-1373`), which is employed-gated (`EMPLOYED_GATED_TOOLS`). Direct-charge care (`manage_livestock`, `manage_bees`, `manage_dairy`, milking, annual/perennial blocks) passes the owner id and is therefore dropped. `advanceOwnerWellbeingTick` reads `choreHoursByOperatorForState`, which reads that seam.
- **Why it matters for solo:** the persona is capacity-limited by owner hours, yet care chores are free of owner-hour cost; the solo capacity test is partly vacuous, and care is bounded only by the per-herd/per-colony phase caps and the `herdChoreOvertimeCostCents` cash price rather than by the owner's day.
- **Exact fix:** `src/farmbench/engine/labor.ts#recordOperatorHoursWorked` should accumulate owner hours into `extendedSystems.wellbeing.workedHoursToday` (same absolute-day key) instead of returning early, and `src/farmbench/engine/task-assignments.ts#choreHoursByOperatorForState` should include owner direct-charge chore hours.
- **Positive regression scenario:** a day of livestock care + milking raises `get_action_capacity.ownerHoursUsed` and the Night fatigue advance reflects it.
- **Negative regression scenario:** a hired hand's seam accounting is unchanged; a rest day with < 0.5 h still resets the streak.

---

## F-08 - Medium - Cancellation never books sunk cost; `sunkCostCents` is hardcoded 0

- **Evidence (source-verified):** `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` returns `sunkCostCents: 0` in both cancel branches (lines 662, 697). `src/farmbench/engine/scheduler/carry-over.ts#applyResumeCancel` (750-796) posts `losses`/`cash` only when `cost > 0`, so the branch is dead. The prior note's `sunkCostPerAcre` symbol no longer exists in the tree.
- **Why it matters for solo:** stage 5 explicitly expects "stale orders cancel with honest sunk costs". A solo farmer's only capital is their own work and the seed/fuel already spent; reporting 0 hides the loss.
- **Exact fix:** compute a real sunk cost in `autoResumeDecision` from persisted order state (seed input posted, fuel/wear posted, acres covered) and pass it to `applyResumeCancel`; if booking it would double-count already-expensed costs, post it to a memo account (e.g. `sunk_cost_memo`) and disclose it, or remove the field and the dead branch and update the docs.
- **Positive regression scenario:** a part-worked planting order cancelled at 21 paused days reports a non-zero `sunkCostCents` and posts exactly one balanced entry (or one memo record).
- **Negative regression scenario:** a zero-cost cancellation posts nothing; replaying the same cancellation does not post twice.

---

## F-09 - Medium - `get_owner_status` omits hours remaining and any recovery path; no owner rest tool

- **Evidence (source-verified):** `src/farmbench/tools/registry/observe.ts:1699-1711` returns `ownerStatusPayload` only (score/band/slip/restDayRecommended/hoursWorked/fatigue/stress/sleepDebt). It has no budget, cap, remaining hours or `enablingTool`. `rest_worker` (`src/farmbench/tools/registry/labor.ts:817-861`) has `available: any employed worker`, so a solo owner cannot use it.
- **Why it matters for solo:** an agent that starts with the owner status tool cannot discover how to recover, and there is no explicit rest action besides advancing the day.
- **Exact fix:** extend `src/farmbench/engine/wellbeing-system.ts#ownerStatusPayload` with `hoursBudget`, `hoursCap`, `hoursRemainingSustainable`, `hoursRemainingCap` and `enablingTool` guidance, and either allow `rest_worker` for `W-owner` (relax the `available` predicate at `labor.ts:821-822`) or add an owner rest action that advances to the next day.
- **Positive regression scenario:** at 11 h worked, `get_owner_status` reports 1 h to cap and recommends the rest action; invoking it recovers fatigue.
- **Negative regression scenario:** a hired hand still cannot be rested while injured or not employed.

---

## F-10 - Medium - Night owner work hours never raise fatigue

- **Evidence (source-verified):** `src/farmbench/engine/labor-system.ts#advanceOwnerWellbeingTick` (380-441) adds `hoursByOperator` only when `clock.phase !== 'night'`; at Night it advances from the accumulated `workedHoursToday` and then sets it to 0. `advanceOwnerWellbeing` is called without `nightHours`, so night overtime never enters the fatigue formula.
- **Why it matters for solo:** night work with lights is the one overtime path a solo owner has; it is charged in the overtime band but not in fatigue, so an agent can work nights for free.
- **Exact fix:** in `advanceOwnerWellbeingTick`, fold the Night tick's owner hours into `workedHoursToday` (or pass `nightHours` to `advanceOwnerWellbeing`) before advancing and resetting.
- **Positive regression scenario:** a night shift with lights raises next-morning fatigue compared with the same day without it.
- **Negative regression scenario:** a rest day (< 0.5 h) still recovers.

---

## F-11 - Low - `schedulableCrewSlots` has no production caller

- **Evidence (source-verified):** grep finds it only in `src/farmbench/engine/scheduler/capacity.ts:766-779` (definition), `src/farmbench/public/engine.ts:806`, `src/farmbench/public/engine-operations.ts:142` and `api-manifest.json:960`. The live callers use `crewSlotsAfterReserves`.
- **Exact fix:** remove it from the public surface (`public/engine.ts`, `public/engine-operations.ts`, regenerate `api-manifest.json`) or route a caller to it; keep one slot authority.
- **Positive regression scenario:** `get_action_capacity.schedulableCrew` and dispatch still agree after removal.
- **Negative regression scenario:** no caller starts using a legacy helper that ignores `crewHours > 0`.

---

## F-12 - Low - `heroScheduleDetected` has no production caller

- **Evidence (source-verified):** `src/farmbench/engine/wellbeing-system.ts:310-323` is exported (public/engine.ts:561) but no production code calls it. `restDayRecommended` is the only live signal.
- **Exact fix:** persist an hours history (or derive from `consecutiveWorkDays` / `workedHoursToday`) in `advanceOwnerWellbeingTick` and emit a `HERO_SCHEDULE` alert through `buildObservation`; otherwise delete the helper from the public surface.
- **Positive regression scenario:** five >10 h days with no rest produce the alert once.
- **Negative regression scenario:** a day with a rest day never alerts.

---

## F-13 - Low - `wake_in_days=1` semantics and the sleep-clamp floor

- **Evidence (source-verified):** `end_phase` schema accepts `wake_in_days` 1-30 (`src/farmbench/tools/registry/clock.ts:36-50`) but `src/farmbench/runner/phase-controller.ts#parseSleepRequest` returns null for `<= 1`, so a "1-day sleep" is a single phase advance (the tool description says "single-phase sleeps are unchanged"). `src/farmbench/runner/dispatcher.ts#clampSleepToHorizon` returns `Math.max(1, remaining)`, so at `remaining = 0` it advances a full day past the horizon (only reachable on a session already at its horizon).
- **Exact fix:** align the schema and parser (either accept 1 as one full day or publish 2-30), and make `clampSleepToHorizon` refuse or no-op when `remaining <= 0`.
- **Positive regression scenario:** `wake_in_days=1` advances exactly one day (or is rejected with a clear range error), and a sleep at the horizon does not cross it.
- **Negative regression scenario:** `wake_in_days=30` still clamps to the remaining days and reports `clampedToDays`.

---

## F-14 - Low - `advance_one_day` lives in the labor group; `rest_until_fit` no longer exists

- **Evidence (source-verified):** `advance_one_day` is registered in `src/farmbench/tools/registry/labor.ts:867` (order 47.15, labor domain), not in `clock.ts`. `CHANGELOG.md:183` and `lat.md/tool-catalog.md` reference `rest_until_fit` (dispatcher-owned at 47.1), but the current tool is `rest_worker` (`labor.ts:817`), hired-only.
- **Exact fix:** move the `advance_one_day` entry to `src/farmbench/tools/registry/clock.ts#clockToolEntries` (or document the labor grouping as deliberate), and reconcile the `rest_until_fit` references in `CHANGELOG.md`/`lat.md` with `rest_worker`.
- **Positive regression scenario:** `advance_one_day` appears in the same group as `end_phase`/`end_day` and is discoverable from the clock tools.
- **Negative regression scenario:** it stays dispatcher-owned and honors the horizon guard.

---

## Cross-cutting positives worth preserving

- One dispatcher guard order (`ROUND_BUDGET -> PAYLOAD_TOO_LARGE -> UNKNOWN_TOOL -> TOOL_NOT_AVAILABLE -> BANKRUPT -> PHASE_NOT_ALLOWED -> LIMIT_REACHED`) shared by direct and session paths.
- Caller prices, crew counts, capacities and attestations are refused or echoed; the engine price/state is authoritative.
- The solo owner is a real resource (`crew: 1`), never backed by a phantom crew slot, and the crew hint honestly says hiring is optional.
- Every observed refusal is typed and non-destructive; no handler rejection mutated state.
