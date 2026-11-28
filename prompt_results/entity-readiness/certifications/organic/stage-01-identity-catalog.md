# Stage 1 — Identity and catalog (`organic`)

**Verdict: Fully functional (source-verified).** The catalog profile and its 365-day unreachability are honestly exposed.

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Catalog row | `catalog/data/certifications/certifications.json:4-32` | committed-artifact | `organic`, 3 transition years, 18% premium, 3,000¢/acre, 1 record, 25% audit |
| Engine definition authority | `beneficials` n/a; `certifications.ts#ORGANIC_TRANSITIONAL_DEFINITION:29-41`, `#certificationsWithTransitional:164-173` | source-verified | catalogue is authority; transitional appended only if absent (no shadow duplicate) |
| Reachability predicate | `certifications.ts#certificationUnreachableThisRun:176-181` | source-verified | `3×365 > 365−day` → true for days 1–365 |
| Agent exposure | `registry/certification.ts#get_certifications:340-439` | source-verified | `availablePrograms[]` with `reachableThisRun`, premium, fee, audit %, record requirement |

## Complete trace

Catalog row → loader → `definitionsFrom(context)` (`certification.ts:32-38`) → `certificationsWithTransitional` → `get_certifications.availablePrograms`. Honest disclosure: `reachableThisRun:false` and `apply_certification` `CONFIRM_REQUIRED` (stage 2). No runtime probe.

**Reclassified:** stale "organic 18% premium cannot fire" is a verified design fact, not a defect — the prompt itself states organic is unreachable in 365 days and requires honesty, which the source provides.
