# Findings and fixes — nuisance complaints

Verdict **READY-WITH-GAPS**: the taxonomy and standing economics are live, but spatial targeting and repeat pricing are loose.

## F1 [Medium] Non-drift complaints target `neighbours[0]`

- **Where:** `src/farmbench/engine/community.ts#applyCommunityComplaintEvents` (target selection: only drift/runoff use `nearestSensitiveNeighbour`).
- **Why:** an odour/noise/trespass complaint docks the first catalog neighbour, which may be kilometres away, while the adjacent neighbour is unaffected; causality and spatial plausibility are wrong.
- **Fix:** select the target per kind and apply distance decay to the magnitude.
- **Evidence:** source-verified.

## F2 [Medium] Repeat nuisances collapse under a fixed dedup window

- **Where:** `recordNeighbourComplaint` `recordKey` dedup (committed-artifact: 7-day window).
- **Why:** a chronic nuisance is charged once per window, so standing understates the harm and the agent gets no incremental feedback.
- **Fix:** window per kind, or scale the delta by repeat count within the window.
- **Evidence:** committed-artifact + source-verified dedup by key.

## F3 [Medium] No paired complaint lens

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`.
- **Why:** the profit effect of neighbourship is unmeasured; the prompt's "[Low]" caveat.
- **Fix:** add `neighbour_clean`/`neighbour_complained` with a NAV metric and regenerate the reference artifact.
- **Evidence:** source-verified (registry) + committed-artifact (baseline).

## F4 [Low] No access consequence at hostile standing

- **Where:** `communityStandingMultiplier`/`communityTermsMultiplier` consumers.
- **Why:** standing changes price slightly but never refuses a lease, trade or bid; a hostile neighbour still treats you like a neutral one on access.
- **Fix:** add one refusal path at hostile standing with an enabling tool (e.g. apology/mediation action).
- **Evidence:** source-verified.

## F5 [Low] Per-complaint history is not readable

- **Where:** `src/farmbench/tools/registry/community.ts`.
- **Fix:** publish paged complaint rows with kind/day/magnitude/source.
- **Evidence:** source-verified.

## Verified working

- **source-verified** all six complaint kinds are represented and mapped from event ids.
- **source-verified** events create persisted complaints and notices once per event.
- **source-verified** standing is clamped, banded and priced into market terms and the NAV bucket.
- **source-verified** drift and runoff use the nearest sensitive neighbour with real exposure geometry.
- **source-verified** the standing book round-trips through snapshot persistence.
