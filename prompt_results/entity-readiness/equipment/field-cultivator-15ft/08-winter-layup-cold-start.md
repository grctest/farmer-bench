# 8. Winter lay-up and cold start

## Scope

Verify `applyMachineLayUp` charges 8,500¢ and persists an off-season state
across the year boundary, that `coldStartFailureRisk` gives 0.25 failure when
summer diesel is used in a freeze, and that `machineColdExposureLossPct` caps
exposure loss at 8 % per night and 6 nights per year. Check a failed cold start
has an actionable recovery and that frozen ground blocks a spring pass even if
the tractor starts.

## Verdict

**Fully functional** — manual and automatic lay-up, the 6-night cap, cold-start
refusal with recovery, and frozen-ground pausing all hold.

## Evidence matrix

| Stage element | Surface and schema | Registration / availability predicate | Handler → engine mutation | Persisted state + invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Manual lay-up | `lay_up_machine {machineId\|machine_id, structureId?, dry_run?}` (hand-written schema with both aliases) | domain `machinery`, phase `M/A/E`; provider-visible | succeeds when a covered shed has space, the machine is not busy (active/reserved order), and cash ≥ 8,500; posts 8,500¢ once and stamps lay-up | machine `laidUp: true`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex = year + 1`, `layUpDay`; invariant rejects lay-up referencing a sold structure | response codes name `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `ALREADY_LAID_UP`, `MACHINE_BUSY`, `INSUFFICIENT_FUNDS`; `MACHINE_LAY_UP` notice | one `repairs` debit / `cash` credit of 8,500 | `src/farmbench/tools/registry/machinery-logistics.ts:1529-1770`; committed test FC-11 | `source-verified`; committed test FC-11 |
| Automatic Night lay-up | n/a | freezing season, idle serviceable machine, `layUpRequested` | `applyMachineLayUp` auto-stores idle machines at Night when freezing, charging `MACHINE_LAY_UP_COST_CENTS` (8,500) once and setting `layUpThroughYearIndex = year + 1`; `layUpRequested` false prevents a repeat charge next year | `laidUp` protection is active through the following spring (`layUpCoverActive` reads `layUpThroughYearIndex`); the same protected state persists across the year boundary | `MACHINE_LAID_UP` notice; `unlay_machine` available | one 8,500 charge per lay-up | `src/farmbench/engine/machinery-system.ts:2599-2700`, `:2540-2560` | `source-verified` |
| Cold start risk | `get_machinery_status` `coldStartRiskPct` | any phase | `coldStartFailureRisk(winterDiesel, freezing) = freezing ? (winterDiesel ? 0 : 0.25) : 0`; `activate_work_order` refuses `COLD_START_REFUSED` (reason "summer diesel cannot start a cold machine") when the power unit has a tank and summer diesel in a freeze | refusal returns input state unchanged | refusal data includes `temperatureC` and `enablingTool: 'refuel'`; `FUEL_GELLING_RISK` notice names `refuel` | none on refusal | `src/farmbench/engine/machinery.ts:1660-1672`; `src/farmbench/engine/scheduler/machine-capability.ts:245-266`; `src/farmbench/engine/observe-alerts.ts:5583-5600` | `source-verified` |
| Cold exposure loss | n/a (Night) | unstored machine during freezing night | `machineColdExposureLossPct(temperatureC, risk)` = min(8, severity × (4 + risk × 16)) % where severity = min(1,(2 − T)/10) and risk 0.25 for water-freeze; capped at `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` charged nights per machine-year (`coldExposureCount`) | condition reduced (via `withRecomputedResale`), `lastColdExposureYearIndex/Day`, `coldExposureCount` persisted; laid-up machines skipped | `MACHINE_COLD_EXPOSURE` notice says "lay up before the freeze"; `lay_up_machine` is the enabling tool | resale/NAV follows condition | `src/farmbench/engine/machinery.ts:1684-1708`; `src/farmbench/engine/machinery-system.ts:2720-2815` | `source-verified`; committed test FC-07 |
| Recovery after failed cold start | `refuel {machineId, litres, grade:'winter'}` | `M/A/E` | switching the tractor to winter grade clears `COLD_START_REFUSED` on the next activation; refuel price includes the published delivery/bulk tier | `winterDiesel: true` persisted | `coldStartRiskPct` drops to 0 | fuel expense posted | `src/farmbench/tools/registry/machinery-logistics.ts:774+`; `src/farmbench/engine/machinery.ts:1664-1672` | `source-verified` |
| Frozen ground after a start | scheduler / machinery Night | active till order | even with winter diesel, `soilTrafficabilityReason(field.soil) === 'frozen'` pauses the till order (`frozen_ground`) and skips wear/burn | order paused; field soil unchanged | pause reason `frozen_ground`; `get_field_status` shows soil temperature | no fuel/wear debit | `src/farmbench/engine/machinery-system.ts:285-330` | `source-verified` |
| Unlay | `unlay_machine` | any phase | clears `laidUp` for a robot/operator resuming work | `laidUp: false` persisted | response code and notice | none | `src/farmbench/tools/registry/machinery-logistics.ts:1763+` | `source-verified` |

## Trace

1. Autumn: `lay_up_machine` on the cultivator requires a covered shed with
   free space; the call charges 8,500¢ once and stamps `laidUp` through
   `year + 1`, so the following spring's frozen nights do not damage it.
   A second call in the same year returns `ALREADY_LAID_UP` and charges
   nothing.
2. If the agent skips lay-up, each freezing night applies up to 8 % condition
   loss (more in deeper cold, plus the 0.25 water-freeze risk term), capped at
   6 charged nights per year. `MACHINE_COLD_EXPOSURE` names `lay_up_machine`.
3. Winter operation: a tractor still on summer diesel is refused
   `COLD_START_REFUSED` with `enablingTool: 'refuel'`. Refuelling with
   `grade: 'winter'` removes the risk.
4. Even with a running tractor, a frozen field pauses the till order with
   `frozen_ground` and no fuel/wear is charged for that tick.

## Gaps

None for this stage. (The prompt's "six-night cap absent" caveat is resolved:
`MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6` is live in
`applyMachineColdExposure`.)

## Evidence classes

- `source-verified`: lay-up tool, Night lay-up/exposure, cold-start risk,
  frozen pause, unlay.
- `committed-artifact`: FC-07, FC-11.
- `runtime-probed`: none.

