# Gate 9 - Settled and durable

Capital, fingerling/feed, care, disposal, sale, liabilities and NAV must post once and survive
snapshots, replay and year rollover.

| Trace item | Evidence |
|---|---|
| Posting authority | `postLedgerEntry` for every action (animal-enterprises.ts:604-607, 666-669, 744-752, 1034-1047, 1186-1189, 1262-1265, 1507-1510, 1649-1656). |
| Once-guards | Same-day care/aerate/treat stamps (591, 653, 1483-1488); harvest completes the work order (1376-1378); pond build rejects `FIELD_ALREADY_PONDED` (1151-1153). |
| Cash truth | `finance.cashCents` recomputed from ledger after each posting. |
| Durability | Pond fields use year/day ordinals; structure condition persists; lot grade is stamped (see gate 5). |
| Accounting nuance | Stocking capitalises feed into `livestock` (1253-1265) while care expenses feed to `feed` (1506-1510) - the same feed basis is both capitalised and expensed (F7). |

## Verdict: Mostly functional
Postings are balanced and once-guarded, and state is ordinal-durable. The feed double-classification is an accounting inconsistency, not a double cash charge.
