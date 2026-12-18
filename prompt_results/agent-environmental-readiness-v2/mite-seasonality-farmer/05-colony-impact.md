# Stage 5 - Colony impact

Question: do uncontrolled mites weaken colonies, cut honey and raise winter
loss? Source-verified; no runtime probe was run.

## What works

- Health damage is gated at one shared constant:
  `MITE_HEALTH_DEBIT_THRESHOLD` 0.5 (`src/farmbench/engine/bees-mite-constants.ts` 4)
  is read by `updateColony` (`src/farmbench/engine/bees.ts` 432-438): above the
  gate the colony loses `MITE_HEALTH_DEBIT_PER_TICK` 0.5 health per tick, at or
  below it recovers +1 (capped at 100). The mite alert message quotes the same
  constant (890), so guidance and outcome agree.
- Honey gain depends on health: `honeyKg += nectarFlow * population/10000 *
  healthPct/100 * forageWeather` (`bees.ts` 418-423), so mite-driven health loss
  directly cuts honey.
- Winter loss is a real settlement, not a notice: at day 365 night
  `createApiarySystem` computes `winterLossFraction` per colony and removes
  losers with a seeded draw, writes off their value, reconciles pollination
  contracts, and emits `APIARY_WINTER_LOSS` (`bees.ts` 1581-1655, 1676-1694).
- `winterLossFraction` (`src/farmbench/engine/calibrated-livestock.ts` 584-601)
  is `base 0.30 + 0.2*feedShare + 0.25*miteShare + 0.15 if queenless`, clamped
  to 0.9, so mites are an explicit additive term. The calibrated band is
  `winterLossPct` 25-35 (`CALIBRATED_APIARY`, 505-516) and the expectation
  notice uses its midpoint via `apiaryWinterSurvivors` (535-543).
- `deriveWinterRisk` (`bees.ts` 333-350) bands risk from feed reserve, deficit,
  dearth, mites (`WINTER_RISK_MITE_THRESHOLD` 0.25) and spring survivors, and
  is published by `get_apiary_quality` and the observation.

## Gaps for an agent

- The health debit and its honey consequence are not itemised in the colony
  readout - the agent sees `miteLevel` and `healthPct` but not the per-tick
  debit or its projected honey cost (Low, unchanged from the prior report).
- Mite-driven winter loss is compounded with feed and queen terms without
  separate expected-loss contributions in the readout (Low, unchanged).
- The mite thresholds used for the band (0.25), the alert (0.1), the treatment
  window (0.25/0.3) and the damage gate (0.5) have no single authority
  (Low, L4).

## Verdict

**Functional**: uncontrolled mites weaken colonies, reduce honey and raise
winter loss through settled paths, with a calibrated loss band.
