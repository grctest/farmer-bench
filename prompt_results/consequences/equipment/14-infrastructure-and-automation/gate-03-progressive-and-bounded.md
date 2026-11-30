# Gate 03 — Progressive and bounded

Decay, overdue debt, flood/escape risk, drift and outage cost worsen under explicit
clamps with integer settlement.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Repeated deferred inspections accrue overdue days; repeated storms re-damage | `src/farmbench/engine/infrastructure-service.ts#infrastructureOverdueDays`, `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage` |
| Registration/availability predicate | Service-derate table bounds each kind; failed threshold at 20 pct condition | `src/farmbench/engine/infrastructure-service.ts#INFRASTRUCTURE_SERVICE_DERATES`, `#STRUCTURE_FAILED_CONDITION_PCT` |
| Handler | Due-day schedule per kind bounds the neglect window before failure | `src/farmbench/engine/infrastructure-service.ts#infrastructureDueDay` |
| Engine mutation | Outage 1..30 days; drift unit-interval; storm/flood pct caps; construct +10 | `src/farmbench/engine/power-system.ts#MAX_OUTAGE_DAYS`, `src/farmbench/engine/infrastructure-assets.ts#MAX_STORM_STRUCTURE_DAMAGE_PCT` (module-private), `#CONSTRUCT_CONDITION_GAIN_PCT` |
| Scheduler/Night caller | Drainage derates and automation power checks recomputed nightly from state | `src/farmbench/engine/infrastructure-service.ts#drainageAssetServiceFactor`, `src/farmbench/engine/automation-assets.ts#automationLoadWithinBackup` |
| Persisted state | Overdue days, failure stamps, outage counters, maintenance year indexes | `src/farmbench/engine/automation-assets.ts#lastMaintenanceYearIndex`, `src/farmbench/engine/power-system.ts#advancePowerNight` |
| Observation/alert | Condition-worn/service-due automation alerts name annual maintenance cost | `src/farmbench/engine/automation-assets.ts#automationAssetConditionAlerts`, `#AUTOMATION_SERVICE_DUE_CONDITION_PCT` (10) |
| Recovery action | Annual maintenance charged once per year per asset; repair bounded by quote | `src/farmbench/engine/automation-assets.ts#chargeAutomationAnnualMaintenance` |
| Buyer/disposal gate | Energy payback, NAV delta and decommission liability bounded per site | `src/farmbench/engine/diversified-enterprises.ts#energyPaybackYears`, `#digesterNavDeltaCents`, `#diversifiedDecommissionLiabilityCents` |
| Ledger/NAV settlement | Integer-cent postings; invariants cap outage, drift and asset counts | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/infrastructure-assets.ts#MAX_INFRASTRUCTURE_ASSETS` (100) |

Verdict: Fully functional
Evidence class: source-verified
