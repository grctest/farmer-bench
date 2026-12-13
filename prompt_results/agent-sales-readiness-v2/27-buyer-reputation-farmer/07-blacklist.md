# Stage 7 - Blacklist

Question: check `buyerChannelGate`; is a blacklisted buyer actually removed from the dispatcher sale tool?

## Evidence chain

- Two distinct mechanisms:
  1. **General buyer blacklist** - `buyerStandingBlock` (`src/farmbench/engine/buyer-standing.ts:163-176`) returns `BUYER_SUSPENDED` when the blended standing is blacklisted (score band < 15 or the buyer is on `blacklistedBuyers`). It is enforced at the elevator sale (`src/farmbench/engine/market-system.ts:1573-1583`) and at forward settlement (`marketing-contracts.ts:1099-1112`), and in advanced systems (`tools/registry/advanced-systems.ts`).
  2. **Honey buyer band** - `src/farmbench/engine/apiary-quality.ts#buyerChannelGate` (`apiary-quality.ts:963-1005`) blocks when the apiary buyer band is `suspended` (`BUYER_SUSPENDED`), caps saleable lb by the channel capacity, and returns a 0.5 price multiplier for suspended stock. It is enforced as a hard return in the honey product sale (`registry-livestock-sales.ts:1130-1165`).
- The blacklist list is persisted on `marketSalePaths.blacklistedBuyers` (`state/types.ts:312`) and is also read by the contract-signing gate (`marketing-contracts.ts:486-490`) and the observation (`observe-views.ts:1488, 1577`).
- Removal: `appeal_contract_default` (`market-channels.ts:268-435`) filters the buyer out of the list when granted and restores standing/reputation.

## What works

A listed buyer is removed from the elevator sale and forward settlement, and a honey buyer suspended for residue violations is blocked from the honey sale. The gates are hard refusals, not labels.

## What is broken or missing

- **`buyerChannelGate` is not the blacklist.** It reads the apiary buyer band, not `COUNTERPARTY` reputation or `blacklistedBuyers`; the prompt's mapping ("blacklisted buyer through buyerChannelGate") conflates the two. A buyer on the general blacklist can still clear the honey channel if its apiary band is healthy.
- **The score-band blacklist has no appeal.** `buyerStandingBlock` points a band-blacklisted buyer at `get_market_standing` (`buyer-standing.ts:171-175`) while a listed buyer gets `appeal_contract_default`; the band can only recover through other score changes.
- **The appeal is always granted.** `appeal_contract_default` computes a seeded `reviewDraw` (`market-channels.ts:325-337`) but sets `granted = true` unconditionally (`:338`), so the draw is decorative and every evidence-satisfying appeal succeeds for a 25,000-cent fee.

## Agent impact

The agent can be blacklisted by score with no recovery path, and the appeal's "review" is not a real draw.

## Fix

- Unify the blacklist: have `buyerChannelGate` (and every other outlet) consult `buyerStandingBlock`, or document that the honey band is a separate buyer-standing system.
- Give the band blacklist an appeal path (same evidence tool) or a documented decay.
- Use `reviewDraw` to decide `granted` (e.g. grant on evidence and a draw threshold) or remove the draw and say the appeal is administrative.
