# Stage 2 — Locking price

Seed/rulesetId/opening scenario: not re-probed. Horizon: 365 days. Evidence: source-verified.

## Evidence matrix

| Tool / schema | Registration | Handler | Mutation | Night/system caller | Persisted state | Observation | Ledger/NAV | File:symbol | Class | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| `sign_marketing_contract` (M/A/E) types forward/deferred_pay/hta/basis/min_price | markets order 37; REQUIRED none at registry (handler-validated); price/priceCents args rejected | channel must offer crop (catalog markets channels); slot must be morning/afternoon and channel-offered; unit from catalog crop base_price; basePrice passed = catalog amount (engine fallback only if market price 0) | `signForwardContract`: type/basis/floor validation, buyer blacklist check, delivery year/slot logic, min_price fee posting if cash covers | settlement in market-system (Stage 4) | contract FWD id, variant in `pricingVariant` (type stays `forward` in state), basis/floor stored | contract visible via get_market_prices; deadlines via obligations | min_price fee: marketing debit/cash credit once at signing | `tools/registry/markets.ts#sign_marketing_contract`; `engine/marketing-contracts.ts#signForwardContract/#forwardOfferPriceCents`; `calibrated-finance.ts#FORWARD_TERM_BANDS/#CONTRACT_FEE_BANDS` | source-verified | Partially — capacity caller-optional (L35-M7); HTA lock fee never charged (L35-M2) |
| `price_hta` (M/A/E) | markets order 38 | open HTA only; spot from market state; optional signalRef via `adviceHtaDecision` (fresh bounded signal applied, stale/wrong-topic fails pre-mutation) | sets priceCentsPerUnit=locked spot/appliedValue, htaPriced=true | priced HTA settles at locked price (Stage 4 effectiveBasePrice) | contract updated in place | response echoes signalRef/appliedValue when used | **no fee posted** despite htaLock band 2–4c/bu | `markets.ts#price_hta`; `engine/marketing-contracts.ts#priceHtaContract` | source-verified | Partially (L35-M2) |

## Trace

Pricing clamps (source-verified): forward = spot × (1+450bps) via `forwardOfferPriceCents`; basis spread clamped to ±50c/bu (`FORWARD_TERM_BANDS.basisMaxAbsCentsPerBu`) with clipped caller basis echoed in `ignoredArgs`; min_price floor clamped to offer ±1000bps, clamping echoed; min_price signing fee = min(premium midpoint 22.5 + service 4, 150bps cap) × qty, cash-gated, posted once. Caller `price`/`priceCents` at the tool layer are hard-rejected. Quantity must be positive finite; notional must be positive safe cents; deliveryDay 1..365 with slot-not-passed check; deferred_pay paymentDay required, ≠ deliveryDay, paymentYearIndex rolls +1y when paymentDay ≤ deliveryDay.

Duplicate IDs: FWD id = year-day-(contracts.length+1) — contracts are never removed (status transitions only), so length is monotonic and IDs are unique in practice; fragile pattern, no live collision found (contrast futures, L35-M4).

Capacity (**L35-M7**): engine enforces `quantity ≤ capacityBu` only when the caller supplies it; the tool handler reads `capacityBu` solely from caller args and never defaults it from the catalog channel's receiving capacity (`daily_capacity_units` on the matched channel is not consulted). Settlement (Stage 4) likewise never checks buyer receiving capacity. A correct agent is not required to self-limit; the engine does not derive the cap.

Moisture/quality terms: `maxMoisturePct` optional caller spec is stored and enforced at settlement (Stage 4 excused-moisture path) — that one is a legitimate contract term, bounded 0..100 at signing.

## Gate verdict: Partially functional
