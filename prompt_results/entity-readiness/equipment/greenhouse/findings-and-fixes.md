# Findings and fixes — greenhouse seam / protected structures (renewed analysis, 2026-11-30 current-source trace)

All claims are **source-verified** against current `src/`; labels: **source-verified** (direct reads), **committed-artifact** (prior pack/CHANGELOG), **runtime-probed** (none), **historical** (prior audit text). Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. No live model provider, `bun test`, or full suite was run.

## Open findings

### G2-02 [Medium] status weather-blended vs settlement degree-hour disease factors

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight.

**Exact fix:** Reconcile the status disease factor with the settlement degree-hour term.

**Positive regression scenario:** The status readout matches the persisted settlement disease loss.

**Negative regression scenario:** No caller label changes the disease term.

## Resolved since the prior audit

- **COMMON-06 (buy_machine recommendationId absent from closed schema): RESOLVED.** Closed by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- **COMMON-08 (lay-up a silent Night no-op): RESOLVED.** Closed by `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`.
- **"invariants only at effect/tick boundaries": RESOLVED.** Closed by `src/farmbench/engine/state/invariants.ts#assertStateInvariants (invoked from src/farmbench/runner/dispatcher.ts)`.
- **F-EQ-02 (odometer live only in the realism ruleset): RESOLVED.** Closed by `src/farmbench/engine/machinery-system.ts#applyMachineOdometer`.
- **dormant disease/IPM and disposal seams: RESOLVED.** Closed by `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight has a live Night caller (src/farmbench/engine/labor-system.ts); disableGreenhouseClimate clears the seam`.

## Finding count

Open: Critical 0 / High 0 / Medium 1 / Low 0 (1 total). Resolved: 5.
