# Stage 1 - Orientation

Verdict: **Fully functional**.

Goal: discover programme documents, approved seed SKUs, premium/delivery terms, traps, field state and enabling tools, without treating reference guidance as this farm's economics.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Specialty terms | `get_specialty_terms` (`src/farmbench/tools/registry/markets-specialty.ts:765`), phase `'*'` | source-verified |
| Crop guide | `get_crop_guide` (`src/farmbench/tools/registry/observability.ts`) with stage aliases | source-verified |
| Input market | `get_input_market` (`inputs.ts`) with supplier multiplier and refuge terms | source-verified |
| Field status | `get_field_status` (stand, rotation, protein-relevant stage) | source-verified |
| Levers | `get_profit_levers` (`profit-opportunities.ts`) | source-verified |
| Programme binding | `programmeIdForContract` (`src/farmbench/engine/specialty-contracts.ts:594`) and `seedSkuGateMet` (`:617`) | source-verified |
| Traps disclosed | malting protein band, off-type tolerance, refuge share, saved-trait fine via `stewardshipAudit` (`:396`) | source-verified |

Read-only stage.

No findings at this stage.
