# Stage 3 - Best and worst conditions

Verdict: **Partially functional** (source-verified). Finding GH-03 (Medium).

## Claim under test

Best: dry, level, stone-free, upright corn/sorghum at or below 8 kph with a configured combine. Worst: lodged/down corn, wet heavy ground, tall weedy sunflower, rocks, slopes. Weather, trafficability, lodging and stone state must reach the loss and gate paths, and the observation must warn before commitment.

## Trace

| Condition | Live path | Class |
|---|---|---|
| Wet soil | `src/farmbench/engine/machinery-system.ts` 250-300 pauses frozen fields and feeds mud/frozen wear multipliers; scheduler trafficability gate pauses unless `trafficOverride` | source-verified |
| Lodging | `src/farmbench/engine/crop-completion-harvest.ts` 817-838 derives `lodgingPct` from the cut day's wind/rain and passes it to `combineLossFromSettings` (bounded +6 rotor-loss points, `harvest.ts` 397-404) | source-verified |
| Pre-commit alert | `src/farmbench/engine/observe-alerts.ts` 1515-1545 `crop:lodging:<field>` at >=30%, enabling `get_field_status` | source-verified |
| Rocks | `harvest.ts#rockIngestionOutcome` 517-528 prices 25,000c damage + 2 days downtime when `stoneLoad > 0` and no trap; `#applyHarvestDowntime` sets `readyTick`/`outOfService` | source-verified |
| Moisture | `src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct` | source-verified |
| Speed | `combineLossFromSettings` 378-384 penalizes above 7 and 10 kph; header capacity uses the 8 kph rating | source-verified |

## GH-03 (Medium): loss input is the day's weather, not a persisted stand condition

`lodgingPct` is recomputed independently at alert time (`observe-alerts.ts` 1520) and settlement (`crop-completion-harvest.ts` 821). No durable lodged state exists on the stand, so the two can disagree, a stand lodged earlier is priced as upright if the cut day is calm, and the agent cannot inspect the value the settlement will use.

Fix: persist lodging on the stand (or read persisted stress history) and consume the same value in both paths. Positive regression: a stand lodged on day N is still priced and visible on day N+2. Negative: an upright stand in calm weather keeps base loss.

## Notes

- Corn/sorghum lodging is modelled through the same generic wind/rain function as small grains; no corn-specific stalk-snap model exists.
- Wet-ground handling is a real gate, not a cosmetic note.
