# Stage 3: Enrollment

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | Two entries: `enroll_ecosystem_market` (ecosystem_markets) and `enroll_ecosystem_market_season` (programs) | `advanced-systems.ts:1992`; `programs.ts:1512` |
| Reachable | Program, field, practice, acres; fee must fit cash | `advanced-systems.ts:2006-2077` |
| Executed | Both create a record and post the 250c/acre fee | `ecosystem-markets.ts:152-191`; `advanced-systems.ts:2079-2098`; `programs.ts:1620-1660` |
| Effective | Persists term, fee, permanence years and field binding | `ecosystem-markets.ts:163-190` |
| Observable | Returns record and fee | `advanced-systems.ts:2113-2118` |
| Settled | One fee entry per successful enrollment | same |
| Repeatable | Season tool guards duplicates; advanced tool does not | see F-01/F-02 |

## Trace and notes

- **F-01 (High):** `enroll_ecosystem_market_season` calls `ecosystemShortTermProgram` (`ecosystem-markets.ts:68-75`) and `ecosystemEnrollmentRecordForSeason` (`:465-472`), converting the catalog 3-year contract (and the record's permanence, `min(3,1)`) to 1 year. The prompt's EW-02.
- **F-02 (High):** `enroll_ecosystem_market` accepts a caller `recordId` with no uniqueness check and does not call `ecosystemEnrollmentDuplicate`/`ecosystemStackingConflict`; a duplicate id crashes the next invariant sweep (`invariants-advanced-systems.ts:933-936`).
- The season tool does check unique id, duplicate and stacking conflict (`programs.ts:1575-1619`), which makes the two entry points inconsistent.
- Expired records: `ecosystemRecordExpired` is only applied by the Night expiry sweep (`ecosystem-markets.ts:695-715`), not at enrollment; a record past its end can still be enrolled against unless the sweep has run.

Findings: F-01, F-02.
