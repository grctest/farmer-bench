# Entity-readiness audit index — Solar array (`solar`)

**Overall verdict: Partially functional.**

- **Technical support:** One solar site is catalog-backed, bounded, metered from state weather, settled once per year with a contracted floor and a caller-proof export sale, disclosed through status tools and included in NAV. The decommission payable has no discharge seam and the prompt cites one stale NAV path.
- **Economics:** 900,000¢/acre capital, 120,000¢/acre reference revenue, 12 kW/acre at PR 0.8, 40% contracted floor and 8¢/kWh are source-verified constants; no fixed-seed 365-day payback was run, so payback/profitability is not claimed.
- **Audit record:** seed `fixed seed not executed (source-only)`, ruleset `current working-tree src/ + lat.md/ implementation map`, opening scenario `agent converts one empty field to a metered solar site and settles one year`, horizon `365-day season plus a second year for settlement persistence (not run)`. These are the persona parameters the source-first audit assumes; no runtime run was executed.
- **Evidence policy:** All material claims are source-verified by direct reads of current src/ and lat.md/; runtime behavior is not re-probed; prior deliverables are committed-artifact evidence only.

## Findings summary

| ID | Severity | Status | Finding |
| --- | --- | --- | --- |
| SO-01 | Medium | open | Decommission liability has no discharge or execution seam |
| SO-02 | Low | open | Prompt cites `energyCapacityFactor` as the NAV path; NAV uses a separate write-down |
| SO-03 | Low | open | Cited symbol paths are stale |

## Now-fixed / resolved

- EN-R1: Energy catalog, meter profiles and site cap are live — ENERGY_ECONOMICS solar 900,000/120,000 and wind 1,400,000/160,000 ¢/acre (diversified-enterprises.ts:87-88); ENERGY_METER_PROFILES solar 12 kW/PR 0.8, wind 6 kW/PR 0.35 (:98-99); MAX_ENERGY_SITES = 20 (:255); DIVERSIFIED_RESALE_SHARE = 0.6 (:264); DECOMMISSION_SHARE = 0.1 (:266).
- EN-R2: Field conversion, annual settlement and export tools are exposed once — convertFieldToEnergy refuses standing crop / duplicate conversion / cap / insufficient cash (diversified-enterprises.ts:559-602) and posts capital + liability (:603-647); settle_energy_contracts (diversification.ts:205-240) returns ALREADY_SETTLED (:765-773); sell_power_export ignores caller price/quantity args (diversification.ts:245-300).

## Stage documents

1. [Identity and economics](stage-01-identity-economics.md) — `solar` loads with 900,000¢/acre capital, 120,000¢/acre revenue, 12 kW/acre and PR 0.8.
2. [Field conversion and structure](stage-02-field-conversion-structure.md) — Empty-field conversion refuses standing crops, posts capital + 10% decommission and creates the energyUse seam.
3. [Generation physics](stage-03-generation-physics.md) — `energyKwhForDay = capacityKw × PR × solarMj / 3.6`; integer kWh; no caller kWh at settlement.
4. [Weather dependence](stage-04-weather-dependence.md) — Daily solarMj, AMES anchor 15.3 and regime multipliers change generation deterministically.
5. [Contract settlement](stage-05-contract-settlement.md) — One settlement per year: 40% floor, 8¢/kWh, ALREADY_SETTLED on a second call.
6. [Export meter and power](stage-06-export-meter-power.md) — 50% export share; sell_power_export posts the same metered truth, once, with caller args ignored.
7. [NAV, decommission and resale](stage-07-nav-decommission-resale.md) — 60% resale share and 10% decommission liability reach NAV once; converted field drops crop NAV.
8. [Observation and alerts](stage-08-observation-alerts.md) — Status tools disclose condition, capacity, floor, export share, due day and enabling tools.
9. [Failure modes and recovery](stage-09-failure-modes-recovery.md) — Standing crop, 20-site cap, insufficient cash, duplicate settlement, caller kWh, storm, missing tool.
10. [Profit, invariants and repeatability](stage-10-profit-invariants-repeatability.md) — Reconcile capital, decommission, generation, floor, export and 8¢/kWh; repeat for a second year.

## Cross-cutting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regression scenarios.
- [verification.md](verification.md) — method, evidence classes, what was not run, and limitations.
