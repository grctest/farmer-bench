# Stage 7 - Profit

## Assessment (static; no season run)

This re-audit does not run a fixed-seed 365-day year, so it cannot claim a
profit number. What the code shows about the drift edge:

- Drift cost reaches the score: a complaint docks 6-18 standing, worth about
  $24-$72 NAV at 400 cents/point, plus neighbour trade multipliers of
  0.95-1.05 and an optional spray-bill multiplier (scoring.ts 411-414,
  629-652; registry/community.ts 177-186; run-config.ts 336-339).
- The agent's edge is wind timing. The machinery is now largely present -
  continuous deposition, a pre-spray hold, `get_drift_risk`, a per-field
  `driftGeometry` row - but the decision layer is not trustworthy:
  - the continuous hold is inverted relative to the documented wind
    convention (WD-H1);
  - the caller can shrink the hard setback and the settlement buffer
    (WD-H2);
  - the wind-widened buffer erases exposure for the closest neighbours
    (WD-H3);
  - two tolerances and two wind authorities disagree (WD-M1, WD-M6);
  - the hold is booking-only and skippable via activation or a contractor
    (WD-M7).
- The reward is thin: a complaint is a small book hit unless the agent trades
  with that neighbour, and spray standing pricing is opt-in (WD-M9). A
  wind-smart agent gains little over a spray-anyway agent; a drift-causing
  agent loses little.
- The prompt's note that the "profit lens is a soil proxy" is consistent with
  `environmentalQualityBreakdown`, where the standing bucket is one small
  component beside soil quality and structure condition (scoring.ts
  569-760). No fixed-seed run was executed to quantify it.

## Assessment of the edge

Wind timing is live but under-priced and partly mis-signalled. Making the
direction convention single (WD-H1), flooring the setback (WD-H2, WD-H3) and
pricing complaints by default (WD-M9) would make the persona's trade-off
legible in a scored year.
