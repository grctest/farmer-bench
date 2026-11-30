# Findings and fixes — Grain header (20 ft) (renewed analysis, 2026-11-30 current-source trace)

All claims are **source-verified** against current `src/`; labels: **source-verified** (direct reads), **committed-artifact** (prior pack/CHANGELOG), **runtime-probed** (none), **historical** (prior audit text). Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. No live model provider, `bun test`, or full suite was run.

## Open findings

### GH-01 [Medium] published setting windows are a constant

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/harvest.ts#headerMismatchOutcome.

**Exact fix:** Derive the setting window from persisted crop/stand state instead of a constant.

**Positive regression scenario:** A graded harvest reflects the actual stand setting.

**Negative regression scenario:** A caller setting label cannot override persisted stand state.

### GH-03 [Medium] loss input is weather-derived, not a persisted stand condition

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/machinery-system.ts#applyCombineLoss.

**Exact fix:** Source header loss from persisted lodging/stand state.

**Positive regression scenario:** A lodged stand produces the persisted loss; a clean stand does not.

**Negative regression scenario:** A caller label cannot fabricate a loss reduction.

## Resolved since the prior audit

- **COMMON-06 (buy_machine recommendationId absent from closed schema): RESOLVED.** Closed by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- **COMMON-08 (lay-up a silent Night no-op): RESOLVED.** Closed by `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`.
- **"invariants only at effect/tick boundaries": RESOLVED.** Closed by `src/farmbench/engine/state/invariants.ts#assertStateInvariants (invoked from src/farmbench/runner/dispatcher.ts)`.
- **F-EQ-02 (odometer live only in the realism ruleset): RESOLVED.** Closed by `src/farmbench/engine/machinery-system.ts#applyMachineOdometer`.
- **lodging-unobservable and 8 kph-inferred claims: RESOLVED.** Closed by `src/farmbench/engine/observe-alerts.ts pre-commit crop:lodging alert; both headers publish working_speed_kph: 8`.

## Finding count

Open: Critical 0 / High 0 / Medium 2 / Low 0 (2 total). Resolved: 5.
