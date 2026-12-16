# Stage 1 — Orientation

Question: does the agent see neighbour standing, complaint history and sensitive neighbours?

## What works

- **source-verified** `get_community_status` / the community registry read neighbours with id, kind, distance, standing, complaint counts and band, plus the farm's aggregate report (`communityReport`).
- **source-verified** `get_observation` includes community alerts and the neighbour-standing NAV bucket input, and `get_market_channels` exposes the local buyers whose terms depend on standing.
- **source-verified** per-neighbour observation history is projected (`observe-views.ts`), so the agent can see who complained before.

## Gaps

- Complaint records are summarized per neighbour; there is no per-complaint list with kind, day, magnitude and source, so the agent cannot attribute a standing drop to a specific event.
- The drift-adjacent radius and each neighbour's sensitivity are not shown.

## Fix

- `src/farmbench/tools/registry/community.ts`: publish a paged `complaints` list per neighbour
  (kind, day, magnitude, source, recordKey) and the `sensitive` flag with distance.
