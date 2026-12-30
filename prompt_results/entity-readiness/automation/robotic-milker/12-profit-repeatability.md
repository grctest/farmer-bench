# 12. Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day year for `robotic_milker` through 18,000,000¢
capital, 900,000¢ service, power and 4 h/day of labour saved, against the real
effect; repeat a second season for condition/rule persistence and
`assertStateInvariants`; report technical support and economic viability
separately.

## Stage verdict

**Partially functional / economic viability not established
(source-verified; no runtime probe).** The state, invariants and repeatability
machinery is present; the asset's own cash effect is a cost centre whose sole
production effect is a stamp that is partly defeated (F-01).

## Fixed setup recorded

| Item | Value |
|---|---|
| Seed | `'farmbench'` (default `runNightAutomations` seed) |
| Ruleset | `realism_v1` |
| Opening | canonical opening farm (`buildStartingState`) |
| Horizon | 365 days |
| Probe | not run |

## Evidence matrix

| Check | Source | Evidence class | Result |
|---|---|---|---|
| 18,000,000¢ capital | `AUTOMATION_ASSET_PROFILES.robotic_milker` | source-verified | Pass |
| 900,000¢/yr maintenance | `chargeAutomationAnnualMaintenance` | source-verified | Pass (pro-rated install year; once/yr) |
| 1.5 h/day still required | `chargeAutomationLabourNight` | source-verified | Pass (985,500¢/yr at 1,800¢/h) |
| 4 h/day saved | `automationLabourHoursForState` → capacity reserve | source-verified | Pass (2.5 h/day net into `overheadReserveHoursForState`) |
| 6 kW power gate | `installedAutomationLoadKw` | source-verified | Pass |
| Real production delta | `autoMilking` + `livestock-tick` | source-verified | **Partial (F-01)** |
| No milk lot from the milker | `autoMilking` | source-verified | Pass (honest stamp-only) |
| Condition persists across years | persisted `conditionPct` | source-verified | Pass (static) |
| Rule binding persists | persisted `state.automation.rules` | source-verified | Pass (static) |
| Invariants accept the asset | `assertLeverageState` | source-verified | Pass (static) |

## Cost / effect reconciliation (source arithmetic)

- **Capital**: 18,000,000¢ one-time. A parlor costs 9,000,000¢ or 200,000¢/month
  to lease (`catalog/data/equipment.json`), so the milker is twice the purchase
  price of the parlor it replaces.
- **Annual maintenance**: 900,000¢ per full year, charged once per asset-year
  by the Night pass (install year pro-rated by remaining days).
- **Still-required labour**: 1.5 h/day × 365 × 1,800¢/h = 985,500¢/yr debited
  by `chargeAutomationLabourNight`.
- **Power**: 6 kW of installed load; no grid kWh tariff is modelled, but any
  outage must be carried by a ≥6 kW generator, burning fuel (`utilities`/`cash`).
- **Capacity benefit**: `automationLabourHoursForState` reports 4 − 1.5 =
  2.5 net hours/day, subtracted from the overhead reserve
  (`capacity.ts#overheadReserveHoursForState`), so it raises schedulable crew
  time rather than posting cash.
- **Production benefit**: the milker creates no milk lot. It allows
  `collect` without a parlor and, in principle, keeps `missedMilkings` at 0 so
  `missedMilkingFactor` does not cut yield by 15% per missed session. F-01 means
  that second benefit is lost once the herd has been collected once, which is
  the normal dairy path.
- **Conclusion**: on the 365-day source arithmetic the asset is a net cash cost
  (≥1,885,500¢/yr of maintenance + labour before power) with no direct milk
  revenue; only a parlor-avoidance and capacity case could justify it. A
  runtime-probed fixed-seed run is required to establish profitability.

## Full trace

- **Public tool/action**: `buy_automation`, `set_automation`,
  `get_automation_status`, `get_nav_breakdown`; `manage_livestock action:collect`.
- **Exact schema**: as in stages 1–10.
- **Registration / availability predicate**: phase `M/A/E` for purchase/service,
  `*` for reads; no hidden state.
- **Handler / engine mutation**: stages 2, 5, 6, 10.
- **Scheduler / Night caller**: `scheduler` system → `runNightAutomations`;
  ordered before `livestock` in `CANONICAL_SYSTEM_ORDER`.
- **Persisted state / invariants**: `extendedSystems.automationAssets`,
  `state.automation.rules`, `extendedSystems.power`,
  `extendedSystems.lastAutomationNight`; `assertLeverageState` and
  `assertAdvancedSystemsState` are invoked from
  `state/invariants.ts#assertStateInvariants` after every tick (including the
  year boundary).
- **Observation / alert**: condition/service alerts (stage 6), status load
  (stage 7), automation observation view (stage 9).
- **Ledger / NAV settlement**: purchase, service, maintenance, resale and
  generator-fuel postings; NAV bucket `automationAssets`; forced haircut 0.6.
- **Exact source symbols**:
  `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES`,
  `src/farmbench/engine/automation-assets.ts#chargeAutomationAnnualMaintenance`,
  `src/farmbench/engine/automation.ts#chargeAutomationLabourNight`,
  `src/farmbench/engine/scheduler/capacity.ts#overheadReserveHoursForState`,
  `src/farmbench/engine/scoring.ts#computeNav`,
  `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
- **Evidence class**: `source-verified` only.

## Findings

- **F-01 (High)** — the yield-protection benefit is defeated for collected
  herds; this is what makes a "standing rule with executed effect" not
  profitable.
- **F-07 (Low)** — labour upkeep still charges for worn-out/unpowered assets.

## Regression scenarios

- Positive: two consecutive 365-day seasons with the same seed keep the asset's
  condition, `lastMaintenanceYearIndex` and `set_milking` rule; the invariant
  hub accepts both seasons; maintenance posts once per year.
- Negative: a fixed-seed run with a bound milker, no parlor and repeated
  `collect` must show `missedMilkings === 0` after each Night; with F-01 open it
  ends each uncollected night at `missedMilkings === milkings` and loses 15% per
  session of yield.
