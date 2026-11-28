# Stage 1 — Identity and catalog (`local_csa`)

**Verdict: Fully functional (source-verified).**

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Catalog row | `catalog/data/certifications/certifications.json:88-110` | committed-artifact | local_csa, 0 years, 12%, 800¢/acre, 1 record, 10% audit |
| Restricted outlet | `catalog/data/markets/markets.json:123-145` | committed-artifact | `food_hub` (direct) `requires_certification: "local_csa"`; no other channel declares one |
| Reachability | `certifications.ts#certificationUnreachableThisRun:176-181` | source-verified | false at day 1 |
| Agent exposure | `registry/certification.ts#get_certifications:340-439` | source-verified | terms + `reachableThisRun` published |

## Complete trace

Catalog rows → `get_certifications` and `sell_direct` channel lookup (`market-channels.ts:385`). No runtime probe.
