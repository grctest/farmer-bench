# Stage 6 — Signal-to-sale

The lens requires that a signal change a sale price or timing through a system-enforced decision. Current source has no such bridge: advice and rumours live in info state and tool responses; sale handlers derive prices from the engine quote and lot data only.

## What works

- The agent can manually choose when to call a real sale tool. `sell_spot` settles a graded lot at the engine-controlled quote (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:150-160`, `src/farmbench/engine/markets.ts:528-560`), and `sign_marketing_contract` requires engine-set prices. So an agent that *internally* interprets a signal can still time a real sale — but the engine neither records nor validates that basis.
- `send_to_processing` exposes a `pickupDay` argument to time delivery (tool description at `src/farmbench/tools/registry/markets.ts:900`), again as free agent choice.

## What is broken or missing for an AI agent

- `get_advice` persists only `adviceVisits`, existing rumours and `knowledgeFlags` (`src/farmbench/tools/registry/info-advice.ts:205-252`); it does not store a `lastPriceSignal`. No sale handler reads `info.adviceVisits`, `info.rumours` or `info.knowledgeFlags` as a pricing/timing input.
- Retry-verified scans find no `priceSignal`/`lastPriceSignal` field and no sale-side consumer of info-network state. The chains are disjoint: `get_advice → info state + response` and `sell_spot → counterpartySalePriceCents → settledLotPriceCents → ledger` (`src/farmbench/engine/market-sale-paths.ts:101-153`).
- No `advice_sale` opportunity exists in `visibleProfitOpportunities` (`src/farmbench/engine/profit-opportunities.ts:18-365`), so an observation-driven agent is never shown the next tool. [[lat.md/events-markets#Markets and prices]]
- Buyer standing is earned through sale behavior, not through information reads (`src/farmbench/engine/reputation.ts#recordSaleReputation`; [[lat.md/community-welfare#Counterparty reputation]]), so a signal cannot improve terms indirectly either.

## How to fix

Persist a bounded `lastPriceSignal` from `get_advice` and accepted rumours from `get_observation`; add a sale-decision tool (or `signalRef` on `sell_spot`/`sign_marketing_contract`) that reads the stored signal, records the decision basis in the ledger memo, and leaves the engine quote untouched; add a seed-1 test asserting a different realized price/NAV between advice-led and naive sellers.

## Evidence

- `src/farmbench/tools/registry/info-advice.ts:205-252`; `src/farmbench/tools/registry/observe.ts:264-280`; `src/farmbench/tools/registry/markets-tool-sell-spot.ts:150-160`; `src/farmbench/engine/market-sale-paths.ts:101-153`; `src/farmbench/engine/profit-opportunities.ts:18-365`.
- Probe unavailable; absence verified by retry-traced identifier scan plus direct reads. No runtime result fabricated.
