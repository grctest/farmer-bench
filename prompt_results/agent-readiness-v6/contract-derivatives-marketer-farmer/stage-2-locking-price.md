# Stage 2 - Locking price

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Trace field | Value |
|---|---|
| Tools | `sign_marketing_contract` (`src/farmbench/tools/registry/markets.ts:425`), `price_hta` (`markets.ts:669`) |
| Phase | `M/A/E` |
| Handler | `signForwardContract` (`src/farmbench/engine/marketing-contracts.ts:411-...`) |
| Pricing | `forwardOfferPriceCents(spotPrice)` (`marketing-contracts.ts:395-410`), `FORWARD_TERM_BANDS` (`src/farmbench/engine/calibrated-finance.ts:53-100`) |
| Clamps | min-price floor clamped to `offer ± floorBandBps` and echoed when moved (`marketing-contracts.ts:575-590`); basis clamped to `±basisMaxAbsCentsPerBu` and echoed (`:592-600`) |
| Fee | min-price premium + service capped by `MIN_PRICE_FEE_BPS` (`:620-640`) |
| Contract id | `FWD-<year>-<day>-<sequence>` from non-removed contracts (`marketing-contracts.ts:650-655`) |
| Persisted state | `state.market.contracts[]` with type/pricingVariant, quantity, price, delivery year/day/slot, basis, capacity, max moisture, payment terms, status, delivered/shortfall/settlement |
| Observation | signed contract data + `ignoredArgs` for clamped floor/basis (`markets.ts:610-640`) |

## Variants traced

- `forward`: engine offer price (`marketing-contracts.ts:601-602`).
- `hta`: stored as `forward` with `pricingVariant: 'hta'`; the price stays
  unpriced until `price_hta` locks it (`marketing-contracts.ts:646-655`).
- `basis`: spot price plus a bounded basis (`:592-600`).
- `min_price`: engine offer with a bounded floor and a signing fee
  (`:575-590,620-640`).
- `deferred_pay`: adds payment day and a receivable field
  (`marketing-contracts.ts:670-680`).

## Eligibility and capacity

Buyer is the resolved market channel; crop eligibility is checked by the
handler before signing (`markets.ts:470-520`). Delivery slot and day are stored,
and `capacityBu`/`maxMoisturePct` are optional contract terms persisted verbatim
(terms, not prices).

## Duplicate IDs

The sequence comes from the contracts array length, and contracts are never
removed (settled contracts stay with a status), so ids cannot repeat.

## Stage verdict

**Fully functional (source-verified).** Caller floor/basis are clamped to
published bands and disclosed; the engine offer is the price authority.
