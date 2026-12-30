# 02 Zone factor

## Scope

Does `zoneFactor` reflect the real per-zone effect on the multiplier?

## Implementation

`src/farmbench/engine/scheduler/zone-commit.ts#zoneFactor`:

```
zoneFactor(legacyFactor, fraction) = legacyFactor <= 0
  ? legacyFactor
  : legacyFactor ** fraction
```

Its live callers are the `till`, `mulch`, `roll`, `weed` branches of
`src/farmbench/engine/scheduler/zone-commit.ts#applyProportionalFieldEffect`
(residue `0.5`/`0.6`/`0.9`, weed seedbank `0.9`/`0.5`, phosphorus
stratification `0.7`, lime pH `0.8`). That function is called only by
`src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion`, which the
scheduler calls from `src/farmbench/engine/scheduler/index.ts#runScheduler`
(~line 1162) for each `newlyCompletedZones` entry.

The computed factor multiplies the persisted field scalars, and those scalars
are consumed by `src/farmbench/engine/yield.ts#soilMemoryYieldFactor`
(`weedSeedbank`, `phosphorusStratification`) which feeds yield in
`src/farmbench/engine/agronomy.ts`. The effect is real, not cosmetic.

`zoneFactor` has no caller outside `zone-commit.ts`, so it is published for
tests/reuse rather than directly invoked by tools — but it is live on the
scheduler path (it is not dead).

## Probe evidence

`probes/probe-zone-commit-engine.seed1.ts`:

```
zoneFactorComposition:
  halfByHalf:      product 0.8999999999999999, legacy 0.9
  quarterByQuarter: product 0.7000000000000001, legacy 0.7
  zeroLegacy: 0

firstCommit (Z-01 of 2x20 ac, till):
  weedSeedbank: 0.14230249470757705   (0.15 * 0.9^0.5)
  phosphorusStratification: 0.16733200530681513 (0.2 * 0.7^0.5)
```

`probes/probe-zone-commit-live.seed1.ts`:

```
tick 17 (Z-01 committed): observation weedRisk.seedbank 0.18275 (= 0.19 * 0.9^0.5 + 0.0025 daily drift)
tick 18 (Z-02 committed): observation weedRisk.seedbank 0.17587 (= 0.18275 * 0.9^0.5 + 0.0025)
```

## Result

**Works.** `zoneFactor` computes the documented fractional exponent, its live
caller chain reaches the scheduler, and the result changes live persisted
state visible in `get_observation`.
