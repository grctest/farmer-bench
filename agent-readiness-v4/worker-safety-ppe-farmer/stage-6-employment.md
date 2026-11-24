# Stage 6 — Employment (v4)

## Intended behavior

`prompts/46` §3.6 requires minimum-wage and guest-worker filings, lateness penalties, workers-comp premiums and claims to be reachable and settled, with deadlines visible.

## Current state

**Works.** `LABOUR_FILING_REQUIREMENTS` and `fileLabourFiling` live in `src/farmbench/engine/labour-compliance.ts`; `namedDeadlines` now publishes each requirement as a `labour_filing:` deadline with `enablingTool:'file_labour_compliance'` (`src/farmbench/engine/observe-alerts.ts:18,462-479`) plus payroll due (`:481-488`). `get_labour_compliance_status` exposes `requirements`, `filings`, `ppe`, `ppeHazardFactor` (`src/farmbench/tools/registry/compliance.ts:858-871`). Lateness pricing and Night follow-up, workers-comp premiums and claims post to the ledger (`labour-compliance.ts:126-264`, `labour-management.ts:743-791`).

**Broken/missing.** WSP-2 residual: the safety-inspection deadline is visible (`observe-alerts.ts:490-505`) but `scheduleSafetyInspection`/`completeSafetyInspection` (`src/farmbench/engine/safety.ts:225,260`) still have no tool/Night caller, so an agent cannot clear it; force-majeure signoff is now state-derived from the completion marker (`src/farmbench/tools/registry/advanced-systems.ts:1208-1223`) but that marker remains unreachable. Filing/payroll claims source-verified, runtime not re-probed.

## Fix

Add a `manage_safety` tool for schedule/complete and wire `safetyInspectionDue` into Night, or remove the dead inspection seam.

## Verdict

Employment money and deadlines are now visible and real; the safety-inspection cadence is still a visible-but-unsatisfiable obligation.
