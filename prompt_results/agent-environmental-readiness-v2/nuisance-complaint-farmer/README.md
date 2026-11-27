# Audit — nuisance-complaint farmer (`agent-environmental-readiness-v2`)

## Verdict

**Fully ready.** Core gap (non-blocking): the full six-kind taxonomy is live with causal sources and real economics, but price/term effects are confined to neighbour trades and the priced NAV standing adjustment — spot markets, forward contracts and market access do not react to standing.

**Lens:** whether odour, runoff, noise and trespass complaints are causally generated, mutate standing, and produce real economic consequences — or are advisory only. Fixed seed reference: `--seed 1`; no live model provider invoked.

## Stage documents

- [stage-1-orientation.md](stage-1-orientation.md) — neighbour standing, complaint history, sensitive neighbours
- [stage-2-taxonomy.md](stage-2-taxonomy.md) — `COMMUNITY_COMPLAINT_KINDS`
- [stage-3-recording.md](stage-3-recording.md) — `recordNeighbourComplaint`, `applyCommunityComplaintEvents`
- [stage-4-standing.md](stage-4-standing.md) — `adjustNeighbourStanding`, `communityStandingMultiplier`
- [stage-5-proximity.md](stage-5-proximity.md) — `nearestSensitiveNeighbour`, `wildlifeAlerts`
- [stage-6-price-and-terms.md](stage-6-price-and-terms.md) — prices, contracts, access beyond a standing number
- [stage-7-profit.md](stage-7-profit.md) — fixed-seed reward for neighbourliness
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and fix order

## Key design docs

- `lat.md/community-welfare.md#Community standing`, `lat.md/environmental-systems.md#Waste handling`, `lat.md/compliance-trade.md`, `lat.md/tool-domains.md`, `lat.md/scoring.md#NAV and outcomes`, `lat.md/validity.md#Exploits, metamorphic, and counterfactual`.

## Key source symbols

- `src/farmbench/engine/community.ts#COMMUNITY_COMPLAINT_KINDS:71`, `#causalComplaintSignals:440`, `#applyCommunityComplaintEvents:786`, `#recordNeighbourComplaint:266`, `#adjustNeighbourStanding:234`, `#communityStandingMultiplier:91`, `#communityTermsMultiplier:99`, `#nearestSensitiveNeighbour:331`
- `src/farmbench/engine/finance/lifecycle-night.ts:9-21` (nightly caller)
- `src/farmbench/engine/wildlife.ts#wildlifeAlerts` (observed at `observe-views.ts:197,1761`)
- `src/farmbench/tools/registry/community.ts#communityToolEntries:76` (`file_complaint:473`, `respond_to_complaint:652`, `trade_with_neighbour:136`)
- `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` (standing at `:333-338`, NAV at `:438`)
- `src/farmbench/runner/lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES:6` (`standing`)

## What works

- All six complaint kinds (drift, odour, runoff, noise, trespass, crop_damage) are represented in `COMMUNITY_COMPLAINT_KINDS`, `complaintKindForEvent`, causal state signals and the `file_complaint` tool schema.
- Complaints arise from real nightly state (manure/waste violations, erosion/runoff, night work, open alarms, spray violations, wildlife pressure) with magnitude-scaled standing deltas; `applyCommunityComplaintEvents` runs nightly via `finance/lifecycle-night.ts:21`.
- Standing docks mutate neighbour state, feed a priced NAV adjustment (400¢/point away from neutral), adjust neighbour-trade prices via `communityStandingMultiplier`/`communityTermsMultiplier`, and can be partially restored through a priced `respond_to_complaint` tool.
- Observation exposes neighbours with standing/distance/bearing/sensitivity (`observe-views.ts:938-944`) and complaint alerts with an `enablingTool`; `wildlifeAlerts` is aggregated into observation.
- A `nuisance-complaint-year` scenario with `nuisance_complaint` driver and a priced `standing` NAV counterfactual exist.

## What is broken or missing

- Price/term consequences are narrow: neighbour trades and NAV only; spot/forward sale prices, contract access and label gates ignore standing.
- `communityObservationBlock` (`community.ts:664-685`) is dead code; complaint-kind history is not in `buildObservation` (though `get_community` and complaint alerts cover most needs).
- `respond_to_complaint` restores at most 12 points (`community.ts:705` `Math.min(12, debit)`), less than the debit of high-magnitude complaints.

## Method / limitations

Original docs→source→caller→schema→settlement→driver trace; read-only. Profit evidence from the committed reference baseline and published driver/scenario/band registration; no fixed-seed dispatcher probe or live provider was run.
