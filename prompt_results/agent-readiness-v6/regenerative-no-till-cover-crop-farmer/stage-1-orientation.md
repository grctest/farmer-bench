# Stage 1 - Orientation

Read-only grounding for the regenerative no-till persona: rotation, soil pH/N/P/K/water, tillage policy, cover status and input prerequisites. All rows **source-verified** by reading the entry and handler; runtime not re-probed.

Audit header: ruleset `realism_v1`, canonical standard opening, 365-day horizon, fixed seed 1 designated, no run executed.

## Evidence matrix

| Tool | Registration | Availability | Handler behaviour | Evidence | Verdict |
| --- | --- | --- | --- | --- | --- |
| `get_field_status` | `src/farmbench/tools/registry/observability.ts:500` (`observe`, phase `*`) | always advertised | Per-field status projection (stand, soil, history, work state) from engine state | `#observabilityToolEntries` | Functional read |
| `get_soil_status` | `observability.ts:2297` (`observe`, phase `*`) | always advertised | Soil pH, nutrients, water and amendment-relevant state from persisted field soil | `#observabilityToolEntries` | Functional read |
| `get_field_budget` | `src/farmbench/tools/registry/field-work.ts:1910` (`field_work`, phase `*`) | always advertised | Returns the plan's assumption-only enterprise budget plus `cropPlanLedgerVariance(plan, state)` for a field-year | `field-work.ts:1930`; `src/farmbench/engine/crop-plan.ts#cropPlanLedgerVariance` | Functional read; variance is incomplete - see F22-A |
| `get_crop_guide` | `src/farmbench/tools/registry/observability.ts#getCropGuide` (order 7.5, `observe`, phase `*`) | always advertised | Catalog-derived GDD targets/stages, stage alias map and per-crop prose; never settles a stage | `lat.md/tool-domains.md` (Crop guide aliases); `#getCropGuide` | Functional read |
| `get_intercrop_status` | `src/farmbench/tools/registry/intercropping.ts:135` (`field_work`, phase `*`) | always advertised | Reports standing companion/cover state, age, competition `intercropFactor` and quality factor | `src/farmbench/engine/intercropping.ts#intercropFactor` | Functional read |

## Observations

- All five are phase `'*'` and read-only, so orientation is available before any `M/A/E` action (source-verified).
- `get_field_budget` mixes engine truth (ledger variance) with caller-authored assumptions; `cropPlanBudget` labels the assumption part `assumptionOnly: true, basis: 'agent assumptions'`, which is the correct separation (source-verified).
- `get_intercrop_status` exposes the same `intercropFactor` that agronomy uses for quality, so the readout is not a separate convention (source-verified).
