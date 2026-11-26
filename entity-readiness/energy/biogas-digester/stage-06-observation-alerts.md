# Stage 06 — Observation and alerts — biogas digester

Gate classification: **Partial**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: `get_enterprise_status` phase `*` | `diversification.ts#get_enterprise_status:359-404` |
| source-verified: status returns raw digesters only | `diversification.ts:372-401` (F-09) |
| source-verified: observation exposes digester count and revenue proxy | `observe.ts:2426-2434`, `observe-views.ts:987-996` |
| source-verified: opportunity names `build_digester` | `profit-opportunities.ts:206-210` |
| source-verified: no digester deadline in alerts | `observe-alerts.ts` grep: no `settle_biogas_revenue` |
| committed-artifact: observations should expose next enabling tool | `lat.md/tools.md#Observations:19-25` |

## Full implementation trace

Public tool/actions: `get_observation`, `get_enterprise_status`, `get_power_status` (power prerequisite), `manage_market_channels` for byproduct status.
Schema/registration: each registered once; read-only views projected by `toolViewFor`; no placeholders.
Availability: phase `*` reads available in all phases, including reflection; no prerequisite, so an agent can inspect herd and power before building.
Handler → engine mutation: none; `buildObservation` composes fields, alerts, deadlines, postings and the four-item opportunity slice.
Engine mutation: none; `buildObservation#diversified` counts digesters; `energyExport` slice reports `digesterAnnualRevenueCents: digesterNavDeltaCents()` even when no digester exists (constant proxy, not state truth).
Scheduler/Night: observation is the final tick system; status reads after Night reflect the year stamp.
Observation/alert: no head gate, flat flag, structure condition, settlement due day, digestate lot or enabling tool for `settle_biogas_revenue`/`apply_digestate`; the two guard failures on `apply_digestate` are harness faults (F-05).
Ledger/NAV/settlement: read-only; no posting from observation.
Invariants: none on observation.
Evidence class: source-verified; no runtime probe.

## Conclusion

An agent learns only that a digester exists. None of the state-derived prerequisites or due dates needed to run the loop are published, and guard failures are misclassified. Partially functional.
