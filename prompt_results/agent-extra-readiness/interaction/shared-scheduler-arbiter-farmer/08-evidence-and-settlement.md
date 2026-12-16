# Stage 8 - Evidence and settlement

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; committed-artifact: reference-year baseline;
runtime-probed: none.

## What works

- Work-order progress and completion are settled in state and visible through
  the observation (`progressPct`, status, `workOrderIds`), and the ledger gets
  the fuel/wear postings from `postWorkOrderCosts` (scheduler/index.ts:2131-2208).
- The committed `docs/reference/scripted-year-baseline.json` exercises the
  scripted driver through the public tools and is checked by
  `scripts/check-reference-year.ts`, so a dispatch regression can surface as a
  hash drift (committed-artifact).

## What is broken or missing

- The reference artifact records NAV/profit/hashes, not per-enterprise queue
  progress or wait times. Nothing in the committed evidence proves a
  low-priority enterprise eventually ran.
- Reconciliation of completions against the ledger is manual: there is no
  per-order settlement report joining the order to its postings.

## Fix

- Extend the scripted-year reference report with per-enterprise completed-order
  counts and maximum queue wait, and fail the check if any enterprise that
  submitted work completed none while others progressed.
