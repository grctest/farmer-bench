# Stage 7 — Profit

Question: does a fixed-seed year reward obeying stops and punish breaches?

## What works

- **source-verified** a breach costs a real 3,000-cent rebook debit, files a violation and can
  dock neighbour standing through the seeded drift-complaint path
  (`src/farmbench/engine/crop-operations.ts:1246-1302`;
  `src/farmbench/engine/spray-ticket-terms.ts:285-336`). Obeying the stop keeps those costs at
  zero but may lose the application window, so the trade-off is genuine.
- **committed-artifact** the persona has a named lens with `label-kept`/`breached` arms and
  yields 160/70 (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1074-1080`,
  `docs/reference/scripted-year-baseline.json`).

## Gaps

- **source-verified** that lens is a direct crop-yield patch (`cropLens`,
  `src/farmbench/runner/lifecycle-drivers-environmental.ts:529-543`); it forces no weather day,
  prices no stop cost, fine or standing loss and uses no NAV metric. The direction is asserted,
  not measured (F4).
- **source-verified** the flat 2-hour penalty means continuing may be cheaper than stopping
  (which loses the pass), so the mechanic can reward breaching (F3).
- **source-verified** no post-spray wash-off means the cost of spraying before rain is
  understated (F2).
- **source-verified** `get_spray_stop_status` can be queried for any future day, so an agent in
  a scored run can avoid breaches with perfect foresight and the profit comparison no longer
  measures stop-rule judgement (N1).
- No fixed-seed 365-day simulation was run in this audit, so no measured profit claim is made
  here.

## Fix

- Add a real `spray_stop_obey`/`spray_stop_continue` counterfactual that forces a windy/rainy
  day, runs a multi-day horizon and reports NAV, stop cost, fines and standing.
- Scale the stop penalty with breach magnitude and acres.
- Remove the future-day oracle before using profit as evidence.

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = none (static audit).
