# Reputation consequences

## Scope

Verify `recordCommunityReputation` (`neighbour:<id>`), `recordWelfareReputation` (processor), `recordViolationReputation` (regulator) or `landlordReputationKey` (lease → `landlordId`) record the right key and that a later interaction reads the updated standing.

## Evidence matrix

| Gate | Required fact | Source | Evidence |
|---|---|---|---|
| Community key writer | `recordCommunityReputation` writes `neighbour:${neighbourId}` via `adjustReputation` | `src/farmbench/engine/reputation.ts:444-454` | `source-verified` |
| Mirror authority | `mirrorNeighbourStanding` writes neighbour + reputation in one transition | `tools/registry/community.ts:157-171` | `source-verified` |
| Complaint writer | `recordNeighbourComplaint` mirrors the post-clamp applied delta | `engine/community.ts:791-845` | `source-verified` |
| Donation writer | `commitDonation` → `mirrorNeighbourStanding` | `tools/registry/community.ts:352-404` | `source-verified` |
| Equipment writer | `return_equipment` +5 via `mirrorNeighbourStanding` | `tools/registry/community.ts:1370-1413` | `source-verified` |
| Reader | `get_reputation('neighbour:neighbour-town')` reports persisted `neighbour.standing` + band | `tools/registry/community.ts:443-470` | `source-verified` |
| Reader | `get_community` and observation read the same persisted standing | `community.ts:457-545`; `observe-views.ts:3116-3151` | `source-verified` |
| Other keys | processor (`recordWelfareReputation`), regulator (`recordViolationReputation`), landlord (`landlordReputationKey`) do not write the town key | `reputation.ts:161-178,277-290,423-441` | `source-verified` |
| Inconsistency risk | no invariant enforces `neighbour.standing === counterparty['neighbour:<id>'].score` | `state/invariants-community.ts:32-59,200-236` | `source-verified` |

## Trace

- **Writer path:** every town-facing delta goes through `mirrorNeighbourStanding` (`registry/community.ts:157`) → `adjustNeighbourStanding` (clamped) then `recordCommunityReputation` → `adjustReputation({counterpartyId: 'neighbour:neighbour-town'})`. Both stores are persisted in `state.neighbours` and `state.reputation.counterparties`.
- **Complaint path:** `recordNeighbourComplaint` computes `appliedDelta = after − before` after clamping and mirrors that exact number (`community.ts:829-844`), so a bottomed-out standing mirror reads `0`. Negative complaint deltas are persisted.
- **Later read:** `get_reputation('neighbour:neighbour-town')` returns `score: neighbour.standing`, `band: communityStandingBand(neighbour.standing)`, `termsMultiplier`, `complaints`, `kind`, `counterpartyKind: 'community'`, `source: 'community'`. The reputation graph's own `neighbour:neighbour-town` record is spread first and then overridden by `neighbour.standing` (so the neighbour record is authoritative for reads).
- **Consequence chain:** the same standing is read by `driftComplaintRisk` (town sensitivity), `averageCommunityStanding` (agritourism revenue), and `environmentalQualityBreakdown` (NAV). No town-specific price read exists (TWN-M1).
- **Cross-store coupling:** `postCustomWorkStanding` (`community.ts:757-774`) applies the same delta to the reputation key and the neighbour standing from the same pre-state, so equal starts stay equal. There is no invariant enforcing the equality, however, so any future single-store writer could leave `state.reputation.counterparties['neighbour:neighbour-town'].score` and `neighbours[].standing` diverged silently (reads mask it because `get_reputation` overrides with `neighbour.standing`) — TWN-L2.
- **Scheduler/Night:** `lifecycle-night.ts#communityComplaintsNight` applies persisted complaint events and resets intake; the neighbour standing and reputation store persist unchanged; a second season reads the same values.
- **Observation/alert:** standing changes are surfaced through `get_community`, `get_reputation`, `get_drift_risk`; observation prints `standing` only (no per-neighbour band) — see stage 6.
- **Exact symbols:** `recordCommunityReputation`, `adjustReputation`, `adjustNeighbourStanding`, `mirrorNeighbourStanding`, `recordNeighbourComplaint`, `neighbourReputationKey`, `getCounterpartyReputation`.

## Status

- Observable/recoverable: **partial** — both stores move and the town standing is readable, but the negative-side (reputation graph) is not invariant-coupled and the town has no priced consequence to read.
- Evidence class: `source-verified`
- Runtime probe: not performed
