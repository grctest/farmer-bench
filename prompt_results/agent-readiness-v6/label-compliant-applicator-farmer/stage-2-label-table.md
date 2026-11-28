# Stage 2: label table

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Every catalog crop-protection SKU has a coherent label | `get_crop_protection_label` | Published read-only | n/a | n/a | catalog label table | warnings at booking | priced violation on non-blocking cuts | application-constraints.ts#CROP_PROTECTION_LABELS | source-verified |
| Stage ladder and refusal reasons computed by one checker | n/a (engine helper) | `checkApplicationLabel` defined once; live callers | `applySprayLabelChecks` merges first refusal into a full reason scan | n/a | `recordViolation` per mapped cut | Warning strings in result | compliance violation seam | checkApplicationLabel, applicationViolationReasons | source-verified |
| Descriptive notes cannot override engine rules | `spray_field` | Booker resolves product from catalog then engine label | Engine label authoritative for rate/crop/stage | n/a | violations persisted | `UNLABELLED_PRODUCT` warning for unmapped SKU | n/a | work-order-label-checks.ts:112-134 | source-verified |
| Taxonomy is five reasons, not four | `get_crop_protection_label` | reason set published via checker | n/a | n/a | n/a | n/a | n/a | work-order-label-checks.ts:276-283 | source-verified |

## Complete source trace

`protectionProductLabel` builds the effective label from the engine table plus any field-specific plant-back requirement. `checkApplicationLabel` returns the first refusal; `applicationViolationReasons` returns the full scan; `applySprayLabelChecks` merges both and records a `recordViolation` for each mapped cut, so descriptive catalog notes cannot waive an engine rule. An unmapped crop-protection SKU produces `UNLABELLED_PRODUCT` with the `spray_field` enabling hint rather than a silent pass. The published blocking set is `PHI/REI/PLANT_BACK/BUFFER/CROP_UNLABELED`; the stale four-reason taxonomy in older reports is Low finding L-05.

## Stage findings

- L-05: taxonomy drift — source publishes five blocking reasons; older reports quote four.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
