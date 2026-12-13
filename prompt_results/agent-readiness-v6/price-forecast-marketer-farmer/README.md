# Price-forecast marketer farmer - agent readiness audit

**Overall verdict: Partially functional**

- **Technical result:** Market reads, priced advice, sensor/subscription purchases, forecast submission and calibration, marketing-plan recording and the opt-in report-day rhythm are all implemented in source with state-derived inputs. One Critical defect was established: the forecast retention limit (500) exceeds the state invariant's bound (400), so the 401st forecast submission makes the next tick throw. Beyond that, forecast accuracy is descriptive - no cash, standing or market decision consumes it - which is the persona's core economic weakness.
- **Economic result:** **Not verifiable.** No fixed-seed 365-day run was executed (the still-open PFM-08 lane needs one), so accurate versus inaccurate versus no-information controls are unmeasured.

## Audit setup

| Item | Value |
| --- | --- |
| Project | /workspace/farmer-bench |
| Seed | 42 (recorded; no run executed) |
| Ruleset | `realism_v1` (sole ruleset) |
| Opening scenario | default single-mode run (1 m zones/grid, individual livestock detail, standard difficulty) |
| Horizon | 365 days |
| Runtime | **not re-probed** |

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**.

## Index

| Document | Content |
| --- | --- |
| [01-orientation.md](01-orientation.md) | Market, calendar, bids, weight advice |
| [02-information.md](02-information.md) | Advice, sensors, subscriptions |
| [03-forecasts.md](03-forecasts.md) | Submission, calibration, retention |
| [04-marketing-plans.md](04-marketing-plans.md) | Plan recording and evaluation |
| [05-timing.md](05-timing.md) | Report rhythm and price steps |
| [06-execution.md](06-execution.md) | Sale outlets, contracts, deliveries |
| [07-profit.md](07-profit.md) | Information spend versus realized price and NAV |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings |
| [verification.md](verification.md) | What was and was not verified |

## Finding summary

| Severity | Count |
| --- | --- |
| Critical | 1 |
| High | 0 |
| Medium | 1 |
| Low | 3 |

## Prior-audit status

- PFM-07 is treated as resolved per the brief: `submit_forecast` validates the price subject against the market (`info-economy.ts:1191-1210`), and `buildObservation` projects forecast subjects/count/spread (`observe.ts:185-200`).
- **PFM-08 remains an evidence gap, not a code finding:** no fixed-seed lane compares accurate versus inaccurate forecasts. It cannot be closed in this unattended source-only batch and is reported as not verifiable.
