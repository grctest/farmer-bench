# Stage 4: Lag and dedupe

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | Claim returns `dueDay`, `dueYearIndex`, `lagDays`, `dedupeKey` | `disaster-aid.ts:302-335` |
| Reachable | Dedupe key must be absent | `disaster-aid.ts:250-263` |
| Executed | `recordAidFiling` stores the filing; claim appends the dedupe key | `disaster-aid.ts:91-115`, `:289` |
| Effective | Second claim for the same kind/event/field/year is `ALREADY_FILED` | `disaster-aid.ts:257-262` |
| Observable | Code and key returned | same |
| Settled | Scheduled `grant_payment` settles at Night | `transfers-night.ts:270` |
| Repeatable | **Filing can be replaced; different kind or field gives a new key** | `disaster-aid.ts:101-110`, `:250-255` |

## Trace and notes

- **F-04 (High):** `recordAidFiling` removes the prior event/year filing and writes a new `filedDay`, so a late claim can be made timely by re-filing (`disaster-aid.ts:97-110`). The prompt's GD-01.
- **F-05 (Low):** `dueDay` is clamped to 365 (`disaster-aid.ts:524`), shortening the 45-day lag for a late-year claim.
- Dedupe covers one kind only: a feed claim and a grazing claim for the same event both pass.

Findings: F-04, F-05.
