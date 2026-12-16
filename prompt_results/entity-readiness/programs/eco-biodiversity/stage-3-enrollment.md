# Stage 3: Enrollment

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `enroll_ecosystem_market` and `enroll_ecosystem_market_season` | `advanced-systems.ts:1992`; `programs.ts:1512` |
| Reachable | Program/field/practice/acres, fee affordable | `advanced-systems.ts:2006-2077` |
| Executed | Record created at published 400c/acre fee | `ecosystem-markets.ts:152-191`; `advanced-systems.ts:2079-2098` |
| Effective | Persists field, practice, term, permanence | `ecosystem-markets.ts:163-190` |
| Observable | Returns record and fee | `advanced-systems.ts:2113-2118` |
| Settled | Fee posted once | same |
| Repeatable | Season tool guards, advanced tool does not | see F-01/F-02 |

## Trace and notes

- **F-01 (High):** the season tool persists 1 year instead of the catalog 5, and `permanenceYears = min(5,1) = 1` (`ecosystem-markets.ts:68-75`, `:189`, `:465-472`; `programs.ts:1512`).
- **F-02 (Critical):** `enroll_ecosystem_market` accepts an arbitrary `recordId` without uniqueness and does not check duplicate/stacking (`advanced-systems.ts:2036-2112`); a duplicate id violates `invariants-advanced-systems.ts:933-936` on the next tick.
- The season tool checks unique id, duplicate and stacking conflict (`programs.ts:1575-1619`).

Findings: F-01, F-02.
