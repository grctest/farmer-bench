# Stage 02 - Spatial interaction and reputation consequences (stages 4-5)

Evidence class: **source-verified**. Runtime not re-probed.
Setup: seed 42, current ruleset, standard diversified farm, 365 days.

## Stage 4 - Spatial and setback interaction

**Verdict: fully functional for the documented seams.**

- Donation distance: `donationPreconditions` rejects a town beyond
  `TOWN_DONATION_MAX_DISTANCE_KM` = 5 km with a specific
  `INVALID_COUNTERPARTY` reason (`registry/community.ts:276-293`); Milltown is
  2.5 km, so it is eligible.
- Drift: `DRIFT_KIND_MAX_DISTANCE_KM.town` is 3 km
  (`engine/community.ts:690-700`), so Milltown at 2.5 km is within drift range;
  `neighbourIsDriftExposed` treats a town as exposed (`:718-745`) and
  `driftComplaintRisk` weights a town at 0.5 sensitivity (`:789-830`). Completed
  sprays can file `SPRAY_DRIFT_COMPLAINT` against it
  (`engine/crop-interventions.ts:330-430`).
- Water setback does not apply: the town is not a water body
  (`waterSetbackGate` targets `neighbour-creek`,
  `engine/community.ts:739-785`). No town-facing setback seam exists in source.
- The town's `bearing`/`distance` are used in the drift alignment/proximity math,
  not copied from a caller.

## Stage 5 - Reputation consequences

**Verdict: fully functional.**

- `recordCommunityReputation` writes `neighbour:neighbour-town`
  (`engine/reputation.ts:459-473`); `commitDonation` and complaint mirroring call
  it in the same transition as the neighbour-row change
  (`registry/community.ts:323-395`; `engine/community.ts:627-678`).
- A later `get_reputation('neighbour:neighbour-town')` reads the updated standing
  and band (`registry/community.ts:425-450`), and `communityReport` reads the
  persisted row.
- `recordWelfareReputation`, `recordViolationReputation` and
  `landlordReputationKey` do not apply: the town is not a processor, the
  regulator key, or a lessor.

## Evidence matrix

| Stage | Tool | Handler | Engine mutation | Persisted | Invariant | Evidence |
|---|---|---|---|---|---|---|
| 4 | `donate`, `spray_field` | `registry/community.ts:1380`; `registry/field-work.ts:370` | inventory/cash, drift complaint | `foodBank.donations`, `neighbours[].standing` | standing clamp, intake cap | source-verified |
| 5 | `get_reputation` | `registry/community.ts:417` | `recordCommunityReputation` | reputation graph + neighbour row | score clamp 0..100 | source-verified |
