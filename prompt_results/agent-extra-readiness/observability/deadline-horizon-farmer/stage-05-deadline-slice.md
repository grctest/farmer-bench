# Stage 5 — Deadline slice

**Lens audit stage** of the deadline-horizon-farmer operational loop. Verdict: PASS — both horizons merged; long deadlines not dropped..

## What works
- `observe-views.ts#buildObservationTail` merges three groups into `deadlines` (2987–3017): near-term obligations/scheduled (≤3d), the 60-day named set, and an explicitly injected `insurance:rma:dec10_cutoff` with `enablingTool: 'report_crop_loss'` when absent.
- The merged list is sorted by `daysUntil` then id (3015–3017), so urgency order is preserved.

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- source-verified: `engine/observe-views.ts#buildObservationTail` (2982–3017).
- runtime-probed: opening RMA cutoff visible at `daysUntil: 343` with `enablingTool: report_crop_loss`; season snapshots show `lease_notice`, `lease_renewal`, `insurance_acreage_report`, `insurance_premium_due`, `insurance_dec10_cutoff` entering in time.

## Stage verdict
PASS — both horizons merged; long deadlines not dropped.
