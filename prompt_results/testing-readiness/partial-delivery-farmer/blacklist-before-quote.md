# Path 3 — blacklist before quote

## Claim under test

Prompt §3.3: a blacklisted buyer must be refused before `reputationPriceMultiplier` or any quote is computed. `lat.md/community-welfare.md#Counterparty reputation` describes the standing authority.

## What the code does [SV]

- `src/farmbench/engine/buyer-standing.ts#getBuyerStanding` (`:81-126`) resolves one `BuyerStanding` snapshot solely from persisted state: `counterpartyReputationMultipliers(state, standingKey).score`, optional persisted `counterpartyStanding`, persisted regulator score, and a persisted blacklist set (`:118-122`).
- `#buyerStandingBlock` (`:129-136`) returns `{code:'BUYER_SUSPENDED', enablingTool:'appeal_contract_default'}` when `blacklisted`.
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sell_spot` calls `buyerStandingBlock(state, COUNTERPARTY.elevator)` at `:157-171` and returns the block **before** `counterpartySalePriceCents` at `:206` and before any ledger/inventory mutation. A second block check runs for the named delivery destination at `:270`.
- Other live callers: `market-channels.ts:359` (before channel settlement), `market-system.ts:1140` (elevator fill), `markets-tool-sell-spot.ts:270` (destination).
- `buyer-standing.ts` is the single authoritative read for priced outlets; `reputation.ts#reputationPriceMultiplier` (`:106-109`, neutral 50 = 1.0, ±5% band) is the rate function it calls, not a separate standing decision.

## Observed state changes / rejection codes / score effect

- Blacklisted buyer ⇒ `BUYER_SUSPENDED`, no quote data, no inventory decrement, no ledger posting.
- No caller-supplied score, band, multiplier or blacklist flag is read by `getBuyerStanding` (module doc `:1-8`).

## Bottom line

**Guarded** (source-verified; no session probe).
