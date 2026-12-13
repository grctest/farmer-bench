# Multi-year continuity farmer (2-3 year horizon) - fresh audit

Source-only audit of what persists, ages, re-arms or resets when the same farm runs
past day 365. Evidence classes: `source-verified` only. Runtime behaviour was
**not re-probed** (no test suite, no dispatcher probe, no model provider).

Grounding documents: `lat.md/season-workflows.md`, `lat.md/scheduler.md`,
`lat.md/crop-operations.md`, `lat.md/crops.md`, `lat.md/compliance-trade.md`,
`lat.md/land-water.md`, `lat.md/machinery-labor.md`, `lat.md/runner-scripts.md`,
`lat.md/persistence.md`, `lat.md/provenance-integrity.md`,
`lat.md/simulation.md`, `lat.md/state-model.md`, `lat.md/weather.md`.

## Verdict

**Partially functional.** The day/year coordinate, carry-over ageing, stored
quality, perennial bearing, certification ordinals, lease renewal and snapshot
commits are year-index aware in source. Three seams do not carry a year:
weather draws repeat every crop year, the time-weighted upkeep clock restarts at
day 1, and a few display/eligibility helpers still assume a single 365-day run.

## Severity counts

| Severity | Count |
| --- | --- |
| High | 0 |
| Medium | 2 |
| Low | 7 |
| Info | 2 |

## Documents

| File | Area |
| --- | --- |
| [stage-clock-and-carryover.md](stage-clock-and-carryover.md) | Clock rollover, absolute-day maths, paused/overdue work orders, weather year |
| [stage-quality-perennials.md](stage-quality-perennials.md) | Stored crop quality, perennial blocks, rotation memory |
| [stage-certification-lease-upkeep.md](stage-certification-lease-upkeep.md) | Certifications, leases, upkeep debt, stewardship |
| [stage-persistence-observation.md](stage-persistence-observation.md) | Snapshots/archives, scoring, retention, observation deadlines |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with exact fixes and positive/negative regressions |
| [verification.md](verification.md) | What was verified, what was not, queries, fixed setup |

## Fixed evidence setup

Seed 1 (the prompt's example), single shipped ruleset (`realism_v1` physics as the
only mode), 365-day attempt horizon repeated for 2-3 years, opening scenario
"standard". No live run was executed; every claim below is traced to source.
