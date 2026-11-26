# Stage 10 — Drift, neighbours and pollinators

Persona: seed `1`, `standard`, canonical opening, 365-day horizon. Runtime **not re-probed**.

## Evidence matrix

| Trace element | Exact source symbol (file:line) | Verified reality | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | `spray_field` (`field-work.ts:118-136`) with `bufferM`, `stopRule`, `tankMixIds`; `manage_bees` actions (`lat.md/tool-domains.md:43-46`); `get_community_status` `src/farmbench/tools/registry/community.ts` | Buffer/stop-ticket and bee coordination reachable through public tools | source-verified |
| Registration / availability predicate | `fieldWorkToolEntries`, `communityToolEntries`, bees tool entries — all single provider-visible entries | No duplicate registrations | source-verified |
| Handler | `applySprayDriftComplaints` `src/farmbench/engine/crop-interventions.ts:216-305`; `priceSprayStopBreach` `src/farmbench/engine/spray-ticket-terms.ts:263-303`; `get_community_status` exposes `driftComplaintRisk` `community.ts:960` | Real complaint and ticket-breach paths | source-verified |
| Engine mutation | `driftComplaintRisk` `src/farmbench/engine/community.ts:380-417`; `recordNeighbourComplaint` `:355-372`; `adjustNeighbourStanding` `:300-323`; `sprayGuardCoverFactor` `src/farmbench/engine/task-assignments.ts:228-236` (halves complaint odds with same-day `spray_guard`) | Upwind/high-wind/high-rate geometry drives a seeded complaint and docks standing | source-verified |
| Scheduler / Night caller | `applySprayWorkOrder` `src/farmbench/engine/crop-operations.ts:867-904` → drift/stop pricing `:749-830`; `applySprayDriftComplaints` also called by `spray-ticket-terms.ts:303`; bee drift exposure `src/farmbench/engine/bees.ts:868-920,1449` | Live at spray settlement and bee night passes | source-verified |
| Persisted state + invariants | `neighbours[].standing/complaints` `community.ts`; `neighbourStanding` validated `invariants-community` (`lat.md/invariants.md:19-23`) | Standing and complaints persist | source-verified |
| Observation / alert | `SPRAY_DRIFT_COMPLAINT` / `SPRAY_STOP_BREACH` notices `crop-interventions.ts:291-301`, `crop-operations.ts:790-806`; `communityReport` `community.ts:280-296` | Complaints observable | source-verified |
| Ledger / NAV settlement | `priceSprayStopBreach` posts rebook cost `crop-operations.ts:807-830`; standing → NAV `src/farmbench/engine/scoring.ts:366-377`; `communityStandingMultiplier` used in `pricedSprayStandingMultiplier` `src/farmbench/tools/work-order-planning.ts:346-350` | Complaint has cash and NAV consequences, not just a log line | source-verified |

## Full trace

- **Public tool/action + schema.** `spray_field` with an optional ticket (`bufferM`, `stopRule`) and `manage_bees` coordination (notification is via `manage_sprayer action=notify`, `src/farmbench/engine/sprayer-hygiene.ts:463`, exposed by `sprayer-hygiene.ts` registry). Neighbour standing is readable via community status.
- **Registration/availability.** All single, provider-visible.
- **Handler/engine mutation.** `applySprayDriftComplaints` derives setback from wind (`driftSetbackDistanceM` `src/farmbench/engine/weather.ts:1372`) and deposition geometry; rolls per sensitive neighbour on the `weather` stream; on a hit calls `recordNeighbourComplaint` (standing −8/−12 by kind, complaints +1) and emits a notice. `sprayGuardCoverFactor` halves the odds when a `spray_guard` chore was assigned that day. A stop-rule breach routes into the same complaint path plus a priced rebook (`SPRAY_STOP_HOURLY_COST_CENTS`).
- **Scheduler/Night.** Settlement is at work-order completion; bee drift exposure and hive health losses roll in `bees.ts` night passes; `pollinatorNoticeActive` is checked at settlement (bloom without notice ×0.9 efficacy `crop-operations.ts:620-630`).
- **Persisted state/invariants.** Neighbour standing/complaints survive ticks and are validated.
- **Observation/alert.** Complaint/stop-breach notices and community report.
- **Ledger/NAV.** Standing loss is scored into NAV (`STANDING_CENTS_PER_POINT`), and lowered standing changes future spray standing multipliers.

## Seven gates

| Gate | Result | Why |
|---|---|---|
| Exposed | Pass | Spray/ticket/bee/community tools exposed |
| Reachable | Pass | Neighbour state present in standard opening |
| Executed | Pass | Complaint roll has live settlement caller |
| Effective | Pass | Standing, NAV and cash consequences real |
| Observable | Pass | Complaints and standing visible |
| Settled | Pass | Complaint persists; penalty/NAV posted |
| Repeatable | Not re-probed | Second cycle would re-roll on a fresh seeded draw |

## Stage verdict

**Fully functional** on source evidence. Drift is a real seeded event with a standing and NAV consequence; pollinator coordination changes efficacy and bee health; neighbour notification is not the solver but a documented priced input (SH-06 concerns its non-blocking status at booking, recorded in stage 2).
