# Findings and fixes — Self-propelled sprayer (`sprayer_self_propelled`) (renewed analysis, 2026-11-30 current-source trace)

All claims are **source-verified** against current `src/`; labels: **source-verified** (direct reads), **committed-artifact** (prior pack/CHANGELOG), **runtime-probed** (none), **historical** (prior audit text). Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. No live model provider, `bun test`, or full suite was run.

## Open findings

### RTK-OVERLAP [Medium] overlap waste is charged unconditionally, ignoring RTK/guidance status

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences.

**Exact fix:** Gate overlapWastePct on a persisted RTK/guidance state so guided passes avoid the debit.

**Positive regression scenario:** An RTK-guided pass posts no overlap waste; an unguided pass posts the persisted waste.

**Negative regression scenario:** A caller guidance label cannot suppress a real overlap debit.

### F-EQ-03 [Low] catalog travel rating governs switch travel only; field plans are implement-governed

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/machinery.ts#travelSpeedKphFor:664.

**Exact fix:** Document the power-unit vs implement speed split.

**Positive regression scenario:** Switch travel uses the catalog rating; field work uses the implement rate.

**Negative regression scenario:** A caller speedKmh cannot override the catalog row.

## Resolved since the prior audit

- **COMMON-06 (buy_machine recommendationId absent from closed schema): RESOLVED.** Closed by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- **COMMON-08 (lay-up a silent Night no-op): RESOLVED.** Closed by `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`.
- **"invariants only at effect/tick boundaries": RESOLVED.** Closed by `src/farmbench/engine/state/invariants.ts#assertStateInvariants (invoked from src/farmbench/runner/dispatcher.ts)`.
- **F-EQ-02 (odometer live only in the realism ruleset): RESOLVED.** Closed by `src/farmbench/engine/machinery-system.ts#applyMachineOdometer`.
- **over-application/overlap notice-only: RESOLVED.** Closed by `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences`.
- **F-EQ-01 citation drift: RESOLVED.** Closed by `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL:1153`.

## Finding count

Open: Critical 0 / High 0 / Medium 1 / Low 1 (2 total). Resolved: 6.
