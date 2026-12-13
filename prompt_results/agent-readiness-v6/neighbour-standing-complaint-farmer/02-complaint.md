# Stage 2 - Complaint

Complaints are state-bound standing debits mirrored into the reputation graph
and counted on the neighbour. Drift complaints carry a unique notice id; the
agent-filed complaint does not persist an individual record.

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `file_complaint` (`neighbourId`/`neighbour_id`, `kind`, `magnitude`) | `communityToolEntries` order 90, phase `M/A/E` | `file_complaint` invoke | `recordNeighbourComplaint(state, neighbourId, clock, {kind, magnitude})` | N/A | `NeighbourState.standing` and `.complaints` | Result returns `standingDelta`, clamped `magnitude`, `ignoredArgs` when clamped, `direction: farm_to_neighbour` | No cash; standing feeds NAV via environmental quality | `src/farmbench/tools/registry/community.ts:1610-1658` | source-verified |
| Kind authority | Same | Same | Same | Caller kind must be in `COMMUNITY_COMPLAINT_KINDS` (drift, odour, runoff, noise, trespass, crop_damage) | - | - | Invalid kind returns the valid list | - | `src/farmbench/engine/community.ts#COMMUNITY_COMPLAINT_KINDS` | source-verified |
| Magnitude | Same | Same | Same | `clampComplaintMagnitude` bounds to 0.5..1.5; `complaintStandingDelta = -max(1, round(12 x catalogBand x magnitude))` | - | - | Out-of-band value echoed in `ignoredArgs` | - | `src/farmbench/engine/community.ts#clampComplaintMagnitude`, `#complaintStandingDelta` | source-verified |
| Executed | Same | Same | Same | `adjustNeighbourStanding` clamps standing 0..100; `mirrorNeighbourReputation` applies the post-clamp delta to the reputation graph; complaint counter increments | - | Invariant hub validates persisted neighbour state | - | - | `src/farmbench/engine/community.ts#recordNeighbourComplaint`, `#adjustNeighbourStanding` | source-verified |
| Drift path | spray work-order settlement | `applySprayWorkOrder` | `recordDriftComplaint` -> `recordDriftComplaintAtMagnitude` | Risk -> magnitude -> one standing chain; notice id dedupes replay | Spray completion | `DriftComplaintChain {neighbourId, risk, magnitude, standingDelta, standing, termsMultiplier}` | Notice at the filing site | Standing feeds local terms | `src/farmbench/engine/community.ts#recordDriftComplaint`, `#recordDriftComplaintAtMagnitude`; `src/farmbench/engine/crop-interventions.ts:395-430` | source-verified |
| Night causal signals | bees swarming, livestock husbandry | Night passes | `recordNeighbourComplaint` with detail | Same | `bees.ts:1932`, `livestock-husbandry.ts:1723` | Same | Same | Same | `src/farmbench/engine/bees.ts:1932`; `src/farmbench/engine/livestock-husbandry.ts:1723` | source-verified |
| Unique id | Drift only (`NOTICE-SPRAY-DRIFT-<order>-<neighbour>`) | - | - | `file_complaint` writes no notice or complaint id | - | Only an integer counter | - | - | `src/farmbench/engine/crop-interventions.ts:404`; `src/farmbench/tools/registry/community.ts:1641-1656` | source-verified |

## Walk decision

- One state-bound complaint with a standing consequence: **present**.
- A unique id per complaint: **only for the drift path**; the agent-filed and
  Night-filed complaints persist a counter, not an addressable record (F112-02).
- Fully functional: **partially**.
