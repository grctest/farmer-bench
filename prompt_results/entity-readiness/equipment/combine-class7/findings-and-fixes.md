# Findings and fixes — Combine (used class 7) (`combine_class7`) (renewed analysis, 2026-11-30 current-source trace)

All claims are **source-verified** against current `src/`; labels: **source-verified** (direct reads), **committed-artifact** (prior pack/CHANGELOG), **runtime-probed** (none), **historical** (prior audit text). Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. No live model provider, `bun test`, or full suite was run.

## Open findings

### CAP-OBS [Medium] advertised working width/capacity absent from public catalog projection

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/tools/registry/machinery.ts:678 (equipmentCatalog workingWidthM).

**Exact fix:** Extend the equipmentCatalog projection at machinery.ts:678 to publish working_width_m/acres-per-hour for this id (fall back to the catalog row).

**Positive regression scenario:** A provider sees a finite workingWidthM for the entity and work-order planning (registry-work-orders.ts:716-767) resolves the same catalog rate.

**Negative regression scenario:** A missing/zero catalog width yields null without a crash and no caller-supplied width can be forced into state.

### COMMON-01 [Medium] a second purchase of the same equipment id is not refused

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/machinery.ts#duplicateEquipmentAcquisition:601 (called :943/:1721).

**Exact fix:** Refuse a duplicate acquisition in both buy and lease handlers via duplicateEquipmentAcquisition with a specific, non-destructive code.

**Positive regression scenario:** A first acquisition succeeds; a second buy/lease of the same id is refused with no cash or inventory change.

**Negative regression scenario:** Buying a different id still succeeds and a refused duplicate leaves state byte-identical.

### F-EQ-01 [Low] diesel quote citation drift from fuel-pricing.ts

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL:1153.

**Exact fix:** Correct the citation to machinery.ts#dieselQuoteCentsPerL.

**Positive regression scenario:** Symbol lookup resolves at the cited path.

**Negative regression scenario:** No second price implementation appears.

## Resolved since the prior audit

- **COMMON-06 (buy_machine recommendationId absent from closed schema): RESOLVED.** Closed by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- **COMMON-08 (lay-up a silent Night no-op): RESOLVED.** Closed by `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`.
- **"invariants only at effect/tick boundaries": RESOLVED.** Closed by `src/farmbench/engine/state/invariants.ts#assertStateInvariants (invoked from src/farmbench/runner/dispatcher.ts)`.
- **F-EQ-02 (odometer live only in the realism ruleset): RESOLVED.** Closed by `src/farmbench/engine/machinery-system.ts#applyMachineOdometer`.
- **rotor-loss / cracked-grain / header-mismatch notice-only: RESOLVED.** Closed by `src/farmbench/engine/machinery-system.ts#applyCombineLoss + src/farmbench/engine/harvest.ts#headerMismatchOutcome`.

## Finding count

Open: Critical 0 / High 0 / Medium 2 / Low 1 (3 total). Resolved: 5.
