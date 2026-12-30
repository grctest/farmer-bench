# Advisory kernel

## Scope

`sprayDepositCell` must have no live system caller that produces tissue damage.

## Documentation intent (claimed)

- `lat.md/spatial-internals.md#Cell kernels`: `sprayDepositCell` "is
  advisory-only — no live engine system calls it, unlike the
  water/nutrient/quality kernels used by the grid tick."
- `lat.md/spatial-internals.md#Cell kernels`: reserved advances
  (`advanceReservedKernels`) are the opt-in path the shared default path never
  calls.

## Observed code and runtime (contradicts the claim)

- `src/farmbench/engine/spatial/kernels.ts#sprayDepositCell` is imported and
  called by `src/farmbench/engine/spatial/grid-tick.ts:1153` on the **live**
  tick path (`applyGridTickToState`). The result is written back to
  `layers.sprayDeposit` and `layers.damage01` at `grid-tick.ts:1158-1162`, and
  `damage01` feeds `physicalQuality = (1 - 0.5*hail) * (1 - damage01)` at
  `grid-tick.ts:1164-1171` → `accumulateQualityTick` → `q_day`.
- The deposit layer is seeded from live zone commits:
  `src/farmbench/engine/crop-zone-commit.ts` `queueZoneRasterDeltas`
  (lines 2042/2051) queues `sprayDeposit = applied / label.maxRateLPerAcre`;
  `src/farmbench/engine/spatial/grid-tick.ts#applyZoneCommitDeltas`
  (line ~587) adds it to `layers.sprayDeposit` before the kernel loop.
- `lat.md/crops.md` already describes the opposite ("`sprayDepositCell` feeds
  `accumulateQualityTick` through the `QUALITY_CHANNELS` roll-up"), so the two
  lat.md claims contradict each other; the spatial-internals sentence is the
  stale one.

## Runtime observation (seed 1)

- `queueZoneCommitDelta({fieldId:"F-001", zoneId:"Z-01", sprayDeposit:10.0})`
  followed by `applyGridTickToState(...)` produced
  `maxSprayDeposit = 3.5`, `maxDamage01 = 0.5` and `78275` cells with
  `damage01 > 0`.
- Existing test
  `tests/unit/engine/zone-commit-grid-delta.test.ts::a windy spray deposits
  less downwind and accrues phytotoxicity damage` passes; it asserts
  `maxOf(entry.field.layers.damage01) > 0` after a real spray commit.
- Score effect: a single tick leaves NAV unchanged when no crop stand is
  priced, but the damage enters `q_day` at the Night close and therefore
  multiplies harvest quality and NAV through `gridQualityFactorFor`.

## Status

- Evidence class: `runtime-probed`, `existing-test`, `source-verified`
- Outcome: **Fail** — `sprayDepositCell` has a live system caller that
  produces tissue damage. The doc claim in
  `lat.md/spatial-internals.md#Cell kernels` is false.
- Severity: Medium (doc/design mismatch); the effect is a penalty for
  over-application rather than an agent-visible exploit.
- Fix: F-40-1 in [findings-and-fixes.md](findings-and-fixes.md).
