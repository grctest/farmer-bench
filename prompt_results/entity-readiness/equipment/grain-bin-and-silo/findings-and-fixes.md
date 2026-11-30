# Findings and fixes — Grain bin (hopper) / silo (renewed analysis, 2026-11-30 current-source trace)

All claims are **source-verified** against current `src/`; labels: **source-verified** (direct reads), **committed-artifact** (prior pack/CHANGELOG), **runtime-probed** (none), **historical** (prior audit text). Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. No live model provider, `bun test`, or full suite was run.

## Open findings

### GB-02 [Medium] fixed 25 C silo-heating assumption

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C.

**Exact fix:** Use the drying ceiling and persisted air temp for silo heating.

**Positive regression scenario:** Heating respects MAX_DRYING_AIR_TEMP_C and graded quality.

**Negative regression scenario:** A caller temperature cannot exceed the ceiling.

### GB-03 [Medium] published resale anchor is not the cash realisation

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/machinery.ts#resaleValueAtCondition / #auctionSettlement.

**Exact fix:** Reconcile the published anchor with the engine-derived cash realisation.

**Positive regression scenario:** The realised cash matches the settled NAV once.

**Negative regression scenario:** No buyer-supplied price changes the realisation.

## Resolved since the prior audit

- **COMMON-06 (buy_machine recommendationId absent from closed schema): RESOLVED.** Closed by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- **COMMON-08 (lay-up a silent Night no-op): RESOLVED.** Closed by `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`.
- **"invariants only at effect/tick boundaries": RESOLVED.** Closed by `src/farmbench/engine/state/invariants.ts#assertStateInvariants (invoked from src/farmbench/runner/dispatcher.ts)`.
- **F-EQ-02 (odometer live only in the realism ruleset): RESOLVED.** Closed by `src/farmbench/engine/machinery-system.ts#applyMachineOdometer`.
- **dormant-helper and absent-repair-tool claims: RESOLVED.** Closed by `src/farmbench/engine/drying.ts (binEntryAllowed/mycotoxinRiskIndex live callers) + src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntries`.

## Finding count

Open: Critical 0 / High 0 / Medium 2 / Low 0 (2 total). Resolved: 5.
