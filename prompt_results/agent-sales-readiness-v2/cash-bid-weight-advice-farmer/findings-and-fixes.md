# Findings and fixes — cash-bid-weight-advice farmer (03)

Severity-ranked, file/symbol + live-caller chain. Runtime not re-probed
(operator override); regressions proposed, not run.

## F-01 · HIGH · Limit fills settle at raw close, bypassing grade/book/standing (parity)

- **Evidence:** threshold + fill both from raw `marketPrice`
  (`src/farmbench/engine/market-system.ts:1579,1599-1606,1631-1642`); 2×-cap
  acceptance in `sellSpotLot` (`src/farmbench/engine/markets.ts:872-879`) lets
  the raw close settle above the grade/book/standing-adjusted authoritative
  quote that binds `sell_spot`/`settle_elevator`/`sell_direct`.
  Live chain: `place_limit_order` (`tools/registry/markets.ts:327-384`) →
  scheduled `limit_order` → Night `settleLimitOrdersNight` (`market-system.ts:435,1524`).
  Primary home: audit 01 F-02 — repeated here because this persona's only
  signal→sale bridge is the limit order.
- **Fix:** fill price = `spotQuoteForLot(next, lot.id, COUNTERPARTY.elevator).priceCentsPerUnit`;
  crossing test may keep raw close or switch to the same quote (pick one, document).
- **Regression (+):** crossing limit on a grade-discounted lot fills at exactly
  the `sell_spot` price for that lot/day; add a crossing `limit_order_fill`
  mechanic scenario (current committed one is non-core, never crosses).

## F-02 · HIGH · Signals are not bound to lots/herds — no signal→sale path exists

- **Evidence:** sole callers of `cashBidCents`/`weightClassAdvice` are the two
  read actions (`tools/registry/market-rhythm.ts:60,93`); payloads carry no
  `lotId`/`herdId`/`enablingTool` (`:55-96`); `weightKg` is caller-typed (:83)
  while herds persist `avgWeightKg` used by `send_to_processing`
  (`tools/registry/markets.ts:1344`).
- **Fix:** in `marketRhythmToolEntries` invoke: `bid` accepts `lotId` → also
  return `spotQuoteForLot(state, lotId)` fields + spread vs bid +
  `enablingTool:'sell_spot'`; `weight` accepts `herdId` → read persisted
  `avgWeightKg` (error `UNKNOWN_HERD` if absent) and return
  `enablingTool:'send_to_processing'` when advice is sell. Keep no-lot/no-herd
  forms working.
- **Regression (+):** `bid {lotId}` payload `spotQuoteCentsPerUnit` equals
  `get_spot_quote` for same lot; `weight {herdId}` ignores a forged `weightKg`
  and uses persisted weight; (−) none.

## F-03 · MEDIUM · `weightClassAdvice` never returns `'finish'`; target == heavy advice

- **Evidence:** interface `advice: 'wait'|'sell'|'finish'`
  (`src/farmbench/engine/market-rhythm.ts:41-45`); branches return only
  `wait`/`sell`/`sell` (`:160-166`).
- **Fix:** light → `wait`; lightKg ≤ w < targetKg → `finish`; w ≥ targetKg →
  `sell` (heavy class label retained ≥ heavyKg). Update doc comment at :154.
- **Regression (+):** cattle 500kg → `{cls:'target'|'light', advice:'finish'}`
  per chosen banding; 650kg → `sell`; 400kg → `wait`; (−) tests asserting
  mid-band `sell`.

## F-04 · MEDIUM · Bid ignores grade, unit and buyer standing

- **Evidence:** `cashBidCents` = raw close × [0.98,1.02)
  (`engine/market-rhythm.ts:137-152`); no `bushelOnlyCropBlock` gate, no
  `marketPriceUnit` check, no grade/standing adjustment — contrast
  `spotQuoteForLot` (`engine/markets.ts:729-799`) which the observation slice
  labels authoritative (`engine/observe-views.ts:856-857`).
- **Fix:** after F-02's lot binding, compute bid around the lot's
  grade-adjusted quote instead of raw close; gate non-bu crops with the shared
  bushel block (`engine/market-sale-paths.ts` `bushelOnlyCropBlock`) and return
  its code. Until then, label payload `basis: 'raw-close-noisy'`.
- **Regression (+):** bid for a sample-grade lot ≤ its `get_spot_quote`; flower
  crop bid returns the bushel-block code, not a per-bunch number.

## F-05 · LOW · Bid seed falls back to literal `'farmbench'` without context

- **Evidence:** `tools/registry/market-rhythm.ts:37-38`; dispatcher passes
  `seed: session.run.seed` (`runner/dispatcher.ts:673`), so session runs are
  correctly seeded; raw handler calls are not.
- **Fix:** none required for sessions; optionally derive fallback from state
  hash (`runConfig` seed publish, `lat.md/weather.md:55`) for parity with
  `energyWeatherSeedForState`.
- **Regression (+):** handler call without context seed returns same bid as
  session call for the same run state.
