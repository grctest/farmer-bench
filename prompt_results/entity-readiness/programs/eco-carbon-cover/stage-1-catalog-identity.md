# Stage 1: Catalog identity

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | Catalog row loads with practice `cover_crop`, crops corn/soybean/winter_wheat, 5 contract years, 10 permanence years, 350c/acre registry fee, 1,800c per tCO2e | `src/farmbench/catalog/data/ecosystem-markets/programs.json:5-20` |
| Reachable | Program is read from the catalog bundle by the enrollment/verify handlers | `advanced-systems.ts:2004`, `:2153` |
| Executed | Eligibility is a pure state-bound check | `src/farmbench/engine/ecosystem-markets.ts#ecosystemPracticeEligible` (`:107-118`), `#ecosystemFieldPracticeEligible` (`:243-276`) |
| Effective | Enrollment throws `RangeError` if crop or practice does not match, caught as `VALIDATION_ERROR` | `ecosystem-markets.ts:155-159`; `advanced-systems.ts:2042-2066` |
| Observable | Tool returns the created record with its program id and practice | `advanced-systems.ts:2113-2118` |
| Settled | Registry fee posts to `professional_fees`/`cash` | `advanced-systems.ts:2079-2098` |
| Repeatable | Catalog is closed and hashed | `lat.md/catalog.md#Catalog bundle` |

## Trace and notes

- `eco-carbon-cover` is one catalog row among the ecosystem programs; `ecosystemPracticeEligible` requires exact `program.practice === practice` and membership in `eligible_crop_ids`, so a caller label cannot substitute a different practice.
- The `enroll_ecosystem_market` handler additionally requires the field to exist and the logged actions to be agent-filed before it treats eligibility as satisfied (`ecosystem-markets.ts:264-275`), though it still enrolls while evidence is pending (see stage 2).
- Measurement is `model`, so the evidence kind is `operations_log` (`ecosystem-markets.ts:324-330`).

Findings: none.
