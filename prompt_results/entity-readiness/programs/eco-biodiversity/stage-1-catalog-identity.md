# Stage 1: Catalog identity

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | Row `eco-biodiversity`: `kind: biodiversity`, practice `habitat_strip`, crops corn/soybean/pumpkin/alfalfa, 5 contract years, `remote_sensing` measurement, `third_party` verification, 5 permanence years, 400c/acre fee, 2,200c per `habitat-acre-year` | `src/farmbench/catalog/data/ecosystem-markets/programs.json:40-55` |
| Reachable | Read from the catalog bundle | `advanced-systems.ts:2004`, `:2153` |
| Executed | Pure eligibility check | `ecosystem-markets.ts:107-118` |
| Effective | Mismatched practice/crop throws | `ecosystem-markets.ts:155-159` |
| Observable | Record echoes program, practice and `habitat-acre-year` unit | `advanced-systems.ts:2113-2118` |
| Settled | Fee posts at enrollment | `advanced-systems.ts:2079-2098` |
| Repeatable | Closed hashed catalog | `lat.md/catalog.md#Catalog bundle` |

## Trace and notes

- Unit `habitat-acre-year` is carried as `creditUnit` (`ecosystem-markets.ts:177-178`, `:453`); the per-acre rate is 1 unit/acre-year (`ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR`, `:145`).
- Measurement `remote_sensing` drives `ecosystemEvidenceKind` to `remote_sensing` (`:324-330`), whose evidence is only advisory in stage 4.

Findings: none.
