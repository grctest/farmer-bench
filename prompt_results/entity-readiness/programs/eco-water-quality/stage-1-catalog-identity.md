# Stage 1: Catalog identity

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | Row `eco-water-quality`: `kind: water_quality`, practice `nutrient_management`, crops corn/soybean/winter_wheat/oats, 3 contract years, `soil_test` measurement, `registry` verification, 3 permanence years, 250c/acre fee, 900c per `lb-N-reduced` | `src/farmbench/catalog/data/ecosystem-markets/programs.json:22-38` |
| Reachable | Read from the catalog bundle by the handlers | `advanced-systems.ts:2004`, `:2153` |
| Executed | Pure eligibility check | `ecosystem-markets.ts#ecosystemPracticeEligible` (`:107-118`) |
| Effective | A mismatched practice/crop throws at record creation | `ecosystem-markets.ts:155-159` |
| Observable | Record echoes program, practice and credit unit | `advanced-systems.ts:2113-2118` |
| Settled | Fee posts at enrollment | `advanced-systems.ts:2079-2098` |
| Repeatable | Catalog is a closed hashed bundle | `lat.md/catalog.md#Catalog bundle` |

## Trace and notes

- The credit unit is the program's own `lb-N-reduced` (`programs.json:34`), carried through `creditUnit` on the record (`ecosystem-markets.ts:177-178`, `:453`).
- Per-acre credit rate is 12 units/acre-year (`ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR`, `ecosystem-markets.ts:145`), priced at 900c (`ecosystemCreditPaymentCents`, `:810-818`).
- Measurement `soil_test` drives `ecosystemEvidenceKind` to `soil_test` (`:324-330`), which stage 4 checks.

Findings: none.
