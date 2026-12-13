# Stage 6 - Profit

Goal: a fixed-seed 365-day year rewards drainage and fast flood response.

Status: **not demonstrated.**

## What works

- Drainage and flood response have real costs and real benefits, so the trade-off is at least
  representable: tile installation/repair are priced, playbook actions post to `repairs`, and
  unmitigated flood losses post to `losses`
  (`src/farmbench/engine/emergency-response.ts:440`-`520`).
- Drainage relief reaches settlement: `drainedWaterloggingFactor` and `tileReopensField` feed
  the agronomy tick, the pond depth feeds the drown gate, and flood exposure damages assets
  through `applyFloodAssetExposure`.
- The hazard is reachable: flood has a 0.08 annual probability in the catalog
  (`catalog/data/events/events.json:53`) and prolonged wet spells come from the seeded Markov
  chain.

## What is broken or missing

- No committed artifact measures the return on drainage. The scripted reference year is
  unprofitable on all published seeds (`README.md:3`), so the persona's claim that drainage
  plus fast response turns a profit is unsupported by evidence.
- The calibrated major-flood band does not reach settlement for natural floods, and
  `lowlandYieldLoss` is never priced (FLO-02), so the modeled flood severity is not the
  calibrated one.
- Tile capacity is applied four times per day (FLO-01), which overstates drainage benefit and
  makes any measured payoff misleading.
- The playbook's `pump` action costs cash without changing state (FLO-04).

## Fix

Fix FLO-01 to FLO-04 first, then add a paired counterfactual (drained plus prompt incident
response versus undrained plus delayed response) on a fixed seed and publish the NAV delta in
the reference artifact, as the other persona lenses do.

Positive regression: a published, reproducible drainage-response delta.

Negative regression: the existing reference attempts and hashes stay unchanged unless the
lens is added.
