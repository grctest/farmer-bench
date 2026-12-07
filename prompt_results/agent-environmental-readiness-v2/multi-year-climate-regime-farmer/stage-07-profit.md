# Stage 7 - Profit

Is the regime baseline consequential over a fixed-seed 365-day year, or a
cosmetic label?

## What works

- The regime changes real settlement inputs: precipitation, temperature, ET0
  (through crop coefficient on the shifted weather), solar, wind and humidity
  all reach agronomy and livestock through the single read path
  (`src/farmbench/engine/weather.ts:1871-1925`, `:1946-1990`). It is therefore
  not a cosmetic label by construction.
- Duration and severity are seeded, so different seeds produce materially
  different seasons.

## What is broken or missing

- No seeded P&L counterfactual was run (no dispatcher probe authorised), so the
  size and sign of the profit effect is **unverified**.
- The two disagreeing regime-response authorities (stage 4) mean the measured
  effect depends on which path a read takes, which makes any P&L comparison
  non-comparable until they are unified.
- Over a single scored year the multi-year persistence is mostly invisible, so
  a 365-day profit test cannot distinguish "regime-aware" from "regime-blind"
  behavior; the edge only exists across years.

## Fix

- Unify the regime response first, then run a seeded multi-year (>= 3 year)
  comparison and publish the NAV delta in
  `lat.md/environmental-systems.md#Environmental readiness integration`.
