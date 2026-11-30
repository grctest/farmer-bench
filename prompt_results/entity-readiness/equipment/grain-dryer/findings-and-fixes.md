# Findings and fixes — Grain dryer (renewed analysis, 2026-11-30 current-source trace)

All claims are **source-verified** against current `src/`; labels: **source-verified** (direct reads), **committed-artifact** (prior pack/CHANGELOG), **runtime-probed** (none), **historical** (prior audit text). Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. No live model provider, `bun test`, or full suite was run.

## Open findings

### GD-01 [High] 35 C heat-damage onset versus the advertised 60 C ceiling

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C.

**Exact fix:** Reconcile the heat-damage onset with MAX_DRYING_AIR_TEMP_C so graded quality reflects the true threshold.

**Positive regression scenario:** Drying above the true onset degrades grade; below it preserves grade.

**Negative regression scenario:** A caller air temperature cannot exceed the ceiling or fabricate quality.

### GD-05 [Medium] no Night dryer wear/hazard pass

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/machinery-system.ts (Night pass) / src/farmbench/engine/drying.ts.

**Exact fix:** Add a Night wear/hazard pass for the dryer in createMachinerySystem.

**Positive regression scenario:** A running dryer accrues persisted wear/hazard at Night.

**Negative regression scenario:** An idle dryer accrues none; no crash on missing lot.

## Resolved since the prior audit

- **COMMON-06 (buy_machine recommendationId absent from closed schema): RESOLVED.** Closed by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- **COMMON-08 (lay-up a silent Night no-op): RESOLVED.** Closed by `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`.
- **"invariants only at effect/tick boundaries": RESOLVED.** Closed by `src/farmbench/engine/state/invariants.ts#assertStateInvariants (invoked from src/farmbench/runner/dispatcher.ts)`.
- **F-EQ-02 (odometer live only in the realism ruleset): RESOLVED.** Closed by `src/farmbench/engine/machinery-system.ts#applyMachineOdometer`.
- **absent-drying-helper claim: RESOLVED.** Closed by `src/farmbench/engine/drying.ts#estimateDrying / #dryerBatchFuelGallons with a storage tool caller`.

## Finding count

Open: Critical 0 / High 1 / Medium 1 / Low 0 (2 total). Resolved: 5.
