# solar array (`solar`) — entity readiness audit

**Overall verdict: Partially functional**

## Audit declaration (source-only, not a runtime probe)

| Parameter | Declared value |
|---|---|
| Seed | `'3'` (the committed reference/counterfactual fallback seed) |
| Ruleset | `realism_v1` (the single shipped realism mode) |
| Opening scenario | Standard opening farm with at least one empty field, no existing `energySites`, and cash that can cover one 1-acre conversion (900,000¢); no pledge on the target field or on `power_export` |
| Horizon | 365 days / 4 phases / 1,460 ticks; settlement due day 365 (`ENERGY_SETTLEMENT_DAYS`) |
| Runtime re-probe | Skipped. No fixed-seed dispatcher probe, no `bun test`, no live model provider. All claims are source-verified static evidence or explicitly historical. |

The seed/ruleset/scenario/horizon above are the parameters used for **source-derived arithmetic only**; they are not a claim that any dispatcher path was executed.

## Results (technical support and economics reported separately)

| Result | Summary |
|---|---|
| **Technical support** | Largely wired end to end: catalog-backed identity and economics, one-time conversion with capital + decommission booking, `energyUse`/structure seam, deterministic kWh physics, regime-aware weather, annual once-per-site settlement, metered 50% export with once-per-credit settlement and lien gate, once-only decommission discharge, state-derived status reads and specific non-destructive rejection codes. Gaps: conversion does not refuse fields claimed by other enterprises and a staged conversion blocks the whole field; annual settlement is not pro-rated by ownership time and has no proactive deadline alert; a credited export meter has no proactive settlement alert; NAV prices condition-adjusted resale rather than `energyCapacityFactor`. |
| **Economic viability** | **Not established; source-derived arithmetic is one-season NAV-negative.** At 1 acre, 12 kW × PR 0.8 × ~15.3 MJ/m²/day over 365 days ≈ 14,892 kWh; ~7,446 kWh exported at 8¢ and ~7,446 kWh contracted at 8¢ ≈ 119,136¢/yr against 900,000¢ capital + 90,000¢ decommission. `energyNavDeltaCentsPerAcre` = 540,000 (resale) + 120,000 (revenue) − 900,000 (capital) − 90,000 (decommission) = **−330,000¢/acre**. Payback (~7.6–8.3 yr) exceeds a 365-day horizon. This is arithmetic, not a runtime result; neither reference profitability nor a single seed establishes entity profitability. |

## Stage index

| # | Stage document | Verdict |
|---|---|---|
| 1 | [Identity and economics](01-identity-economics.md) | Fully functional |
| 2 | [Field conversion and structure](02-field-conversion-structure.md) | Partially functional |
| 3 | [Generation physics](03-generation-physics.md) | Fully functional |
| 4 | [Weather dependence](04-weather-dependence.md) | Fully functional |
| 5 | [Contract settlement](05-contract-settlement.md) | Partially functional |
| 6 | [Export meter and power](06-export-meter-power.md) | Partially functional |
| 7 | [NAV, decommission and resale](07-nav-decommission-resale.md) | Partially functional |
| 8 | [Observation and alerts](08-observation-alerts.md) | Fully functional (disclosure); alerts deferred to stages 5/6 |
| 9 | [Failure modes and recovery](09-failure-recovery.md) | Fully functional |
| 10 | [Profit, invariants and repeatability](10-profit-repeatability.md) | Not verifiable (runtime); source-wired, one-season economics negative |

## Findings summary

4 Medium, 3 Low, 0 High, 0 Critical. No runtime probe was performed. See [findings-and-fixes.md](findings-and-fixes.md) for ranked findings, exact file/symbol fixes and paired regression scenarios, including the **Resolved since prior audit** subsection.

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md) — evidence classes, inspected sources, declaration, arithmetic and limits.
