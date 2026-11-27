# Findings and fixes — nuisance-complaint farmer

Severity-ranked, source-first; prior folder claims not reused.

## Low — standing price lever only on neighbour-gated spot sales

`tools/registry/community.ts:854-860` applies `communityStandingMultiplier(neighbour.standing)` only when a neighbour is selected for a bushel spot sale; other outlets ignore standing. The multiplier itself is mild (0.95–1.05, R-verified).
**Fix:** apply `communityTermsMultiplier(averageCommunityStanding(state))` in the generic spot/elevator outlet (`engine/markets.ts`) so standing is farm-wide (Medium if community standing is intended as a global reputation).

## Low — odour/noise/trespass target the first neighbour

`community.ts#applyCommunityComplaintEvents:1110-1113` uses `nearestSensitiveNeighbour` only for drift/runoff; other kinds target `(neighbours ?? [])[0]`, which is spatially implausible.
**Fix:** use `nearestSensitiveNeighbour` for all six kinds, falling back to the first neighbour only when none is sensitive.

## Low — 7-day causal dedup collapses repeat nuisances

`community.ts:1141-1147` suppresses a repeat `COMPLAINT_<KIND>` notice within 7 days, so multiple nuisances in a week produce one −12 standing hit.
**Fix:** derive the dedup window from the catalog event band per kind instead of a fixed 7 days.

## Low — no per-neighbour history in observation

`observe.ts:2528` publishes only an aggregate terms multiplier; `respond_to_complaint` needs the specific hostile neighbour.
**Fix:** add `neighbours:[{id,standing,band,complaints}]` to the community observation view.

## Non-findings (verified working)

Full six-kind taxonomy (`COMMUNITY_COMPLAINT_KINDS`, R-verified), tool-boundary validation (`tools/registry/community.ts:1388-1393`), real complaint recording with bounded standing mutation (`recordNeighbourComplaint`, `adjustNeighbourStanding`), Night-event and causal signal wiring (`applyCommunityComplaintEvents` via `finance/lifecycle-night.ts:24`), wildlife alerts (`wildlife.ts#wildlifeAlerts`, `observe-views.ts:2872`), real spot-price multiplier and NAV book adjustment (`scoring.ts#standingCents`, 400 cents/point), and a standing-priced counterfactual lens (`lifecycle-drivers-environmental.ts:1022-1025`) are all live.
