# Findings and fixes — Row hoe (renewed analysis, 2026-11-30 current-source trace)

All claims are **source-verified** against current `src/`; labels: **source-verified** (direct reads), **committed-artifact** (prior pack/CHANGELOG), **runtime-probed** (none), **historical** (prior audit text). Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. No live model provider, `bun test`, or full suite was run.

## Open findings

### HOE-01 [Medium] misaligned rows and closed canopy penalised at settlement, not refused at activation

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion.

**Exact fix:** Move row-spacing/canopy checks to activation as hard refusals.

**Positive regression scenario:** Bad row/canopy state is refused before work.

**Negative regression scenario:** A refused order rolls back without consuming hours/cash.

### WEED-01 [Medium] no persisted herbicide-resistance change

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/pests.ts#weedSpeciesTreatmentChargeCents.

**Exact fix:** Persist a resistance change at hoe completion.

**Positive regression scenario:** A hoe pass persists the resistance change and charge.

**Negative regression scenario:** A caller label cannot fabricate resistance relief.

## Resolved since the prior audit

- **COMMON-06 (buy_machine recommendationId absent from closed schema): RESOLVED.** Closed by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- **COMMON-08 (lay-up a silent Night no-op): RESOLVED.** Closed by `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`.
- **"invariants only at effect/tick boundaries": RESOLVED.** Closed by `src/farmbench/engine/state/invariants.ts#assertStateInvariants (invoked from src/farmbench/runner/dispatcher.ts)`.
- **F-EQ-02 (odometer live only in the realism ruleset): RESOLVED.** Closed by `src/farmbench/engine/machinery-system.ts#applyMachineOdometer`.
- **COMMON-03 alias, post-call invariants and activation gates: RESOLVED.** Closed by `src/farmbench/tools/registry-work-orders.ts + src/farmbench/engine/state/invariants.ts#assertStateInvariants + crop-operations.ts gates`.

## Finding count

Open: Critical 0 / High 0 / Medium 2 / Low 0 (2 total). Resolved: 5.
