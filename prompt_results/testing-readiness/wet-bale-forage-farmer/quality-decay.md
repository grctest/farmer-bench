# Quality decay

**Docs:** `lat.md/weather.md#Daily weather`, `lat.md/crop-operations.md#Quality grading`. **Source:** `engine/forage.ts#advanceCuring:396`, `engine/forage.ts#advanceForageNight:544-591`, `engine/crop-quality.ts#advanceStoredCropQuality:1005`. Evidence `S`.

## Intended behaviour

Rain-driven moisture and the persisted storage type must downgrade the lot on the same Night clock as stored crops.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| Rain on the windrow | `dailyWeather` with `precipMm > 1` adds 9 moisture points and 6 quality points of damage (`forage.ts:401-415`) `S` | guarded |
| Heating lot | Quality falls another 2 points/night, `heatingRisk` set, `unsaleable` when quality < 60 (`forage.ts:544-558`) `S` | guarded |
| Lab result | RFV revalues the lot and inventory once through the test-derived factor (`forage.ts:568-590`) `S` | guarded |
| Stored crops | `advanceStoredCropQuality` has a live caller in the agronomy Night pass (`agronomy.ts:36,1599`) `S` | guarded |

## Verdict

**HELD.** No open finding on this path.
