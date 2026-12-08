# Spray-resistance treadmill farmer

Stress test of repeated-use spray paths: same-mode spraying, changeover
hygiene, drift complaints, PPE/certification, label/REI gates and resistance
trajectory.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified
farm", horizon 365 days. Runtime: **not re-probed** (no dispatcher probe
authorized; no model provider invoked).

## Verdict: Partially functional -> Partially functional (unchanged by the enhancement pass)

> Enhancement pass: 4 confirmed, 0 corrected, 0 invalidated, 1 new (NEW-01, rinsate record cap permanently disables disposal). Re-verified against current source on 2026-12-08; runtime not re-probed (seed 42, current ruleset, "standard diversified farm", 365 days). See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

The owned-machine spray path (`spray_field` -> `createSprayWorkOrder`) is
heavily gated: label/rate/stage/buffer/REI checks, duplicate-spray window,
changeover refusal, resistance accrual, drift complaints, and Night
injury/heat/PPE rolls are all live and wired. The **contractor spray path
bypasses most of those gates** (F-11-01), and the illegal-rinsate path is not
economically cheaper than the legal one (F-11-02).

## Technical vs economic result

- **Technical:** resistance is settled from completed work
  (`agronomy.fieldMoaResistance`), not from the hypothetical
  `projectResistanceTrajectory`; efficacy, complaints and injuries all move
  from persisted state.
- **Economic:** repeated same-mode passes accrue resistance and under-dosing
  compounds it; whether the treadmill reduces score over a season is **not
  re-probed**.

## Documents

- [stage-resistance-and-changeover.md](stage-resistance-and-changeover.md)
- [stage-drift-rei-labels.md](stage-drift-rei-labels.md)
- [stage-safety-and-ppe.md](stage-safety-and-ppe.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
