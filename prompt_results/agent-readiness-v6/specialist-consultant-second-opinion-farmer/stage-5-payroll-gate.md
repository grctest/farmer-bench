# Stage 5 - Payroll gate

Union advice gates wage setting from a freshness-checked reply, and a stale reply forces rebooking.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | `consult_union_rep` (`consultation.ts:309-364`) and payroll tool |
| Reachable | Pass | Union rep is directly bookable; 5,000c fee |
| Executed | Pass | [[src/farmbench/engine/consultation.ts#unionRepLabourBlock]] called in `labor-payroll.ts:51` |
| Effective | Pass | Stale -> `ADVICE_EXPIRED`; `seek_second_opinion`/confidence < 0.6 -> `BELOW_ACTION_THRESHOLD` (`consultation.ts:1228-1246`) |
| Always-on gate | Partial | Absent advice returns `null` (neutral), so wages can be set without any union advice (`1229`) |
| Observable | Pass | Block includes reason, enabling tool and consult id |
| Durable | Pass | Freshness from persisted expiry across the year boundary |

## Trace

- Engine: `unionRepLabourAdvice` picks the latest resolved labour reply and derives staleness (`1176-1213`).
- Handler: `labor-payroll.ts:51-62` returns the block before posting wages.
- Ledger/NAV: no wage posting when blocked.
- Source symbol: [[src/farmbench/engine/consultation.ts#unionRepLabourBlock]]. Evidence class: **source-verified**.

The gate works once advice exists; its opt-in nature is F111-03.
