# Stage 1 — Orientation

Question: does the agent see neighbour standing, complaint history and sensitive neighbours?

## What works

- **source-verified** `get_community` (order 84, `src/farmbench/tools/registry/community.ts#communityToolEntries`) returns `communityReport`: per-neighbour id/name/kind/standing/`pricedStanding`/`donatedPoints`/band/`complaints`/distance/bearing/`sensitiveCrop`/`waterBody`, plus `averageStanding`, farm band, donation rules and intake, equipment loans, and a flat `complaintRecords` list (`src/farmbench/engine/community.ts#communityReport`, 454-547).
- **source-verified** `get_reputation` resolves a counterparty id, and for `neighbour:<id>` returns the neighbour's standing (score overridden to standing), band, `termsMultiplier`, complaint count, kind and counterparty class (tools/registry/community.ts:437-475).
- **source-verified** observation publishes `externalities.community` (average standing, band, flat `complaintChain` projected from notices), `externalities.neighbours` (standing, last interaction day, donation history), `externalities.environmentalQuality.standingCents`, `regulatorStanding` from `src/farmbench/engine/reputation.ts#regulatorStandingView` (reputation.ts:492-515; observe-views.ts:6055; observe.ts:4584-4586), the co-op block with a `communityTermsMultiplier` label (observe.ts:4571-4574), and `communityAlerts`/`wildlifeAlerts` with enabling tools (observe-views.ts:5088, 5041).
- **source-verified** sensitive neighbours carry distance, bearing, `sensitiveCrop` and `waterBody`; `get_drift_risk` publishes the continuous risk, the spray decision, the crop-specific neighbour ids and the community neighbour rows (tools/registry/community.ts:1941-1967), though not the per-kind drift radius.

## Gaps

- Per-neighbour complaint history is not in observation. Neighbour rows carry donations but no `complaints` count and no `complaintRecords`; the published `complaintChain` is notice-derived, so a complaint recorded without a notice (filed by the farm, or a disposal/bee-sting dock) never appears.
- `get_reputation` for one neighbour does not return its complaint records even though `get_community` aggregates them.
- The drift-adjacent radius per neighbour and each neighbour's sensitivity weight are not shown; `get_drift_risk` cannot even accept its advertised `bufferM` mitigation (see NF-9 in [findings-and-fixes.md](findings-and-fixes.md)).

## Fix

- `src/farmbench/engine/observe-views.ts#projectExternalities`: add `complaints` and the bounded `complaintRecords` rows to each neighbour.
- `src/farmbench/tools/registry/community.ts#get_reputation`: include `complaintRecords` for a neighbour id.
- Publish `driftRadiusKm` and the sensitivity weight per neighbour on `get_drift_risk`.
