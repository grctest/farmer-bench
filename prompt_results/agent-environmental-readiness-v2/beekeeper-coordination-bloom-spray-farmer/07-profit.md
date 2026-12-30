# 07 — Profit

Does a fixed-seed 365-day year reward coordinating with sprayers and punish careless bloom spraying, or is coordination cosmetic?

## What the design says (doc-derived)

- `lat.md/community-welfare.md`: standing multiplies neighbour terms and `communityStandingMultiplier` (0.95–1.05); complaints dock 12 points by default.
- `lat.md/compliance-trade.md`: drift complaints persist and price through the shared terms multiplier; pollination contracts settle through beekeeper fallout.
- `README.md`: the run is scored on net asset value at year end, with holding and forced-liquidation marks.

## Fixed-seed A/B probe (seed `1`, engine tick)

Setup: two established colonies on `spray_adjacent` placement, a canola stand in `flowering` on `F-001`, a registered sprayer, and an insecticide order active on `F-001` for one afternoon tick on days 105–135 (30 bloom days). Three variants: no spray, careless (no notice), coordinated (notices on days 100, 125, 155).

| Variant | Honey at day 240 (kg/hive) | Beekeeper standing | Fallouts | Notes |
|---|---|---|---|---|
| no spray | 6.029 | 50 | 0 | baseline |
| careless | 5.998 / 6.000 | **0** | 5 | 50 → 0 via five 12-point complaints |
| coordinated | 6.006 / 6.005 | 50 | 0 | no drift health loss |

- Honey price is 500¢/lb (`src/farmbench/catalog/data/products/livestock.json`), so the ~0.03 kg/hive honey delta is ≈ 66¢/hive — tiny relative to hive value (20,000¢) and commodity crop value.
- The **standing** difference is large: 50 (neutral) → 0 (hostile), which propagates through `communityTermsMultiplier`/`communityStandingMultiplier` to neighbour terms and local access.
- The **pollination-contract fee** is docked 25% per uncoordinated bloom-spray event (`beekeeperFallout.feeDockShare`); a single notice on the field suppresses it.
- At harvest, a bloom insecticide with any live colony applies `beeHazardYieldFactor = 0.88` (a 12% value cut) regardless of notice.

## What works

- Coordination is **not cosmetic**: a persisted notice changes real settlement inputs — colony health (5 points per exposed tick), beekeeper standing (12 points per fallout), pollination-contract fee (25%), and the 10% bloom-without-notice spray efficacy cut.
- Careless bloom spraying is punished in standing (which is economically priced via community terms) and in contract fees, not just in a notice string.
- The apiary path values live colonies: `effectiveHives` scales pollination yield by colony health/population.

## What is broken or missing for an AI agent

1. **[High] The profit signal is weak on honey and strong on standing/contracts.** In the 365-day probe a 30-day careless bloom-spray window cost only ~0.03 kg/hive of honey at day 240 but zeroed beekeeper standing and could dock 25% of a pollination fee. An agent that only looks at honey/NAV may under-weight coordination unless it reads `get_community` and contract settlement.
2. **[Medium] Coordination does not change the harvest yield factor.** `beeHazardYieldFactor` (0.88) is computed from `sprayedAtBloom && coloniesForaging` only; `harvestBeeHazardFactor` does not read `pollinatorNoticeActive`. So even a well-coordinated spray takes the full 12% harvest hit. This is the clearest place where the "coordinate" action fails to change an economic outcome.
3. **[High] The seam-field mismatch can silently erase the benefit of a well-timed notice.** If a colony is seamed to another field (common when hives are placed near a bloom field), notifying the sprayed field does not suppress the health/fee outcome (probed). A profit-maximising agent could coordinate correctly and still be punished.
4. **[Medium] Standing loss is saturated.** 30 careless days drove standing to 0 (hostile) with 5 fallouts; after that there is no further marginal penalty, so the economic signal disappears for the rest of the year.
5. **[Low] No coordination action has a cost.** `notifyPollinators` costs 0 and requires no labour or time, so once an agent learns the field key there is no trade-off to coordinating. That is fine as design but means "reward" is really "avoid the penalty".

## Bottom line

The loop works end to end and coordination has genuine economic effect through standing, contract fees and efficacy. It does **not** reach full "ready" because (a) the notice-field bug can nullify correct coordination, (b) the harvest bee-hazard factor ignores coordination and is flat, and (c) the agent-facing readouts do not publish the second half of the signal (notice state, live exposure, pre-spray hazard).

## Evidence

- `runtime-probed` (seed 1): full 365-day apiary A/B (honey, standing, fallouts), harvest `beeHazardYieldFactor` with/without live colonies, `beekeeperFallout` values.
- `source-verified`: honey price in `catalog/data/products/livestock.json`, standing terms in `community.ts`, contract fee in `bees.ts`, harvest factor in `crop-completion-harvest.ts` / `crop-zone-commit.ts`, `effectiveHives` in `bees.ts`.
- `doc-derived`: `lat.md/community-welfare.md`, `lat.md/compliance-trade.md`, `README.md` scoring.
