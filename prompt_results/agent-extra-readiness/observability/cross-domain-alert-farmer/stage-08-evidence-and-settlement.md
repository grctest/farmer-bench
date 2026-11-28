# Stage 8 — Evidence and settlement

**Lens audit stage** of the cross-domain-alert-farmer operational loop. Verdict: FAIL — fan-in is live, ordering guarantee is not fully met..

## What works
- A 365-day `--seed 1` run produced a merged, uncapped alert list with correct `high` ordering inside `allAlerts` and no duplicate ids.
- `lat.md/tools.md#Observations` documents proposed-order recovery alerts; `CHANGELOG.md:22` records the severity-first prompts remediation.

## What is broken / missing for an AI agent
- Ordering is not globally correct: the final array can place `medium`/`high` tail alerts after `low` alerts, which could bury a late-domain critical alert.

## How to fix
- Apply F1 (final re-sort) and re-probe the day-360 ordering; add a regression assertion that `alertPriority` is non-decreasing across the full observation.

## Evidence
- runtime-probed: six season snapshots plus full day-360 alert sequence.
- committed-artifact: `CHANGELOG.md:22` (severity-first remediation pass).

## Stage verdict
FAIL — fan-in is live, ordering guarantee is not fully met.
