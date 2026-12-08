# Findings and fixes: wear-breakdown capacity farmer

Ranked. No dispatcher probe was run.

## 11-F1 (Low, source-verified): capacity slots are binary at grounding

- File/symbol: `capacityResourcesForState` in
  `src/farmbench/engine/scheduler/capacity.ts:326-389` and
  `machineWorkRateFactor` in `src/farmbench/engine/machinery.ts:374-381`.
- Live-caller chain: `runScheduler` (scheduler/index.ts:684-688) and
  `get_action_capacity` -> `capacityResourcesForState`; machinery tick ->
  `machineWorkRateFactor`.
- Evidence: the serviceable filter requires `condition > 0`, not a
  condition-scaled count, and subtracts only `groundedMachineCountForState`
  (capacity.ts:355-377). A machine at condition 41 still contributes a full
  slot; condition only removes the slot below 40 via grounding.
- Why: "fleet wear rebinds dispatch capacity" is true only at the grounding
  threshold; between 40 and 69 the effect is a slower work rate, not fewer
  slots. An agent watching slot count sees no change until the cliff.
- Exact fix: either report both figures explicitly in
  `get_action_capacity` (`machineSlots` and `effectiveMachineHours =
  slots * machineWorkRateFactor(minCondition)`) or scale the machine resource
  count by `machineWorkRateFactor`. Prefer the explicit report so the
  scheduler's integer-slot contract is unchanged.
- Positive regression: a fleet at condition 50 reports the reduced effective
  machine hours and still dispatches one order.
- Negative regression: a fleet at condition 39 reports zero machine slots and
  dispatches none.

Re-verified: serviceable filter `condition > 0` and grounded subtraction at `src/farmbench/engine/scheduler/capacity.ts:355-363`; `GROUNDED_CONDITION = 40` at `src/farmbench/engine/machinery.ts:636`; `machineWorkRateFactor` 0.8-0.9 in [40,70) at `machinery.ts:374-381`, consumed for dispatch hours at `src/farmbench/engine/scheduler/index.ts:1030` (source-verified). Fix is valid as written.

## 11-F2 (Low, source-verified): automatic lay-up needs a covered shed

- File/symbol: `applyMachineLayUp` in
  `src/farmbench/engine/machinery-system.ts:2404-2441`.
- Live-caller chain: machinery Night pass.
- Evidence: the automatic path returns early outside the freezing season
  (2407) and, when `coveredShedForNightLayUp` returns null, emits
  `NO_COVERED_SHED` and charges nothing (2428-2441). The standard scenario
  seeds a `machine_shed` (engine/scenario.ts:129), so the standard run can post
  the 8,500c cost and `MACHINE_LAID_UP` notice.
- Why: on a farm that sold or never built a shed, lay-up silently degrades to a
  notice with no cost and no protection, which can mislead an agent into
  assuming winter cover.
- Exact fix: include the `NO_COVERED_SHED` notice's `enablingTool`
  (`build_structure`) and report `layUpBlocked: true` in
  `get_machinery_status` so the agent sees the missing prerequisite before the
  freeze.
- Positive regression: a shed present yields a lay-up notice and a repairs
  debit of 8,500c.
- Negative regression: no shed yields one `NO_COVERED_SHED` notice, no ledger
  posting and `layUpBlocked: true`.

Re-verified: `applyMachineLayUp` at `src/farmbench/engine/machinery-system.ts:2404-2441`; freezing gate `:2407`; `NO_COVERED_SHED` notice without `enablingTool` at `:2428-2441`; `MACHINE_LAY_UP_COST_CENTS = 8_500` at `:2318`; standard `machine_shed` at `src/farmbench/engine/scenario.ts:129-135` (source-verified). Fix is valid as written; `get_machinery_status` (`tools/registry/machinery.ts:685-759`) still has no `layUpBlocked` field.

## Enhancement pass summary

| ID | Disposition | Note |
| --- | --- | --- |
| 11-F1 | Confirmed | Slot count stays binary at grounding (`GROUNDED_CONDITION = 40`); work-rate factor absorbs 40-69 |
| 11-F2 | Confirmed | Night lay-up emits `NO_COVERED_SHED` with no cost and no `enablingTool`; status has no blocked flag |

Confirmed 2, corrected 0, invalidated 0, new 0. No new defect found in the wear/grounding/lay-up/repair slice beyond the two Low notes; runtime not re-probed.
