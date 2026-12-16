# Stage 7 - Profit

## Assessment

- The regime is economically consequential through yield, moisture discounts,
  drying cost and trafficability delays - all settled in the same ledger
  (source-verified through stages 5-6). There is no rainfall-specific score
  bonus, which is correct: the edge must come from better decisions.
- The agent's edge is supposed to be reading the regime and timing fieldwork.
  Today the forecast is regime-blind (stage 2) and the realized-vs-anchor gap is
  biased by the 154 mm normal mismatch (stage 3), so the two signals the agent
  would trade on are the weakest parts of the loop.
- No fixed-seed 365-day run was executed in this audit, so whether a
  regime-aware strategy beats a naive one is **not runtime-verified**. The
  prompt's implementation note calls the profit lens a generic soil proxy;
  source reading is consistent with that (the environmental lens registry prices
  soil N/P/K and structure seams, not precipitation regime).

## What a fix buys

1. Regime-aware forecasts (pass the persisted regime into `forecastWeather`).
2. A truthful anchor comparison (normalize monthly normals to 959 mm or label
   the delta correctly).
3. Spell fields on forecast rows.

With those three, the rainfall-regime persona has a decidable signal; without
them it is planning against a neutral-regime forecast while living in a
regime-shifted world.
