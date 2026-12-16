# Stage 8 - Evidence and settlement

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; committed-artifact: lat.md; runtime-probed: none.

## What works

- A fixed-seed season can observe the deadlines slice every phase; all inputs are deterministic state and the sort is total
  (observe-views.ts:5093-5129).
- Settlement evidence exists for the tool-bearing families (contracts, policies,
  leases, filings) in state and the ledger, so a probe can act and re-read.
- `get_upcoming_obligations` can be compared with the observation's near-term rows to prove one authority.

## What is broken or missing

- No committed probe asserts (a) a lease notice or RMA cutoff appears at least N days before its deadline, (b) every deadline row has an enabling tool or a reason, (c) a settled obligation clears its row.
- The season artifact does not record deadlines at all.

## Fix

- Add a scripted probe that asserts the three properties on seed 1 and publish its rows beside the reference year; fail if a named deadline enters the slice later than its action window.
