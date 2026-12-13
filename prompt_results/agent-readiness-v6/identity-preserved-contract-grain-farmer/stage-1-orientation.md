# Stage 1 - Orientation

Discovering programme documents, approved seed SKUs, premium/delivery terms, traps, field state and enabling tools. Evidence **source-verified**; runtime not re-probed.

Audit header: ruleset `realism_v1`, canonical standard opening, 365-day horizon, seed 1 designated, no run executed.

## Evidence matrix

| Tool / action | Registration | Availability | Handler behaviour | Evidence | Verdict |
| --- | --- | --- | --- | --- | --- |
| `get_specialty_terms` | `src/farmbench/tools/registry/markets-specialty.ts:765` (`markets`, phase `*`) | always advertised | Publishes the programme terms: premium, unit, documents, delivery slots/day, traps and obligations | `#specialtyMarketToolEntries`; `src/farmbench/engine/specialty-contracts.ts#specialtyProgrammeTerms` | Functional read |
| `get_crop_guide` | `src/farmbench/tools/registry/observability.ts#getCropGuide` (7.5, `*`) | always advertised | Catalog GDD stages, alias map, crop prose; mechanics only | `#getCropGuide` | Functional read |
| `get_input_market` | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` | always advertised | Catalog input prices and approved seed SKUs | `inputsToolEntries` | Functional read |
| `get_field_status` | `src/farmbench/tools/registry/observability.ts:500` (`observe`, `*`) | always advertised | Field stand, soil, history and identity state | `#observabilityToolEntries` | Functional read |
| `get_profit_levers` | `src/farmbench/tools/registry/profit-levers.ts:21` | always advertised | Lever list with prerequisite tools | `#profitLeversToolEntries` | Functional read |

## Notes

- All five are read-only and phase `*`, so an agent can ground itself before any contracting decision (source-verified).
- Terms are catalog/engine-derived; the tool does not expose a caller-set premium (source-verified).
- Reference guidance is not proof of this farm's economics; no profitability is inferred from the catalog.
