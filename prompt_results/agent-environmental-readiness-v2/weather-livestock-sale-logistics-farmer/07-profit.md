# 7. Profit

## Scope

Does a fixed-seed 365-day year reward timing sales around weather and punish missed
pickups through discounts, or is it cosmetic?

## What the numbers say (source + probe)

- **The consequence is real, not cosmetic.** A weather miss cuts the receivable
  10–20% and delays cash 3 days; the settlement writes the cut off to `losses` against
  `receivables` (`src/farmbench/engine/market-system.ts#settleProcessingItems`,
  lines 1168–1195), so NAV and cash are both lower and the loss is booked once per
  miss. The penalty scales with the receivable: a small layer cull is tens to
  hundreds of cents, while a fed meat lot (graded-carcass at 210c/lb, 62% dressing)
  can carry thousands of dollars of payout per load, so a 20% cut is material.
- **How often.** `seed1`, 365-day sweep: 4 forced-miss days (>= 28 mm rain or
  >= 35 °C) and 40 days with elevated severity; mean per-pickup miss probability is
  0.0466 (base 3% plus weather).
- **Timing power is limited by the observation.** The only forecast surface is
  `get_weather_forecast`, capped at 7 days, plus a 3-day observation outlook. The
  default pickup is 14 days out. The risk helper that names a probability
  (`get_herd_status`) reports zero beyond 7 days (F-01), and the observation band is
  an exact future-weather peek (F-02). So a weather-smart agent either peeks (not a
  legitimate strategy) or has to pass a `pickupDay` inside 7 days and re-forecast
  `get_weather_forecast` before booking.
- **The discount is only a payment cut.** No shrink or grade downgrade follows a
  delay (see [04-discounts.md](04-discounts.md)), so the economic signal is weaker
  than the lens describes.

## Verdict

- Outcome: **partial** — a fixed-seed year does punish a missed pickup through a
  real, ledger-settled receivable cut and a 3-day cash delay, and an agent can reduce
  the chance by timing `pickupDay` against the 7-day forecast. The reward is
  undercut by the false all-clear beyond 7 days and the future-weather lookahead,
  and the penalty omits the weight/quality discount the lens asks for.
- Evidence: `source-verified` + `runtime-probed` (seed-1 weather sweep, day-102
  pickup miss/settlement probe, sale/price probes). A full 1,460-tick year replay was
  not run; the year-level call rests on these probes.
- This stage carries no independent code finding; it is the revenue-side readout of
  F-01, F-02 and F-05.
