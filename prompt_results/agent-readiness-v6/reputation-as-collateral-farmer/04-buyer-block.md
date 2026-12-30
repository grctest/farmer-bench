# Stage 4 — Buyer block

## Scope

`buyerStandingBlock` refuses a sale at a suspended buyer and returns the enabling alternative.

## Evidence matrix

| Gate | Result | Evidence (current source) | Evidence class |
|---|---|---|---|
| Exposed | Pass | Block is applied in `sell_spot` (`markets-tool-sell-spot.ts:198,321`), `settle_elevator` (`logistics.ts:1658`), `sell_direct` (`market-channels.ts:523`), `deliver_to_coop` (`community.ts:585`), `send_to_processing` (`markets.ts:1891`), negotiated sales (`advanced-systems.ts:800`), forward deliveries (`marketing-contracts.ts:1261`), Night limit fills (`market-system.ts:1753`), finished-good lot sale (`markets.ts:192`). | source-verified |
| Reachable | Pass | Blacklist is derived from persisted state only: `blacklistedBuyers` list or `reputationBand(score) === 'blacklisted'` (score < 15) in `buyer-standing.ts#getBuyerStanding` (`:144-205`). `buyerStandingKey` folds elevator aliases. | source-verified |
| Executed | Pass | `buyerStandingBlock` (`:208-225`) returns `{code:'BUYER_SUSPENDED', enablingTool}` and the handler returns before pricing or cash movement; the blocked forward contract writes a persisted `CONTRACT_BUYER_BLOCKED` notice. | source-verified |
| Effective | Pass | Refusal is structural (early return) at every outlet above; no caller arg can bypass. | source-verified |
| Observable / recoverable | **Partial (REP-02)** | For a **list**-cause blacklist, `enablingTool = 'appeal_contract_default'` (`market-channels.ts:298`), which requires persisted default evidence and charges 25,000c, with a seeded 50% grant (`market-channels.ts:317-460`). For a **band**-cause blacklist, `enablingTool = 'get_market_standing'` — a read-only tool that shows only the persisted list, not the band or cause; `appeal_contract_default` rejects any buyer not on the persisted list (`market-channels.ts:317-324`). There is no score-recovery path at that buyer, because sales to it are blocked. | source-verified |
| Settled / durable | Pass | Blacklist list and score live in `FarmState` (`extendedSystems.marketSalePaths.blacklistedBuyers`, `reputation`) and survive the invariant / snapshot reload; `assertReputation` bounds records. | source-verified |
| Repeatable / economical | Pass (for list cause) | After a granted appeal the buyer is removed from `blacklistedBuyers` and the appeal restores reputation for the recorded default via `restoreDefaultReputation` (`marketing-contracts.ts:224-250`) plus `clearReputationViolations`. | source-verified |

## Exact decision logic (`src/farmbench/engine/buyer-standing.ts`)

```
getBuyerStanding(state, buyerId):
  standingKey = standingKeyForBuyer
  reputationScore = counterpartyReputationMultipliers(state, standingKey).score
  deliveryStanding = persisted counterpartyStanding (aliases) or null
  score = deliveryStanding === null ? reputationScore : round((reputationScore+deliveryStanding)/2)
  complianceFactor = regulatorComplianceFactor(state)   // 0.9875..1.0125
  band = reputationBand(score)
  blacklisted = band === 'blacklisted' || blacklistedBuyers.includes(alias)
  ...
buyerStandingBlock:
  if !blacklisted -> null
  return { code:'BUYER_SUSPENDED',
           enablingTool: blacklistCause === 'list'
             ? 'appeal_contract_default'
             : 'get_market_standing' }
```

## Observability gap (REP-02)

- `get_market_standing` (`market-channels.ts:475-494`) returns `defaults`, `blacklistedBuyers`, `counterpartyStanding`, `directSales`. It does **not** return reputation scores or bands, so an agent refused by the band cause cannot see which buyer is band-blacklisted or why.
- `observe-alerts.ts:3678-3692` emits an alert only for entries in `blacklistedBuyers`; band-blacklisted buyers get no alert.
- `observe-views.ts:2965-2983` `buyerTerms` publishes only the elevator's band and the persisted blacklist list, not a per-buyer cause.

## Status

- Evidence class: `source-verified` only; no `runtime-probed` claim.
- Outcome: **Functional block; recovery incomplete** — list-cause appeal is live, band-cause is a dead end (REP-02, still open).

## Findings referenced

- **REP-02 (Medium, still open)** — score-band buyer blacklist has no remediation path and is invisible on the standing read.

