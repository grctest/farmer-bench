# Stage 3 — Pricing and settlement math

Scope from section 3.3: pricing and settlement from persisted state with integer cents, bounded inputs and the published constants, never a caller label.
Prompt-named symbols: `src/farmbench/engine/market-sale-paths.ts#contractSettlementCents`, `#CONTRACT_FALLBACK_FACTOR`.

## Evidence matrix

| Trace leg | Evidence (exact symbol) | Evidence class |
|---|---|---|
| Delivery/default caller | `src/farmbench/engine/market-system.ts#createMarketSystem` → `settleDueForwardContracts(next, clock, grainHandling)` (line inside the `markets` system run, all phases) | source-verified |
| Forward delivery engine | `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` | source-verified |
| Price bases | `contractPricingType`: `forward` → stored `priceCentsPerUnit`; `hta` (unpriced) → delivery-day `marketPrice`; `hta` (priced) → locked `priceCentsPerUnit`; `basis` → delivery spot + clamped `basisCentsPerUnit`; `min_price` → `max(floor, delivery spot)` | source-verified |
| Standing + grade | `getBuyerStanding(next, buyer).priceMultiplier`; `qualityAdjustedPriceCents(reputationBasePrice, lot.grade)` from `src/farmbench/engine/market-sale-paths.ts` | source-verified |
| Lot settlement | `src/farmbench/engine/markets.ts#sellSpotLot` with `priceIsStateDerived = true`; drying/shrink via `elevatorScaleShrink` / `elevatorDryingFeeCents`; proceeds go to `cash` (or `receivables` for deferred pay) | source-verified |
| Shortfall math | `buybackPrice = spotPrice + max(0, round(FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT × (2 − standing.termsMultiplier)))` with `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT = 15`; `penaltyCents = round(shortfallQuantity × buybackPrice)`; posted via `src/farmbench/engine/ledger.ts#payOrAccrue` (debit `marketing`, credit `cash` / `accounts_payable`) | source-verified |
| Settlement record | `settlementCents = revenueCents − penaltyCents`; `receipt = forwardSettlementReceipt(...)`; status `open → settled / pending_payment / defaulted` | source-verified |
| Published symbols named by the prompt | `src/farmbench/engine/market-sale-paths.ts#contractSettlementCents` re-exports `src/farmbench/engine/specialty-contracts.ts#contractSettlementCents` (specialty-contract payout, only internal caller `markets-specialty.ts` `settle_specialty_contract`). `#CONTRACT_FALLBACK_FACTOR` re-exports `src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR = 0.8`, used by harvest `contractSettlementMode` / `contractSaleMode` when a discounted crop has no open buyer contract — **not** by forward delivery/default settlement | source-verified |
| Cancel / roll | `src/farmbench/engine/marketing-contracts.ts#contractCancelOutcome` (buyback floor `max(contract, spot + 15)`, fee clamped to `CONTRACT_FEE_BANDS.htaShortfallCancellation`), `#contractRollOutcome` (fee clamped to `CONTRACT_FEE_BANDS.htaRoll`); tools `cancel_forward_contract` / `roll_forward_contract` in `advanced-systems.ts` | source-verified |
| Persisted state / invariant | `assertMarket`: `settled` requires `reconciledQuantity == quantity`, shortfall 0, `settlementCents` non-null, receivable 0; `defaulted` requires `shortfallQuantity > 0` and `reconciled + shortfall == quantity` | source-verified |
| Ledger / NAV | `sellSpotLot` posts balanced `cash`/`receivables` + `storage` vs `crop_sales`; penalties use `payOrAccrue`; `src/farmbench/engine/scoring.ts#computeNav` counts `receivables` at par and `accounts_payable` as liability | source-verified |

## Full trace: delivery

1. `settleDueForwardContracts` runs in the `markets` slot of `runTick` on **every phase**, after the market close step. A contract is due when `status === 'open'`, `(deliverySlot ?? 'evening') === clock.phase`, and `deliveryYearIndex/day <= clock`.
2. A `buyerStandingBlock` gate runs first; a blacklisted buyer yields one persisted `CONTRACT_BUYER_BLOCKED` notice and no penalty (contract stays open, see Stage 8).
3. Effective price is derived from persisted state:
   - `deliverySpot = marketPrice(next.market, marketCrop(cropId)) || contract.priceCentsPerUnit`
   - HTA unpriced floats with `deliverySpot`; basis adds stored `basisCentsPerUnit`; min-price takes `max(stored floor, deliverySpot)`; otherwise stored `priceCentsPerUnit`.
   - `reputationBasePrice = max(1, round(effectiveBasePrice × standing.priceMultiplier))`
   - per-lot `priceCentsPerUnit = qualityAdjustedPriceCents(reputationBasePrice, lot.grade ?? 'US No. 1')`
