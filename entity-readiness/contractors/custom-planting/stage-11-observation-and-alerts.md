# Stage 11 — Observation and the next enabling tool (§3.11)

**Stage verdict: Partially functional. The enabling rejection and soil/field disclosures are source-verified; the observation omits quotes, booked share, service/field/week and actionable next steps for a booking. Evidence class: source-verified; runtime not re-probed.**

## Evidence matrix

| Claim | Exact source symbol | Class | Gate | Result |
|---|---|---|---|---|
| 8-week quotes, booked share, remaining crew-days, quoted rate, next week disclosed | `src/farmbench/tools/registry/machinery.ts#get_machinery_status.invoke` (206–233), `#get_contractor_market.invoke` (856–868) | source-verified | Observable | pass via tools |
| `buildObservation` discloses 8-week quotes / booked share / crew-days / rate | `src/farmbench/engine/observe.ts#Observation.contractor` (1503–1513) and `src/farmbench/engine/observe-views.ts` (2372–2384) expose only bookings + `npcContractorCapacityPct` | source-verified | Observable | **fail (CP-09)** |
| Booked week/field, locked cost, service visible in observation | `observe.ts` (1505–1511) exposes `id`, `kind`, `dueDay`, `dueYearIndex`, `amountCents` only — no `fieldId`, `service`, `crewDays`, `weekIndex` | source-verified | Observable | **fail (CP-09)** |
| Seed availability and soil temperature disclosed | `observe-views.ts` (1284, 1395–1406), `observe.ts` 514; `tools.md#Observations` `pendingInputs` (committed-artifact) | source-verified + committed-artifact | Observable | pass |
| `allowExternalLabor` disclosed | `observe.ts` 1749 | source-verified | Observable | pass |
| Enabling rejection names `plant_field` | `machinery.ts` (974–993) | source-verified | Observable / recoverable | pass |
| Alerts point to next action (rebook, meet quote, buy seed, wait for soil, plant, cancel) | `profit-opportunities.ts` (298–300) generic hire opportunity; `observe.ts` notices list (`observe.ts` 1756–1758). No contractor-specific deadline or enabling-tool alert; expiry notice has no enabling tool (`coop-system.ts` 434–444) | source-verified | Observable | **fail (CP-09)** |
| `contractorSource` on `get_shared_market` | `foundation.ts#sharedMarketReport` (612–621) has no contractor capacity or source; discriminator only on `advanced-systems.ts#competitorsTool` (1808–1811) | source-verified | Observable | **fail (CP-09)** |

## Full trace

- **Public tool/action + exact schema.** `get_machinery_status` (phase `*`), `get_contractor_market` (phase `*`), `get_competitors` (phase `*`), `get_shared_market` (phase `*`), `get_observation` (dispatcher-mediated, `observe.ts`).
- **Registration / availability predicate.** Read tools visible in every phase (`isToolAvailableInPhase`, `registry.ts#TOOLS_BY_PHASE` 452–468); `providerVisibleTools` (520–522).
- **Handler.** `machinery.ts#get_machinery_status.invoke` (190–304), `#get_contractor_market.invoke` (851–883); `advanced-systems.ts#competitorsTool.invoke` (1790–1814); `foundation.ts#invokeFoundation` (817–819).
- **Engine mutation.** None (read-only views).
- **Scheduler / Night caller.** Night notices are produced by `coop-system.ts#settleDueContractorBookings` (417, 434–444, 464–474, 501–511) and surfaced through `buildObservation`.
- **Persisted state + invariants.** `state.scheduled` bookings and `state.reputation` are the source of the view; `observe-views.ts` (2372–2384) derives from them.
- **Observation / alert.** `buildObservation` (`observe.ts` 1713, 1828, 1749, 1756–1758); `observe-views.ts` (2360–2384); `src/farmbench/engine/observe-alerts.ts` has no contractor entry (source-verified absence).
- **Ledger / NAV settlement.** No posting from reads.
- **Exact source symbols.** `observe.ts#buildObservation`, `#Observation.contractor`; `observe-views.ts` contractor block; `machinery.ts#get_machinery_status`, `#get_contractor_market`; `advanced-systems.ts#competitorsTool`; `foundation.ts#sharedMarketReport`; `profit-opportunities.ts#visibleProfitOpportunities`; `coop-system.ts#settleDueContractorBookings`.

## Findings

CP-08, CP-09, CP-12. Runtime not re-probed.
