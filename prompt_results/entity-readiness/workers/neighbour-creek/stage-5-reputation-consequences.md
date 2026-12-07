# Stage 5: Reputation consequences

**Verdict: PARTIAL.** Tool-driven interactions mirror the creek's standing into `neighbour:neighbour-creek`, but the Night complaint path and the spray-drift path update only `state.neighbours`, leaving the reputation graph stale.

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Right key for community reputation | PASS | `recordCommunityReputation` writes `neighbour:${neighbourId}` (`src/farmbench/engine/reputation.ts:420-427`) | source-verified |
| Tool interactions write both stores | PASS | `mirrorNeighbourStanding` = `adjustNeighbourStanding` + `recordCommunityReputation` (`src/farmbench/tools/registry/community.ts:157-169`), used by trade, donate, equipment share, complaint and response | source-verified |
| Night complaints write both stores | FAIL | `recordNeighbourComplaint` only calls `adjustNeighbourStanding` (`src/farmbench/engine/community.ts:625-642`); the Night driver `applyCommunityComplaintEvents` uses it (`:1370-1468`) | source-verified |
| Spray-drift chain writes both stores | FAIL | `recordDriftComplaintAtMagnitude` calls `recordNeighbourComplaint` only (`src/farmbench/engine/community.ts:861-896`), from `src/farmbench/engine/crop-interventions.ts:412-432` | source-verified |
| Later interaction reads updated standing | PASS | `get_community` and `get_reputation('neighbour:...')` read `neighbour.standing` (`src/farmbench/tools/registry/community.ts:421-447`); drift/price reads use the same field | source-verified |

## Trace

- Public tool/action: `file_complaint`, `respond_to_complaint`, `donate`, `trade_with_neighbour`, `share_equipment`, and Night complaint events.
- Registration: `communityToolEntries` (`src/farmbench/tools/registry/community.ts`).
- Handler: `recordNeighbourComplaint` (`src/farmbench/engine/community.ts:625-642`); `mirrorNeighbourStanding` (`src/farmbench/tools/registry/community.ts:157-169`).
- Engine mutation: neighbour standing clamped (`src/farmbench/engine/community.ts:569-593`); reputation score clamped (`src/farmbench/engine/reputation.ts:234-252`).
- Scheduler / Night caller: `communityComplaintsNight` (`src/farmbench/engine/finance/lifecycle-night.ts:20-32`).
- Persisted state / invariants: both stores persist on `FarmState`; no invariant currently cross-checks them.
- Observation / alert: `reputation` list reads the graph (`src/farmbench/engine/observe-views.ts:3699-3708`), while `get_community` reads the neighbour row.
- Ledger / NAV settlement: NAV reads the neighbour row (`src/farmbench/engine/scoring.ts:424-447`).

## Note

The two stores can disagree after a drift complaint. See finding NC-01.
