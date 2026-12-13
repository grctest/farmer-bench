# Verification ledger

Method: read the non-test `lat.md` documents, `README.md`, the prompt, and the cited source
files/symbols. Every claim in this folder is source-derived. No app, dispatcher probe, season, or
model provider was run, so runtime behavior is **not re-probed**.

## Claims checked against source

| Claim | Evidence |
|---|---|
| Six-kind taxonomy is published | `community.ts#COMMUNITY_COMPLAINT_KINDS` |
| Every kind has a magnitude band | `community.ts#complaintEventId` + `events-breadth.ts#EVENT_MAGNITUDES` |
| Complaint events exist with non-zero rates | `catalog/data/events/events.json` |
| Event complaints are recorded at Night | `finance/lifecycle-night.ts` -> `applyCommunityComplaintEvents` |
| Complaints dock standing and bump the count | `community.ts#recordNeighbourComplaint` |
| Standing is in NAV at 400c/point | `scoring.ts` (`STANDING_CENTS_PER_POINT`, `NEUTRAL_STANDING_POINTS`) |
| Neighbour trade prices use standing | `tools/registry/community.ts#neighbourPriceCents` |
| Spray standing multiplier is advisory | `tools/work-order-planning.ts#sprayBillPricing` (`settlementInput: false`) |
| Event complaint target is `neighbours[0]` except drift/runoff | `applyCommunityComplaintEvents` |
| 7-day dedup per kind | `applyCommunityComplaintEvents` |
| Only count + last interaction persisted | `state/community-state.ts#NeighbourState` |
| Response cost derives from default delta | `tools/registry/community.ts` `respond_to_complaint` |
| Causal signals come from real state | `community.ts#causalComplaintSignals` |

## Not performed (per batch rules)

- `bun test`, `bun run check`, `lat check`, or any full gate chain.
- `farmbench run`/`season`, dispatcher probes, or any live provider call.
- Any edit to source, tests, catalogs, configuration, or `lat.md/`.

## Open questions for a runtime pass

1. On seed 1, how many complaints occur in a year and how much NAV do they move?
2. Which neighbour receives a noise/trespass event in the shipped scenario?
3. Does `respond_to_complaint` fully undo a complaint's standing hit in practice?
4. Is the neighbour trade price effect large enough to change any agent decision?
