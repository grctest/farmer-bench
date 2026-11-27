# Stage 08 — Observation and alerts — wind turbine site

Gate classification: **Partial**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: status tools phase `*` and provider-visible | `diversification.ts#get_enterprise_status:360`, `operations.ts:870`, `registry.ts#providerVisibleTools:541` |
| source-verified: observation exposes site counts only | `observe.ts#Observation.diversified:1785-1790`, assembly `:2426-2434` |
| source-verified: meter quote slice | `observe-views.ts:987-996` |
| source-verified: no wind settlement deadline or multiplier readout | `observe-alerts.ts` grep; `observe-views.ts` (F-09) |
| source-verified: unadjusted weather readout | `observe-views.ts#buildObservationContext:2295-2303` (F-07) |
| committed-artifact: observations should expose prerequisites and next tool | `lat.md/tools.md#Observations:19-25` |

## Full implementation trace

Public tool/actions: `get_observation`, `get_enterprise_status`, `get_power_status`, `get_climate`.
Schema/registration: one entry per name; read-only views projected by `toolViewFor`; no placeholders.
Availability: phase `*` reads available in all phases including reflection; `availableToolsForState` applies no prerequisites.
Handler → engine mutation: no mutation; `buildObservation` composes field/weather views, alerts, deadlines, notices and postings, caps notices and trims to the provider window.
Engine mutation: none; `solarMjToday`/`windMs` come from `dailyWeather`, not the regime-adjusted settlement path (F-07).
Scheduler/Night: observation is the last canonical tick system, so post-Night state is reflected next morning.
Observation/alert: energy data is limited to counts, raw sites, decommission total and meter quote; no condition, contracted floor, export share, wind multiplier, generation basis or settlement due day; opportunity `sell_power_export` points to `settle_energy_contracts` (F-08).
Ledger/NAV/settlement: read-only; quote does not post.
Invariants: none on observation content.
Evidence class: source-verified; no runtime probe.

## Conclusion

An agent can discover that a wind site and meter exist but cannot read the state-derived values that govern settlement. Partially functional.
