# Stage 1 — Identity and catalog (`organic_transitional`)

**Verdict: Fully functional (source-verified).** The engine-only reachable organic entry is catalog-backed and disclosed as the one-season organic option.

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Catalog row | `catalog/data/certifications/certifications.json:34-61` | committed-artifact | `organic_transitional`, 0 years, 9%, 1,500¢/acre, 2 records, 35% audit |
| Engine definition | `certifications.ts#ORGANIC_TRANSITIONAL_DEFINITION:29-41` | source-verified | identical terms; used as fallback |
| Only reachable organic id | `certifications.ts#certificationUnreachableThisRun:176-181` + catalog | source-verified | organic (3y), welfare (1y), grass_fed (1y) all unreachable; transitional (0y) reachable |
| Agent exposure | `registry/certification.ts#get_certifications:340-439` | source-verified | `availablePrograms[]` with terms and `reachableThisRun` |

## Complete trace

Catalog → `definitionsFrom` (`certification.ts:32-38`) → `certificationsWithTransitional` (dedupe) → `get_certifications`. No runtime probe.
