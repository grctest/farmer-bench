# Stage 08 — Observation and alerts — solar array

Gate classification: **Partial**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: status tools are phase `*` and provider-visible | `diversification.ts#get_enterprise_status:360`, `operations.ts:870`, `registry.ts#providerVisibleTools:541` |
| source-verified: `buildObservation` publishes site counts only | `observe.ts#Observation.diversified:1785-1790`, assembly `:2426-2434` |
| source-verified: `energyExport` slice with enabling tool | `observe-views.ts:987-996` |
| source-verified: opportunity advertises wrong enabling tool | `profit-opportunities.ts#sell_power_export:351-355` (F-08) |
| source-verified: no energy settlement deadline | `observe-alerts.ts` (grep: no `settle_energy_contracts`) |
| source-verified: `solarMjToday` raw weather | `observe-views.ts#buildObservationContext:2295-2303` (F-07) |
| committed-artifact: observations should disclose prerequisites and next tool | `lat.md/tools.md#Observations:19-25` |

## Full implementation trace

Public tool/actions: `get_observation`, `get_enterprise_status`, `get_power_status`; opportunity list from `visibleProfitOpportunities`.
Schema/registration: all registered once; no placeholder; read-only views projected by `toolViewFor`.
Availability: observation/status are phase `*`; `availableToolsForState` admits them in every phase, including reflection, so an agent can always inspect state.
Handler → engine mutation: no mutation; `buildObservation` composes field views, alerts, deadlines, notices and `postings`, then caps notice volume and trims to the provider context window.
Engine mutation: none; field `solarMjToday` is derived from `dailyWeather`, not the settlement weather path (F-07).
Scheduler/Night: observation system is slot 16 of `CANONICAL_SYSTEM_ORDER`, so views are rebuilt after nightly settlement and before the next provider day.
Observation/alert: energy-specific data is limited to site counts, decommission total in `get_enterprise_status`, meter kWh/tariff/credit in `energyExport`, and raw power state in `get_power_status`. No condition, contracted floor, export share, settlement due day or `settle_energy_contracts` hint appears in observation; the opportunity `sell_power_export` names `settle_energy_contracts` even after a meter balance exists (F-08).
Ledger/NAV/settlement: read-only; `energyExport.creditCents` is an engine quote and does not post.
Invariants: no invariant on observation content.
Evidence class: source-verified; no runtime probe.

## Conclusion

The agent can see that a site and a meter exist and can find `settle_power_export` once a balance is present. It cannot see the settlement due day, floor, export share or condition from observation, and one opportunity points to the wrong tool. Partially functional.