4. For each matching inventory lot (`productId === cropId`, `unit === contract.unit`): reserved quantities are excluded (`cropShareReservedQuantity`, `haulReservedQuantity`); a pledged lot without release is skipped via `lienSaleGuard` and counted as `lienBlockedQuantity`; severe-elevator-moisture lots are skipped; contract `maxMoisturePct` rejections are excused; otherwise the engine calls `sellSpotLot` with the derived price and `priceIsStateDerived = true`, so the caller's price is never used and the engine quote is the authority.
5. `shortfallQuantity = max(0, contract.quantity − excused − grossDelivered)`; `penaltyCents` is booked through `payOrAccrue` to `marketing`/`cash`/`accounts_payable`; a shortfall stamps `seller_shortfall:<id>` and a `CONTRACT_DEFAULT` notice, sets `status: 'defaulted'`; a fully delivered deferred-pay contract becomes `pending_payment` with `receivableCents`; otherwise `settled`. A full delivery calls `recordBuyerSale`.
6. `settlementCents` is an integer (unsafe values throw `RangeError`) and the receipt is stored.

## Full trace: the prompt-named constants

- `contractSettlementCents(quantity, priceCentsPerUnit, discountCents)` is **not** called by the forward contract path. It is the specialty-contract settlement helper (`quantity × price` minus a clamped discount) used only at `settle_specialty_contract`. The forward path uses `sellSpotLot` and `qualityAdjustedPriceCents` instead.
- `CONTRACT_FALLBACK_FACTOR = 0.8` is the harvest settlement factor for `CONTRACT_DISCOUNTED_CROPS` with **no** open buyer contract (`timing-curves.ts#contractSettlementMode`, consumed by `crop-completion-harvest.ts` and `crop-zone-commit.ts` via `hasOpenContractForCrop`). It is a no-contract harvest fallback, not a forward delivery/default price.
- The real forward constants are `FORWARD_PREMIUM_BPS = 450`, `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT = 15`, `MIN_PRICE_FEE_BPS = 150`, `BUYER_DEFAULT_HAIRCUT_PCT = 0.5` (see Stage 6/8), `FORWARD_TERM_BANDS`, `CONTRACT_FEE_BANDS`.

## Correctness checks (source-derived)

- All produced cents are rounded with `Math.round` and guarded by `Number.isSafeInteger`; unsafe values throw.
- A caller-supplied price never settles: `sign_marketing_contract` rejects `price`/`priceCents`; `sellSpotLot` ignores a caller price unless `priceIsStateDerived`; the forward path passes its engine-derived price with that flag.
- Cancel cannot monetise the premium: buyback is floored at `max(contractPrice, spot + 15)`, so `net ≤ −fee`.
- Roll pays only the carry fee (`contractRollOutcome`); the price spread is unrealised until settlement.
- `basis` and `min_price` stored terms are already clamped at signing; delivery adds them to the state quote.

## Gate result

**Partially functional (source-verified).** Delivery and shortfall pricing are state-derived, integer-cents and bounded; two source-verified state-invariant failures exist in the same function (FWD-05, FWD-06), so the settlement loop cannot be called fully functional.

## Findings touching this stage

- **FWD-05 (Critical):** `settleDueForwardContracts` relieves a `relieved` contract by rewrapping it as `status: 'settled'` with `deliveredQuantity = shortfallQuantity = settlementCents = 0`; `assertMarket`'s `settled` rule requires `reconciledQuantity == quantity`, so the next invariant pass throws `forward contract … is invalid`.
- **FWD-06 (Critical):** a `maxMoisturePct` rejection adds the full lot quantity to `moistureRejectedQuantity` and continues without reducing `remaining`; a contract with a wet lot plus enough dry lots overshoots `quantity` (and `moistureRejectedQuantity > quantity` if the wet lot is larger), breaking the `settled`/`defaulted` invariant.
- **FWD-16 (Low, informational):** prompt cites `contractSettlementCents` / `CONTRACT_FALLBACK_FACTOR` as forward delivery/default math; current source uses different authorities (above).
