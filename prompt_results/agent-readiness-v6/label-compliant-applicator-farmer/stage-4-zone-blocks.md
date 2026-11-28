# Stage 4: zone blocks

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Zoned spray refuses on legal-mirror cuts | `spray_field` (`zones`/`zoneId`, `realism_v1`) | `createSprayWorkOrder` calls `checkZoneSprayBlocks` when `rulesetId==='realism_v1'` and zones present | Returns `LABEL_VIOLATION` with per-zone blocks | n/a | No mutation on block | `blocks` detail per zone | n/a | registry-work-orders.ts:1617-1642 | source-verified |
| Creation and activation use the same legal mirror | `spray_field`, `activate_work_order` | Both invoke the label checker with derived `legal` | Activation re-checks REI stamp via `reiEntryBlocked` | scheduler activation | `field.rei`, zone spray state | blocks carry zone id | n/a | registry-work-order-activation.ts:746-747 | source-verified |
| Per-zone annual-rate state is consumed | `spray_field` | `zoneSpray[].sprayRateByProduct` read by zone checker | Annual rate feeds `ANNUAL_RATE` reason | n/a | per-zone annual state | warnings for priced cuts | priced at commit | work-order-label-checks.ts:471-473 | source-verified |
| Zone-acre seam precedence is ambiguous | `spray_field` with shared zone id | `resolveZoneRequest` checks `field.zones` before `managementZones` | Books `field.zones` acres | n/a | acres committed on order | read tool may show other seam | rate × acres mispriced | registry-work-order-zones.ts:71-78 | source-verified |

## Complete source trace

`createSprayWorkOrder` resolves zones through `acresForZoneCreate` -> `resolveZoneRequest`, then, under `realism_v1`, calls `checkZoneSprayBlocks` with the same `legal` context used by the standard path. Legal-mirror cuts refuse per zone; off-label rates stay on the priced BOOK path. Activation re-checks an active REI stamp (`reiEntryBlocked`) before execution. The acre lookup prefers `field.zones` over `field.managementZones` when an id exists in both (L-04), so the booked acreage can diverge from the observed seam.

## Stage findings

- L-04: shared zone id resolves the realism-seam acreage first.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
