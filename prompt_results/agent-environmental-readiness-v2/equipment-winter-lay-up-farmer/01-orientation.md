# 01 — Orientation

## Scope

Can an agent use `get_machinery_status` to identify which machines are idle and what their lay-up state is?

## Expected contract

The tool should be the operator's first read before winter storage: it should make the fleet usable for a decision by exposing machine condition, availability, current work occupancy, current seasonal risk, and the stored/covered state. Supporting observation data should not be required to discover whether a machine is eligible for lay-up.

Relevant design references: `lat.md/machinery-labor.md` (idle machinery and equipment cross-cutting behavior), `lat.md/cli-and-operations.md` (operations reporting), and `lat.md/tool-catalog.md` (machinery and labor tool group).

## What works

- `get_machinery_status` is registered in the machinery tool group at order 43 and is reachable through the public dispatcher in every phase.
- The response lists every owned machine and exposes:
  - `machineId`, `equipmentId`, `condition`, `engineHours`, `outOfService`, `grounded`;
  - `laidUp`, `layUpYearIndex`, `layUpDay`, `sprayerLayUp`;
  - `fuelTankL`, `winterDiesel`, `coldExposureApplicable`, `coldStartRiskPct`, `freezing`, and `freezingBasis`;
  - `leased`, lease expiry, calibration and maintenance state.
- The public probe with seed `1` showed all 10 opening machines as observable, with `laidUp: false` before any action.

## What is missing or misleading

- **No idle/busy field.** `get_machinery_status` does not expose current work-order occupancy or an `idle`/`busy` classification, even though `lay_up_machine` later rejects busy machines with `MACHINE_BUSY`. The agent must cross-reference `get_work_orders`.
- **Layer-2 fields are omitted from the machine row.** `layUpStructureId`, `layUpThroughYearIndex`, `coldExposureCount`, `lastColdExposureYearIndex`, and `lastColdExposureDay` exist in state but are absent from `get_machinery_status`.
- **No deadline field.** The row has no `daysUntilFreeze`, freeze-window start/end, or comparable planning field. The freeze countdown is only discoverable by calling the mutation tool as a dry run.
- **`get_observation` is only a partial second view.** It adds `infrastructure.machines[].available` and `layUpStructureId`, which helps, but it still omits the idle work-order list, exposure counter, through-year, and freeze countdown.
- **The day-1 auto-lay-up undermines orientation.** On the seed-1 probe, all 10 machines were `laidUp: false` at opening, but after one `advance_one_day` all were `laidUp: true` with `layUpDay: 1`. The status read was accurate at the moment of the call but the system's automatic Night path had already decided the season-long storage state without an explicit planning read.

## Evidence

- `source-verified`: `src/farmbench/tools/registry/machinery.ts` machine row projection; `src/farmbench/engine/observe-views.ts` infrastructure machine projection; `src/farmbench/engine/state/land-state.ts` lay-up fields.
- `runtime-probed` (seed `1`): `get_machinery_status` at opening; `get_observation` infrastructure slice.
- `runtime-probed` (seed `1`): one `advance_one_day` moved the fleet from 0 to 10 laid-up machines.

## Stage verdict

**Partial.** An agent can see whether a machine is already laid up, but cannot see from `get_machinery_status` whether it is idle, how long its cover lasts, how many cold nights it has taken, or when the freeze is coming. The core orientation surface is therefore incomplete for planning a lay-up policy.

## Recommended fixes

1. Add `idle`, `activeWorkOrderIds`, and `busy` to `get_machinery_status`, computed from the same work-order predicate used by `lay_up_machine`.
2. Expose `layUpStructureId`, `layUpThroughYearIndex`, `coldExposureCount`, and the last exposure date.
3. Expose `daysUntilFreeze` and `freezeWindowStartDay` from `daysUntilFreezingSeason` / the actual temperature-aware predicate.
4. Make the auto-lay-up decision visible before the Night tick when possible, or stop automatic storage and require the explicit tool action.

