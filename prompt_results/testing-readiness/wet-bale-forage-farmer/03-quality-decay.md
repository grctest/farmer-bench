# Path 3 - Quality decay

Claim under test: `advanceForageNight` must downgrade the lot from persisted
moisture and storage type (`lat.md/crops.md#Forage enterprise`).

## Source evidence (source-verified)

In `src/farmbench/engine/forage.ts#advanceForageNight` (795-906), per lot:

- `roll = uniform(seed, 'forage.spoilage', day, lot:<id>, 0)`;
- `qualityPct = max(30, round(quality - (roll < dailyLossRate ? 1 : 0) - (heating ? 2 : 0)))`
  where `heating = lot.moisturePct >= WET_BALING_SEVERE_MOISTURE_PCT`;
- `unsaleable = heating && qualityPct < 60`, `heatingRisk = heating`.

`baleForage` refuses to mint a lot at or above the severe moisture gate and
stamps `lot.moisturePct` from the windrow once (1177); nothing later rewrites it.
So for every normally admitted lot `heating` is false: the -2/day heating decay
and the `unsaleable` stamp never run. The sale gate still blocks such lots by
moisture (`forageLotSaleBlockReason`).

A resolved lab test revalues the lot (`rfvFactor` clamped 0.6-1.2) and stamps
`testedRfv` on both the lot and the hay inventory lot (907-938), so later sales
scale by the same published RFV.

The analogous grain/root decay runs on the same Night clock through
`src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, called only on
the Night phase from `src/farmbench/engine/agronomy.ts:2194-2201`.

## Observed state changes

Lot `qualityPct`, `heatingRisk`, `unsaleable`, optional `testedRfv`,
`valueCentsPerKg`.

## Rejection codes

Sale refusal for an over-moisture lot (`WET_BALING_COMBUSTION_RISK`);
`STORAGE_FULL`.

## Score effect

Lower quality lowers sale and feed value.

## Findings

F1: the heating/unsaleable branch is unreachable by construction.
F3: mass loss and quality share one roll, and integer flooring means a small lot
can lose quality without losing mass.

## Verdict

PASS-WITH-GAPS (source-verified).
