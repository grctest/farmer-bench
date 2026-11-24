# Stage 1 — Orientation (acreage reporting, v4)

Filing tools and eligibility are live; the agent still does not see FSA dues in observation.

**Works.** `file_acreage_report` (`src/farmbench/tools/registry/finance.ts:1177-1219`) binds crop/year/acres with idempotent re-filing; `fsaEligibility` is called at filing with the real day-30 deadline (AR-10 FIXED). `apply_grant` returns `PROGRAM_CONFLICT` for same-crop ARC/PLC double election.

**Still broken (AR-09).** `src/farmbench/engine/observe.ts#namedDeadlines:1608-1770` has no FSA report/enrolment/payment dates; `upcomingNamedDeadlines` lists the day-215 date with `get_fsa_payment` (a calculator) as the enabling tool. **Fix.** Push FSA deadlines with `apply_grant`/`file_acreage_report` as enabling tools and document Day-215 as automatic Night settlement. Source-verified, runtime not re-probed.
