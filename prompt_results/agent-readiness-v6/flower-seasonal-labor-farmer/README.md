# Audit index — The flower seasonal-labor farmer

## Renewal verdict (2026-11-30 current-source trace)

**Current verdict: Partially functional.** **Core gap:** per-cut labour live; SL-05 (florist delivery not crew-bound) and AUD-02 remain. **Still open:** SL-05 Medium; AUD-02 Medium; AUD-01 premise drift. **Resolved since prior audit:** SL-04, SL-06, AUD-03.

This renewal supersedes the dated verdict and open-issue summary below; the stage index and historical analysis are retained.



**Overall verdict: Partially functional.** Hiring/ramp, crew development, fatigue/PPE/safety, payroll/compliance, and per-cut labour charges are live; the florist delivery/shortfall contract exists but is not bound to cutting-crew availability. Economics are **not verifiable** from source alone.

Control (every matrix): seed **1** recorded, **not executed** (no dispatcher-probe or live-model authorization); ruleset **`standard`**; scenario **`standard`**; canonical `buildStartingState`; horizon **365 days / 1460 ticks**. Runtime **not runtime-probed**. Evidence: source-verified / committed-artifact / historical.

## Stage index

| Stage | Focus | Stage verdict |
|---|---|---|
| [1 — Orientation](stage-1-orientation.md) | hire market, org chart, exposure, performance, capacity | Supported |
| [2 — Peak hiring](stage-2-peak-hiring.md) | candidate pool, peak premium, hiring cost, rollback | Supported |
| [3 — Scheduling cuts](stage-3-scheduling-cuts.md) | standing duty, skill factor, qualified binding | Supported (SL-05 caveat) |
| [4 — Crew development](stage-4-crew-development.md) | training, performance, morale | Supported |
| [5 — Fatigue, PPE, safety](stage-5-fatigue-ppe-and-safety.md) | rest, PPE, incidents, owner exposure | Supported |
| [6 — Payroll and compliance](stage-6-payroll-and-compliance.md) | deposit, penalty, workers' comp, filings | Supported |
| [7 — Per-cut cost and delivery](stage-7-per-cut-cost-and-delivery.md) | cut charge, crew vs delivery | Partial (SL-05) |
| [8 — Profit and repeatability](stage-8-profit-and-repeatability.md) | labour reconciliation, second cycle | Source-supported; economics unverifiable |

## Findings summary

- **SL-05 — Medium** (partially resolved): florist slots/shortfall are live but not bound to cutter availability.
- **AUD-02 — Medium** (still reproduces): no flower branch in `floweringHeatGroup`/`FLOWERING_HEAT_RULES` (bloom peak that sets cutting demand).
- **AUD-01 — Low** (not a source defect): prompt premise "no flower-specific cutting task / per-cut rate" is stale.

## Now-fixed since the prior audit (do not re-report)

- **SL-04** per-cut labour charge — `crop-completion.ts:1359-1399` posts a `Flower cut labour` ledger line sized by `workerSkillFactor`.
- **SL-06** cull outlet — `flower_cull` channel (`markets.json:108-122`).
- **AUD-03** buyer standing — `market-channels.ts:359`.
- No source, test, config, catalog, `lat.md/`, or prompt was modified by this audit.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).