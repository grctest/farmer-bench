# Stage 1 — Orientation

Question: does the agent see neighbour standing, complaint history and sensitive neighbours?

## Design intent

`lat.md/community-welfare.md` defines community standing and neighbour relations.

## What works (source-verified)

- `observe-views.ts:1125-1135` publishes a neighbours array with per-neighbour `standing`, `lastInteractionDay` and a complaint chain (`neighbourId`, `kind`, `source`, `standingDelta`) — the prior "no per-neighbour history" gap is resolved. `community.ts#averageCommunityStanding` (`:298`) and `#communityStandingNavHint` (`:1223`) roll up the farm-wide picture.

## What is broken / missing for an AI agent

- No orientation blocker remains. The residual issue is economic reach (stage 6), not visibility.

## How to fix

Keep the observation surface; focus fixes on the price/terms path.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Functional: standing, complaint history and sensitive neighbours are observable with enabling tools.
