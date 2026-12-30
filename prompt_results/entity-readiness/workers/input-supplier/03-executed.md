# Stage 3 — Standing and effect

## Scope

Verify `DEFAULT_REPUTATION_SCORE = 50`, `reputationBand`, `reputationPriceMultiplier`,
`reputationTermsMultiplier` and `adjustReputation` change real price, terms or service
fees from `input_supplier`'s persisted standing, not a caller label.

## Evidence matrix

| Gate | Symbol | Behaviour | Evidence |
|---|---|---|---|
| Neutral default | `src/farmbench/engine/reputation.ts:65` `DEFAULT_REPUTATION_SCORE = 50`; `defaultCounterpartyReputation` | new/unseen record scores 50 | `source-verified` |
| Bands | `reputation.ts:93` `reputationBand` | 85+ trusted, 65+ good, 35+ neutral, 15+ watch, else blacklisted | `source-verified` |
| Price multiplier | `reputation.ts:103` `reputationPriceMultiplier` | 0.95..1.05 (neutral 1.0) | `source-verified` |
| Terms multiplier | `reputation.ts:109` `reputationTermsMultiplier` | 0.90..1.10 | `source-verified` (not consumed by input quotes — INS-03) |
| Service-fee multiplier | `reputation.ts:119` `reputationServiceFeeMultiplier` | `2 − price` = 1.0 → 0.95 (better) / 1.05 (worse) | `source-verified` |
| Bounded write | `reputation.ts:196` `adjustReputation` | clamps 0..100, rejects non-finite delta and empty id | `source-verified` |
| Supplier write authority | `reputation.ts:390` `recordInputSupplierStanding` | writes per-id key and mirrors legacy key | `source-verified` |
| Supplier reader | `reputation.ts:372` `getInputSupplierReputationScore` | per-id key if present, else legacy `input_supplier` | `source-verified` |
| Quote effect | `market-input-quote.ts:80-81, 130-133` | `unitPriceCents = round(unitPrice × reputationServiceFeeMultiplier(score))`; availability `inputAvailability(orderStock, capUnits, score/100)` | `source-verified` |
| Order effect | `input-market.ts:686-689, 797-801` | `placeInputOrder` re-derives the same multiplier from state, applies to unit price and fill | `source-verified` |

## Trace

1. **Discovery/quotation** — `get_input_market` → `inputMarketQuote`
   (`tools/registry/market-input-quote.ts:65`) resolves `supplier` from
   `product.supplier_id`, reads `getInputSupplierReputationScore(state, supplier.id)`
   and multiplies the quote by `reputationServiceFeeMultiplier(score)`. The read and
   write paths both compute the multiplier locally from state (raw multiply by the
   per-100 score, then `reputationServiceFeeMultiplier` in each path), so the quote and
   the order agree (`source-verified`).
2. **Purchase** — `order_input` → `placeInputOrder` performs product/category validation
   (`supplier does not offer this product category`), computes
   `supplierStandingFactor = score/100`, calls `inputAvailability`
   (`0.8 + 0.2 × reputation`), prices through the macro/shock chain then
   `reputationServiceFeeMultiplier`, and writes the order, ledger posting, `scheduled`
   row and `supplierStandingDelta`.
3. **Standing write** — `placeInputOrder` calls `withSupplierSettlementStanding`
   (`input-supplier-standing.ts:19`) which credits `+2` for `costCents ≥ 50_000` else
   `+1` and stores the `input_supplier_settled:<orderId>` marker. **Note: the credit is
   applied at placement, not at delivery.**
4. **Cancel** — `cancelInputOrder` refunds `amount − feeCents` (fee is 0 for non-seed
   products), removes the scheduled row, writes `INPUT_ORDER_CANCELLED` notice, and
   docks `-1` once via the `input_supplier_cancelled:<orderId>` marker.
5. **Effect is real but not caller-controlled** — no tool argument writes a supplier
   score or band; `order_input` and `get_input_market` compute the multiplier from
   persisted state; `get_reputation` returns the stored record.

## Source-derived arithmetic (`source-verified`, not runtime)

At neutral 50: multiplier `1.000`, availability factor `0.90`.
At 75: `reputationServiceFeeMultiplier(75) = 2 − (0.95 + 0.075) = 0.975`
(a $1,000 input falls to $975); availability factor `0.95`.
At 100: `0.950`; availability factor `1.00`.

## Findings in this stage

- **NEW-01 (High)** — place→cancel mints standing: place credits `+2` at `costCents ≥
  50_000`, cancel docks only `−1`, and non-seed cancellations refund in full. Net `+1`
  per cycle at no cost. `source-verified`.
- **SSH-02 (High)** — flat `+1` per order with `seed-corn` priced at 1c lets an agent
  mint standing with 1-cent orders (no per-day cap).
- **INS-03 (Low)** — `reputationTermsMultiplier` is not applied to supplier terms; the
  only term gate (`supplierRequiresCashOnDelivery`) reads credit rating, not standing.

## Verdict

**Partially functional.** The standing → price/availability mechanic is real and
state-derived, but two economic exploits (NEW-01, SSH-02) make the standing variable
forgeable, and the terms seam is absent.
