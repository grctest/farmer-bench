# 06 Composition

## Scope

Does the whole-field multiplier equal the documented composition of all zone
factors?

## Implementation

`lat.md/scheduler.md#Coverage encoding and zone commits` documents
`zoneFactor = factor^(zoneAcres/orderAcres)` so committing every zone composes
to the legacy whole-field multiplier.

`applyProportionalFieldEffect` computes

```
coveredFraction = min(1, sum(zone.acres) / order.acres)
effectiveFraction = fraction / coveredFraction
```

so a field whose zones do not cover every acre (a headland) still reaches the
legacy factor once every zone commits. Each commit multiplies the running
value by `legacyFactor ** effectiveFraction`.

## Probe evidence

`probes/probe-zone-commit-engine.seed1.ts` (two 20-acre zones on 40 acres):

```
after Z-01:   weedSeedbank 0.14230249470757705, phosphorusStratification 0.16733200530681513
after Z-02:   weedSeedbank 0.135,               phosphorusStratification 0.14
legacy:       0.15 * 0.9 = 0.135,               0.2 * 0.7 = 0.14
```

Lime-incorporated `till` (0.8 pH step):

```
ph after Z-01: 6.532  (expected 6.532)
lime status:   applied_pending_incorporation
ph after Z-02: 6.56   (expected 6.56)
lime status:   incorporated
```

`stone_pick` (integral class): `stoneLoad` stays 2 after Z-01, drops to 1 only
on Z-02.

Headland normalisation (3 zones of 15 acres on a 40-acre order): committing both
zones composes to `weedSeedbank 0.135` (the legacy whole-field factor).

`probes/probe-zone-commit-live.seed1.ts` shows the same composition in the live
dispatcher, after accounting for the `+0.0025` per-day weed drift:
`0.19 * 0.9^0.5 + 0.0025 = 0.18275` after Z-01 and
`0.18275 * 0.9^0.5 + 0.0025 = 0.17587` after Z-02.

## Result

**Works.** The per-zone factors multiply to the legacy whole-field factor for
weed seedbank, phosphorus stratification and lime pH, and integral effects
apply once on the final zone.
