# Stage 3 — Payable window

**Claim under test:** check the short (~3-day) payable window and whether it is the only horizon used.

**Source-verified.** The short horizon is `src/farmbench/engine/observe-views.ts#NEAR_TERM_DEADLINE_DAYS = 3` (line 20), applied at line 2941 to obligations+scheduled deadlines. It is **not** the only horizon: `src/farmbench/engine/observe-alerts.ts#NAMED_DEADLINE_HORIZON_DAYS = 60` (line 146) is applied at observe-views.ts line 2945 to named deadlines, and `upcomingObligationItems` defaults to 30 days with explicit 14-day (`observe-views.ts#3040`) and 60-day (`observe-alerts.ts#608`) call sites.

**Runtime-probed.** `--seed 1`, day 1: the 3-day slice contributed the lease-rent deadline; the 60-day slice contributed `filing:insurance_sales_closing` and `lender:review:0`; the unfiltered RMA entry contributed `insurance:rma:dec10_cutoff` with `daysUntil: 343`. Multiple horizons are therefore visibly present in one slice.

**Verdict:** PASS — the short window is not the only horizon. Finding F2 concerns the *unfiltered* extra entry, not the 3/60 split.
