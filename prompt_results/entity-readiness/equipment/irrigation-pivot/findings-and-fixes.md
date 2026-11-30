# Findings and fixes — Irrigation pivot (`irrigation_pivot`) (renewed analysis, 2026-11-30 current-source trace)

All claims are **source-verified** against current `src/`; labels: **source-verified** (direct reads), **committed-artifact** (prior pack/CHANGELOG), **runtime-probed** (none), **historical** (prior audit text). Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. No live model provider, `bun test`, or full suite was run.

## Open findings

### winter-fee [Medium] winterisation posts a lay-up fee with no delivered machine binding

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/machinery-system.ts#applyMachineLayUp / #MACHINE_LAY_UP_COST_CENTS:1596.

**Exact fix:** Bind winterisation to a delivered pivot before the 8,500 c fee posts, using layUpCoverActive.

**Positive regression scenario:** Winterising a delivered pivot posts one 8,500 c line; an undelivered pivot is refused without a fee.

**Negative regression scenario:** No fee posts for a machine that has not been delivered/bound.

## Resolved since the prior audit

- **COMMON-06 (buy_machine recommendationId absent from closed schema): RESOLVED.** Closed by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- **COMMON-08 (lay-up a silent Night no-op): RESOLVED.** Closed by `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`.
- **"invariants only at effect/tick boundaries": RESOLVED.** Closed by `src/farmbench/engine/state/invariants.ts#assertStateInvariants (invoked from src/farmbench/runner/dispatcher.ts)`.
- **F-EQ-02 (odometer live only in the realism ruleset): RESOLVED.** Closed by `src/farmbench/engine/machinery-system.ts#applyMachineOdometer`.
- **no-calibration-seam: RESOLVED.** Closed by `src/farmbench/engine/machinery.ts CALIBRATION_KINDS includes irrigation at 180 days; src/farmbench/tools/registry/machinery.ts#calibrate_equipment`.

## Finding count

Open: Critical 0 / High 0 / Medium 1 / Low 0 (1 total). Resolved: 5.
