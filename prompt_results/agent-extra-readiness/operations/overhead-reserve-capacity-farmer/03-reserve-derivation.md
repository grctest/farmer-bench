# Stage 3 — Reserve derivation

Question: is `overheadReserveHoursForState` deducted from every phase's usable hours?

## Live caller chain (source-verified)

`capacity.ts#overheadReserveHoursForState` (`:514-545`) derives a **daily** reserve from
employed hands + owner, machines + structures, livestock head (`upkeep.ts#overheadReserveHours:83-102`,
rates `0.5`/worker, `0.05`/asset, `0.001`/head), rostered standing duties
(`workforce.ts#dutyHoursReservedForState:936-944`), and net automation labour saved
(`automation-assets.ts#automationLabourHoursForState`), clamped at
`MIN_OVERHEAD_RESERVE_HOURS_PER_DAY = 0.5` (`:507`).

Live callers:

1. `capacity.ts#resolveOverheadReserveHours` (`:813-832`) → the single resolution seam. It honours
   an explicit `resources.overheadReserveHours` override (validated non-negative), otherwise adds
   opt-in chore hours (`choreReserveHours`, `:785-793`). Callers of the resolver:
   - `registry/scheduler.ts#get_action_capacity:214` → tool result `overheadReserveHours` (`:284`);
   - `scheduler/index.ts#runScheduler:708` → `crewSlotsAfterReserves` (`:709-716`) → dispatch budget;
   - `scheduler/index.ts#createSchedulerSystem:2292-2306` → per-tick derived resources/capacity;
   - `herd-work.ts#herdWorkPhaseHours:225-228` → `herdWorkCompletionGate:232-245` (CAPACITY_EXCEEDED).
2. `capacity.ts#capacityWithChoreReserve:804` calls it directly as a fallback when no override
   exists; that helper is called by the tool (`:211`) and the scheduler system (`:2303`).

`run-config.ts#resolveRunConfig:265` sets `choreReserveEnabled: true` by default, so new runs hold
current-day chore hours back; `choreReserveEnabled: false` is the documented legacy opt-out
(`lat.md/machinery-labor.md#Worker skill, authority, and standing rosters`).

## What works

- The reserve is apportioned per phase by `capacity.ts#reservePhaseShareHours` (`:584-595`):
  `reserveHoursPerDay * windowHours / 24`. `availableCrewHours` (`:598-610`) subtracts that share
  from `capacity.crewHours`; `crewHoursAfterReserves` (`:617-640`) additionally subtracts the
  on-call/rostered claim (`workforce.ts#crewHoursAfterReserve:921-927`) and prorated parlor hours
  (`parlorHoursForState`, `:415-437`).
- The same derived value reaches dispatch: `scheduler/index.ts:708-716` sets
  `crewHoursBudget = crewAfterReserve.crewHours`, `bookingCrewSlots`, and `remainingCrewHours` is
  decremented at `:1193`; per-order work hours are capped by
  `remainingCrewHours / max(1, availableSlots)` (`:838-841`). So the reserve is not cosmetic.
- `lat.md/scheduler.md#Capacity` ("holds back a minimum reserve from each phase") and
  `lat.md/machinery-labor.md#Inputs and upkeep` ("a real capacity charge, not a bookkeeping note")
  are borne out for the daily floor and the proration.

## What is broken or missing

- **The phase parameter is never exercised (F5).** `overheadReserveHoursForState(state, phase =
  'field')` (`:514-516`) is called with only `state` at every live site (`capacity.ts:804, 831`,
  `registry/scheduler.ts:285`, and through `resolveOverheadReserveHours` at `scheduler/index.ts:708`,
  `registry/scheduler.ts:214`, `herd-work.ts:227`). No caller passes `clock.phase`.
- **The documented peak multiplier is unreachable (F5).** `upkeep.ts#PEAK_UPKEEP_PHASES` is
  `['planting', 'harvest', 'calving']` (`:65-69`), i.e. *season* names, while the only live call
  passes `'field'` (or a clock phase such as `'M'/'A'/'E'/'N'` if wired naively), so
  `PEAK_PHASE_MULTIPLIER = 1.5` (`:62`, applied at `:98-100`) never fires. Yet
  `lat.md/machinery-labor.md#Inputs and upkeep:69` asserts the reserve is "multiplied by 1.5 in
  planting, harvest and calving via PEAK_PHASE_MULTIPLIER — exactly when spare hours are
  scarcest." The documented seasonal tightening is dead even though the base reserve is live.
- The tool's `crewHours` field (`registry/scheduler.ts:272-276`) does not show this deduction;
  only `availableCrewHours` does (F1).

## Fix

Thread the season/phase into the derivation at each live site: add a state-derived season helper
(e.g. `seasonForRunDay(state.clock.day)` from `core/calendar.ts`) and pass that value as `phase`
from `resolveOverheadReserveHours` (which already has `state`), so the peak multiplier becomes
reachable without changing the numeric floor. Alternatively delete the parameter and
`PEAK_UPKEEP_PHASES` and correct `lat.md/machinery-labor.md#Inputs and upkeep`. Separately, make
the tool's `crewHours` field reserve-adjusted (F1).

**Evidence:** source-verified by caller grep and direct reads; no runtime probe.
