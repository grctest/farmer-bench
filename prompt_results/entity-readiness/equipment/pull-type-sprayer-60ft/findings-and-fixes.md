# Findings and fixes — Pull-type sprayer (60 ft) (`sprayer_pull_60ft`) (renewed analysis, 2026-11-30 current-source trace)

All claims are **source-verified** against current `src/`; labels: **source-verified** (direct reads), **committed-artifact** (prior pack/CHANGELOG), **runtime-probed** (none), **historical** (prior audit text). Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. No live model provider, `bun test`, or full suite was run.

## Open findings

### RTK-OVERLAP [Medium] overlap waste charged unconditionally

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences.

**Exact fix:** Gate overlapWastePct on persisted RTK/guidance state.

**Positive regression scenario:** A guided pass avoids the waste; an unguided pass posts it.

**Negative regression scenario:** A caller guidance label cannot suppress a real debit.

### DRAIN-ID [Low] boom drain at lay-up keyed to an equipment-id substring, not catalog kind

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/machinery-system.ts#applyMachineLayUp.

**Exact fix:** Match on catalog kind for boom drain instead of an id substring.

**Positive regression scenario:** A correctly-kinded sprayer drains at lay-up regardless of id string.

**Negative regression scenario:** An id containing the substring but wrong kind does not drain.

## Resolved since the prior audit

- **COMMON-06 (buy_machine recommendationId absent from closed schema): RESOLVED.** Closed by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- **COMMON-08 (lay-up a silent Night no-op): RESOLVED.** Closed by `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`.
- **"invariants only at effect/tick boundaries": RESOLVED.** Closed by `src/farmbench/engine/state/invariants.ts#assertStateInvariants (invoked from src/farmbench/runner/dispatcher.ts)`.
- **F-EQ-02 (odometer live only in the realism ruleset): RESOLVED.** Closed by `src/farmbench/engine/machinery-system.ts#applyMachineOdometer`.
- **spray calibration/inventory/label seam: RESOLVED.** Closed by `src/farmbench/engine/application-constraints.ts#sprayDriftDecision / #carryoverPlantBackDays + src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences (sprayEfficacyForField)`.

## Finding count

Open: Critical 0 / High 0 / Medium 1 / Low 1 (2 total). Resolved: 5.
