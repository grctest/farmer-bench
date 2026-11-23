# Stage 6 — Standing

The agent expects late or failed custom work to damage buyer/community standing, and expects the dominance guard to rein in run-dominating ancillary income. **The standing hit is a real state mutation, but it is economically inert.** `customWorkStandingHit` feeds `adjustReputation` on a `neighbour:*` key that no sale pricing or terms path reads, and it never touches community neighbour standing; `ancillaryDominanceGuard` affects income and notices, not standing at all.

## What works

- `customWorkStandingHit(daysLate, completed)` returns 0 for on-time completion, 30 for failure and `min(25, daysLate × 5)` for late completion, with safe-integer validation (`src/farmbench/engine/ancillary-income.ts:155-166`). It has a live caller: `finance.ts:2047-2056` calls it and applies `-standingHit` through `adjustReputation(working, clientId, ...)` with reason `'custom work late'` / `'custom work failed'`. [[lat.md/enterprise-economics#Ancillary income]]
- The mutation persists in `state.reputation.counterparties['neighbour:<id>']` and is observable: `tests/unit/engine/waste-rumour-ancillary.test.ts:174-189` asserts a two-day-late job drops the neighbour score below 50, and `buildObservation` publishes every counterparty score/band (`observe.ts:1895-1903,2020`). [[lat.md/community-welfare#Counterparty reputation]]
- `adjustReputation` is bounded and deterministic (`reputation.ts:115-129`), with bands from `DEFAULT_REPUTATION_SCORE = 50` (`:35,51-57`) and min/max 0/100 (`:38-40`), so a hit cannot corrupt state.
- `ancillaryDominanceGuard` (`ancillary-income.ts:168-179`) genuinely changes settlement outcomes at the margin: at `:1838,1849,1851` it contributes to `dominanceBlocked`, and at `:2016-2033` it emits the `ANCILLARY_DOMINANCE` notice; the nightly finance pass also appends an `ANCILLARY_INCOME` notice for any ancillary seam (`finance/compliance-night.ts:238-252`). [[lat.md/simulation#Tick ordering]]

## What is broken or missing for an AI agent

- **F-03 — the standing hit changes no buyer price or term.** Sale pricing reads reputation only through `COUNTERPARTY.elevator` (`tools/registry/markets.ts:201-205` → `engine/market-system.ts#counterpartySalePriceCents:818-831`) or an elevator `dest` id (`tools/registry/logistics.ts:627`); `COUNTERPARTY` has no `neighbour` member (`reputation.ts:18-28`). `reputationPriceMultiplier`/`reputationTermsMultiplier` (`:61-68`) and `marketing-contracts.ts:687` therefore never see the `neighbour:*` score. The module doc itself says reputation "is not valued into NAV; it only changes prices, terms and access" (`reputation.ts:7`), so this score changes none of those. [[lat.md/community-welfare#Counterparty reputation]]
- **F-03 — neighbour standing is a different seam.** Serving/damaging neighbours is documented under community standing (`community.ts#COMMUNITY_DEFAULT_STANDING:54`, `#adjustNeighbourStanding:220`, `#communityStandingMultiplier:77`). The ancillary handler never calls `adjustNeighbourStanding`; `recordCommunityReputation` (`reputation.ts:216-222`) exists but is also unused here. So the persona's "standing hits" do not move the community metrics at all.
- **F-02 — the hit can vanish entirely.** With an exhausted phase cap and no costs, the early return at `:1913` precedes the standing block, so a late/failed job records no hit (seed-1 probe: neighbour score stayed 50). See stage 5.
- **Dominance guard is not a standing guard.** `ancillaryDominanceGuard` only compares gross to the phase cap; it does not affect reputation, community standing or buyer terms, and its "blocking" role duplicates the cap clamp (stage 4). An agent expecting a dominance penalty to standing would be wrong.
- **No `standingHit` on the early-return result.** The `OK` data at `:1917-1927` omits `liabilityCents` and `standingHit`, so even the notice of a consequence is absent in the silent-drop case.

## How to fix

1. Map the custom-work `clientId` to the counterparty id actually used by the sale channel that the neighbour would buy through, or introduce a neighbour-as-buyer sale path, so `reputationPriceMultiplier`/`reputationTermsMultiplier` consume the score.
2. Call `adjustNeighbourStanding` alongside `adjustReputation` so community standing and its multiplier genuinely move, and expose `buyerStandingAfter`/`neighbourStandingAfter` in the tool result and observation.
3. Move the standing computation before the early return (stage 5 F-02) and always include `standingHit`/`liabilityCents` in result data.
4. Rename or document `ancillaryDominanceGuard` as a cap-signal helper rather than a standing/dominance sanction.

## Evidence

Source-verified: `src/farmbench/engine/ancillary-income.ts:155-166,168-179`; `src/farmbench/tools/registry/finance.ts:1838,1849,1872-1876,1913-1929,2016-2033,2047-2056`; `src/farmbench/engine/reputation.ts:7,18-28,35,38-40,51-68,115-129,216-222`; `src/farmbench/engine/community.ts:54,77,220`; `src/farmbench/tools/registry/markets.ts:201-205`; `src/farmbench/engine/market-system.ts:818-831`; `src/farmbench/tools/registry/logistics.ts:627`; `src/farmbench/engine/observe.ts:1895-1903,2020`; `src/farmbench/engine/finance/compliance-night.ts:238-252`; `tests/unit/engine/waste-rumour-ancillary.test.ts:174-189`. Seed-1 probe (ran): post-cap late call produced no standing field; neighbour score 50. [[lat.md/community-welfare#Counterparty reputation]] [[lat.md/community-welfare#Community standing]]
