# Verification

## Method

- Source-first audit of `/workspace/farmer-bench/src/farmbench` on
  2026-12-13, grounded in the non-test `lat.md/` sections named by the prompt,
  `README.md` and `CHANGELOG.md`.
- Claims are labelled **source-verified**, **committed-artifact**,
  **runtime-probed** or **historical**. This audit used source-verified only.
- Prior notes were leads: D-01 was re-derived at its current symbols, and the
  `resolveNightEmergency` note was checked against source (a Night caller now
  exists at `labor-system.ts:570`).

## Fixed setup

Seed 42, standard ruleset, standard opening scenario, 365-day horizon. No run
was made, so this is a reproducibility record, not an outcome.

## What was checked

- Single registration/availability for `get_org_chart`, `get_task_queue`,
  `get_delegation_status`, `assign_report`, `verify_task`,
  `delegate_work_order`, the two-way task tools, `reinstruct_task`,
  `get_worker_performance`.
- Org hierarchy assertions, span limits, autonomy policy, `taskReviewScore`,
  Night auto-verification, withholding and release, performance EWMA, haul
  reviews, and every caller of `recordVerificationOutcome` with
  `source: 'delegation'`.
- Rankability predicate and every production caller of
  `shouldExcludeFromRanking`.

## What was not done

- No dispatcher probe, app run, live model provider, full test suite or check
  chain (`RULES.md`), so no runtime success is claimed.
- No season was run, so profitability is not established.

## Environment

Workspace readable throughout; no EIO encountered on this target.
