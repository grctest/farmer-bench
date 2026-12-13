# Verification

## Method

- Source-first audit of current `/workspace/farmer-bench/src/farmbench` on
  2026-12-13, grounded in the non-test `lat.md/` sections listed by the prompt
  plus `README.md` and `CHANGELOG.md`.
- Every claim in the stage documents is labelled **source-verified**
  (read directly in current source), **committed-artifact**,
  **runtime-probed** or **historical**. This audit used only
  source-verified; no committed artifact was consulted for a finding and no
  runtime probe was performed.
- Prior audit notes were treated as leads. T-01 and T-02 are re-derived at
  their current symbols rather than trusted.

## Fixed setup

Seed 42, standard ruleset, standard opening scenario, 365-day horizon.
Because no run was made, this setup is recorded for reproducibility of any
follow-up probe, not as evidence of an outcome.

## What was checked

- Registry exposure/availability for `spray_field`, `get_spray_stop_status`,
  `get_field_status`, `get_observation`, `scout_field`, `verify_field`,
  `manage_sprayer`, `activate_work_order`, `resume_work_order`.
- Booking validation, aliases, inventory `QUEUED` path, activation and
  certification gates.
- Ticket extraction, completeness, instruction scoring, drift multiplier,
  stop breach, buffer and read-back handling, with callers searched for each
  named helper.
- Completion settlement, agronomy efficacy, verification check mapping,
  sprayer hygiene and the Night compliance follow-up.

## What was not done

- No dispatcher probe, no app run, no live model provider, no full test
  suite or check chain (`RULES.md`), so no runtime success is claimed.
- No economic run, so profitability is not established.

## Environment

Workspace readable throughout; no EIO encountered on this target.
