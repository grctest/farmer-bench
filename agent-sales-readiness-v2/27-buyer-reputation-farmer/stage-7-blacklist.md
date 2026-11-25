# Stage 7 — Blacklist

This is the persona's decisive check and it still fails. A default or shortfall does add the buyer to `extendedSystems.marketSalePaths.blacklistedBuyers`, but that list is consulted only by `signForwardContract` and the appeal tool. `sell_spot` hardcodes the elevator, `sell_direct` and livestock `sell_product` contain no blacklist check, and `buyerChannelGate` is a honey apiary-standing gate that `recordDefaultReputation` cannot reach.

## What works

- `signForwardContract` rejects a blacklisted buyer (`marketing-contracts.ts:432-434`), so the buyer cannot open new forward contracts. [[lat.md/marketing-channels#Marketing channels#Forward contracts and collections]]
- `appeal_contract_default` checks membership and filters the buyer out on a granted appeal (`tools/registry/market-channels.ts:76,145-149`), giving a documented recovery path.
- `get_market_standing` reads the blacklist back to the agent (`market-channels.ts:233-234`).
- `buyerChannelGate` (`apiary-quality.ts:813-840`) does remove a `'suspended'` apiary band from honey sales (sole caller `registry-livestock-sales.ts:634`) — a real gate, but for a different domain. [[lat.md/tool-domains#Tool domains#Bee and apiary actions]]

## What is broken or missing for an AI agent

- The `'blacklisted'` reputation band (`reputation.ts:43-58`) gates nothing; the literal appears only at `:48` (type) and `:57` (return) across `src/`. (F-01)
- `blacklistedBuyers` has no check in `sell_spot` (`markets-tool-sell-spot.ts:103-673`), `sell_direct` (`market-channels.ts:565-580`) or livestock `sell_product` (`registry-livestock-sales.ts:190+`), so a banned buyer remains fully usable through those channels. (F-02)
- `buyerChannelGate` cannot be reached from `state.reputation` or `recordDefaultReputation`; it reads `apiary[*].buyerStanding.band` via `registry-livestock-sales.ts:634`. (F-11)
- A granted appeal restores standing and the blacklist but not the reputation score that drives price and band (`market-channels.ts:145-194`, no `adjustReputation` call), so the buyer is tradeable again at a docked reputation. (F-03)

## How to fix

1. Add `isBuyerBlacklisted(state, id)` that ORs the score band (`reputationBand(score) === 'blacklisted'`) with `marketSalePaths.blacklistedBuyers` and call it at the top of `sell_spot`, `sell_direct`, livestock `sell_product` and `settle_elevator`, returning `BUYER_BLACKLISTED` with `enablingTool:'appeal_contract_default'`.
2. Make the blacklist list derived from the score rather than a parallel write, or reconciliation-test the two.
3. Restore reputation on appeal and rename `buyerChannelGate` to `honeyBuyerChannelGate` so the agent is not misled about its scope.

## Evidence

`marketing-contracts.ts:432-434,842-846,1153-1157`; `reputation.ts:43-58,164-176`; `market-channels.ts:76,145-194`; `markets-tool-sell-spot.ts:103-673`; `market-channels.ts:565-580`; `registry-livestock-sales.ts:190+`; `apiary-quality.ts:813-840`; `registry-livestock-sales.ts:634`. Probe unavailable (EIO).
