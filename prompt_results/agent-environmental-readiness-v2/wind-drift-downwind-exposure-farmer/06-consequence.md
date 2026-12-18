# Stage 6 - Consequence

## What works (source-verified)

- A spray complaint files a notice and docks standing:
  `recordDriftComplaint` -> `recordDriftComplaintAtMagnitude` (magnitude
  clamped to 0.5..1.5) -> `complaintStandingDelta` (12 x catalog band x
  magnitude, at least -1), with a stable record key so a replay cannot
  double-file (community.ts 1070-1145, 172-198, 621-634).
- Standing is priced into NAV at `STANDING_CENTS_PER_POINT = 400`
  (scoring.ts 411-414, 629-652), moves neighbour trade prices by
  0.95-1.05 (registry/community.ts 177-186, 1030-1036), and can move the spray
  bill when `sprayStandingPricingEnabled` is set (run-config.ts 336-339).
- `respond_to_complaint` consumes the notice and record and restores up to 12
  standing at a priced cost (registry/community.ts 1772-1899).
- A worked-through stop breach records a `spray_drift` violation and routes
  into the complaint path (spray-ticket-terms.ts 285-337); `spray_drift`
  violations are also inspected and suppress beneficials for 21 days
  (compliance.ts 783-838; agronomy.ts 864-886).

## Corrections to the previous audit

- The previous claim that a compliance violation produces a drift complaint
  "in the nightly sweep" is **not confirmed**: a `spray_drift` violation feeds
  the inspection lottery and the beneficial-suppression window, not
  `recordDriftComplaint`. The only complaint writers are the completion path
  and the stop-breach path (crop-interventions.ts 414; spray-ticket-terms.ts
  322-330).
- `DriftComplaintChain.termsMultiplier` is actually
  `communityStandingMultiplier`, not `communityTermsMultiplier`
  (community.ts 1142, 144-155).

## Gaps for an agent

- No direct cash fine on a complaint; the default economic hit is about
  -$24 to -$72 NAV plus per-neighbour price multipliers (WD-M9).
- `complaintChain` publishes the default magnitude-1 standing delta because
  the notice id and record id differ (WD-L6).
- The agent is not shown the expected standing delta before spraying
  (only after, via the notice).

## Verdict

**Functional and consequential**: complaints really mutate standing, and
standing really reaches NAV and neighbour prices. The consequence is thin by
default (WD-M9) and one readout misreports it (WD-L6).
