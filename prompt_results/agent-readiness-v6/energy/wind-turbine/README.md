# Entity-readiness audit index — Wind turbine site (`wind`)

**Overall verdict: Partially functional. Technical support: Partially functional. Economic viability: Not established.**

- **Technical support:** A `wind` site is catalog-backed, converted with the same guards, generates from `capacityKw × PR × 8760 × windMultiplier` (the solar helper is correctly not used for wind), settles once per year at a floor and 8¢/kWh, exports at 50% with caller-proof settlement, is disclosed in status/observation, and its decommission payable is discharged by `retire_enterprise`. One Medium finding remains: the published wind regime multipliers reach settlement only indirectly and the applied settlement multiplier is not published in status.
- **Economics:** 1,400,000¢/acre capital, 160,000¢/acre reference revenue, 6 kW/acre at PR 0.35 and 8¢/kWh are **source-verified**; no fixed-seed payback was run.
- **Audit record:** seed `not executed (source-only)`; ruleset `standard`/current working tree; opening scenario `one empty field converted to a metered wind site and settled one year`; horizon `365-day season plus a second year (not run)`.
- **Evidence policy:** **source-verified** by direct reads of current `src/` and non-test `lat.md/`; **runtime-probed** none; prior pack is **committed-artifact / historical** only. No source, test, catalog, config, prompt or `lat.md/` file was modified.

## Findings summary

| ID | Severity | Status | Finding |
| --- | --- | --- | --- |
| WI-02 | Medium | open (partially resolved) | Published wind regime multipliers reach settlement only indirectly; applied multiplier not in status |
| WI-03 | Low | open | Cited symbol paths stale; `energyKwhForDay` is correctly solar-only |

## Now-fixed / resolved

- **WI-01 (prior Medium) — decommission discharge seam: RESOLVED.** `retire_enterprise` `target:'energy'` (diversification.ts:675-747) clears `energyUse`, removes the structure, releases the payable once, bounded by payable/cash. Source-verified.
- **WI-R3 — wind settlement multiplier persisted and invariant-bounded.** `lastSettledWindMultiplier` stamped at `diversified-enterprises.ts:868`, bounded at `invariants-extra.ts:273-276`; the public tool derives it from state weather (`diversification.ts:218-226`). Source-verified.
- **EN-R1 / EN-R2** — energy catalog/profiles/cap and once-exposed conversion/settlement/export tools are live (diversified-enterprises.ts:88,99,255,264,266; diversification.ts:131-358). Source-verified.

## Stage documents

1. [Identity and economics](stage-01-identity-economics.md)
2. [Field conversion and structure](stage-02-field-conversion-structure.md)
3. [Generation physics](stage-03-generation-physics.md)
4. [Weather dependence](stage-04-weather-dependence.md)
5. [Contract settlement](stage-05-contract-settlement.md)
6. [Export meter and power](stage-06-export-meter-power.md)
7. [NAV, decommission and resale](stage-07-nav-decommission-resale.md)
8. [Observation and alerts](stage-08-observation-alerts.md)
9. [Failure modes and recovery](stage-09-failure-modes-recovery.md)
10. [Profit, invariants and repeatability](stage-10-profit-invariants-repeatability.md)

## Cross-cutting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, regression scenarios.
- [verification.md](verification.md) — method, evidence classes, what was not run, limitations.
