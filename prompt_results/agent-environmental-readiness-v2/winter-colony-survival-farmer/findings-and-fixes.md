# Findings and fixes - winter colony survival

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## High

### H1. Live winter ration target (15 kg) disagrees with the calibrated reserve (27.2 kg)

- Evidence: `src/farmbench/engine/bees.ts` line 1139,
  `calibratedRationKg = winterFeedRationKg(rules.winter_feed_target_kg)` with
  `winter_feed_target_kg: 15` in `src/farmbench/catalog/data/apiary/apiary.json`;
  `src/farmbench/engine/calibrated-livestock.ts#calibratedWinterRationKg()`
  returns `CALIBRATED_APIARY.winterReserveLbPerHive (60 lb) / 2.20462` = 27.2 kg,
  and is the default in `#winterLossFraction`. The prompt's caveat records this.
- Impact: the daily ration, the shortfall fraction and the winter-loss feed share
  are all judged against a target ~45% smaller than the calibrated reserve, so a
  colony with a physically full 27 kg store still reads "short" (or the reverse
  depending on the comparison), and the agent's feeding plan is priced wrong.
- Fix: use `calibratedWinterRationKg()` in `bees.ts` (or reconcile
  `winter_feed_target_kg` to 60 lb), and publish target, current store and ETA in
  `get_apiary_quality`.

## Medium

### M1. The calibrated survivor curve is advisory only

- Evidence: `bees.ts` line 1583 computes `apiaryWinterSurvivors(beforeCount)` for
  the notice text; removals come from per-colony `winterLossFraction` rolls.
- Impact: the published expectation can drift from realized losses without a gate.
- Fix: keep the per-colony roll but assert the realized survivor count stays within a calibrated band of the expectation (or report both in the season manifest).

### M2. Next queen checkpoint is not exposed

- Evidence: queen failure is drawn per tick at three checkpoints (cube-root conversion, line 1168), but no readout shows the next checkpoint day.
- Fix: publish `nextQueenCheckDay` and the recovery `requeenUntilTick` in the colony view.

## Low

### L1. Feed ETA is not in orientation

- Evidence: `beeFeedTicksRemaining` exists (operational-rule-helpers) and is used in settlement/tools only.
- Fix: surface it per colony.

### L2. Mite contribution to winter loss is not projected

- Fix: show `expectedWinterLossPct` per colony from `winterLossFraction` with its terms.

## Checked and working

- Winter loss settles per colony from the calibrated band plus feed/mite/queen terms, once per year, with contract reconciliation.
- Day-60/spring feed-deficit assessment and starvation grace are live.
- Queen failure uses the catalog probability at three checkpoints; requeening recovers with a bounded window.
- Varroa load is season-shaped, treatment-gated and an explicit winter-loss input.
- Survivors carry into spring flow, splits and pollination contracts.
