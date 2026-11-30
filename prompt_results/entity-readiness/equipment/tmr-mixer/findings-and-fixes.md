# Findings and fixes — TMR mixer wagon (`tmr_mixer`) (renewed analysis, 2026-11-30 current-source trace)

All claims are **source-verified** against current `src/`; labels: **source-verified** (direct reads), **committed-artifact** (prior pack/CHANGELOG), **runtime-probed** (none), **historical** (prior audit text). Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. No live model provider, `bun test`, or full suite was run.

## Open findings

### tmr-tank [Medium] no catalog tank; hardcoded 100 L default in mixTmr

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/machinery.ts#machineFuelBurnL / src/farmbench/catalog/equipment.ts.

**Exact fix:** Add a catalog tank capacity and read it in mixTmr instead of the hardcoded 100 L default.

**Positive regression scenario:** A TMR batch debits the catalog tank litres and refuels from the same reserve.

**Negative regression scenario:** A caller cannot override tank capacity or burn from an unbound machine.

## Resolved since the prior audit

- **COMMON-06 (buy_machine recommendationId absent from closed schema): RESOLVED.** Closed by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- **COMMON-08 (lay-up a silent Night no-op): RESOLVED.** Closed by `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`.
- **"invariants only at effect/tick boundaries": RESOLVED.** Closed by `src/farmbench/engine/state/invariants.ts#assertStateInvariants (invoked from src/farmbench/runner/dispatcher.ts)`.
- **F-EQ-02 (odometer live only in the realism ruleset): RESOLVED.** Closed by `src/farmbench/engine/machinery-system.ts#applyMachineOdometer`.
- **no-calibration-seam: RESOLVED.** Closed by `CALIBRATION_KINDS includes tmr_mixer; tmrCalibrationDebitPct persisted, priced and consumed by src/farmbench/tools/registry/inputs.ts`.

## Finding count

Open: Critical 0 / High 0 / Medium 1 / Low 0 (1 total). Resolved: 5.
