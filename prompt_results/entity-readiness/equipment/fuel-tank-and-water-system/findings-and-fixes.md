# Findings and fixes — `fuel_tank` / `water_system` (renewed analysis, 2026-11-30 current-source trace)

All claims are **source-verified** against current `src/`; labels: **source-verified** (direct reads), **committed-artifact** (prior pack/CHANGELOG), **runtime-probed** (none), **historical** (prior audit text). Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. No live model provider, `bun test`, or full suite was run.

## Open findings

### FW-02 [Medium] water status live in livestock paths but not a dedicated farmstead-water seam

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/observe.ts#buildObservation.

**Exact fix:** Publish a dedicated farmstead-water observation in buildObservation.

**Positive regression scenario:** The water tool exposes persisted farmstead litres/status.

**Negative regression scenario:** A caller label cannot fabricate water state.

### FW-03 [Medium] freeze-refusal authority lives in livestock-reserves.ts, not water-operations.ts

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/water-operations.ts#frostHarvestGateForField.

**Exact fix:** Cite or re-export the freeze-refusal authority from water-operations.ts.

**Positive regression scenario:** A freeze refusal resolves at the cited path.

**Negative regression scenario:** No duplicate freeze rule appears.

### FW-05 [Medium] published resale anchor is not the cash realisation

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/machinery.ts#resaleValueAtCondition / #auctionSettlement.

**Exact fix:** Reconcile published anchor with engine-derived cash realisation.

**Positive regression scenario:** Realised cash matches settled NAV once.

**Negative regression scenario:** No buyer price changes the realisation.

### FW-04 [Low] repairStructureToolEntries is a filter alias, not a separate registration

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/tools/registry/machinery-repair.ts#repairStructureToolEntry.

**Exact fix:** Document the alias or register a dedicated tool.

**Positive regression scenario:** Structure repair is provider-visible once.

**Negative regression scenario:** No duplicate/shadow registration.

## Resolved since the prior audit

- **COMMON-06 (buy_machine recommendationId absent from closed schema): RESOLVED.** Closed by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- **COMMON-08 (lay-up a silent Night no-op): RESOLVED.** Closed by `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`.
- **"invariants only at effect/tick boundaries": RESOLVED.** Closed by `src/farmbench/engine/state/invariants.ts#assertStateInvariants (invoked from src/farmbench/runner/dispatcher.ts)`.
- **F-EQ-02 (odometer live only in the realism ruleset): RESOLVED.** Closed by `src/farmbench/engine/machinery-system.ts#applyMachineOdometer`.
- **absent-symbol claims: RESOLVED.** Closed by `src/farmbench/engine/machinery.ts#scheduleFuelDelivery / #dieselQuoteCentsPerL / #FUEL_TANK_RESERVE_L = 5 all have live callers`.

## Finding count

Open: Critical 0 / High 0 / Medium 3 / Low 1 (4 total). Resolved: 5.
