# Stage 4 - Neighbour water-quality complaint

## What works (source-verified)

- `src/farmbench/engine/community.ts#COMMUNITY_COMPLAINT_KINDS` is the closed
  six-kind set (`drift`, `odour`, `runoff`, `noise`, `trespass`, `crop_damage`);
  `complaintKindForNoticeCode` and `isComplaintNoticeCode` map notices to kinds.
- The Night complaint path is causal, not a coin flip: `causalComplaintSignals`
  raises a `runoff` signal when any field has `erosionLossKgHa > 25` or a
  `manure_runoff` compliance violation, and an `odour` signal from spills/manure
  violations. Magnitude is bounded (`min(1.5, 0.6 + 0.2 * count)`).
- `recordNeighbourComplaint` docks standing (12 points by default, clamped
  0..100), and `communityTermsMultiplier`/`communityStandingMultiplier` make
  standing price market terms (0.95-1.05).
- `nearestSensitiveNeighbour` targets the affected neighbour; drift complaints
  use `recordDriftComplaint` with a clamped magnitude.
- Responding is a tool action (`respond_to_complaint`-style entries in
  `src/farmbench/tools/registry/community.ts#communityToolEntries`), and a
  responded notice is no longer offered again (`isComplaintNoticeCode`).

## Gaps for an agent

- The runoff threshold is a hard 25 kg/ha on the persisted annual figure; the
  agent is not shown proximity to it or which neighbour is at risk before the
  complaint fires (Low).
- Erosion-driven runoff complaints and manure-runoff violations share one kind
  and magnitude formula, so the agent cannot tell which cause to fix from the
  complaint alone (Low).

## Verdict

**Exposed and standing-affecting**: the externality is real and has a priced
social consequence.
