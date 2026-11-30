# Findings and fixes — Second grain truck (`grain_truck_second`) (renewed analysis, 2026-11-30 current-source trace)

All claims are **source-verified** against current `src/`; labels: **source-verified** (direct reads), **committed-artifact** (prior pack/CHANGELOG), **runtime-probed** (none), **historical** (prior audit text). Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. No live model provider, `bun test`, or full suite was run.

## Open findings

### dist-fuel [Medium] full one-way distance per load; two trucks double-charge

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/machinery.ts#machineFuelBurnL / src/farmbench/engine/storage-logistics.ts.

**Exact fix:** Charge distance once per haul cycle per machine and prevent stacked double-charging across both trucks.

**Positive regression scenario:** Each truck debits its own correct haul burn without stacking.

**Negative regression scenario:** A shared haul cannot double-debit distance for both trucks.

### payload-weight [Low] 56 lb/bu default payload weight is hardcoded

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop.

**Exact fix:** Use the published test-weight band for the crop.

**Positive regression scenario:** Payload uses the crop test weight.

**Negative regression scenario:** A caller weight cannot overweight the truck.

## Resolved since the prior audit

- **COMMON-06 (buy_machine recommendationId absent from closed schema): RESOLVED.** Closed by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- **COMMON-08 (lay-up a silent Night no-op): RESOLVED.** Closed by `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`.
- **"invariants only at effect/tick boundaries": RESOLVED.** Closed by `src/farmbench/engine/state/invariants.ts#assertStateInvariants (invoked from src/farmbench/runner/dispatcher.ts)`.
- **F-EQ-02 (odometer live only in the realism ruleset): RESOLVED.** Closed by `src/farmbench/engine/machinery-system.ts#applyMachineOdometer`.
- **truck-tank, config-obs, odom-drift: RESOLVED.** Closed by `src/farmbench/catalog/equipment.ts fuel stamp; machinery.ts status map; machinery-system.ts#applyMachineOdometer`.

## Finding count

Open: Critical 0 / High 0 / Medium 1 / Low 1 (2 total). Resolved: 5.
