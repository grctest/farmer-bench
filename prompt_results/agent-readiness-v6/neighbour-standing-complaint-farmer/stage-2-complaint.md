# Stage 2 — Complaint

One complaint records one state-bound standing debit and increments the neighbour's complaint count; both the agent tool and the Night causal path are live. Evidence: **source-verified**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `file_complaint` (registry/community.ts:1370-1427); respond/complaint chain at :1513-1625 |
| Reachable | Pass | seeded neighbours; `findNeighbour` + `COMMUNITY_COMPLAINT_KINDS` |
| Executed | Pass | `recordNeighbourComplaint` (community.ts:516-533) writes standing delta and `complaints + 1` |
| Effective | Pass | `complaintStandingDelta` (community.ts:179-186) bounded magnitude; `adjustNeighbourStanding` clamps |
| Observable | Pass | `complaintChain` (community.ts:881-947), `communityAlerts` enabling tool |
| Settled/durable | Pass | persisted on `state.neighbours`; idempotent notice ids in Night paths |
| Repeatable | Pass | duplicate guard by notice id; magnitude clamped to 0.5..1.5 |

## Complete trace

- **Public tool / schema:** `file_complaint` (order 88, phase `M/A/E`) args `neighbourId`/`neighbour_id`, `kind` (one of six published kinds), `magnitude` (clamped, echoed in `ignoredArgs`); returns `standingDelta`, `direction: farm_to_neighbour`.
- **Registration / predicate:** `communityToolEntries` → `TOOL_REGISTRY` (registry.ts:194); validation via `validateToolArgs` then `invokeTool`.
- **Handler:** `registry/community.ts:1379-1425` — unknown neighbour → `UNKNOWN_NEIGHBOUR`; bad kind → `VALIDATION_ERROR`; then `recordNeighbourComplaint` + `recordCommunityReputation`.
- **Engine mutation:** `community.ts#recordNeighbourComplaint:516` → `adjustNeighbourStanding:461` (bounded) and `complaints + 1`; `mirrorNeighbourStanding` (registry:102) mirrors standing into reputation so quotes and neighbours agree.
- **Scheduler / Night:** `applyCommunityComplaintEvents` (community.ts:1081) via `lifecycle-night.ts:24` covers events, causal nuisance, wildlife and security complaints.
- **Persisted state / invariants:** `state.neighbours`, `state.notices`, `state.reputation`; `invariants-community.ts` validates.
- **Observation / alert:** `complaintChain`, `communityObservationBlock:950`, `communityAlerts:1182`.
- **Ledger / NAV:** no direct cash for a filed complaint; standing enters NAV quality buckets only.
- **Source symbols:** `community.ts#recordNeighbourComplaint:516`, `#complaintStandingDelta:179`, `#applyCommunityComplaintEvents:1081`, `registry/community.ts#file_complaint:1373`.
- **Evidence class:** source-verified.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `neighbourSaleBlock`, `driftComplaintRisk`, `recordNeighbourComplaint`, `resolveDonationLot`, `deliver_to_coop`. Historical stage analysis above is retained.
