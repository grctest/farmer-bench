# Stage 2 — Reputation state

## Scope

Check `COUNTERPARTY`; are scores real state that the agent can observe and
change?

## The graph

`src/farmbench/engine/reputation.ts` is the single reputation authority:

- `COUNTERPARTY` (line 21) names 14 keys (`elevator`, `elevator-staff`,
  `processor`, `landlord`, `vet`, `agronomist`, `crop_consultant`,
  `nutritionist`, `contractor`, `beekeeper`, `workers`, `regulator`, `coop`,
  `coop_contract`, `input_supplier`).
- `createReputationState` pre-seeds every `COUNTERPARTY` value with
  `defaultCounterpartyReputation()` (`score: 50`, `defaults: 0`,
  `violations: 0`).
- `getCounterpartyReputation` falls back to the neutral record when a key is
  unseeded; `adjustReputation` is a pure bounded state write
  (`REPUTATION_MIN_SCORE` 0 … `REPUTATION_MAX_SCORE` 100) that persists
  `score`, `defaults`, `violations`, `lastUpdate*` and `lastReason`.

The graph is persisted in `FarmState.reputation.counterparties`
(`src/farmbench/engine/state/types.ts`) and validated by the invariant hub, so
it survives replay.

## Live writers that reach a buyer

| Writer | Caller | Effect |
|---|---|---|
| `recordSaleReputation` | `buyer-standing.ts#recordBuyerSale` (called from `sell_spot`, `sell_direct`, `sell_forward` settlement, `deliver_to_coop`, `send_to_processing`) | `+2` for revenue ≥ 50,000c else `+1`, reason `sale settled` |
| `recordDefaultReputation` | `credit.ts:689` (lender only), `marketing-contracts.ts:1179` (unreachable buyer-default branch) | `−25` (or `−30` above 100,000c), reason `forward contract defaulted` |
| `adjustReputation` | `direct-channels`/`market-channels` delivery-miss paths write the separate `counterpartyStanding`, not the score | — |

A sale therefore really mutates state. Probe `SALE_MUTATES_SCORE`:

```json
{"saleCode":"OK",
 "before":{"score":50,"band":"neutral","defaults":0,"lastReason":"no history"},
 "after":{"score":52,"band":"neutral","defaults":0,"lastReason":"sale settled"}}
```

## Observability

- `get_reputation` with a `counterpartyId` returns the persisted record and
  `band` (`tools/registry/community.ts:451`).
- `get_standing` returns the whole `reputationReport(state)` array
  (`tools/registry/observe.ts:1538`).
- `get_observation` returns the whole graph at the top level
  (`observe-views.ts:8072`) — confirmed in the probe (23 rows).
- `get_market_standing` returns only `defaults`, `blacklistedBuyers`,
  `counterpartyStanding`, `directSales`
  (`tools/registry/market-channels.ts:475`) — **no scores and no multipliers**.
- `get_reputation` with no `counterpartyId` is rejected by the dispatcher
  schema, so the "per-counterparty reputation graph" branch in
  `community.ts:467` is unreachable.

## Verdict

**Yes — the reputation graph is real, durable state and a paid sale changes it.**
The friction is read-side: `sales.buyerStanding` is pruned from the observation
and `get_market_standing` omits scores/multipliers, so the agent must join
`get_reputation`/`get_standing` with `get_market_standing` to see all of the
counterparty picture.

See F7 and F10 in [findings-and-fixes.md](findings-and-fixes.md).
