# Findings and fixes — Roller (renewed analysis, 2026-11-30 current-source trace)

All claims are **source-verified** against current `src/`; labels: **source-verified** (direct reads), **committed-artifact** (prior pack/CHANGELOG), **runtime-probed** (none), **historical** (prior audit text). Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. No live model provider, `bun test`, or full suite was run.

## Open findings

### ROLLER-R-01 [Medium] buying a second roller is allowed; no per-equipment duplicate guard

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/machinery.ts#duplicateEquipmentAcquisition:601.

**Exact fix:** Refuse a duplicate roller acquisition via duplicateEquipmentAcquisition.

**Positive regression scenario:** A second roller buy/lease is refused without cash/inventory change.

**Negative regression scenario:** A different id still buys and a refusal leaves state unchanged.

### ROLLER-R-02 [Low] crustingStandFactor is a deprecated caller-free alias

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion.

**Exact fix:** Replace the deprecated alias with the live stand factor at the settlement site.

**Positive regression scenario:** The roll settlement uses the live crusting factor.

**Negative regression scenario:** No caller alias changes the persisted stand outcome.

## Resolved since the prior audit

- **COMMON-06 (buy_machine recommendationId absent from closed schema): RESOLVED.** Closed by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- **COMMON-08 (lay-up a silent Night no-op): RESOLVED.** Closed by `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`.
- **"invariants only at effect/tick boundaries": RESOLVED.** Closed by `src/farmbench/engine/state/invariants.ts#assertStateInvariants (invoked from src/farmbench/runner/dispatcher.ts)`.
- **F-EQ-02 (odometer live only in the realism ruleset): RESOLVED.** Closed by `src/farmbench/engine/machinery-system.ts#applyMachineOdometer`.
- **ROLL-CRUST-LOOP / ROLL-NO-CALIBRATION: RESOLVED.** Closed by `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion: in-window roll halves crust loss; no fake calibration kinds`.

## Finding count

Open: Critical 0 / High 0 / Medium 1 / Low 1 (2 total). Resolved: 5.
