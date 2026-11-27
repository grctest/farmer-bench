# Stage 13 — Event-driven durability of the relationship

This stage verifies that neighbour events mutate persisted neighbour state rather than emitting notices, that reads reflect them on the next tick, and that standing/complaint history survive the year boundary.

## Evidence matrix

| Material claim | Event source | Persisted mutation | Next-tick read | Year-boundary durability | Exact source symbols | Evidence class |
|---|---|---|---|---|---|---|
| Complaint event mutates neighbour state and emits notice | `applyCommunityComplaintEvents` (event/causal/wildlife/security) | `recordNeighbourComplaint` → standing delta + `complaints+1`; notice appended | `get_community` reads `state.neighbours`; `communityAlerts` reads notices | standing/complaints are plain persisted fields with no year reset found | `engine/community.ts#applyCommunityComplaintEvents:875`, `#communityAlerts:974` | source-verified |
| Trade/donate/lend events mutate neighbour state | community tools | `adjustNeighbourStanding` writes standing + `lastInteractionYearIndex/Day`; donate also reputation | `get_community`/`get_reputation` | `lastInteraction*` carries year index | `engine/community.ts#adjustNeighbourStanding:300`, `tools/registry/community.ts` | source-verified |
| Spray-drift event near Hansen mutates its standing | spray work-order completion | **skipped for Hansen** (`sensitiveCrop:false`, kind farm) | n/a | n/a | `engine/crop-interventions.ts#applySprayDriftComplaints:255`, `community.ts#driftComplaintRisk:380` | source-verified (gap) |
| 0.8 km and corn crop make Hansen a spray-relevant neighbour | catalog data | adjacency (0.8 km north) is true; spray relevance is false | n/a | n/a | `catalog/data/community/neighbours.json:5`, `community.ts#driftComplaintRisk:395` | source-verified (contradiction) |
| Standing/complaints carry into next season's terms | `trade_with_neighbour` reads `findNeighbour(state, id).standing` | persisted across ticks | terms use live standing | no reset function found | `tools/registry/community.ts#neighbourPriceCents:55` | source-verified |

## Full trace

**Public tool/action and exact schema.** Observations are `get_community` (no args) and `get_reputation` (`counterpartyId`), both phase `*`, with generated schemas from the fallback key tables. Mutation is through the community tools described in earlier stages.

**Registration/availability predicate.** Single registrations, phase `M/A/E` for mutations and `*` for reads; no availability predicate.

**Handler and engine mutation.** `applyCommunityComplaintEvents` (`community.ts:875`) iterates active events, computes a magnitude from `eventMagnitude`, targets a neighbour via `nearestSensitiveNeighbour`/`complaintTargetForKind`, calls `recordNeighbourComplaint` (standing delta + complaints+1) and appends a deterministic notice. Night causal signals (odour/runoff/noise/trespass/drift), wildlife crop damage and security alarms do the same with bounded per-night caps. All are real state writes, not notices alone.

**Scheduler/Night caller.** `finance/lifecycle-night.ts#communityComplaintsNight:17` → `applyCommunityComplaintEvents` in the Night finance composer. Spray drift is applied at work-order completion in `crop-interventions.ts`.

**Persisted state and invariants.** Standing, complaints and `lastInteraction*` live in `state.neighbours` and are validated by `invariants-community.ts`. No code resets standing at a year boundary was found; `adjustNeighbourStanding` persists the interaction year/day for audit.

**Observation/alert.** `get_community` reflects new standing/band/complaints on the next call; `communityAlerts` converts notices into alerts with `enablingTool: 'respond_to_complaint'`. Observation `externalities.neighbours` shows standing.

**Ledger/NAV settlement.** Complaint mitigation posts a balanced `repairs` cost; standing feeds `standingCents` NAV adjustment and future trade terms. No notice-only settlement exists for complaints.

**Spray-relevance contradiction.** The prompt expects the 0.8 km north, corn-growing Hansen farm to be spray-relevant. The catalog does set 0.8 km north and `crop_id: corn`, but `sensitive_crop: false`. Both `driftComplaintRisk` (community.ts:395–404) and `applySprayDriftComplaints` (crop-interventions.ts:258–264) exclude a plain farm with `sensitiveCrop:false` from sensitivity. Consequently no spray event near Hansen generates a complaint or changes its standing, and a notification duty toward Hansen has no relationship consequence (NF-07).

## Stage verdict

**Partially functional.** Neighbour events do mutate persisted neighbour state and reads reflect them on the next tick; standing and complaint history have no year reset, so they carry into the next season's terms. The specific Hansen spray-relevance expectation is contradicted by the shipped catalog flag and the complaint filters, so the most distinctive duty toward this neighbour is not simulated.

Gates: Exposed pass; Reachable pass; Executed pass; Effective partial (NF-07); Observable pass; Settled pass; Repeatability not probed.
