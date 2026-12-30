# 05 — Cold exposure

## Scope

When machines are left outside through freezing weather, do they degrade and break down realistically?

## Expected contract

Exposure should be tied to actual weather (not just a date), should affect condition and resale value, should produce a visible notice, and should continue to bite over a full winter rather than stopping after a small fixed number of nights. A stored machine should avoid the loss while its cover is valid.

Relevant design references: `lat.md/machinery-labor.md` (winterisation, cold-start and equipment wear), `lat.md/weather.md` (freezing-season timing and field weather), `lat.md/environmental-systems.md` (cold-exposure integration), and `lat.md/simulation.md` (seed-addressed deterministic ticks).

## What works

- `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` is exported as `6` in `src/farmbench/engine/machinery.ts`.
- `applyMachineColdExposure` is a real Night settlement in `src/farmbench/engine/machinery-system.ts`:
  - it resolves the seeded daily weather;
  - calls `isFreezingSeason(clock.day, temperatureC)`;
  - returns early when it is not freezing;
  - skips machines with no fuel tank and no `winterExposureEligible` flag;
  - skips out-of-service, dead-condition, and validly covered machines;
  - deducts a temperature/risk-scaled condition loss;
  - recalculates resale value through `withRecomputedResale`;
  - emits `MACHINE_COLD_EXPOSURE`.
- In the seed-1 no-shed arm (days 329–365), all 10 machines received cold-exposure notices and lost 15.87 condition each. That confirms the un-stored path is not cosmetic.
- The careful arm with a valid shed took zero condition loss. Cover is therefore a real exemption.

## What is wrong

### 1. The damage stops after six nights

The cap is explicit:

- `src/farmbench/engine/machinery.ts:1684` defines `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6`.
- `src/farmbench/engine/machinery-system.ts:2792` returns the unchanged machine when `exposureCount >= MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`.

The no-shed 37-night probe produced exactly six notices per machine (60 total) and no further condition loss after those nights, even though the machines remained exposed for the rest of winter. So an entire winter outside costs no more condition than six nights. The cap protects the machine from the consequence it was supposed to prove.

### 2. The cap is not exposed in status

Neither `get_machinery_status` nor `get_observation` exposes `coldExposureCount` or the remaining annual exposure budget, so an agent cannot see that a machine is now immune for the rest of the year after six exposures.

### 3. The notice is retroactive, not predictive

`MACHINE_COLD_EXPOSURE` is created only after a night where `loss > 0`. The message says to "lay up before the freeze", but it arrives after the machine has already taken damage. There is no pre-freeze alert.

### 4. Condition loss is not surfaced as an explicit per-night comparison

The observation view has `machineColdExposureComparator`, but it is advisory and, as noted in stage 04, bases protection on `laidUp` rather than the cover check.

### 5. The temperature and automatic-lay-up paths disagree

The cold-exposure path uses a temperature-aware freeze test. The automatic lay-up path does not. The same machine can be considered "not freezing" by the status read, laid up automatically on a calendar day, and then have its cover treated as valid; the two authorities do not describe one coherent winter.

## Evidence

- `source-verified`: `machineColdExposureLossPct`, `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`, `applyMachineColdExposure`;
- `runtime-probed` (seed `1`, days 329–365): 0-loss covered arm, 10-notice neglect arm with −49.60 total condition, 60-notice no-shed arm with −158.70 total condition;
- `unit-tested`: cold-exposure cap and monotonic loss tests pass.
- `source-verified`: observation comparator uses `laidUp` only.

## Stage verdict

**Live but artificially capped and not fully observable.** Cold exposure is a real settlement effect and can materially damage un-stored machines. Its six-night annual cap, lack of predictive warning, and disagreement with the automatic lay-up predicate make the winter-risk signal weak and inconsistent.

## Recommended fixes

1. Remove `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` or raise it to cover the full freeze window and reduce the per-night multiplier in a calibrated way. Do not silently stop condition loss while the machine remains exposed.
2. Add `coldExposureCount`, `coldExposureCap`, and `lastColdExposureDay` to `get_machinery_status` and `get_observation`.
3. Emit a pre-freeze warning such as `MACHINE_WINTER_STORAGE_DUE` from the daily observation pass, with the countdown and the shed requirement.
4. Make the comparator use `layUpCoverActive` so its displayed avoided loss matches the actual settlement path.
5. Add a test that a 30-night no-shed freeze continues to damage the machine beyond the sixth night (or is capped only by a justified, published maximum).

