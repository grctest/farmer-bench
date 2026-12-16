# Path 3 - Quality decay

Claim under test: `advanceForageNight` must downgrade the lot from persisted
moisture and storage type (`lat.md/crops.md#Forage enterprise`).

## Source evidence (source-verified)

In `advanceForageNight` (`src/farmbench/engine/forage.ts:773`), per lot:

- `roll = uniform(seed, 'forage.spoilage', day, lot:<id>, 0)`;
- `qualityPct = max(30, round(quality - (roll < dailyLossRate ? 1 : 0) -
  (heating ? 2 : 0)))`, where `heating = moisturePct >= severeGate`;
- `unsaleable = heating && qualityPct < 60`, `heatingRisk = heating`.

A resolved lab test revalues the lot (`rfvFactor` clamped 0.6-1.2) and stamps
`testedRfv` on both the lot and the ordinary hay inventory lot, so later sales
scale by the same published RFV.

Analogous grain decay runs on the same Night clock through
`src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (regrades
sugar-beet, root and grain lots in place, caps cumulative loss at 0.95 and drops
zero-quantity lots).

## Observed state changes

Lot `qualityPct`, `heatingRisk`, `unsaleable`, optional `testedRfv` and
`valueCentsPerKg`.

## Rejection Codes

Sale refusal for an unsaleable/over-moisture lot (sale-block reason in
`forage.ts`); `STORAGE_FULL`.

## Score effect

Lower quality lowers sale value and feed value.

## Verdict

PASS (source-verified), with the small-lot note in finding F2.
