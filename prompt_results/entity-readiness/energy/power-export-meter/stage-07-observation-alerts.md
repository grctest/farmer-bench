# Stage 07 — Observation and alerts — power export meter

Gate classification: **Partial**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: `get_power_status` returns raw meter + availability | `operations.ts#get_power_status:878-885` |
| source-verified: `energyExport` slice with quote and enabling tool | `observe-views.ts:987-996`, type `observe.ts:1501-1508` |
| source-verified: opportunity names wrong tool when meter exists | `profit-opportunities.ts#sell_power_export:351-355,536-541,745-746` (F-08) |
| source-verified: no export share/floor/due day disclosure | `get_power_status`, `buildObservation` (F-09) |
| source-verified: outage alerts name power status, not export block | `observe-alerts.ts:1088-1089,1742-1743` |
| committed-artifact: observations should disclose prerequisites and next tool | `lat.md/tools.md#Observations:19-25` |

## Full implementation trace

Public tool/actions: `get_observation`, `get_power_status`, `get_enterprise_status`.
Schema/registration: all registered once, phase `*`, read-only views via `toolViewFor`, provider-visible, no placeholders.
Availability: available in every phase, including reflection; `availableToolsForState` applies no prerequisites.
Handler → engine mutation: none; `buildObservation` composes slices, alerts, deadlines and notices, then truncates notice volume for the prompt window.
Engine mutation: none; meter values come directly from `powerExportQuoteCents(state)`, so the displayed kWh/credit match the settlement quote.
Scheduler/Night: observation is the final tick system; post-Night meter changes are visible next morning; if an outage cleared the meter, observation reports zero without history.
Observation/alert: raw meter, tariff, credit and `settle_power_export` hint are published once `exportableKwh > 0` (or a digester proxy). Missing: share, floor, due day and a `settle_energy_contracts` prerequisite chain from the empty-meter state; conflicting opportunity tool name (F-08).
Ledger/NAV/settlement: read-only, no posting; `creditCents` is a quote, not a receivable.
Invariants: none on observation.
Evidence class: source-verified; no runtime probe.

## Conclusion

The balance itself is observable and matches the quote. The surrounding decision fields and enabling hints are incomplete or contradictory, so an agent can be misled about how to settle and why a balance disappeared.
