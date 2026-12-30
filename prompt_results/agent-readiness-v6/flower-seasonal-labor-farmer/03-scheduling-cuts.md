# Stage 3 — Scheduling cuts

Audit record: seed `1` (not executed) · ruleset `realism_v1` · opening `standard` (40-acre
`F-001` in two 20-acre zones) · active domains `farm`, `machinery`, `storage` · horizon
365 d × 4 phases · evidence class **source-verified** only · runtime: not re-probed.

Stage verdict: **not functional for a hired cutting crew**. Work-order scheduling and crew
capacity exist, but the flower cut cannot complete at the opening field scale (SL-01), the
hired crew does not gate the cut (SL-02), and the published `flower_cutter` specialty cannot
bind a harvest (SL-03).

## Evidence matrix

| Element | Symbol | Exact behaviour | Evidence |
|---|---|---|---|
| Schedule tool | `set_worker_schedule` · `labor.ts#laborToolEntries` (48, `M/A/E`) | validates worker exists; `shiftHours ∈ (0,12]`, `timeOffDays 0..60`, `housing provided|none`, `escalationContact`; writes `WorkerState` + seam | source-verified |
| Standing duty | `manage_workforce action=roster` → `src/farmbench/engine/workforce.ts#setStandingDuty` | `if (!isCareTask(task)) VALIDATION_ERROR`; `CARE_TASKS` (care.ts:18) is **livestock only** (`feed`,`water`,`bedding`,…`pond`) — **SL-05** | source-verified |
| Duty reserve | `#dutyHoursForWorkerOnDay` → `scheduler/capacity.ts#resolveOverheadReserveHours`; `#reserveHoursForState` | standing-duty and one-off chore hours are reserved from phase capacity | source-verified |
| Delegation | `delegate_work_order` · `src/farmbench/tools/registry/delegation.ts` (order 112) | records `managerId`/`workerId` on the queued order after `withinSpendAuthority` (`MAX_SPEND_AUTHORITY_CENTS = 10,000,000`) | source-verified |
| Binding | `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder` | harvest branch prefers a matching header/specialist that covers the crop, then binds a capable power unit **and** `operatorIds` (`W-owner` + employed hands); no implement ⇒ `NO_CAPABLE_EQUIPMENT` | source-verified |
| Operator qualification | `src/farmbench/engine/scheduler/index.ts#operatorQualifiedForOperation` | injury/illness/leave/fatigue<90, daily 1.5× shift cap, `skill ≥ 0.5`, and `SPECIALTY_FOR_OPERATION[op]` — `harvest: 'machine_operator'` (line 256) | source-verified |
| Skill in settlement | `src/farmbench/engine/workforce.ts#workerSkillFactor` | consumed by `crop-completion-harvest.ts:1464` (non-flower harvest) and milking; **not** by `applyFlowerHarvestCompletion` | source-verified |
| Hand-harvest gate | `src/farmbench/tools/harvest-gates.ts#handHarvestCrewCovers` | requires `extendedSystems.harvestLogistics.crews` with `crewSize ≥ 4` and `bookedAcres ≥ field.acres` covering today — a **custom contractor crew** (`manage_harvest` → `bookCustomCrew`) | source-verified |
| Cut settlement | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` → `src/farmbench/engine/labor.ts#postFlowerCutLabour` | requires employed worker id, `flowerCutPPEStocked`, `hours = flowerCutHoursForAcres(crop, acres)` (cap 24), and `withinOperatorDailyShiftCap` | source-verified |

## Critical finding SL-01 — the cut is refused at realistic field scale

1. `createHarvestWorkOrder` (registry-work-order-harvest.ts:464) refuses to activate unless
   `handHarvestCrewCovers` is true, then binds an operator through the scheduler.
2. At completion `applyFlowerHarvestCompletion` calls
   `postFlowerCutLabour(state, {acres: field.acres, workerId: order.operatorId, scope: field.id})`.
3. `flowerCutHoursForAcres('cut_flowers', 20)` = `min(24, 20 × 12)` = **24 h** (capped at
   `MAX_DAILY_WORKED_HOURS = 24`).
4. `withinOperatorDailyShiftCap(state, worker, 24, day)` requires
   `worked + chore + 24 ≤ worker.shiftHours × 1.5`. The maximum legal shift is 12 h, so the
   maximum cap is **18 h**. `24 ≤ 18` is false ⇒ `OPERATOR_EXHAUSTED` (with
   `enablingTool: 'hire_worker'`).
