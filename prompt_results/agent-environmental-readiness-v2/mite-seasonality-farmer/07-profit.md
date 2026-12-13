# Stage 7 - Profit: does seasonal mite timing pay?

Verdict: **NOT DEMONSTRATED**. No fixed-seed 365-day run was executed
("runtime not re-probed"); this is source-derived economics.

## What the source implies

- Neglect is expensive: at peak season mite load reaches the 50% damage gate in
  weeks (`apiary-quality.ts` 93-104; `bees.ts` 1319-1323), costing 0.5 health
  per tick, honey gain and hive value, and adding up to 25 points to winter loss
  (`calibrated-livestock.ts` 466-469).
- Treatment is expensive in opportunity cost: 800c/hive product plus a
  56-day harvest/sale withdrawal (`apiary.json` 20-21; `calibrated-livestock.ts`
  381-382). Treating late in the season blocks honey sale; treating early in
  peak season may be undone by growth (F39-01).
- Forced treatment destroys the standing honey and 5 standing points
  (`operational-rule-helpers.ts` 34-56; `registry-livestock-bees-actions.ts`
  693-798).

## Why it is not demonstrated

- No deterministic apiary-focused 365-day driver was run; the published
  reference year is a scripted crop-and-layer run (`README.md` 3-5).
- The treatment window's growth leak (F39-01) makes the payoff of timing
  uncertain - a well-timed treatment may not reduce mites as advertised.
- The seasonal peak day's basis is undocumented (F39-02), so "timing to warm
  brood" cannot be verified against the actual brood curve.

Verdict: mechanics are live, but a reward for seasonal timing is **not
proven**. Runtime behavior: not re-probed.
