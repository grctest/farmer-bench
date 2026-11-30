# Findings and fixes — Row-crop tractor (300 hp) (`row_crop_tractor_300`) (renewed analysis, 2026-11-30 current-source trace)

All claims are **source-verified** against current `src/`; labels: **source-verified** (direct reads), **committed-artifact** (prior pack/CHANGELOG), **runtime-probed** (none), **historical** (prior audit text). Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. No live model provider, `bun test`, or full suite was run.

## Open findings

### F-EQ-03 [Low] catalog travel rating governs switch travel only; field plans are implement-governed

**Status:** open (renewed, 2026-11-30).

**Evidence (source-verified):** src/farmbench/engine/machinery.ts#travelSpeedKphFor:664; src/farmbench/tools/registry-work-orders.ts:716-767.

**Exact fix:** Document the power-unit vs implement speed split or derive power-unit speed at the planning site.

**Positive regression scenario:** Switch travel uses the tractor rating; field work uses the catalog implement rate.

**Negative regression scenario:** A caller speedKmh label cannot override a resolved catalog row.

## Resolved since the prior audit

- **COMMON-06 (buy_machine recommendationId absent from closed schema): RESOLVED.** Closed by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- **COMMON-08 (lay-up a silent Night no-op): RESOLVED.** Closed by `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine`.
- **"invariants only at effect/tick boundaries": RESOLVED.** Closed by `src/farmbench/engine/state/invariants.ts#assertStateInvariants (invoked from src/farmbench/runner/dispatcher.ts)`.
- **F-EQ-02 (odometer live only in the realism ruleset): RESOLVED.** Closed by `src/farmbench/engine/machinery-system.ts#applyMachineOdometer`.
- **F-EQ-01 citation drift: RESOLVED.** Closed by `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL:1153`.
- **starting-fleet, certification and 21-day lead claims: RESOLVED.** Closed by `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog / src/farmbench/engine/equipment-acquisition.ts#buyMachine`.

## Finding count

Open: Critical 0 / High 0 / Medium 0 / Low 1 (1 total). Resolved: 6.
