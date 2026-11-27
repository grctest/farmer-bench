# Stage 01 — Identity and economics — solar array

Gate classification: **Partial (Exposed partial; Reachable/Executed/Effective pass; Observable partial)**. Evidence: source-verified unless labelled otherwise.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: `solar` is one of two technologies | `src/farmbench/engine/diversified-enterprises.ts#ENERGY_TECHNOLOGIES:76` |
| source-verified: 900,000¢/acre capital, 120,000¢/acre revenue | `diversified-enterprises.ts#ENERGY_ECONOMICS:80-88` |
| source-verified: 12 kW/acre, PR 0.8 | `diversified-enterprises.ts#ENERGY_METER_PROFILES:91-99` |
| source-verified: 20-site cap | `diversified-enterprises.ts#MAX_ENERGY_SITES:253` |
| source-verified: status tool exposes sites/economics/liability | `src/farmbench/tools/registry/diversification.ts#get_enterprise_status:360-404` |
| source-verified: power tool exposes raw meter state | `src/farmbench/tools/registry/operations.ts#operationsToolEntries:870-887` |
| committed-artifact: diversified enterprises pay at most once per year | `lat.md/enterprise-economics.md#Diversified enterprises:43-47` |

## Full implementation trace

Public tool/action: `get_enterprise_status` / action `get_enterprise_status` (domain `markets`, phase `*`); `get_power_status` / action `get_power_status` (domain `operations`, phase `*`).
Schema/registration: both registered once through `diversificationToolEntries` (`diversification.ts#get_enterprise_status:360`) and `operationsToolEntries` (`operations.ts#operationsToolEntries:870`), assembled in `tools/registry.ts#TOOL_REGISTRY:401` with uniqueness asserted at `#TOOL_BY_NAME:453`. Generated closed fallback schemas from `input-schema-fallbacks.ts#fallbackArgKeysFor:709`; no hand-written schema; both have no required arguments.
Availability: `tools/registry.ts#availableToolsForState:519` filters by phase, `prerequisite` and active domain; status tools declare none, so they are available from the opening state. `providerVisibleTools` (`:541`) hides placeholders only.
Handler → engine: `get_enterprise_status` reads `state.extendedSystems?.diversified`, `ENERGY_TECHNOLOGIES`, `ENERGY_ECONOMICS`, `energyPaybackYears`, `energyNavDeltaCentsPerAcre` and `diversifiedDecommissionLiabilityCents`; `get_power_status` returns `state.extendedSystems?.power` plus `powerAvailable(state)`. No mutation.
Scheduler/Night: none; both are pure reads and callable in every phase including reflection.
Observation/alert: `buildObservation#diversified` publishes only counts; `energyExport` slice in `observe-views.ts#projectSalesSlices:987` publishes meter kWh, tariff and credit with `enablingTool: 'settle_power_export'`.
Ledger/NAV/settlement: no posting from reads; the capital/revenue constants feed `energyNavDeltaCentsPerAcre` used in status data and in `scoring.ts` structure valuation only after conversion.
Invariants: `assertStateInvariants` (`state/invariants.ts`) does not inspect status reads; stored sites are checked by `assertDiversifiedState` (`invariants-extra.ts:231`).
Evidence class: source-verified; no runtime probe.

## Conclusion

Identity, catalog economics, caps and read surface exist. `get_enterprise_status` does not publish structure condition, contracted floor, export share or settlement due day (F-09), and `get_power_status` does not expose site identity. Partially functional.
