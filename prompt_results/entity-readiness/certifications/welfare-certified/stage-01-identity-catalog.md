# Stage 1 — Identity and catalog (`welfare_certified`)

**Verdict: Fully functional (source-verified).**

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Catalog row | `catalog/data/certifications/certifications.json:62-74` | committed-artifact | welfare, 1 year, 8%, 1,500¢/acre, 1 record, 20% audit |
| Reachability | `certifications.ts#certificationUnreachableThisRun:176-181` | source-verified | true for all days 1–365 |
| Agent exposure | `registry/certification.ts#get_certifications:340-439` | source-verified | `reachableThisRun:false` disclosed |
| Category gate | `certifications.ts#certificationPracticeReady:329-338` | source-verified | welfare requires herds meeting `farmMeetsWelfareStandard` |

## Complete trace

Catalog → `get_certifications.availablePrograms` with reachability flag. No runtime probe. The 1-year term is deliberately not in-year reachable despite the prompt premise (CER-09).
