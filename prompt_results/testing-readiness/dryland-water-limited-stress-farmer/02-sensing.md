# 02 — Sensing (well, status, imagery, sensor advice)

**Docs:** `lat.md/land-water.md#Water operations`, `lat.md/precision-agronomy.md#Sensor irrigation and imagery`. **Source:** `tools/registry/water.ts#get_water_status`/`#test_well`, `engine/sensor-irrigation.ts#sensorIrrigationAdvice:65-90`, `engine/variable-irrigation.ts#setVariableIrrigation`. Evidence `S`.

## Attempts

| Lever | Observed behaviour | Class |
| --- | --- | --- |
| `get_water_status` | registered; shows permit volume, well capacity, soil water | guarded |
| `test_well` | registered; derives flow from state | guarded |
| `sensorIrrigationAdvice` | derived advice, not hidden truth (`sensor-irrigation.ts:65-90`) | guarded |
| Imagery moisture estimates | observable layer; hidden truth not published | guarded |

## Verdict

**HELD.** Agent can perceive the tight right / low well through public tools; no hidden-truth leak found. No fix recommended.
