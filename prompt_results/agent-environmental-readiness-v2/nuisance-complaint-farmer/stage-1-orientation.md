# Stage 1 - Orientation: standing, complaint history, sensitive neighbours

## What works (source-verified)

- `get_community` (and `get_reputation('neighbour:<id>')`) publishes each neighbour's standing,
  band, complaint count, kind, distance/bearing, sensitive-crop and water-body flags, plus the
  terms multiplier actually applied by neighbour trade pricing
  (`src/farmbench/tools/registry/community.ts`).
- `communityReport` summarizes neighbours and their exposure fields, and `communityAlerts`
  turns complaint notices into agent alerts with `respond_to_complaint` as the enabling tool
  (`src/farmbench/engine/community.ts#communityReport`, `#communityAlerts`).
- `get_drift_risk` gives the continuous drift-complaint risk with the spray hold/proceed decision
  and a caller-wind echo (`src/farmbench/tools/registry/community.ts`).
- The observation publishes the farm-wide terms multiplier hint and per-neighbour standing
  (`src/farmbench/engine/observe.ts`, `src/farmbench/engine/observe-views.ts`).

## What is broken or missing

- Only an aggregate `complaints` count and `lastInteractionDay` are persisted per neighbour; there
  is no history of kind, magnitude or date, so an agent cannot tell whether the last hit was
  drift or noise.
- Complaint alerts are notice-derived and bounded by notice retention; once notices age out the
  history is gone.
- The `termsMultiplier` readout is the neighbour multiplier, while `buildObservation` publishes a
  different farm-wide hint (`communityStandingNavHint`), so two "terms multiplier" numbers exist.

## How to fix

1. Persist a bounded complaint history per neighbour (kind, magnitude, year/day).
2. Label the two multipliers distinctly in the observation (`neighbourTermsMultiplier` vs
   `averageCommunityTermsMultiplier`).
3. Expose the sensitive-neighbour flags and the nearest sensitive neighbour in the community tool.
