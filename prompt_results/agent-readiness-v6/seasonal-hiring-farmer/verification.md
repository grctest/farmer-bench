# Verification

## Method

- Source-first audit of `/workspace/farmer-bench/src/farmbench` on
  2026-12-13, grounded in the non-test `lat.md/` sections named by the prompt,
  `README.md` and `CHANGELOG.md`.
- Claims are labelled **source-verified**, **committed-artifact**,
  **runtime-probed** or **historical**. This audit used source-verified only.
- Prior notes were leads: H-01, H-02 and H-03 were re-derived at current
  symbols.

## Fixed setup

Seed 42, standard ruleset, standard opening scenario, 365-day horizon. No run
was made, so this is a reproducibility record, not an outcome.

## What was checked

- Exposure/availability for `hire_worker`, `get_hire_market`,
  `set_worker_schedule`, `pay_payroll`, `set_workers_comp`,
  `set_labour_reserve`, `resolve_night_emergency`, `get_worker_performance`,
  `get_action_capacity`, `get_upcoming_obligations`.
- Seeded pool/candidate/surge/cost helpers and their callers; wage bands,
  headcount cap, duplicate ids, cash rollback.
- Ramp clock and its consumers; morale/quit Night pass; payroll posting,
  partial payment, penalties and comp claims; reserve and emergency paths,
  including every caller of `resolveNightEmergency`.

## What was not done

- No dispatcher probe, app run, live model provider, full test suite or check
  chain (`RULES.md`), so no runtime success is claimed.
- No season was run, so profitability is not established.

## Environment

Workspace readable throughout; no EIO encountered on this target.
