# Stage 2 - Complaint

`recordNeighbourComplaint` writes one state-bound complaint with a unique id and a standing consequence.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | Complaint notices and `communityAlerts` name `respond_to_complaint` (`community.ts:1470-1502`) |
| Executed | Pass | [[src/farmbench/engine/community.ts#recordNeighbourComplaint]] increments `complaints` and debits standing (`625-642`) |
| Bounded | Pass | `complaintStandingDelta` clamps magnitude to 0.5-1.5 and derives the debit from the event band (`174-199`) |
| Not caller-flagged | Pass | Night complaint kinds come from `causalComplaintSignals` from real state (spills, erosion, work orders, incidents, spray violations) (`1010-1065`, `1428-1465`) |
| Observable | Pass | Notice code + neighbour id + magnitude (`1412-1426`) |
| Durable | Pass | `NeighbourState.standing`/`complaints` persist across tick and year |

## Trace

- Engine: `adjustNeighbourStanding` clamps 0..100 and stamps the interaction day (`569-593`).
- Night callers: `applyCommunityComplaintEvents` (`1365-1468`), wildlife and security signals (`1268-1363`).
- Drift chain: `recordDriftComplaintAtMagnitude` returns the persisted standing and terms multiplier (`861-896`).
- Source symbol: [[src/farmbench/engine/community.ts#recordNeighbourComplaint]]. Evidence class: **source-verified**.

Fully functional.
