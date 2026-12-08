# Mud-trafficability machine-wear farmer — audit index

Environmental-lens audit of FarmBench for mud, frost, field access and machine wear over a full 365-day season.
Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
Runtime **not re-probed**.

## Overall verdict

**Partially functional.** Trafficability is computed from live soil (frozen at <2 C, saturated at the
available-water/WFPS ceilings), the scheduler pauses work on an unfit field, and muddy/frozen/cold work applies
real wear and fuel multipliers. Weaknesses are that the work-window assessment defaults to trafficable when no
field is supplied, the scheduler trusts a cached boolean, and the shipped climate makes the *wet* threshold
rarely binding, so most blocks are freeze-driven rather than mud-driven.

## Technical result

- `soilTrafficabilityReason` / `isTrafficable` are real and reason-specific (`frozen` / `saturated` / `trafficable`).
- `field.trafficable` is written each agronomy tick from live soil plus active flood (`agronomy.ts:1412-1416`).
- `runScheduler` pauses active orders on `!field.trafficable` unless `trafficOverride` (`scheduler/index.ts:886-925`).
- `applyMachineWear` applies mud 2.5x, frozen 1.6x, forced 1.5x, and the cold-season 4x factor.

## Economic result

- Blocked work defers rather than destroying value; forced work is priced with extra wear and fuel.
- The wet ceiling is rarely crossed in the shipped seed profiles, so the mud edge is mostly theoretical while
  frost is live.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2 Trafficability | [stage-2-trafficability.md](stage-2-trafficability.md) | Functional, calibration caveat |
| 3 Work windows | [stage-3-work-windows.md](stage-3-work-windows.md) | Partially functional |
| 4 Scheduling | [stage-4-scheduling.md](stage-4-scheduling.md) | Functional, cached input |
| 5 Wear and fuel | [stage-5-wear-and-fuel.md](stage-5-wear-and-fuel.md) | Functional |
| 6 Consequence | [stage-6-consequence.md](stage-6-consequence.md) | Functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): 0 Critical, 2 High, 3 Medium, 2 Low as filed;
the enhancement pass added 1 Low (NEW-01), for 0/2/3/3.

## Enhancement pass

Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged).
Re-derived against current `src/farmbench`: 6 findings confirmed, 1 corrected (F5 evidence, kept
Needs-runtime), 0 invalidated, 1 new (NEW-01, Low). The block/pause/wear loop is still live; the
permissive default, cached scheduler input and frozen-only Night pause are still present. Runtime
not re-probed. See [verification.md](verification.md#enhancement-pass).

## Verification

See [verification.md](verification.md).
