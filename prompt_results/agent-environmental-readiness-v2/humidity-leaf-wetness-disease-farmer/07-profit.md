# Stage 7 - Profit

## Assessment

- Disease pressure is a real quality/yield channel: infection pressure enters `fieldPestQuality` and the daily quality product, and harvest settlement prices cumulative quality. Fungicide cost, yield loss and scouting cost trade off in ordinary ledger terms (source-verified stages 4-6).
- The agent's edge is weather-keyed timing: spray when wetness is building and the stage is susceptible, not on a fixed calendar. The wetness and pressure numbers are real, but they are shown after the agronomy fold, and the forecast-based alert is the only forward-looking signal.
- No fixed-seed 365-day run was executed. The prompt's note says the profit lens is a fixed proxy; the reference seeds are unprofitable (`docs/reference/scripted-year-baseline.json`) - committed-artifact.

## Assessment of the edge

The mechanism is honest and consequential. The missing piece is the pre-decision projection: publish expected wetness/infection for the next 1-3 days from the forecast so a spray can be timed before the pressure event rather than after it.
