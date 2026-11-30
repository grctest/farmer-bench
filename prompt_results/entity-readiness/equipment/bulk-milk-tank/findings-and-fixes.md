# Findings and fixes — Bulk milk tank (2000 L) (`bulk_tank`) (renewed analysis, 2026-11-30 current-source trace)

All claims are **source-verified** against current `src/`; labels: **source-verified** (direct reads), **committed-artifact** (prior pack/CHANGELOG), **runtime-probed** (none), **historical** (prior audit text). Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. No live model provider, `bun test`, or full suite was run.

## Open findings

### TANK-HEADROOM-OBS [Medium] tank fill/headroom absent from primary observation

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/observe.ts#buildObservation.

**Exact fix:** Publish litres and headroom from the persisted bulk-tank state in buildObservation.

**Positive regression scenario:** The observation shows current fill and remaining headroom.

**Negative regression scenario:** A caller cannot supply a fill label.

## Resolved since the prior audit

- **COMMON-06 (buy_machine recommendationId absent from closed schema): RESOLVED.** Closed by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- **COMMON-08 (lay-up a silent Night no-op): RESOLVED.** Closed by `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`.
- **"invariants only at effect/tick boundaries": RESOLVED.** Closed by `src/farmbench/engine/state/invariants.ts#assertStateInvariants (invoked from src/farmbench/runner/dispatcher.ts)`.
- **F-EQ-02 (odometer live only in the realism ruleset): RESOLVED.** Closed by `src/farmbench/engine/machinery-system.ts#applyMachineOdometer`.
- **thermostat seam: RESOLVED.** Closed by `CALIBRATION_KINDS includes thermostat; bulkTankCoolerCapacityCPerTick applies the 0.6 lapse factor`.

## Finding count

Open: Critical 0 / High 0 / Medium 1 / Low 0 (1 total). Resolved: 5.
