# Stage 10 — Observation and alerts (`hill_quarter_160`)

**Stage verdict: Fully functional.** Field and auction reads disclose the C soil class, erosion/stone/compaction exposure, the engine reserve and pre-bid neighbour competition, deadlines and the next enabling tool. No relevant deadline is hidden. The one disclosure gap is HQ-03 (pre-acquisition slope/erosion exposure absent from the lot row), recorded in `findings-and-fixes.md`.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| `get_field_status` publishes soil class, erosion, stone, compaction, trafficability, lime, drainage | source-verified | `tools/registry/observability.ts:591-707` |
| `get_land_auctions` publishes soil class, reserve, neighbour bids, window, daysUntilClose | source-verified | `land-auctions.ts:229-271` |
| `buildObservation`, `MAX_OBSERVED_NOTICES = 100`, `NEAR_TERM_DEADLINE_DAYS = 3` | source-verified | `engine/observe.ts#buildObservation:4013`; `observe-views.ts:30,33` |
| Lease notice/renewal alerts with `give_lease_notice`/`get_lease_status` enabling tools | source-verified | `observe-alerts.ts:781-800` |
| `zoneBriefingAlerts` surfaced in observation under `realism_v1` | source-verified | `zone-observation.ts#zoneBriefingAlerts:45`; `observe-views.ts:5034` |
| Rejection codes name enabling tools and suggested bids | source-verified | `land-auctions.ts:404-483`; `leases.ts:882-891,1063-1072` |

## Complete trace

- **Public tool/action + exact schema.** `get_field_status`, `get_land_auctions`, `get_lease_status`, `get_erosion_status`, `get_drainage_status`, `get_observation`, `get_upcoming_obligations`. All `phase: '*'` except obligation reads; generated closed schemas accept `fieldId`/`field_id`, `auctionId`, paging and `include_zones`. Single registrations; no prerequisites.
- **Registration and availability predicate.** Reads are agent-admitted and always available. `enablingToolCoverageReport` validates every advertised hint against provider-visible names (`registry.ts#enablingToolCoverageReport:1010-1016`).
- **Handler.** `get_field_status` maps each field row with `soilClass` from state (`observability.ts:600`) and erosion/stone/compaction/drainage from state (`observability.ts:640-707`). `get_land_auctions` computes the reserve and neighbour preview (`land-auctions.ts:167-272`). `buildObservation` folds notices, deadlines, opportunities and alerts into a bounded observation (`observe.ts#buildObservation:4013`; `observe-views.ts#buildObservationTail:4896`).
- **Engine mutation.** None; all are reads. `observe-alerts.ts` computes deadlines from persisted notices/scheduled items without writing state.
- **Scheduler/Night caller.** `get_observation` is invoked per round by the runner; `buildObservationContext`/`buildObservationTail` include `zoneBriefingAlerts` and near-term deadlines (`daysUntil <= NEAR_TERM_DEADLINE_DAYS`) and cap notices at `MAX_OBSERVED_NOTICES` (`observe-views.ts:5128,5225-5229`).
- **Persisted state and invariants.** Observations read `state.notices`, `state.obligations`, `state.scheduled`, `state.leases`, `state.landAuctions`, `state.fields`. No state writes; alerts are projections (`enabling-tool-integrity.ts#validateRegisteredToolReference` checks hint names).
- **Observation/alert.** `lease_notice` at `lease.noticeDay` → `give_lease_notice`; `lease_renewal` at `lease.renewalDay` → `get_lease_status` (`observe-alerts.ts:781-800`). `get_lease_status` publishes `noticeMissed`/`noticeRequiredDay` (`leases.ts#leaseNoticeStatus:220-256`) and `pendingLeaseSettlements` quotes. `zoneBriefingAlerts` adds cause chains and enabling tools (`zone-observation.ts:45-69`).
- **Ledger/NAV settlement.** Observations include `navCents` and `stateHash` in tool envelopes (`registry.ts#exportToolSchemas:1204-1215`), so the agent sees state-derived NAV with each result; no posting occurs.
- **Exact symbols.** `observability.ts:591-707`; `land-auctions.ts:229-271`; `observe.ts#buildObservation:4013`; `observe-views.ts#MAX_OBSERVED_NOTICES:30`, `#NEAR_TERM_DEADLINE_DAYS:33`, `#buildObservationTail:4896`; `observe-alerts.ts:781-800`; `realism/zone-observation.ts#zoneBriefingAlerts:45`.

## Note on HQ-03

The auction lot row publishes `soilClass: 'C'` but neither `slopePct` nor an erosion exposure note, and `hill_quarter_160` has `features: []` so no `floodRisk`/`programEligible` flags appear. The agent can still infer the C-class via `slopePctForField` only after acquiring a field; before the bid, the lot gives no explicit erosion disclosure. This is a material agent-friction finding (HQ-03), not a hidden deadline.
