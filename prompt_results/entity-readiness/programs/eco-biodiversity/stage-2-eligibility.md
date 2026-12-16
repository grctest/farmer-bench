# Stage 2: Eligibility

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | Shared engine check used by both enrollment tools | `ecosystem-markets.ts:107`; `advanced-systems.ts:2020`; `programs.ts:1546-1560` |
| Reachable | Real field, acreage within the field | `ecosystem-markets.ts:243-276` |
| Executed | Exact practice and crop membership | `ecosystem-markets.ts:107-118` |
| Effective | `nutrient_management` or `cover_crop` aimed at this program returns false | same |
| Observable | Coded rejection with reasons | `advanced-systems.ts:2029-2035`; `programs.ts:1562-1569` |
| Settled | Nothing posts on rejection | same |
| Repeatable | Pure | same |

## Trace and notes

- `habitat_strip` on corn/soybean/pumpkin/alfalfa passes; other practices fail.
- The habitat practice id is what `certificationHabitatWorkRecorded` later keys on (stage 5), so eligibility and certification share the same string convention.
- Field-bound checks reject an unknown field or over-field acreage before any fee.

Findings: none.
