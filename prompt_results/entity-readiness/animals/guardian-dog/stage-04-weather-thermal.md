# Stage 4 - Weather and thermal: good and bad

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Heat factor | `heatIntakeFactor`/`heatFactorForHerd` runs for every herd in the tick, including species without a ration entry | source-verified |
| Shelter/protection | `shelterThermalRelief` applies by shelter kind; yard chores (`repair_yard`) persist a secured/sheltered state | source-verified |
| Observation | `buildObservation` weather + livestock readouts | source-verified |

## Findings

None new. Thermal stress reaches health/mortality state through the tick rather than a notice.
