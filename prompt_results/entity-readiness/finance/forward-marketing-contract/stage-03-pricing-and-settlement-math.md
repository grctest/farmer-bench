# Stage 03 — Pricing and settlement math

**Verdict: Functional (with a stale citation recorded as FWD-04).**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| `contractSettlementCents` and `CONTRACT_FALLBACK_FACTOR = 0.8` price delivery and default | `engine/specialty-contracts.ts#contractSettlementCents` at `169-183`; `engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR` at `1036`; re-export `market-sale-paths.ts:98-99` | Integer-cent gross minus clamped discount (cap 40¢/bu); 0.8 fallback used by `contractSettlementMode` (`timing-curves.ts:1024-1062`) | S |
| Forward settlement from state | `engine/marketing-contracts.ts#signForwardContract` / `#settleDueCollections`; buyer default via `#recordDefaultReputation` caller at `941,1281` | Price basis from catalog/base, haircut from `BUYER_DEFAULT_HAIRCUT_PCT` (CA `marketing-channels.md`) | S/CA |
| No caller-forged price | `markets.ts:435-445` rejects `price`/`priceCents`; `signForwardContract` clamps floor/basis | Engine-bound economics | S |

## Complete trace

- **Tool / action**: `sign_marketing_contract`, `price_hta` (`markets.ts:495`), `roll_forward_contract`/`cancel_forward_contract` (`advanced-systems.ts:1000,1147`), `appeal_contract_default` (`market-channels.ts:141`).
- **Handler / engine mutation**: marketing-contracts helpers post balanced ledger entries at settlement and write `status: 'settled'|'defaulted'`, `settlementCents`, `receivableCents` on the contract.
- **Scheduler / Night caller**: `settleDueCollections` and delivery-window miss penalty (`DELIVERY_MISS_PENALTY_CENTS_PER_BU = 8`, `market-system.ts:721`).
- **Persisted state / invariants**: `state.market.contracts`, `state.ledger`, `state.reputation`; invariants enforce forward status transitions.
- **Observation / alert**: `get_contract_settlement` (`quotes.ts:685-720`) reports variant, price, shrink/drying, fees, shortfall and posting; `CONTRACT_DEFAULT` notice drives appeal deadline (`finance.ts:228-235`).
- **Ledger / NAV**: settlement posts cash/receivables once; deferred receivables are discounted by `scoring.ts#deferredSaleClawbackCents` (CA `scoring.md`).
- **Finding FWD-04 (Low)**: prompt cites `contractSettlementCents` as the forward authority, but its only live caller is specialty settlement (`markets-specialty.ts:1348`). Forward settlement is owned by `marketing-contracts.ts`. Record as a citation drift, not a dead helper: both symbols are live.
- **Evidence class**: S/CA; no runtime probe.
