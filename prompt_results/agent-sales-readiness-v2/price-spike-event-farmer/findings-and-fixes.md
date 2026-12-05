# Findings and fixes — price-spike-event farmer (04)

Severity-ranked, file/symbol + live-caller chain. Runtime not re-probed
(operator override); regressions proposed, not run.

## F-01 · HIGH · Book-value cap makes spot spike proceeds cosmetic

- **Evidence:** payable = `min(bookPerUnit, gradeAdjustedClose)`
  (`src/farmbench/engine/market-sale-paths.ts:609-612`); harvest book =
  catalog base × factor (`src/farmbench/engine/crop-completion-harvest.ts:1349-1353`).
  Chain: `createMarketSystem` bump (`engine/market-system.ts:367-385`) →
  `pricesCents` → `sell_spot` (`tools/registry/markets-tool-sell-spot.ts:583-695`)
  → cap. ×1.32 bump on a 460c-booked corn lot pays the same 460c.
- **Fix:** audit 01 F-01 — settle at grade-adjusted live close when the price
  input is the live close; book value stays cost-basis reporting.
- **Regression (+):** armed spike (or direct state with spikeMultiplier 1.32,
  close 607c, book 460c) → `sell_spot` revenue reflects 607c grade-adjusted;
  (−) tests asserting book-capped payout on a rising close.

## F-02 · MEDIUM · Non-evening spikes bump prices silently (no PRICE_SPIKE_CLOSE notice)

- **Evidence:** notice gated on `newClose` (evening step this tick)
  (`src/farmbench/engine/market-system.ts:346-350,386-404`); the overlay itself
  applies on any phase tick (`:369-385`). Morning/afternoon/night triggers move
  every crop's close with only the generic `EVENT_PRICE_SPIKE` notice
  (`engine/events.ts:1055-1067`) and no multiplier disclosed.
- **Fix:** emit `PRICE_SPIKE_CLOSE` whenever `spikeMultiplier` transitions
  1→>1 (track previous `market.spikeMultiplier`), including the multiplier and
  affected-crop count in the message; keep the evening wording for `newClose`.
- **Regression (+):** arm spike at morning tick → notice present with `1.32x`;
  `get_market_prices` and notice multiplier agree.

## F-03 · MEDIUM · Catalog spike is rare and 1-tick: expected 0.2/year

- **Evidence:** `annual_probability 0.2`, `duration_ticks 1`, severity `low`
  (`src/farmbench/catalog/data/events/events.json:32-39`); per-tick roll
  `engine/events.ts:774-806`. P(≥1 in a year) ≈ 20% (arithmetic, not probed).
- **Fix:** if the event is meant as a tradable persona edge, raise duration to
  one full day (`duration_ticks: 4`) and/or annual probability toward 1.0 in
  `events.json`, keeping the ×1.32 magnitude; re-check golden hashes (catalog
  hash changes). Otherwise document expected frequency in lat
  (`lat.md/events-markets.md` Events) so personas don't plan on it.
- **Regression (+):** catalog test asserting `price_spike.duration_ticks >= 4`
  (or documented-frequency assertion); (−) none.

## F-04 · MEDIUM · `rollEvents` is dead code (no live caller)

- **Evidence:** defined `src/farmbench/engine/events.ts:500-522` over the
  4-entry `EVENT_CATALOG` (:484-497); grep shows only definition + public-barrel
  exports (`public/engine.ts`, `public/engine-misc.ts`), while
  `createEventSystem` rolls inline over the full catalog (`events.ts:766-806`).
- **Fix:** remove `rollEvents` + `EVENT_CATALOG` and their barrel exports, or
  rewire `createEventSystem`'s loop to call it for its 4 ids (not recommended —
  catalog is the authority). Deletion plus a lat note is cleanest.
- **Regression (−):** api-manifest/public-export test updated; (+) orphan-export
  check stays green (it already tolerates barrel exports — that's how it hid).

## F-05 · LOW · Observation lists events one tick past expiry

- **Evidence:** `activeEvents` filter `expiresAtTick >= ticks`
  (`src/farmbench/engine/observe-views.ts:3210-3213`) vs `isEventActive`
  `tick < expiresAtTick` (`engine/events.ts:460-471`) used by the market overlay.
- **Fix:** change observe filter to `event.expiresAtTick > clock.ticks`.
- **Regression (+):** event expiring at tick T absent from observation at T,
  present at T−1.

## F-06 · LOW · `spikeMultiplier` is write-only; applied bump not surfaced in observation

- **Evidence:** field declared `engine/markets.ts:59-60`, written
  `engine/market-system.ts:380`, read nowhere (grep-verified); observation
  surfaces event magnitude 0.8 (`summarizeEventBreadth`) but not the applied
  1.32 close multiplier.
- **Fix:** include `appliedSpikeMultiplier` (+ source event ids) in the sales
  slice of `buildSalesObservationSlices` (`engine/observe-views.ts:780+`)
  reading `state.market.spikeMultiplier`; or drop the field and derive from
  `pricesCents/basePricesCents` at read time.
- **Regression (+):** observation at bumped close shows multiplier 1.32 and
  enabling sale tool; after next evening close shows 1.
