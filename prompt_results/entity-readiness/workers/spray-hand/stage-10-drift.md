# Stage 10 — Drift, neighbours and pollinators

## Scope

`driftComplaintRisk` and `recordNeighbourComplaint` turn an upwind/high-wind/high-rate application into a complaint that lowers neighbour standing via `adjustNeighbourStanding`; neighbour notification for sensitive ground; pollinator/beekeeper coordination for flowering; drift has economic and reputational consequence.

## Stage verdict

**Partially functional** — the complaint → standing → terms chain is live, but downwind geometry disagrees across modules (SPRAY-02) and pollinator notification is advisory rather than a hard gate.

## Evidence matrix

| Layer | Detail | Source symbol | Evidence class |
|---|---|---|---|
| Public tools | `get_drift_risk` (community domain) returns neighbour distance/bearing, wind, risk and a decision; `manage_work_windows`, `scout_field`; `get_spray_stop_status`. | `tools/registry/community.ts#get_drift_risk`; `tools/registry/observability.ts#get_spray_stop_status` | source-verified |
| Pre-booking risk | `spray_field` computes `driftComplaintRisk(state, {windMs, windDirectionDeg}, cropId)` and holds above tolerance with `PRECONDITION_FAILED` + `enablingTool: get_drift_risk`. | `tools/registry/field-work.ts`; `engine/application-constraints.ts#sprayDriftDecision` | source-verified |
| Settlement complaints | `applySprayWorkOrderCore` → `applySprayDriftComplaints` computes exposure with `sprayPassGeometry`/`sprayDriftExposureFromGeometry`, rolls seeded per-order chance (halved by same-day `spray_guard`), calls `recordDriftComplaint` → `recordDriftComplaintAtMagnitude` → `recordNeighbourComplaint` → `complaintStandingDelta` → `adjustNeighbourStanding`, emits `SPRAY_DRIFT_COMPLAINT` and returns `DriftComplaintChain` with post-complaint terms multiplier. | `engine/crop-interventions.ts#applySprayDriftComplaints`, `sprayComplaintMagnitude`; `engine/community.ts#recordDriftComplaint`, `recordNeighbourComplaint`, `adjustNeighbourStanding` | source-verified |
| Standing effect | Standing clamped 0..100 from 50; drift docks 12 points default scaled by `clampComplaintMagnitude`; `communityStandingMultiplier` prices neighbour terms; `nearestSensitiveNeighbour` picks the target. | `engine/community.ts#COMMUNITY_DEFAULT_STANDING`, `communityStandingMultiplier`, `nearestSensitiveNeighbour` | source-verified |
| Pollinators | `bloomSprayHiveRisk` adds a `POLLINATOR_ADJACENCY` warning naming `manage_bees,spray_field`; `notifyPollinators` records a `pollinatorNotice`; `pollinatorCovered` reduces the bloom efficacy cut. `POLLINATOR` is a strict-only label block. | `tools/work-order-label-checks.ts`; `engine/sprayer-hygiene.ts#notifyPollinators`, `pollinatorNoticeActive` | source-verified |
| Notification for sensitive ground | `waterSetbackGate` is exposed and reports a `WATER_SETBACK_VIOLATION` for fields within 30 m of a water body; advisory readout. `manage_sprayer notify` records pollinator notification. | `engine/community.ts#waterSetbackGate`; `tools/registry/community.ts` | source-verified |
| Persisted state / invariant | Complaint records and standing survive in `extendedSystems.community`; `assertCommunityState` validates bounds; drift chains are persisted. | `engine/state/invariants-community.ts`; `engine/community.ts#DriftComplaintChain` | source-verified |

## Trace summary

A completed spray with downwind geometry rolls a seeded complaint; a complaint is a persisted record that docks neighbour standing and returns a terms multiplier — not a log line. Pollinator coordination reduces bloom efficacy loss and is a strict-mode label block, but in standard policy it is priced/advisory. The main correctness risk is the geometric convention split: the pre-booking hold (`driftComplaintRisk`) and the label `DRIFT_OFF_TARGET` reason use opposite wind conventions relative to `driftDepositionFactor` (SPRAY-02).

## Findings referenced

- SPRAY-02; SPRAY-03.
