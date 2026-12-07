# Findings and fixes - advice-rumour-price-signal farmer

Ranked by severity. No dispatcher probe was run (not authorized).

## AR-1 - `get_value_of_information` is descriptive only (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/info-value.ts:78-194`
  (description "This is descriptive only"), registration `registry.ts:142`.
- Why it matters: the information-value leg cannot change a sale or a price; it
  is an observation. For this persona it is not an economic lever.
- Exact fix: keep as a readout but add an explicit `advisoryOnly: true` field, or
  bind coverage to a decision hook if economic value is intended.
- Positive regression: the tool returns `advisoryOnly: true`.
- Negative regression: no ledger or reputation field changes when it is called.

## AR-2 - Rumours never affect any sale (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/info-network.ts:222-248`, `:335-382`,
  `src/farmbench/tools/registry/observe.ts:347-353`.
- Why it matters: the prompt's "rumours should improve sale timing" is only met
  by agent judgement; the price rumour is briefing text with `stateChange: false`.
- Exact fix: if mechanical use is intended, persist the price rumour as a
  consumable signal capped by `RUMOUR_RELIABILITY.price`; otherwise document it
  as advisory.
- Positive regression: a fresh price rumour passed to `sell_spot` changes the
  price within its reliability cap.
- Negative regression: without a rumour ref the sale is unchanged.

## AR-3 - Advice price cap is computed against a different base than the sale (Medium)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/markets-tool-sell-spot.ts:274-275`
  (`price` = market quote), `:607-650` (`settledPricing`),
  `:667-684` (`baseEffectivePrice * adviceSalePriceMultiplier(signal, price)`),
  `src/farmbench/engine/market-advice.ts:513-546`.
- Why it matters: the ±1% cap is relative to the raw quote but applied to the
  lower settled base, so the realized drift relative to the actual sale price can
  exceed the published cap. Bounded by the cap on the other base, so no mint, but
  the advertised bound is wrong.
- Exact fix: call `adviceSalePriceMultiplier(signal, baseEffectivePrice)`.
- Positive regression: with a settled base below the quote, the realized
  multiplier is within `[1-cap, 1+cap]` of the settled base.
- Negative regression: when settled base equals quote, behaviour is unchanged.

## AR-4 - Error band is not a bound but is presented like one (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/info-network.ts:402-403`, `:449-460`.
- Why it matters: an agent reasoning with `value ± errorBand` can be wrong when a
  large noise draw occurs; the field name implies a bound.
- Exact fix: rename to `errorScale` or add `errorBandIsBound: false`.
- Positive regression: payload carries the explicit false flag.
- Negative regression: numeric values are unchanged for existing readers.

## AR-5 - Source accuracy/bias are provisional and unverified (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/info-network.ts:47-53` (comment), `:54-135`.
- Why it matters: the agent is told precise accuracies that carry no calibration
  evidence.
- Exact fix: expose a `provisional: true` flag per source in `get_advice`.
- Positive regression: every source row includes `provisional`.
- Negative regression: values themselves are unchanged.

## AR-6 - `get_advice` schema properties are untyped (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/info-advice.ts:246-270`
  (each property is `{}`), handler coercion `:273-290`.
- Why it matters: the agent gets no type/format hints and wrong types are
  string-coerced rather than rejected, adding friction.
- Exact fix: declare `type: 'string'` (and enums for `topic`) on the properties.
- Positive regression: a numeric `source` is rejected with `VALIDATION_ERROR`.
- Negative regression: valid string args behave identically.

## Counts

Critical 0, High 0, Medium 1, Low 5.
