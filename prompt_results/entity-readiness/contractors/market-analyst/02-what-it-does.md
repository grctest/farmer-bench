# Stage 2 — What it actually does versus what it only records

## Question

Does the analyst output change a real marketing decision, or only return a
message? Does it produce a usable forecast with price spikes, supply shocks,
basis and HTA/options guidance; do 0.60 accuracy / 0.10 bias shape it; and does
a low-quality report change a sell/hold decision rather than only a display
label?

## Result

Gate **Effective: partial**. Three of the seven published topics are wired to
a settlement path; four are advisory-only. Evidence class: `source-verified`.

### Topic-by-topic decision wiring

| Topic | Grounded truth (`adviceTopicTruth`) | Consumer | Changes settlement? |
|---|---|---|---|
| `price` | `marketPrice(market, crop)` | `markets-tool-sell-spot.ts` → `adviceSalePriceMultiplier` | yes, ±1 % (`ADVICE_SALE_PRICE_CAP_BPS = 100`), crop must match |
| `basis` | `min(50, price*0.02 + basisLockFee)` in ¢/bu | `markets.ts#sign_marketing_contract` → `adviceBasisLockDecision` → `basisCentsPerUnit` | yes, at contract delivery `deliverySpot + basisCentsPerUnit` |
| `hta` | `price + htaLockFee` | `marketing-contracts.ts#priceHtaContract` → `adviceHtaDecision` → locked `priceCentsPerUnit` | yes, delivered HTA settles at the locked price |
| `options` | `price + minimumPricePremium + minimumPriceServiceFee` | none | **no** |
| `supply_shock` | `price * shock.priceMultiplier` | none | **no** |
| `buyer_reputation` | `reputationReport(state)` score + `reputationBand` | none | **no** (read-only by design) |
| `yield` | Σ `cumulativeQuality × acres` | none | **no** |

Only `sell_spot`, `sign_marketing_contract` (basis) and `price_hta` are
consumers. There is no `adviceOptionsDecision` or supply-shock consumer in
`src/`; the delivered signal is stored and readable through
`get_advice({signalRef})`, but never reaches settlement for those topics.

### The price forecast really moves a sale

- `get_advice` stages a `PendingAdviceRequest` with the raw noise draw and
  `groundedValue` captured on the request day
  (`src/farmbench/engine/market-advice.ts#makePendingAdviceRequest`).
- `advanceAdviceNight` (called from
  `src/farmbench/engine/finance-system.ts`, Night slot) resolves due requests
  into `deliveredSignals[signalRef]` with a fresh
  `adviceObservation(sourceId, groundedValue, noise, fidelity)` and
  `truthObservedAt = request.requestedAt`.
- `sell_spot` resolves the reference through `adviceSaleDecision`, rejects an
  unknown/stale reference, enforces crop match, then multiplies the engine
  price by `adviceSalePriceMultiplier` (bounded ±100 bps) and settles the lot
  at the resulting `effectivePrice`.

### The 0.60 / 0.10 draw shapes the report

- `adviceObservation` computes
  `value = truth * (1 + bias) + noise * (1 - accuracy) * |truth|`, so the
  analyst's reported value is systematically pulled up 10 % and perturbed by a
  40 % spread.
- `errorBand = (|bias| + (1 - accuracy)) * max(1, |value|) * 1.5 * fidelity`
  with `fidelity = max(0.15, min(1, sensor * subscription * quality(0.5) * knowledgeFlags))`.
  With no sensors/subs/flags the published fidelity is 0.5, so the band is
  ≈ 0.375 × value.
- The same fidelity and noise feed the delivered signal, so a low draw moves
  the actual quote; the observed value is used by `adviceSalePriceMultiplier`
  or `adviceBasisLockDecision`, not merely a label.

### Accuracy distorting the basis decision

`adviceContractDecision` computes the basis `appliedValue` as
`clamp(value, ±basisMax) * accuracy`. For the analyst that is ×0.6 on a
truth that is always positive (`price*0.02 + basisLockFee`), so a
signal-derived basis contract is systematically settled at 60 % of the
analyst's number — worse than the underlying ground truth and not disclosed in
the contract response. See F2.

### Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Price advice changes settlement | `sell_spot` → `adviceSalePriceMultiplier` | source-verified | pass |
| Basis advice changes settlement | `markets.ts` → `adviceBasisLockDecision` | source-verified | pass (with F2 distortion) |
| HTA advice changes settlement | `priceHtaContract` → `adviceHtaDecision` | source-verified | pass |
| Options / supply-shock guidance affects settlement | no consumer in `src/` | source-verified | **fail** |
| 0.60/0.10 shape the read | `info-network.ts#adviceObservation` | source-verified | pass |
| Low-quality roll changes a decision | value enters bounded multiplier | source-verified | pass for price/basis/HTA |
| "Forecast" with price spikes / supply shocks | supply-shock topic is a read-only derived price; no spike forecast field | source-verified | **partial** |

## Trace record

- Public tool: `get_advice` (purchase) → signal → consumer.
- Handler: `infoAdviceToolEntries`.
- Engine mutation: `pendingAdviceRequests` on request; `deliveredSignals` at
  Night; `sell_spot` / `sign_marketing_contract` / `price_hta` settlement.
- Night caller: `finance-system.ts` → `advanceAdviceNight`.
- Observation: `adviceSignalView`, `adviceAlerts`,
  `observe-alerts.ts` stale-signal alert.
- Ledger/NAV: sale, basis fee and HTA fee settle in their own tools; the
  50,000 ¢ analyst fee posts at request (stage 10).
- Evidence: `source-verified`; no runtime probe.

## Status

Partially functional. The entity is a working paid forecast for price, basis
and HTA, but the advertised supply-shock and options guidance is advisory-only
and the options value is not a real option valuation.

