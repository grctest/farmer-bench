# Stage 8 - Evidence and settlement

Verdict: **partial**. Every guarantee is source-verified, but the fixed-seed
365-day evidence run was **not re-probed** in this batch.

## What the stage promises

A fixed-seed 365-day year should show all four guarantees held, or the mechanic
is cosmetic.

## What the source predicts for a seed-1 year

- Fee: each request posts a `professional_fees` debit and lowers cash
  (consultation.ts:452-475).
- Latency: a reply appears only on the Night at or after `arrival`
  (540-545); the notice `CONSULT_REPLY_READY` appears then (683-693).
- Scope: topic is validated against the specialist (322-337) and the suggestion
  comes from the closed list (170-190, 566-575).
- Cap: the seventh same-year request from one specialist and the 25th overall
  are refused (388-399).

## Existing test evidence

- `tests/` contains consultation coverage (e.g. info-related unit suites); no
  test was found for the per-year vs lifetime counter mismatch, the id collision
  after cancel, or the seed-recomputable reply draw.

## What is missing for an AI agent

- The 365-day probe: **not re-probed** (batch rule).
- Regression tests for PC-01/PC-02/PC-04.

Runtime: **not re-probed**.
