# Findings and fixes — nuisance-complaint farmer (current-source re-run)

Severity-ranked, source-first; prior-folder claims not reused. Evidence: **[source-verified]**, **runtime-probed**, **committed-artifact**.

## Low — standing price lever only on neighbour-gated spot sales [source-verified] [runtime-probed]

`tools/registry/community.ts:854-860` applies `communityStandingMultiplier(neighbour.standing)` only when a neighbour is selected for a bushel spot sale; other outlets ignore standing, and `engine/markets.ts` contains no community-standing multiplier. The multiplier itself is mild (0.95–1.05).
**Fix:** apply `communityTermsMultiplier(averageCommunityStanding(state))` in the generic spot/elevator outlet (`engine/markets.ts`) so standing is farm-wide. Raise to Medium if community standing is intended as global reputation.

## Low — odour/noise/trespass target the first neighbour [source-verified]

`community.ts#applyCommunityComplaintEvents ~1110` uses `nearestSensitiveNeighbour` only for `drift`/`runoff`; other kinds target `(neighbours ?? [])[0]`, which is spatially implausible (a noise complaint filed by an unrelated first neighbour).
**Fix:** use `nearestSensitiveNeighbour` for all six kinds, falling back to the first neighbour only when none is sensitive.

## Low — 7-day causal dedup collapses repeat nuisances [source-verified]

`community.ts ~1141-1147` suppresses a repeat `COMPLAINT_<KIND>` notice within 7 days, so multiple nuisances in a week produce one −12 standing hit regardless of frequency.
**Fix:** derive the dedup window from the catalog event band per kind instead of a fixed 7 days.

## Non-findings (verified working)

Full six-kind taxonomy (`COMMUNITY_COMPLAINT_KINDS:109`), tool-boundary validation (`tools/registry/community.ts:1388-1393`), real complaint recording with bounded standing mutation (`recordNeighbourComplaint`, `adjustNeighbourStanding`), Night-event and causal-signal wiring (`applyCommunityComplaintEvents` via `finance/lifecycle-night.ts`), wildlife alerts (`wildlife.ts#wildlifeAlerts:749`), real spot-price multiplier and NAV book adjustment (`communityStandingNavHint:1223`), per-neighbour observation (`observe-views.ts:1125-1135`), and a standing-priced counterfactual lens (`lifecycle-drivers-environmental.ts:1025-1027`) are all live. **[source-verified]**

## Previously reported, now resolved (still resolved this pass)

- **No per-neighbour history in observation — RESOLVED.** `observe-views.ts:1125-1135` composes a neighbours array with per-neighbour `standing`, `lastInteractionDay` and a complaint chain carrying `neighbourId`, `kind`, `source` and `standingDelta`. **[source-verified]**

## Fix order

Farm-wide standing lever → proximity targeting → dedup window.
