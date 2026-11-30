# Findings and fixes — Milking parlor (6-stall) (`milking_parlor`) (renewed analysis, 2026-11-30 current-source trace)

All claims are **source-verified** against current `src/`; labels: **source-verified** (direct reads), **committed-artifact** (prior pack/CHANGELOG), **runtime-probed** (none), **historical** (prior audit text). Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. No live model provider, `bun test`, or full suite was run.

## Open findings

### MK-02 [Medium] no consolidated parlour-crew observation

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/observe.ts#buildObservation / src/farmbench/engine/dairy-operations.ts.

**Exact fix:** Publish a consolidated parlour crew/liner/vacuum/tank observation in buildObservation.

**Positive regression scenario:** The status tool discloses crew, liner, vacuum and tank together.

**Negative regression scenario:** No caller label can fabricate a crew state.

## Resolved since the prior audit

- **COMMON-06 (buy_machine recommendationId absent from closed schema): RESOLVED.** Closed by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- **COMMON-08 (lay-up a silent Night no-op): RESOLVED.** Closed by `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`.
- **"invariants only at effect/tick boundaries": RESOLVED.** Closed by `src/farmbench/engine/state/invariants.ts#assertStateInvariants (invoked from src/farmbench/runner/dispatcher.ts)`.
- **F-EQ-02 (odometer live only in the realism ruleset): RESOLVED.** Closed by `src/farmbench/engine/machinery-system.ts#applyMachineOdometer`.
- **parlor-cow, dairy-obs, no-calibration-seam, odom-drift: RESOLVED.** Closed by `src/farmbench/tools/registry/machinery.ts#checkAnimalSaleAllowed filter; dairy status map; CALIBRATION_KINDS; src/farmbench/engine/machinery-system.ts#applyMachineOdometer`.

## Finding count

Open: Critical 0 / High 0 / Medium 1 / Low 0 (1 total). Resolved: 5.
