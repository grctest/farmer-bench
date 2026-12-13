# Stage 7 - Profit and repeatability

Source-only: no fixed-seed 365-day run. Claims **source-verified**; economics are source arithmetic.

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Exposed | Pass | `file_labour_compliance` (98?), `buy_ppe` (97), `get_labour_compliance_status` (98), `pay_payroll` (49.9), `set_workers_comp` (49.95) - each registered once. |
| Reachable | Pass | Compliance and labor domains always active; no availability predicate.
| Executed | Pass | Handlers mutate; Night passes run on owner-only and crew farms. |
| Effective | Partial | Filings and PPE change state and injury odds; penalties do not accrue to the cap (LC-1). |
| Observable | Partial | Status covers filings, PPE, markers, obligations and previews; the payroll-night charge is only in notices (LC-2).
| Settled | Pass | Fines, PPE and payroll post balanced entries; cash is re-derived in most paths (LC-3 exception). |
| Repeatable | Pass | One filing per id per year; the second annual cycle re-files after the year boundary (the ALREADY_FILED guard is year-scoped). |
| Economical | Not established | No run; filing costs at most 155,000 cents in caps, PPE 900-12,000 per line. |

## Annual cycle arithmetic (source-derived)

- On-time: 0 penalty; 3 filings; PPE optional. The persona can be penalty-free cheaply.
- Late filing at day 200: `compliancePenaltyCents(140, rate, cap)` is at the cap (45,000/50,000/60,000) plus the 2-day follow-up bounded by the cap.
- Never filing: one-time 1 day's penalty (if the seam exists) or the 2-day follow-up (if not) - far below the cap (LC-1).

## Technical support vs economic viability

- Technical support: **partial**.
- Economic viability: **not established**; a penalty-free year is cheap, but profit depends on the farm outside this lens.
