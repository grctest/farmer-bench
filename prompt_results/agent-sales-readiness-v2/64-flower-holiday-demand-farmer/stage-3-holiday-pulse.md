# Stage 3 - Holiday pulse

Does `seasonalMarketFactor` place a flower-specific holiday pulse into the quoted close on
the documented days, or does the flower crop have no profile at all?

- Probe command (intended): `bun run farmbench smoke --seed 1`, read `get_market_prices`
  on days 30, 45, 60, 130, 250 and compare `pricesCents.cut_flowers` with the profile target.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only).

## Source symbols inspected

- `src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES` :343-455 - flower rows
  :438-454 (`cut_flowers` peak 45/250, `sunflower_flowers` peak 130/215, unit bunch).
- `src/farmbench/engine/markets.ts#seasonalMarketFactor` :547-571 -
  `PRE_HARVEST_PREMIUM = 0.04`, `HARVEST_DISCOUNT = 0.1` (:485-486), Gaussian widths 45/36.
- `src/farmbench/engine/events.ts:496` and `events-breadth.ts:28` - the random
  `price_spike` event (not holiday-keyed).

## Verdict: advisory-only

The flower crop **has** a profile (the prompt's suspicion is stale), and the Valentine's
and Mother's Day days are placed at day 45 and day 130. But the "holiday pulse" is not a
distinct mechanic:

- It is the same generic pre-harvest premium curve every crop receives: a Gaussian lift of
  at most `+4%`, with a 45-day width. There is no holiday calendar, no flower-specific
  demand multiplier and no holiday-keyed event; `price_spike` is random.
- With daily volatility of about `sqrt(0.006^2 + 0.012^2) ~= 1.3%`, a 4% seasonal lift is
  only about three daily standard deviations peak-to-trough and is dwarfed by the -10%
  harvest discount at day 250. The comment's "gift-holiday demand pulse" is a label on the
  generic curve, not a modelled demand spike.
- The magnitudes are provisional and uncalibrated.

Fix: give flowers a holiday-specific demand term (a keyed calendar multiplier or event)
with a published magnitude, and calibrate it against a flower buyer quote; keep the
generic pre-harvest curve for the ordinary season.

Findings: F64-01.
