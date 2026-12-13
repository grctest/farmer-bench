# Findings and fixes - advice-rumour-price-signal farmer

Ranked by severity. Evidence is source-verified against the current tree; no
dispatcher probe was run (`--seed 1` runtime not re-probed), so no runtime
outcome is claimed.

## AR-1 - Rumours are briefing-only with no engine consumer (Medium)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/info-network.ts#seededBriefingRumours`
  (`:349-...`), `#rumourItem` (`:216-260`), `RumourItem.stateChange`
  (`:200-216`); sole caller `src/farmbench/tools/registry/observe.ts:347-353`.
- Live-caller chain: `get_observation` -> `seededBriefingRumours` -> briefing
  payload. No other module imports `RumourItem`, `seededBriefingRumours` or
  `RUMOUR_RELIABILITY`.
- Why it matters: the lens expects rumours to improve sale timing; they are
  notice-only text. The `confidence` field is `reliability × seeded draw`
  (the code itself calls the draw "a reproducibility key, not calibrated
  evidence", `:203-208`), so an agent reading it as a probability is misled.
- Exact fix: persist each rumour as a referenceable observation and let a
  rumour seed an advice request/signal with its band as the published error
  scale; otherwise rename `confidence` to `seededDraw`.
- Positive regression: a rumour can be cited by `signalRef` and moves the spot
  quote inside the 1% cap.
- Negative regression: without a reference the briefing text is unchanged.

## AR-2 - The advice-led price edge is 1%-capped and spot-only (Low)

- Evidence class: source-verified.
- File/symbol: `ADVICE_SALE_PRICE_CAP_BPS = 100`
  (`src/farmbench/engine/market-advice.ts:68`), multiplier
  (`:526-548`), single sale caller
  `src/farmbench/tools/registry/markets-tool-sell-spot.ts:697-715`.
- Why it matters: the elevator, direct-channel and contract sale paths never
  consume a delivered signal, so the same advice is worth 0 through most
  outlets and at most 1% through one.
- Exact fix: apply the same bounded multiplier in the other settlement paths,
  or document the spot-only policy and raise the cap only with calibration.
- Positive regression: an identical fresh signal changes all grain sale
  quotes by the same bounded factor.
- Negative regression: stale/unknown signals still change nothing.

## AR-3 - Early-season and stale rumour price claims (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/info-network.ts:262-320`.
- Why it matters: a price claim needs at least two recorded closes on/before
  the claim day, so the first days of a year have no claim at all; the chosen
  pair can be arbitrarily old and is only flagged `stale` past two days.
- Exact fix: fall back to the current profile quote when no close pair
  exists, and publish the age of the closes used.

## AR-4 - Published error band is not a decision interval (Low)

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/info-network.ts:407-421`.
- Why it matters: the doc comment states the scale is not a guaranteed upper
  bound, so an agent cannot derive a worst-case interval from the published
  accuracy; a sale decision based on `value ± errorBand` can be wrong.
- Exact fix: publish a conservative decision interval (e.g. value ± 2×band)
  or a quantile label beside the scale.

## Counts

Critical 0, High 0, Medium 1, Low 3.
