# Manure management plan (MMP) - entity readiness audit

Fixed evidence setup: seed **42**, current ruleset (`realism_v1`), opening scenario **standard diversified farm**, horizon **365 days**. Runtime **not re-probed**; all claims are source-derived unless labelled.

## Overall verdict: **Partially functional**

- **Technical support: Partial.** The AU threshold, fee bands, filing/arrears path, anniversary cadence, late penalty, construction-review notice, Night storage mass balance with overflow fines, compost cure, gated land return and observation alerts all exist with live callers. The gaps are a land-return path with no spreader capacity or operating cost, a late penalty priced on the last filed capacity rather than current AU, a boundary classification that disagrees with the published "at or above" wording, and NAV treating already-paid filing fees as outstanding liabilities.
- **Economic result: Not evidenced.** All manure and fee numbers are provisional and no fixed-seed season was run.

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
| MMP-01 | Medium | `apply_manure` models no spreader capacity, machinery, labour or application cost; the tool description itself admits it. |
| MMP-02 | Medium | The Night late penalty is priced from the last filed `animalUnitCapacity`, so herd growth after filing is never reflected. |
| MMP-03 | Low | At exactly 500 AU the status is `safo_exempt` (`mmpApplicable` uses strict `>`), while the published threshold language says "at or above 500". |
| MMP-04 | Low | NAV subtracts already-paid MMP filing fees as a liability for the five-year retention window. |
| MMP-05 | Low | Economics not evidenced: provisional manure values and no fixed-seed season. |

Counts: 0 Critical / 0 High / 2 Medium / 3 Low, all **source-verified** except MMP-05's economic claim (**needs-runtime**).
