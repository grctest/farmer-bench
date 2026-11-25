# Stage 4 — Enforcement

Question: does lay-up actually protect machines through winter, or is it a notice-only no-op?

## Design intent

`lat.md/environmental-systems.md#Environmental readiness integration` says machinery cold-start risk settles in a 365-day run; the prior audit found `laidUp` write-only with no damage model.

## What works

- `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure` (`:1058-1109`) is the enforcement path: on each freezing night it iterates tanked machines, and at `:1082-1084` **returns unchanged for a machine with `laidUp === true && layUpYearIndex === clock.yearIndex`**. Stored machines therefore take no cold-soak loss; unstored ones do (`:1096-1109`).
- Loss is computed by `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` (`:992-1009`), scaled by sub-zero severity and cold-start risk with an 8% per-night cap, and capped at six charges per machine per year (`machinery-system.ts:1097`).
- The seam (`laidUp`, `layUpYearIndex`, `layUpDay`) is declared in `src/farmbench/engine/state/land-state.ts:71-80` and validated by invariants, so it is a real part of state, not a response-only field.

## What is broken / missing

- Protection is limited to cold-soak damage; a laid-up machine can still be assigned to field work and take double wear/breakdown if an agent activates a work order with it during a thaw. There is no hard "stored means unavailable" gate.
- `laidUp` is never reset at spring; the `layUpYearIndex` comparison effectively expires it, but no notice marks "out of storage", so an agent cannot tell when to expect exposure again.
- Enforcement only applies to machines with `fuelTankL !== undefined` (`machinery-system.ts:1081`), so implements are unaffected either way.

## How to fix

- Make `laidUp` machines unavailable to the scheduler until an explicit `return_to_service` action or year rollover, with a notice.
- Emit a `LAY_UP_EXPIRED` notice at the first freezing night of the following year.

## How it differs from cold-start

This audit covers the fog/store seam; the adjacent `refuel(grade:'winter')` path is analysed in `../cold-start-machinery-farmer/`.
