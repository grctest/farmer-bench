# Findings and fixes — Planter (8-row) (`planter_8row`) (renewed analysis, 2026-11-30 current-source trace)

All claims are **source-verified** against current `src/`; labels: **source-verified** (direct reads), **committed-artifact** (prior pack/CHANGELOG), **runtime-probed** (none), **historical** (prior audit text). Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. No live model provider, `bun test`, or full suite was run.

## Open findings

### NEW-CAL-DEBT [Medium] a newly bought planter is calibration-overdue from day 0

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/machinery.ts CALIBRATION_KINDS / src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences.

**Exact fix:** Stamp a new/freshly calibrated planter with a current calibration date at acquisition.

**Positive regression scenario:** A new planter plants at full emergence; an overdue planter posts the persisted emergence penalty.

**Negative regression scenario:** A caller calibration label cannot override the persisted stamp.

### CAP-OBS [Medium] advertised working width/capacity absent from public catalog projection

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/tools/registry/machinery.ts:678 (equipmentCatalog workingWidthM).

**Exact fix:** Extend the equipmentCatalog projection at machinery.ts:678 to publish working_width_m/acres-per-hour for this id (fall back to the catalog row).

**Positive regression scenario:** A provider sees a finite workingWidthM for the entity and work-order planning (registry-work-orders.ts:716-767) resolves the same catalog rate.

**Negative regression scenario:** A missing/zero catalog width yields null without a crash and no caller-supplied width can be forced into state.

### USED-BASIS [Medium] used purchase stamps the used price as the full-condition basis

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/equipment-acquisition.ts#buyMachine / src/farmbench/engine/machinery.ts#realisticResaleValueCents.

**Exact fix:** Stamp the full-condition (new) catalog price as the repair/resale basis and keep the paid used price in a separate field.

**Positive regression scenario:** Buying used records a full-condition basis so repairQuoteCents and resaleValueAtCondition are not distorted by the purchase discount.

**Negative regression scenario:** A caller-supplied used price cannot overwrite the catalog-derived full-condition basis.

## Resolved since the prior audit

- **COMMON-06 (buy_machine recommendationId absent from closed schema): RESOLVED.** Closed by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- **COMMON-08 (lay-up a silent Night no-op): RESOLVED.** Closed by `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`.
- **"invariants only at effect/tick boundaries": RESOLVED.** Closed by `src/farmbench/engine/state/invariants.ts#assertStateInvariants (invoked from src/farmbench/runner/dispatcher.ts)`.
- **F-EQ-02 (odometer live only in the realism ruleset): RESOLVED.** Closed by `src/farmbench/engine/machinery-system.ts#applyMachineOdometer`.
- **planter stand/options and planter-opt: RESOLVED.** Closed by `src/farmbench/engine/crop-operations.ts#applyPlantCompletion reads the bound calibration stamp; 1 h calibration accrues as labour pay`.

## Finding count

Open: Critical 0 / High 0 / Medium 3 / Low 0 (3 total). Resolved: 5.
