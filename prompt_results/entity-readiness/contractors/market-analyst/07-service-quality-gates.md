# Stage 7 — Service quality and gates

## Question

Is the accuracy/bias draw applied, and does a poor roll degrade forecast
quality rather than always returning a perfect forecast? Does price-spike and
supply-shock advice feed a real marketing decision? Does basis/HTA/options
guidance change a sale path where documented?

## Result

Gate **Executed: pass** (draw applied). Gate **Effective: partial**
(basis/HTA wired; options/supply-shock not). Evidence class:
`source-verified`.

### The draw is real and degrades the read

- Request-time noise:
  `(uniform(seed, 'advice', day, rngPhaseCoordinate(year, phase, 'advice', sourceId), 0) * 2 - 1) * fidelityMultiplier * stalenessMultiplier`
  with `stalenessMultiplier = 1 + lagDays * 0.15` (= 1.15 for the analyst).
- Fidelity is `max(0.15, min(1, sensorMultiplier * subscriptionMultiplier * adviceQualityMultiplier * knowledgeFlagFactor))`.
  With no hardware the analyst's `adviceQualityMultiplier` is 0.50, so the
  noise is 50 % of the raw draw.
- `adviceObservation` applies the same `noise` to `value` and computes
  `errorBand` from published parameters only (never the realized draw), so the
  agent cannot recover hidden truth as `value ± errorBand`.
- The committed artifact test `MA-02` verifies the delivered observation
  equals `adviceObservation(sourceId, request.groundedValue, request.noise,
  request.fidelity)` and that a later market move does not change it.
- No branch clamps the observation to truth; a poor roll produces a materially
  worse number and it flows straight into the price multiplier / basis lock.

### Price-spike and supply-shock advice

- Price advice does feed a real marketing decision through `sell_spot` (±1 %).
- There is no dedicated price-spike forecast object; a price spike appears
  only as a moved `marketPrice` in the delivered observation.
- `supply_shock` truth is `price * supplyShockReadContext(...).priceMultiplier`,
  a read-only observation with **no** consumer (F4). The faithful
  `supplyShocks` seam is separate and not touched by the analyst.

### Basis / HTA / options guidance

- Basis: `sign_marketing_contract({type: 'basis', signalRef})` →
  `adviceBasisLockDecision` → `basisCentsPerUnit`, rejected when the crop
  mismatches or the signal is stale/unknown.
- HTA: `price_hta({contractId, signalRef})` → `adviceHtaDecision` →
  `priceCentsPerUnit` with `htaPriced: true`; a one-shot gate blocks a second
  pricing.
- Options: no `adviceOptionsDecision`; the `options` topic value is
  `price + minimumPricePremiumCentsPerBu + minimumPriceServiceFeeCentsPerBu`
  and is labelled `cents/bu` as if it were an option quote, although
  `src/farmbench/engine/options.ts` has the real option premium authority
  (`quoteOptionPremiumCents`). No option tool consumes a signal (F5).

### Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Accuracy/bias draw applied | `info-advice.ts` noise + `adviceObservation` | source-verified | pass |
| Poor roll degrades read | value + band use the draw; no truth clamp | source-verified | pass |
| Price advice feeds a sale | `sell_spot` | source-verified | pass |
| Basis advice feeds a contract | `sign_marketing_contract` | source-verified | pass |
| HTA advice feeds pricing | `price_hta` | source-verified | pass |
| Supply-shock advice feeds a decision | no consumer | source-verified | **fail (F4)** |
| Options advice is a real option valuation | `price + fees`; no consumer | source-verified | **fail (F5)** |

## Trace record

- Public tools: `get_advice`, `sell_spot`, `sign_marketing_contract`,
  `price_hta`.
- Handler: `infoAdviceToolEntries`; `adviceSalePriceMultiplier`;
  `adviceBasisLockDecision`; `adviceHtaDecision`.
- Engine mutation: `deliveredSignals`; contract `priceCentsPerUnit` /
  `basisCentsPerUnit`; sale settlement.
- Night caller: `finance-system.ts#advanceAdviceNight`.
- Observation: `adviceSignalView` (with `enablingTool` inferred from topic).
- Evidence: `source-verified`; no runtime probe.

## Status

Partially functional: the draw is honest and price/basis/HTA are effective,
but options and supply-shock guidance are unwired and the options read is
mislabelled.

