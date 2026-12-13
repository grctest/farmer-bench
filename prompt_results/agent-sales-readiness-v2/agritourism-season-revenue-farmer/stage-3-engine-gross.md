# Stage 3 - Engine-authoritative gross

Is gross engine-derived and standing-scaled, with caller rate and headcount ignored?

- Probe command (intended): `bun run farmbench smoke --seed 1`, host `u_pick` with
  `heads: 40` and forged `pricePerHeadCents`/`rateCents`, then again after a standing
  change; compare `revenueCents` with the published offering price.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only).

## Source symbols inspected

- `src/farmbench/engine/diversified-enterprises.ts#hostAgritourism` :568-575 -
  `standing = state.neighbours?.[0]?.standing ?? 100`,
  `standingFactor = clamp(0.8, 1.2, 0.9 + standing / 1000)`,
  `revenueCents = pricePerHeadCents * heads * standingFactor`.
- `src/farmbench/engine/community.ts#averageCommunityStanding` :362-372,
  `#communityStandingMultiplier` :142-144, `#COMMUNITY_DEFAULT_STANDING` :86.
- `src/farmbench/tools/registry/diversification.ts:157-188` - the tool reads only
  `offeringId` and `heads`.

## Verdict: advisory-only

Works:

- The per-head price is the published offering constant; the tool reads no caller rate
  (`rateCents`, `pricePerHeadCents` are not read).
- Gross is scaled by a standing factor, so standing changes realized revenue.

Broken:

- The standing curve is forked: `hostAgritourism` uses `0.9 + standing/1000` while the
  published community curve is `communityStandingMultiplier = 0.95 + standing/1000`
  (`community.ts:142-144`). Two curves for one concept will drift.
- It reads `neighbours[0]` only instead of `averageCommunityStanding`, so the price
  depends on array order rather than the farm's community standing.
- The no-neighbour default is `100` (best factor 1.0) instead of
  `COMMUNITY_DEFAULT_STANDING` 50 (0.95) - a missing neighbour silently earns the maximum.
- With standing clamped 0..100 the factor can never exceed 1.0, so the published 1.2 upper
  clamp is unreachable and the offering list price is a ceiling, not a midpoint.

Fix: use `communityStandingMultiplier(averageCommunityStanding(state))` and delete the
local curve and default.

Findings: F66-01.
