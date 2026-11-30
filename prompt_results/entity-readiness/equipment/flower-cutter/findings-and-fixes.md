# Findings and fixes — `flower_cutter` (renewed analysis, 2026-11-30 current-source trace)

All claims are **source-verified** against current `src/`; labels: **source-verified** (direct reads), **committed-artifact** (prior pack/CHANGELOG), **runtime-probed** (none), **historical** (prior audit text). Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. No live model provider, `bun test`, or full suite was run.

## Open findings

### FC-01 [High] cut_flowers is not a schedulable work-order operation or specialty

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/tools/registry-work-orders.ts / src/farmbench/engine/crop-operations.ts.

**Exact fix:** Register cut_flowers as a schedulable work-order operation/specialty wired to the flower completion authority.

**Positive regression scenario:** A cut_flowers work order schedules, consumes the cutter and settles graded flower inventory.

**Negative regression scenario:** An unsupported operation is refused with a specific code and no state change.

### FC-04 [Medium] no flower-specific cut-height/blade calibration with a live grade consequence

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/crop-operations.ts.

**Exact fix:** Add a cut-height/blade calibration kind with a persisted grade consequence.

**Positive regression scenario:** An overdue blade calibration degrades graded flower value.

**Negative regression scenario:** A caller label cannot override the persisted calibration stamp.

## Resolved since the prior audit

- **COMMON-06 (buy_machine recommendationId absent from closed schema): RESOLVED.** Closed by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- **COMMON-08 (lay-up a silent Night no-op): RESOLVED.** Closed by `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`.
- **"invariants only at effect/tick boundaries": RESOLVED.** Closed by `src/farmbench/engine/state/invariants.ts#assertStateInvariants (invoked from src/farmbench/runner/dispatcher.ts)`.
- **F-EQ-02 (odometer live only in the realism ruleset): RESOLVED.** Closed by `src/farmbench/engine/machinery-system.ts#applyMachineOdometer`.
- **stale Critical-absence premise: RESOLVED.** Closed by `src/farmbench/catalog/data/equipment.json has a single flower_cutter entry with [cut_flowers, sunflower_flowers] scope; src/farmbench/engine/crop-operations.ts crop-scope gate is live`.
- **FLOWER_COOLER_CAPITAL_CENTS: RESOLVED.** Closed by `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS re-exported by infrastructure-service.ts`.

## Finding count

Open: Critical 0 / High 1 / Medium 1 / Low 0 (2 total). Resolved: 6.
