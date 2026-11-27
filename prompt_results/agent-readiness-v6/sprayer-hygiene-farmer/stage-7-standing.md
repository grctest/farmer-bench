# Stage 7: Standing — sprayer-hygiene farmer

## Stage verdict

Partially functional (source-verified; runtime not re-probed).

## Scope

Drift deposition, neighbour complaints, standing adjustment, Night inspection lottery, fines, observations, and non-duplication of violations.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | Complaint/standing reads are `'*'` observability tools; no dedicated standing mutation tool for the persona | source-verified |
| Provider schema / aliases | Standing readouts exposed through `get_observation`/`get_field_status` | source-verified |
| Dispatcher validation | Not applicable to reads; mutations happen at spray completion | source-verified |
| Handler | `engine/community.ts#driftComplaintRisk` (571), `#recordNeighbourComplaint` (516), `#adjustNeighbourStanding` (461) | source-verified |
| Engine mutation | `engine/crop-interventions.ts#applySprayDriftComplaints` (242) uses `weather.ts#driftDepositionFactor` (1340) and records one complaint per risk roll (294-327) | source-verified |
| Scheduler / Night caller | `engine/finance/compliance-night.ts#inspectionLotteryNight` (18) prices recorded violations; `applySprayLabelChecks` records each cut once via `recordViolation` | source-verified |
| Persisted state / invariants | Standing stored on neighbour state; notice ids deduplicated with `uniqueId`-style guards in the spray-stop path (`crop-operations.ts:872-900`) | source-verified |
| Observation / alert | `buildObservation` merges spray-stop breach notices with enabling tools | source-verified |
| Ledger / NAV / scoring | Standing and compliance fines are consumed by scoring through `engine/scoring.ts#scoreFarmRun` and NAV adjustments | source-verified |

## Positive path

A clean, in-label spray with a valid buffer produces no new violation; a drift-risk pass records a single complaint, adjusts neighbour standing and exposes a priced consequence at Night inspection.

## Negative / guard path

Rejection at booking returns pristine state (`registry-work-orders.ts:1474-1480,1654-1664`), so no violation or complaint is recorded for an order that never ran; spray-stop breach posts an idempotent single notice keyed by order id (`crop-operations.ts:873`).

## Exact source citations

- `src/farmbench/engine/weather.ts#driftDepositionFactor`
- `src/farmbench/engine/community.ts#driftComplaintRisk`, `#recordNeighbourComplaint`, `#adjustNeighbourStanding`
- `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints`
- `src/farmbench/engine/finance/compliance-night.ts#inspectionLotteryNight`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

No new source-verified defect at this stage; the standing chain has live callers end to end. Mitigation values and fine amounts are source constants, not probed outcomes.
