# FarmBench development TODO — remaining work

This folder lists only work that is still open. Tasks whose acceptance was
completed and verified were removed on 2026-11-09; the full historical ledger
remains in `plans/18-programming-todo-plan.md`.

## How to read these reports

Each remaining task lists:

- the plan task ID;
- the governing acceptance requirement;
- the relevant production code and test evidence;
- what is still missing;
- an audit status.

Status meanings:

- **Partial:** meaningful implementation or tests exist, but at least one
  explicit acceptance condition is missing, provisional, untested, or unwired.
- **Missing:** no relevant production implementation or acceptance test was
  found.
- **Blocked:** completion depends on an external reviewer, unauthorized pilot,
  unobserved CI run, or similar non-code gate.

## Remaining area reports

| Area | Report | Coverage |
|---|---|---|
| Repository, core primitives, catalogs, state, scheduler, ledger | [00-repository-core-foundation.md](00-repository-core-foundation.md) | M0–M4 |
| Weather, agronomy, nutrients, operations, pests, harvest, storage | [01-agronomy-weather-crops.md](01-agronomy-weather-crops.md) | M5 |
| Tools, observations, runner, memory, persistence, CLI | [02-tools-runner-persistence-cli.md](02-tools-runner-persistence-cli.md) | M6 |
| Machinery, labour, markets, finance, programmes, insurance, leases, tax, household, lender, co-op, events and compliance | [03-finance-land.md](03-finance-land.md) | M7 |
| Livestock, bees, apiary, events, realities and lifecycle chains | [04-livestock-bees-events.md](04-livestock-bees-events.md) | M8 |
| Scoring, results, scripts, drivers, calibration, exploits, scenarios, timeline and reports | [05-scoring-results-drivers.md](05-scoring-results-drivers.md) | M9 |
| Providers, documentation, release, UI/public results, benchmark validity and seasons | [06-providers-models-releases-validity.md](06-providers-models-releases-validity.md) | M10–M13 |

## Current focus

The remaining blockers are concentrated in calibration/external review,
provider-backed evaluation and release automation, benchmark-validity evidence,
and the narrower per-area gaps recorded in the reports above. Completed
mechanism work has been removed from these files so the remaining acceptance
criteria are easier to scan.
