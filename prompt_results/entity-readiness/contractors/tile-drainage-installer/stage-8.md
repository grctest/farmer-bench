# Stage 8 — Interaction with fields, herds, machines and staff

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Booking consumes a real field; completion changes only that field's drainage | `machinery.ts:2700-2701` pattern, `2866`; `coop-system.ts:669-675` | source-verified | Present |
| Crew-days substitute without double-counting labour | `machinery.ts:2955-2957,3041-3043` | source-verified | Present |
| No-till conservation rules respected | `machinery.ts:2110-2121` checks `service==='till'` only | source-verified | **Not applied to `tiling`** |
| Distinct from `till`, `plant`, `combine_harvest` | service id + branch order | source-verified | Distinct ids |

## Trace
`contractorTileInstallEffect` maps only the named field (`coop-system.ts:669-675`); no herd/machine/apiary state is written. The contractor job reports zero owned-machine wear/fuel (`machinery.ts:3041-3043`). `tillageSystemForbids(field,'till')` is checked only for `service==='till'` (`machinery.ts:2110-2121`), not for `tiling`, and trafficability likewise (`2122-2136`). A no-till field can therefore receive a tile install without the tillage-system conflict that the generic `till` service would face. This is consistent with tiling being a distinct service but is a gap if the prompt expects no-till rules to be respected (TD-03).

## Verdict
**Partially functional** — field isolation and no double-counting are source-verified; no-till/trafficability checks do not cover tiling.
