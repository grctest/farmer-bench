# Stage 1 — Identity and catalog (`grass_fed`)

**Verdict: Fully functional (source-verified).**

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Catalog row | `catalog/data/certifications/certifications.json:75-87` | committed-artifact | grass_fed, 1 year, 10%, 1,200¢/acre, 1 record, 20% audit |
| Reachability | `certifications.ts#certificationUnreachableThisRun:176-181` | source-verified | true for all days 1–365 |
| Agent exposure | `registry/certification.ts#get_certifications:340-439` | source-verified | `reachableThisRun:false` disclosed |
| Category gate | `certifications.ts#certificationPracticeReady:339-354` | source-verified | requires range housing, forage fields, or forage crop stand |

## Complete trace

Catalog → `get_certifications.availablePrograms`. No runtime probe; 1-year unreachable term is CER-11.
