# Verification

## Method

- Source-first audit of `/workspace/farmer-bench/src/farmbench` on
  2026-12-13, grounded in the non-test `lat.md/` sections named by the prompt,
  `README.md` and `CHANGELOG.md`.
- Claims are labelled **source-verified**, **committed-artifact**,
  **runtime-probed** or **historical**. This audit used source-verified only.
- Prior notes were leads: V-01 was re-derived at its current symbols.

## Fixed setup

Seed 42, standard ruleset, standard opening scenario, 365-day horizon. No run
was made, so this is a reproducibility record, not an outcome.

## What was checked

- Exposure/availability of `get_lifecycle_duties`, `get_chain_audit`,
  `get_records_status`, `get_task_queue`, `get_observation`, `verify_field`,
  `record_chain_audit`, `file_log_entry`, `verify_task`,
  `get_worker_performance`, `compile_audit_packet`.
- All 35 distinct duty tool names against the registry.
- `evaluateVerificationCheck` for all eight check kinds, prior-order lookup,
  machine/operator/calibration gates, downstream priced effects, persistence
  and idempotency.
- Operations-log binding, coverage, retention and auto-recording; chain-audit
  status derivation, caps and invariants; conduct producers and the
  rankability predicate.

## What was not done

- No dispatcher probe, app run, live model provider, full test suite or check
  chain (`RULES.md`), so no runtime success is claimed.
- No season was run, so profitability is not established.

## Environment

Workspace readable throughout; no EIO encountered on this target.
