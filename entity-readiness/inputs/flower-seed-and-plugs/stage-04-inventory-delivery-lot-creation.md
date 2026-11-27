# Stage 4 — Inventory, delivery and lot creation

**Gate result:** Exposed ✓ (generic delivery) · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (SEED-01, SEED-03).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; **committed-artifact** intent from `lat.md/events-markets.md#Input orders`. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| `mintOrderedSeedLot` creates a named lot with germination/vigor/purity/certified/trait state | `input-market.ts#mintOrderedSeedLot:475-529` | source-verified | Executed ✓ (generic seed) |
| Mint is called only for seed-category orders | `input-market.ts:793` | source-verified | Reachable ✗ (plugs, SEED-03) |
| Delivery posts ledger inventory/cash and rejects duplicate lot ids | `input-market.ts#deliverDueInputOrders:976-1010` | source-verified | Settled ✓ (generic) |
| `inputOrdersInTransitCents` reconciles prepaid cash | `input-market.ts#inputOrdersInTransitCents:1068` | source-verified | Observable ✓ (generic) |
| `cancelInputOrder` refunds/forfeits deposit without minting inventory | `input-market.ts#cancelInputOrder:334-447` | source-verified | Recoverable ✓ (generic) |
| Seed lot carries crop identity via `productId:'seed-${cropId}'` | `input-market.ts:1255-1257`; `harvest.ts`/`inventory` lot state | source-verified | Effective ✗ (flower lot absent) |
| No flower lot can be minted | `catalog/data/products/`; `seedProductIdForCrop:1255` | source-verified | **Executed ✗** (SEED-01) |

## Full trace

- **Public tool / action + schema.** `get_observation`/`get_field_status` for inventory; `order_input`/`cancel_input_order` in `tools/registry/inputs.ts`. Schemas at `tools/registry.ts:802`.
- **Registration / availability predicate.** `registry.ts:714`; delivery requires a scheduled `input_delivery` row with a lot id; no flower order schedules one.
- **Handler.** `deliverDueInputOrders:976` filters due orders, checks completeness, throws on duplicate lot id, posts `Receive input order …` ledger entries; `mintOrderedSeedLot:475` supplies the seed lot at `:793`.
- **Engine mutation.** Inventory lot is appended; cash/prepaid adjusted; no flower lot.
- **Scheduler / Night caller.** Morning tick calls `deliverDueInputOrders`; `tick.ts:26-43`.
- **Persisted state and invariants.** `state.inventory` lot ids unique (`:971-980`); `assertStateInvariants:102` validates lots.
- **Observation / alert.** `inputOrdersInTransitCents:1068`; `buildObservation:2280` for known lots.
- **Ledger / NAV settlement.** `postLedgerEntry:141` posts once; inventory value enters `computeNav:757`.
- **Exact symbols.** `input-market.ts:334,475,793,938,976,1068,1255`; `ledger.ts:141`; `scoring.ts:757`; `tick.ts:26`.

## Defects

SEED-01 (Critical): no flower lot. SEED-03 (High): plug lots never minted because the SKU is not seed-classified.
