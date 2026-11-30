# Entity-readiness audit index — Solar array (`solar`)

**Overall verdict: Fully functional (technical support). Economic viability: Not established.**

- **Technical support:** One `solar` site is catalog-backed, bounded (`MAX_ENERGY_SITES = 20`), converted from an empty field with guards, metered from state weather, settled once per year at a 40% contracted floor and 8¢/kWh, exported at a 50% share, disclosed through status/observation, included in NAV, and its decommission payable is discharged by `retire_enterprise` on divestiture. All seven gates pass on current source; the two remaining findings are Low documentation/citation drift.
- **Economics:** 900,000¢/acre capital, 120,000¢/acre reference revenue, 12 kW/acre at PR 0.8, 40% floor and 8¢/kWh are **source-verified** constants. No fixed-seed 365-day run was executed, so payback/profitability is not claimed.
- **Audit record:** seed `not executed (source-only)`; ruleset `current working-tree src/ + lat.md/ implementation map`; opening scenario `agent converts one empty field to a metered solar site and settles one year`; horizon `365-day season plus a second year for settlement persistence (not run)`. Recorded persona parameters; no runtime run was executed.
- **Evidence policy:** All material claims are **source-verified** by direct reads of current `src/` and `lat.md/`; runtime behavior is **not re-probed**; the prior pack in this folder is treated as **committed-artifact / historical** evidence, never as proof of current status. No source, test, catalog, config, prompt or `lat.md/` file was modified.

## Findings summary

| ID | Severity | Status | Finding |
| --- | --- | --- | --- |
| SO-02 | Low | open | Prompt cites `energyCapacityFactor` as the NAV path; NAV uses `structureWriteDownCents` |
| SO-03 | Low | open | Cited symbol paths and visibility are stale |

## Now-fixed / resolved

- **SO-01 (prior Medium) — decommission liability has no discharge seam: RESOLVED.** `retire_enterprise` with `target: 'energy'` (diversification.ts:675-747) clears `energyUse`, removes the structure, and releases the payable once via a balanced `accounts_payable ↔ cash` ledger entry, bounded by the payable balance and cash on hand. Source-verified.
- **EN-R1 — energy catalog, meter profiles and site cap are live.** `ENERGY_ECONOMICS` solar 900,000/120,000 (diversified-enterprises.ts:87); `ENERGY_METER_PROFILES` solar 12 kW / PR 0.8 (:98); `MAX_ENERGY_SITES = 20` (:255); `DIVERSIFIED_RESALE_SHARE = 0.6` (:264); `DIVERSIFIED_DECOMMISSION_SHARE = 0.1` (:266). Source-verified.
- **EN-R2 — conversion, settlement and export tools exposed once.** `convert_field_to_energy` (:131-201) guards crop/duplicate/cap/cash; `settle_energy_contracts` (:203-241) returns `ALREADY_SETTLED` (diversified-enterprises.ts:765-773); `sell_power_export`/`settle_power_export` ignore caller price/kWh (diversification.ts:243-358). Source-verified.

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
