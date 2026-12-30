# 04 — Enforcement

## Scope

Does lay-up actually protect a machine through winter, or is it notice-only? Does the state gate operations and enter the cold-exposure settlement?

## Expected contract

A laid-up machine should become unavailable to work orders, remain unavailable until deliberately returned to service, and be exempt from cold-soak loss while the covered storage is intact. A failed shed should remove the protection; a stored machine should have a visible, bounded cover window.

Relevant design references: `lat.md/machinery-labor.md` (equipment cross-cutting behavior), `lat.md/season-workflows.md` (season timeline context), `lat.md/simulation.md` (tick ordering), and `lat.md/environmental-systems.md` (winter environmental readiness).

## What works

- `machineLaidUpForYear` in `src/farmbench/engine/machinery.ts` returns true when `laidUp === true` and `layUpYearIndex === yearIndex`.
- `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` refuses a laid-up machine with `MACHINE_LAID_UP` and points to `unlay_machine`.
- Attachment binding (`src/farmbench/tools/registry-work-order-activation.ts`) also checks the attached machine's lay-up year and refuses.
- `layUpCoverActive` in `src/farmbench/engine/machinery-system.ts` checks both the lay-up window and the referenced shed's condition. A failed or missing shed removes cover.
- `applyMachineColdExposure` skips machines with active cover. A stored machine takes no condition loss while covered.
- In the 37-night seed-1 winter probe, all 10 manually laid-up machines ended with exactly zero condition loss; a no-shed control lost condition on every machine.
- `layUpThroughYearIndex` is persisted as `yearIndex + 1`, and the storage check uses that value, so protection is not limited to the exact day of the action.

## What is wrong

### 1. The automatic path stores the fleet at the wrong time

The enforcement is real, but the automatic trigger is not weather-driven. On the seed-1 day-1 probe:

- `get_machinery_status` reported `freezing: false` from temperature.
- After one `advance_one_day`, all 10 machines were `laidUp: true` and the 85,000-cent charge had posted.
- Because `layUpYearIndex` equals the current year, the scheduler subsequently blocks all 10 machines. An agent that wants to work the spring field must first clear the automatic lay-up.

This converts a protective mechanic into a spring-time availability penalty that was not signalled as a freeze.

### 2. The notice and observation can misdescribe cover

`src/farmbench/engine/observe-views.ts` builds the `MACHINE_COLD_EXPOSURE_COMPARATOR` notice from `laidUp: machine.laidUp === true`, not from `layUpCoverActive`. If the shed is sold, damaged, or fails, the observation can still claim the laid-up machine is protected even though the settlement path will resume cold exposure.

### 3. Only the hard-coded `machine_shed` is recognized

Both `coveredShedForLayUp` and `coveredShedForNightLayUp` filter for `structure.id === 'machine_shed'`. A valid covered shed with another id, or multiple covered sheds, cannot be used by the lay-up path. That reduces the reachable storage capacity and makes the storage decision depend on one catalog id.

### 4. The notice points to the paid reversal

`noticeEnablingTool` maps `MACHINE_LAID_UP` to `unlay_machine`, which pays 8,500 cents to return a machine to service, while `draw_machine_from_layup` clears the same state for zero. Enforcement works both ways, but the guidance sent to the agent can cause an unnecessary charge.

## Evidence

- `source-verified`: `machineLaidUpForYear`, `machineCapabilityVerdict`, attachment-binding gates, `layUpCoverActive`;
- `runtime-probed` (seed `1`): day 1 status was `freezing: false`; after one day 10 machines were laid up and charged;
- `runtime-probed` (seed `1`, days 329–365): protected arm took 0 loss; no-shed arm took loss after cover was impossible;
- `unit-tested`: no-shed refusal, failed-shed refusal, repeated-lay-up refusal, and draw-out pass.

## Stage verdict

**Mechanically enforced, but behaviorally wrong at season start.** Lay-up is not notice-only: it removes work eligibility and protects against cold exposure. The enforcement is undermined by the calendar-only automatic trigger, the hard-coded shed id, and the contradictory reversal guidance.

## Recommended fixes

1. Gate `applyMachineLayUp` on a weather-aware freeze check that matches `applyMachineColdExposure`; do not automatically store machines on day 1 solely because `day <= 45`.
2. Replace the hard-coded `machine_shed` lookup with a general covered-storage resolver that accepts any intact `sq_ft` structure with free capacity, and honours the caller's requested shed.
3. Have the observation comparator call `layUpCoverActive(state, machine, clock.yearIndex)` instead of checking only `machine.laidUp`.
4. Make the `MACHINE_LAID_UP` notice's enabling tool match the intended reversal policy. If free draw-out is intentional, point to `draw_machine_from_layup` when the lay-up was automatic; otherwise remove the duplicate free path.
5. Add a regression test that a warm day 1 cannot cause an automatic lay-up while a freezing night with an adequate shed does.

