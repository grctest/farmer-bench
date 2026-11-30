# Findings and fixes — Root storage cellar (renewed analysis, 2026-11-30 current-source trace)

All claims are **source-verified** against current `src/`; labels: **source-verified** (direct reads), **committed-artifact** (prior pack/CHANGELOG), **runtime-probed** (none), **historical** (prior audit text). Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. No live model provider, `bun test`, or full suite was run.

## Open findings

### RC-01 [Medium] build tool domain drift

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction.

**Exact fix:** Expose the construct tool in the correct domain/tool surface.

**Positive regression scenario:** The construct tool is provider-visible in the documented domain.

**Negative regression scenario:** No shadow registration or duplicate entry.

### RC-03 [Medium] cure timers are lot-day arithmetic

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/storage-logistics.ts#rootOccupancyCwt.

**Exact fix:** Derive cure timers from persisted lot-day state rather than a fixed arithmetic.

**Positive regression scenario:** Curing completes at the persisted lot-day threshold.

**Negative regression scenario:** A caller label cannot shorten the cure.

### RC-04 [Medium] failed-structure spoilage skips root stores

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_DAMAGE_FACTOR.

**Exact fix:** Apply failed-structure spoilage to root stores via the cold-store damage factor.

**Positive regression scenario:** A flooded/failed cellar spoils root lots.

**Negative regression scenario:** No root lot escapes the failed-structure loss.

## Resolved since the prior audit

- **COMMON-06 (buy_machine recommendationId absent from closed schema): RESOLVED.** Closed by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- **COMMON-08 (lay-up a silent Night no-op): RESOLVED.** Closed by `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`.
- **"invariants only at effect/tick boundaries": RESOLVED.** Closed by `src/farmbench/engine/state/invariants.ts#assertStateInvariants (invoked from src/farmbench/runner/dispatcher.ts)`.
- **F-EQ-02 (odometer live only in the realism ruleset): RESOLVED.** Closed by `src/farmbench/engine/machinery-system.ts#applyMachineOdometer`.
- **absent-root-helper claim: RESOLVED.** Closed by `src/farmbench/engine/storage-logistics.ts#rootOccupancyCwt / rootQuantityCwt / storageOverflowBu have live storage and observation callers`.

## Finding count

Open: Critical 0 / High 0 / Medium 3 / Low 0 (3 total). Resolved: 5.
