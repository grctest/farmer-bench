# Findings and fixes — Mechanical weeder (renewed analysis, 2026-11-30 current-source trace)

All claims are **source-verified** against current `src/`; labels: **source-verified** (direct reads), **committed-artifact** (prior pack/CHANGELOG), **runtime-probed** (none), **historical** (prior audit text). Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. No live model provider, `bun test`, or full suite was run.

## Open findings

### WEED-01 [Medium] mechanical weeding does not move a persisted herbicide-resistance state

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/pests.ts#weedSpeciesTreatmentChargeCents.

**Exact fix:** Apply a persisted resistance decrement/charge at the weeding completion authority.

**Positive regression scenario:** A weeding pass persists a resistance change and a treatment charge.

**Negative regression scenario:** A caller label cannot fabricate resistance relief.

### HOE-01 [Medium] row-spacing/canopy refusals are penalties at settlement, not activation gates

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion.

**Exact fix:** Move HOE_NON_ROW_CROP-style row/canopy checks to activation as hard refusals.

**Positive regression scenario:** Misaligned rows/closed canopy are refused before hours are spent.

**Negative regression scenario:** A refused order rolls back without consuming cash/inventory.

## Resolved since the prior audit

- **COMMON-06 (buy_machine recommendationId absent from closed schema): RESOLVED.** Closed by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- **COMMON-08 (lay-up a silent Night no-op): RESOLVED.** Closed by `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`.
- **"invariants only at effect/tick boundaries": RESOLVED.** Closed by `src/farmbench/engine/state/invariants.ts#assertStateInvariants (invoked from src/farmbench/runner/dispatcher.ts)`.
- **F-EQ-02 (odometer live only in the realism ruleset): RESOLVED.** Closed by `src/farmbench/engine/machinery-system.ts#applyMachineOdometer`.
- **weed-activation gates: RESOLVED.** Closed by `src/farmbench/engine/crop-operations.ts (HOE_NON_ROW_CROP, WEED_PRESSURE_BELOW_THRESHOLD, WEED_TOO_LARGE_FOR_MECHANICAL)`.

## Finding count

Open: Critical 0 / High 0 / Medium 2 / Low 0 (2 total). Resolved: 5.
