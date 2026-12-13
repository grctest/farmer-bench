# Waste duty (`waste duty`) - entity readiness audit

Fixed evidence setup: seed **42**, current ruleset (`realism_v1`), opening scenario **standard diversified farm**, horizon **365 days**. Runtime **not re-probed**; all claims are source-derived unless labelled.

## Overall verdict: **Partially functional**

- **Technical support: Partial.** The eleven duty kinds, weekly collection cadence, dead-stock 24-72 h window, 14-day notice-to-comply, spill response and reportability, per-tick liability cap, Night pass and inspection sampling are all live with real ledger effects. The material gaps are an unconsumed pollution-rider cap, a hardcoded dead-stock severity in the Night inspection, two different settlement paths for the same liability, and a land-return path with no spreader capacity or cost.
- **Economic result: Not evidenced.** Duty costs and penalties are provisional and no fixed-seed season was run.

## Index

| File | Stage |
| --- | --- |
| [stage-01-identity-registration.md](./stage-01-identity-registration.md) | 1 identity and registration |
| [stage-02-daily-generation-storage.md](./stage-02-daily-generation-storage.md) | 2 daily generation and storage dynamics |
| [stage-03-hauling-composting-land-return.md](./stage-03-hauling-composting-land-return.md) | 3 hauling, composting and land return |
| [stage-04-compliance-deadlines.md](./stage-04-compliance-deadlines.md) | 4 compliance and deadlines |
| [stage-05-application-gates-setbacks.md](./stage-05-application-gates-setbacks.md) | 5 application gates and setbacks |
| [stage-06-live-vs-advisory.md](./stage-06-live-vs-advisory.md) | 6 live path versus advisory |
| [stage-07-observation-alerts.md](./stage-07-observation-alerts.md) | 7 observation and alerts |
| [stage-08-failure-modes.md](./stage-08-failure-modes.md) | 8 failure modes and recovery |
| [stage-09-profit-invariants-repeatability.md](./stage-09-profit-invariants-repeatability.md) | 9 profit, invariants and repeatability |
| [findings-and-fixes.md](./findings-and-fixes.md) | Ranked findings with fixes and regression scenarios |
| [verification.md](./verification.md) | Evidence classes, queries, and what was not verified |

## Headline findings

| ID | Severity | Finding |
| --- | --- | --- |
| WD-01 | High | The pollution rider's cap is never consumed: one 10% premium absorbs up to the full cap on every spill, every year, for an unlimited total. |
| WD-02 | Medium | The Night dead-stock inspection hardcodes severity 0.5 (48 h) instead of `deadStockConditionSeverity`, so the published 24-72 h window is collapsed and disagrees with the husbandry path. |
| WD-03 | Medium | `apply_manure` models no spreader capacity, machinery, labour or cost. |
| WD-04 | Medium | The same waste liability settles two ways: the Night pass posts `fines`/`cash` directly (cash can go negative) while the automation inspection uses `payOrAccrue`. |
| WD-05 | Low | `record_spill` still advertises "reporting thresholds and penalties are unconfigured" although the Night pass resolves and charges both. |
| WD-06 | Low | `WASTE_DUTY_REGULATIONS` reference provisional domain strings, not catalog regulation ids (the regulations catalog is a stub). |
| WD-07 | Low | Economics not evidenced: provisional duty costs and no fixed-seed season. |

Counts: 0 Critical / 1 High / 3 Medium / 3 Low, all **source-verified** except WD-07's economic claim (**needs-runtime**).
