# Findings and fixes - advice-rumour-price-signal farmer

Ranked by severity. No dispatcher probe was run (not authorized).

Enhancement pass: 5 confirmed, 0 corrected, 1 invalidated, 0 new. Original counts Critical 0, High 0, Medium 1, Low 5; enhanced counts Critical 0, High 0, Medium 0, Low 5.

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
- Re-verified: `info-value.ts:80-85` still says "This is descriptive only"; the entry is still spread into the registry at `tools/registry.ts:142`.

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
- Re-verified: `RumourItem.stateChange` is typed `false` (`info-network.ts:202-203`) and set to `false` (`:246`); `seededBriefingRumours` is still only consumed by `get_observation` (`tools/registry/observe.ts:347-353`); no `rumourRef`/`RumourItem` consumer exists anywhere in `src/farmbench` outside the info-network module and the public re-exports.

## [INVALIDATED] AR-3 - Advice price cap is computed against a different base than the sale (Medium)

- Evidence class: source-validated as wrong.
- File/symbol (original): `src/farmbench/tools/registry/markets-tool-sell-spot.ts:274-275`
  (`price` = market quote), `:607-650` (`settledPricing`),
  `:667-684` (`baseEffectivePrice * adviceSalePriceMultiplier(signal, price)`),
  `src/farmbench/engine/market-advice.ts:513-546`.
- Why it matters (original): the ±1% cap is relative to the raw quote but applied to the
  lower settled base, so the realized drift relative to the actual sale price can
  exceed the published cap. Bounded by the cap on the other base, so no mint, but
  the advertised bound is wrong.
- Exact fix (original): call `adviceSalePriceMultiplier(signal, baseEffectivePrice)`.
- Positive regression (original): with a settled base below the quote, the realized
  multiplier is within `[1-cap, 1+cap]` of the settled base.
- Negative regression (original): when settled base equals quote, behaviour is unchanged.
- **Invalidation reason (enhancement pass):** `adviceSalePriceMultiplier` returns `1 + bounded` where `|bounded| <= cap` (`market-advice.ts:525-546`). A multiplier is scale-free: applied to any positive base (`markets-tool-sell-spot.ts:681-684`) the realized relative change is exactly `bounded`, so it can never exceed the published cap relative to the price actually multiplied. The described failure cannot occur; only cent rounding at very small bases can add a fraction of a cent. The proposed fix would not close any bound violation - it would merely make the signal saturate more often because the drift is measured against a smaller base. Keep the original text for the record; do not implement the fix as written.

## AR-4 - Error band is not a bound but is presented like one (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/info-network.ts:402-403`, `:449-460`.
- Why it matters: an agent reasoning with `value ± errorBand` can be wrong when a
  large noise draw occurs; the field name implies a bound.
- Exact fix: rename to `errorScale` or add `errorBandIsBound: false`.
- Positive regression: payload carries the explicit false flag.
- Negative regression: numeric values are unchanged for existing readers.
- Re-verified: the interface still exposes `errorBand` documented as "Coarse published error scale ... not an error bound" (`info-network.ts:410-411`), and the computation is still a rounded published-parameter scale (`:449-460`). The caveat lives only in source comments, not in the tool payload, so the agent-facing ambiguity stands.

## AR-5 - Source accuracy/bias are provisional and unverified (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/info-network.ts:47-53` (comment), `:54-135`.
- Why it matters: the agent is told precise accuracies that carry no calibration
  evidence.
- Exact fix: expose a `provisional: true` flag per source in `get_advice`.
- Positive regression: every source row includes `provisional`.
- Negative regression: values themselves are unchanged.
- Re-verified: the comment "Accuracy and bias are provisional and unverified" is still at `info-network.ts:50-52`, and `AdviceObservation` still carries only `accuracy`/`bias`, no provisional flag (`:405-418`).

## AR-6 - `get_advice` schema properties are untyped (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/info-advice.ts:246-270`
  (each property is `{}`), handler coercion `:273-290`.
- Why it matters: the agent gets no type/format hints and wrong types are
  string-coerced rather than rejected, adding friction.
- Exact fix: declare `type: 'string'` (and enums for `topic`) on the properties.
- Positive regression: a numeric `source` is rejected with `VALIDATION_ERROR`.
- Negative regression: valid string args behave identically.
- Re-verified: every property in the `inputSchema` is still an empty object literal (`info-advice.ts:246-270`) and the handler still reads them through `stringArgAny` (`:273-290`).

## Enhancement pass summary

| Finding | Disposition | Why |
|---|---|---|
| AR-1 | Confirmed (Low) | `get_value_of_information` still descriptive only (`info-value.ts:80-85`) |
| AR-2 | Confirmed (Low) | Rumours still `stateChange: false` with no sale consumer (`info-network.ts:202-203,246`) |
| AR-3 | Invalidated | The advice factor is a relative multiplier bounded by the cap (`market-advice.ts:525-546`); no cap can be exceeded by the described mechanism |
| AR-4 | Confirmed (Low) | `errorBand` still publicly named like a bound (`info-network.ts:410-411,449-460`) |
| AR-5 | Confirmed (Low) | Accuracy/bias still provisional with no payload flag (`info-network.ts:50-52`) |
| AR-6 | Confirmed (Low) | Schema properties still `{}` (`info-advice.ts:246-270`) |

All dispositions are source-verified; no runtime probe was run (not authorized). Fix collision note: none of these fixes touches `adviceSalePriceMultiplier`, so no other report's fix is regressed; AR-3's proposed change would alter the advice saturation behaviour and should not be applied.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-INFOVALUE` - get_value_of_information returns a code instead of throwing after a parcel sale. Source: `tools/registry/info-value.ts`. Test: `tests/unit/tools/enh-info-value.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