5. `applyFlowerHarvestCompletion` returns the state unchanged with a `NOTICE-OPERATOR_EXHAUSTED-…`
   and no lot. No cut ever settles on the opening 20-acre zones. Any cut above ~1.5 acres
   (shift 12) or ~1 acre (shift 8) is refused for the same reason.
6. The only test fixture (`tests/unit/engine/flower-cut-labour-gate.test.ts`) uses `acres: 1`
   with the default `shiftHours: 8`, where `12 ≤ 12` passes, which is why this is not caught by
   the suite.

## High finding SL-02 — the hired crew is not the cutting crew gate

`handHarvestCrewCovers` is satisfied only by a `harvestLogistics.crews` booking produced by
`harvest-logistics.ts#bookCustomCrew` (via `manage_harvest`), priced at
`CUSTOM_CREW_COST_CENTS_PER_DAY = 45,000`c/day flat (crew-aware terms when `cropId` is given).
`hire_worker`, `set_worker_schedule`, `train_worker` and the ramp do not write that seam and
do not count toward coverage. So the persona's peak hired crew has no effect on whether the
cut can be booked; the real "cutting crew" is a custom contractor booking outside the labour
payroll path.

## High finding SL-03 — `flower_cutter` specialty is a dead end

- `WORKER_SPECIALTIES.flower_cutter` (workforce.ts:47, `minSkill 0.6`) and
  `SPECIALTY_FOR_CARE_TASK.flower_cut: 'flower_cutter'` (workforce.ts:135) exist, and
  `SKILL_REQUIRED_FOR_CARE_TASK.flower_cut = 0.6` (workforce.ts:114).
- `SPECIALTY_FOR_OPERATION.harvest = 'machine_operator'` (scheduler/index.ts:256), so
  `operatorQualifiedForOperation` rejects any hand whose specialty is `flower_cutter` for a
  harvest (including a `cut_flowers` harvest). A flower-cutter hand must be re-specialized to
  `machine_operator` to bind the cut, and `postFlowerCutLabour` never checks specialty.
- `CARE_TASKS` does not contain `flower_cut`, so `isCareTask` is false and `setStandingDuty`
  can never accept a `flower_cut` duty; `SPECIALTY_FOR_CARE_TASK.flower_cut` is unreachable.
- The scheduler also binds a **machine** to the hand harvest (`bindRunnableCropWorkOrder`
  harvest branch), so a hand cut is filed as a machine harvest order.

## Trace summary

- Registry: `hire_worker` (47), `promote_worker` (47.1), `rest_worker` (47.05),
  `set_worker_schedule` (48), `manage_workforce` (workforce registry), `delegate_work_order`
  (112) all registered once; no duplicate names (`TOOL_BY_NAME` throws on duplicates at
  construction).
- Available predicates: `hire_worker` and `hire_contractor` gate on
  `externalLaborAllowed`; `rest_worker` gates on having an employed hand; `delegate_work_order`
  is not hidden by domain; the `LIVESTOCK_ONLY_TOOLS` gate does not touch labor tools.
- Persisted state: `WorkerState.shiftHours/timeOffDays`, `workerSeams.specialty/hoursWorkedToday`,
  `extendedSystems.standingDuties`, `extendedSystems.harvestLogistics.crews`,
  `extendedSystems.flowerCutLabour.postings`.
- Invariants: `assertStandingDutiesState` (invariants-extra.ts:2045) enforces caps, unique ids,
  `isCareTask`, non-empty assignees, `intervalDays 1..30`; `assertFlowerCutLabour` requires a
  unique posting `key`, string `workerId`, valid `cut`.
- Observation: `get_observation.workOrders`, `alerts`, `capacity`; no alert names a short
  cutting crew (SL-12).
- Ledger: no direct cash for the cut when a worker posts (pay accrues and settles in payroll);
  the owner fallback posts `labor`/`cash` sized by `cutLabourCents`.

## Verdict

- Exposed: pass.
- Reachable: **fail** — the cut gate cannot be met by the hired crew, and the eventual
  settlement refuses at field scale.
- Executed: partial — scheduling, capacity, queue and binding work; cut settlement refuses.
- Effective: **fail** at opening size (SL-01); skill/ramp do not change the cut (SL-07).
- Runtime: **not re-probed**.
