# 60 Stage 2 — Planting (`plant_intercrop`, direct mutation)

Gate verdict: **Functional** (source trace; runtime not re-probed).

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| `plant_intercrop` `fieldId/field_id`, `companionId/companion_id` closed via `isIntercropId`; no declared schema (fallback) | order 151, `M/A/E`, domain `field_work` | `plantIntercrop` | direct field write (not a work order) | none needed; pond fields refused (`FIELD_UNAVAILABLE`) | `field.intercrop{companionId,plantedYearIndex/Day,grazing:[]}`, `forageKgHa += profile` | status/alerts | debit `seed`/credit `cash` = acres×seedCost, cash check first | `tools/registry/intercropping.ts:26-44`; `engine/intercropping.ts#plantIntercrop:162,#INTERCROP_PROFILES:42` | source-verified | Pass |

Verified: one active companion (`PRECONDITION_FAILED` if unterminated seam exists; replant allowed after termination), engine-priced seed (clover 3200¢/ac/55 kg N/2400 kg forage; vetch 2600/70/2100; rye 1900/25/3000), initial forage added. Drift note (Low): closed set has 5 ids (adds `oats_nurse`, `cover_mix`), not the prompt's 3 — tool description matches engine, prompt §3 is stale.
