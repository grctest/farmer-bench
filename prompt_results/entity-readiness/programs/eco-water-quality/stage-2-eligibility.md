# Stage 2: Eligibility

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | Eligibility is an engine check used by both enrollment tools | `ecosystem-markets.ts:107`; `advanced-systems.ts:2020`; `programs.ts:1546-1560` |
| Reachable | Requires a real field and acreage not exceeding it | `ecosystem-markets.ts:243-276` |
| Executed | Compares the caller practice with the catalog `practice` and the crop with `eligible_crop_ids` | `ecosystem-markets.ts:107-118` |
| Effective | A cover-crop or habitat label aimed at this program returns false | same |
| Observable | Ineligible enrollment returns a coded rejection with reasons | `advanced-systems.ts:2029-2035`; `programs.ts:1562-1569` |
| Settled | Nothing posts on rejection | same |
| Repeatable | Pure and deterministic | same |

## Trace and notes

- `nutrient_management` on a corn/soybean/wheat/oats acre passes; `cover_crop` or `habitat_strip` fails because `program.practice !== practice`.
- Field existence and `acres_exceed_field` are checked against persisted `state.fields`.
- The advanced-systems tool only refuses field reasons and may still enroll with pending action evidence, but the practice/crop identity check happens inside `ecosystemEnrollmentRecord` and becomes a `VALIDATION_ERROR` (`advanced-systems.ts:2042-2066`).

Findings: none.
