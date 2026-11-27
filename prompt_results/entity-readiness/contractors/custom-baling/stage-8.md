# Stage 8 — Interaction with fields, herds, machines and staff

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Booking consumes a real field but does not change crop/soil | `machinery.ts:2404-2442`; `coop-system.ts:743-749` | source-verified | Present |
| Hired `bale_straw` crew-days substitute without double-counting | `machinery.ts:2955-2957,3041-3043` | source-verified | Present |
| Feed quality / stored feed affected only by farmer curing/storage | prompt vs `forage.ts:651-695` (hired bale creates feed with quality factors) | source-verified | **Divergence** |
| Distinct from `hauling`, `trucking`, `combine_harvest`, `till` | service id + `opMap` | source-verified | Distinct ids |

## Trace
A booked hire writes only a scheduled item (`machinery.ts:2404-2442`) with `effectKind:'recorded_only'`; the field is untouched at Night (`coop-system.ts:743-749`). An immediate hire with a windrow creates a forage lot on the named field through `applyForageWorkOrderCompletion` (`machinery.ts:2752-2800`; `forage.ts:993-1001`), so feed inventory *is* affected by the service — though quantity and quality derive from the windrow's state (`forage.ts:682-695`), not from a caller label. Livestock FCR reads stored feed quality through the forage/livestock seams; no direct herd mutation occurs in the contractor branch. Crew-days are reported with zero owned-machine wear/fuel (`machinery.ts:3041-3043`).

## Verdict
**Partially functional** — field isolation and no double-counting are real; feed creation on the immediate path contradicts "recorded only".
