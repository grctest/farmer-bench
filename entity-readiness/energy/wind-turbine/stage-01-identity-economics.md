# Stage 01 — Identity and economics — wind turbine site

Gate classification: **Partial (Exposed partial, read/execute pass, Observable partial)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: `wind` is one of two technologies | `diversified-enterprises.ts#ENERGY_TECHNOLOGIES:76-77` |
| source-verified: 1,400,000¢/acre capital, 160,000¢/acre revenue | `diversified-enterprises.ts#ENERGY_ECONOMICS:87` |
| source-verified: 6 kW/acre, PR 0.35 | `diversified-enterprises.ts#ENERGY_METER_PROFILES:98` |
| source-verified: 20-site cap | `diversified-enterprises.ts#MAX_ENERGY_SITES:253` |
| source-verified: status exposes sites/economics/liability | `diversification.ts#get_enterprise_status:360-404` |
| source-verified: meter exposed by power status | `operations.ts#operationsToolEntries:870-887` |
| committed-artifact: field-to-energy conversion documented | `lat.md/enterprise-economics.md#Diversified enterprises:43-47` |

## Full implementation trace

Public tool/action: `get_enterprise_status` (markets, `*`) and `get_power_status` (operations, `*`).
Schema/registration: one entry each in `diversificationToolEntries` and `operationsToolEntries`; assembled by `tools/registry.ts#TOOL_REGISTRY:401`; uniqueness asserted at `#TOOL_BY_NAME:453`; generated closed fallback schemas with no required arguments; `providerVisibleTools:541` hides placeholders only.
Availability: `availableToolsForState:519` filters phase, prerequisite and domain; both are phase `*` with no prerequisite, so available from the opening state.
Handler → engine mutation: status reads `state.extendedSystems.diversified`, `ENERGY_TECHNOLOGIES`, `ENERGY_ECONOMICS`, `energyPaybackYears`, `energyNavDeltaCentsPerAcre`, `diversifiedDecommissionLiabilityCents`; power status reads raw `power` and `powerAvailable`. No mutation.
Engine mutation: none for reads; stored site carries `capacityKw`/`performanceRatio` set at conversion.
Scheduler/Night: no scheduler involvement; reads are available in reflection and after Night commits.
Observation/alert: `buildObservation#diversified` publishes counts only; `observe-views.ts#energyExport` publishes meter quote; no wind-specific condition/floor/due-day (F-09).
Ledger/NAV/settlement: no posting; economics constants feed status data and later structure NAV.
Invariants: hub validates stored sites via `assertDiversifiedState:231`; reads are unchecked.
Evidence class: source-verified; no runtime probe.

## Conclusion

Wind identity and economics are catalog-backed and bounded. The status surface lacks the condition, floor, export share and due day needed to manage the site (F-09), and native conversion is blocked by F-01. Partially functional.
