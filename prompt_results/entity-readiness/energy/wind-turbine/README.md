# Entity-readiness audit index — Wind turbine site (`wind`)

**Overall verdict: Partially functional.**

- **Technical support:** A `wind` site is catalog-backed, converted with the same guards, generates from capacity × PR × 8760 × a state-derived wind multiplier (not the solar helper), settles once per year with a floor and caller-proof export, and is disclosed in status. No decommission discharge exists; published regime multipliers affect generation indirectly through daily wind.
- **Economics:** 1,400,000¢/acre capital, 160,000¢/acre reference revenue, 6 kW/acre at PR 0.35 and 8¢/kWh are source-verified; no fixed-seed payback was run.
- **Audit record:** seed `fixed seed not executed (source-only)`, ruleset `current working-tree src/ + lat.md/ implementation map`, opening scenario `agent converts one empty field to a metered wind site and settles one year`, horizon `365-day season plus a second year for settlement persistence (not run)`. These are the persona parameters the source-first audit assumes; no runtime run was executed.
- **Evidence policy:** All material claims are source-verified by direct reads of current src/ and lat.md/; runtime behavior is not re-probed; prior deliverables are committed-artifact evidence only.

## Findings summary

| ID | Severity | Status | Finding |
| --- | --- | --- | --- |
| WI-01 | Medium | open | Decommission liability has no discharge seam (shared with solar) |
| WI-02 | Medium | open (partially resolved) | Published wind regime multipliers reach settlement only indirectly |
| WI-03 | Low | open | Cited symbol paths are stale; `energyKwhForDay` is correctly solar-only |

## Now-fixed / resolved

- EN-R1: Energy catalog, meter profiles and site cap are live — ENERGY_ECONOMICS solar 900,000/120,000 and wind 1,400,000/160,000 ¢/acre (diversified-enterprises.ts:87-88); ENERGY_METER_PROFILES solar 12 kW/PR 0.8, wind 6 kW/PR 0.35 (:98-99); MAX_ENERGY_SITES = 20 (:255); DIVERSIFIED_RESALE_SHARE = 0.6 (:264); DECOMMISSION_SHARE = 0.1 (:266).
- EN-R2: Field conversion, annual settlement and export tools are exposed once — convertFieldToEnergy refuses standing crop / duplicate conversion / cap / insufficient cash (diversified-enterprises.ts:559-602) and posts capital + liability (:603-647); settle_energy_contracts (diversification.ts:205-240) returns ALREADY_SETTLED (:765-773); sell_power_export ignores caller price/quantity args (diversification.ts:245-300).
- WI-R3: Wind settlement multiplier is now persisted and invariant-bounded — lastSettledWindMultiplier is stamped at diversified-enterprises.ts:868 and bounded at invariants-extra.ts:273-276; the public tool derives it from state weather (diversification.ts:218-226).

## Stage documents

1. [Identity and economics](stage-01-identity-economics.md) — `wind` loads with 1,400,000¢/acre capital, 160,000¢/acre revenue, 6 kW/acre and PR 0.35.
2. [Field conversion and structure](stage-02-field-conversion-structure.md) — Same guarded conversion path posts capital + 10% decommission and creates the energyUse seam.
3. [Generation physics](stage-03-generation-physics.md) — Wind uses capacityKw × PR × 8760 × windMultiplier; `energyKwhForDay` must remain solar-only.
4. [Weather dependence](stage-04-weather-dependence.md) — Daily windMs × regime multipliers feed the season mean and the settlement multiplier.
5. [Contract settlement](stage-05-contract-settlement.md) — 40% floor, 8¢/kWh, once per year, ALREADY_SETTLED on repeat.
6. [Export meter and power](stage-06-export-meter-power.md) — 50% export share; sell_power_export uses the same state meter and ignores caller price/quantity.
7. [NAV, decommission and resale](stage-07-nav-decommission-resale.md) — 60% resale basis and 10% liability reach NAV once; structure condition write-down is separate from energyCapacityFactor.
8. [Observation and alerts](stage-08-observation-alerts.md) — Status discloses condition, capacity, floor, export share, due day and enabling tools.
9. [Failure modes and recovery](stage-09-failure-modes-recovery.md) — Standing crop, cap, cash, duplicate settlement, caller kWh, storm, missing tool.
10. [Profit, invariants and repeatability](stage-10-profit-invariants-repeatability.md) — Reconcile capital, decommission, 8760 × PR × wind multiplier, floor, export and 8¢/kWh; repeat year 2.

## Cross-cutting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regression scenarios.
- [verification.md](verification.md) — method, evidence classes, what was not run, and limitations.
