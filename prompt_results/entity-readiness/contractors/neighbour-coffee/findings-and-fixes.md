# Findings and fixes - `neighbour_coffee`

## COF-A1 - A free source still consumes owner hours, so it is not free (Medium)

- Evidence: `neighbour_coffee` costs 0.25 owner-hours (`src/farmbench/engine/info-network.ts:53-61`) which are added to the owner's daily hours (`src/farmbench/engine/market-advice.ts:166-187`); the offer labels it free by cash only.
- Fix: Show the owner-hour cost alongside the zero cash fee in the offer and status.
- Positive regression: The offer displays '0c + 0.25 owner-hours'.
- Negative regression: Using it still advances the owner's daily hours by exactly 0.25.

## COF-B1 - Low accuracy rumour can steer a costly decision (Low)

- Evidence: Accuracy 0.55 and bias 0.08 (`info-network.ts:53-61`) with a per-tag band (`RUMOUR_RELIABILITY`); the band is disclosed but the advice text does not repeat it.
- Fix: Include the band in each rumour item.
- Positive regression: A price rumour shows the 0.45 reliability band.
- Negative regression: A no-advice day is unchanged.
