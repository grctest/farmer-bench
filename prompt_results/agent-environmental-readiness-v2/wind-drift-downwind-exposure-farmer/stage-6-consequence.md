# Stage 6 — Consequence

See [README.md](README.md). This stage asks whether complaints mutate community standing and feed back into future operations/score.

## What works

- `recordNeighbourComplaint` really docks standing and increments the complaint count (`src/farmbench/engine/community.ts:196-209`), called from `crop-interventions.ts:293` with a deduplicated notice.
- Community standing is now priced into NAV: `src/farmbench/engine/scoring.ts:221-224` sets `STANDING_CENTS_PER_POINT = 400` with a neutral 50 points, and `environmentalQualityBreakdown` sums signed standing cents at `:330-359` ([[lat.md/scoring#NAV and outcomes]], [[lat.md/environmental-systems#Environmental readiness integration]]). A −12 standing complaint is therefore ≈ −4,800 cents of book adjustment, with `neighbourPriceCents` still applying the ≤5% trade multiplier.
- `applyCommunityComplaintEvents` runs nightly (`community.ts:289-335`, `finance/lifecycle-night.ts:21`) and mutates standing for active complaint events. [[lat.md/community-welfare#Community standing]]

## What is broken / missing for an agent

1. **No causal drift feedback view.** `buildObservation` has no community/drift view; the only post-complaint artifact is a notice. The pre-spray risk signal `community.ts#driftComplaintRisk` is used only by `get_drift_risk`, not by the night event path, so computed risk never raises an event.
2. Repair tools (`trade_with_neighbour`, `donate`, `share_equipment` in `src/farmbench/tools/registry/community.ts`) exist but no observation alert recommends them, so an agent that causes drift is not steered toward standing repair.
3. Standing consequence is a book adjustment rather than a recurring revenue/cost channel; its size is small relative to annual fixed costs.

## How to fix

- Add a `community`/`drift` observation view with standing, complaint count, last cause and a `drift` alert naming a safer wind window and `donate`/`trade_with_neighbour`/`get_drift_risk` as enabling tools.
- Feed the computed risk into `applyCommunityComplaintEvents` so windy exposure can raise a standing event, not only scripted ids.
