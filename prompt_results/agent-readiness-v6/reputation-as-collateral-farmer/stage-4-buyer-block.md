# Stage 4 - Buyer block

`buyerStandingBlock` must refuse a suspended buyer and return an enabling alternative.

## Evidence matrix

| Gate | Result | Evidence | Class |
| --- | --- | --- | --- |
| Exposed | Pass | Sale, processing, co-op and contract tools are provider-visible. | source-verified |
| Reachable | Pass | A blacklisted band (<15) or persisted blacklist triggers the block. | source-verified |
| Executed | Pass | `buyerStandingBlock` returns `BUYER_SUSPENDED` with `appeal_contract_default` at `src/farmbench/engine/buyer-standing.ts:148-155`. | source-verified |
| Effective | Pass | Callers check before quoting or settling: spot `markets-tool-sell-spot.ts:201`, elevator Night `market-system.ts:1436`, contracts `marketing-contracts.ts:1077`, co-op `community.ts:560`, processor `markets.ts:1315`, direct channels `market-channels.ts:436`. | source-verified |
| Observable/recoverable | Pass | Denial code names the enabling appeal tool; `get_market_standing` exposes the blacklist. | source-verified |
| Settled/durable | Pass | Blacklist and standing are persisted in `marketSalePaths`; a granted appeal removes the blacklist marker (`market-channels.ts:306-345`). | source-verified |
| Repeatable/economical | Not re-probed | No runtime probe authorized. | not re-probed |

## Trace

- Public tool/action: every priced outlet's sale action; `appeal_contract_default` is the documented recovery.
- Registration/availability: `appeal_contract_default` is registered in `market-channels.ts:218`.
- Handler: `buyerStandingBlock` (`buyer-standing.ts:148`); appeal handler (`market-channels.ts:224`).
- Engine mutation: blacklist list and `counterpartyStanding` in `marketSalePaths` (`market-channels.ts:306-345`).
- Scheduler/Night caller: Night limit-order gate (`market-system.ts:1436`).
- Persisted state/invariants: `extendedSystems.marketSalePaths.blacklistedBuyers`.
- Observation/alert: `get_market_standing`; alert text at `src/farmbench/engine/observe-alerts.ts:2863`.
- Ledger/NAV: appeal fee posts to `marketing`/`cash` (`market-channels.ts:285-301`).
- Source symbol: `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock`.
- Evidence class: source-verified.

## Stage verdict

**Fully functional at source level for the block itself.** The durability of the default behind it is assessed in stage 5. Runtime not re-probed.
