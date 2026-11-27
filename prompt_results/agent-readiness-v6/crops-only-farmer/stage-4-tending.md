# Stage 4 — Tending

**Question:** Do scouting, pest/disease pressure, label/REI gates, weather windows, water ops, tillage, termination and cover crops change soil/crop state with recoverable blocked work?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| Spray label and REI gates are published and enforced | `src/farmbench/tools/registry/w3-read-tools.ts#get_crop_protection_label`; `engine/application-constraints.ts#checkApplicationLabel` | source-verified | Pass |
| Spray resistance is published once from state | `lat.md/v6-remediation.md`: per-mode resistance from `engine/agronomy.ts` feeds `sprayThresholdBlock` and scouting advice | source-verified | Pass |
| Weather work-window gating | `engine/field-weather.ts` / `engine/work-windows.ts` consumed by scheduler | source-verified | Pass |
| `manage_water_ops`, `set_tillage_system`, `terminate_crop` registered | `tools/registry/water.ts`, `tools/registry/field-work.ts` | source-verified | Pass |
| Water date invariant is satisfied after irrigation | `engine/water-rights.ts` writes `lastIrrigationDay` (v2 fix in `agent-readiness.md`) | source-verified | Pass |
| Tillage strategies affect soil | `engine/soil.ts` / `engine/crop-operations.ts#tillWeedMultiplier` line 1198 | source-verified | Pass |
| Zone termination fans out on zoned fields | `tools/registry-work-orders.ts` zoned terminate builder (`tool-plumbing.md`) | source-verified | Pass |

## Trace

- **Tools/actions:** `scout_field`, `soil_test`, `spray_field`, `fertilise_field`, `apply_lime`, `irrigate_field`, `manage_water_ops`, `set_tillage_system`, `terminate_crop`, cover-crop/soil-amendment tools.
- **Handler:** scouting/soil-test are direct sampled actions with owner-time/cash costs; spray/fertilize orders work through the scheduler and label gates.
- **Engine mutation:** pest pressure/disease records, chemical application records, soil pH/nutrients/compaction, crop stage effects, zone termination rows.
- **Night caller:** work-window and chemical-state checks at scheduler dispatch; `assertFieldChemicalState` at commit (`engine/state/invariants.ts:487`).
- **Observation:** `get_crop_protection_label`, scouting reports, alerts with enabling tools; blocked work stays recoverable (resume conditions).
- **Ledger/NAV:** chemical and labor costs post once; yield effects reach scored crop value.

## What works

Label/REI and resistance are state-derived and surfaced before spraying; blocked work does not silently charge and forget. The water-date blocker documented in older audits is closed in current source (`lastIrrigationDay` written). Zoned termination fans out per zone rather than refusing a whole-field verb.

## What is broken or missing

Scouting pressure is partly advisory: some pest/disease helpers are stored but never read by production or settlement, a cross-persona gap noted in `lat.md/agent-readiness.md`. On `standard`, zone-aware operations are inactive, so a strict crops-only agent cannot exploit per-zone targeting. Soil-test latency is a real 1–3 business-day wait that must be planned around.

## Fix

Publish a `tendingDecisions` view that marks each pressure signal as `priced` or `advisory` and names the enabling tool only for priced signals; add `resultDueDay` to `soil_test` output.

## Regression scenarios

- **Positive:** a spray order inside the label window and with adequate REI clears and changes pest pressure at completion.
- **Negative:** a spray order outside the label window returns a specific code with `enablingTool: get_crop_protection_label` and no charge.
