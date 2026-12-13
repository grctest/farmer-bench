# Stage 3 - Best and worst conditions

Verdict: **Partially functional** (source-verified). Finding GH-02 (Medium).

## Claim under test

A dry, standing, stone-free small-grain stand cut at or below 8 kph with a configured combine is the best case. Wet or lodged stands, rocky ground and high-moisture grain must reach the loss and gate paths, and the observation must warn before commitment. A header that performs identically in perfect and ruined conditions has no condition model.

## Trace

| Condition | Live path | Class |
|---|---|---|
| Wet soil / trafficability | `src/farmbench/engine/machinery-system.ts` 250-300 pauses frozen fields; work-weather context feeds `weatherWearMultiplier` (mud 2.5x, frozen 1.6x) and `terrainFuelUplift`; scheduler trafficability gate pauses orders unless `trafficOverride` | source-verified |
| Lodging | `src/farmbench/engine/crop-completion-harvest.ts` 817-838 derives `lodgingPct` from the cut day's wind/rain via `lodgingPercentFromWeather` and passes it to `combineLossFromSettings` (bounded +6 points rotor loss, `harvest.ts` 397-404) | source-verified |
| Pre-commit warning | `src/farmbench/engine/observe-alerts.ts` 1515-1545 emits `crop:lodging:<field>` at >=30% with `enablingTool: get_field_status` | source-verified |
| Rocks | `src/farmbench/engine/harvest.ts#rockIngestionOutcome` (517-528) posts `ROCK_INGESTION_DAMAGE_CENTS` and 2 days downtime when `field.stoneLoad > 0` and no trap is engaged; `#applyHarvestDowntime` sets `readyTick`/`outOfService` (538+) | source-verified |
| Moisture | `src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct` adds loss above safe moisture and for delay | source-verified |
| Ground speed | `combineLossFromSettings` 378-384: above 7 kph rotor loss climbs, above 10 kph again; header capacity itself uses the 8 kph rating | source-verified |

## GH-02 (Medium): loss input is derived from the day's weather, not a persisted stand condition

`lodgingPct` at settlement (`crop-completion-harvest.ts` 821) and in the alert (`observe-alerts.ts` 1520) are independently recomputed from the current day's wind/precip. Nothing persists the stand's lodged/tangled state between the observation and the cut, so:

- the alert and the settlement can disagree if the weather changes between them;
- a lodged stand that dries out before harvest is priced as standing;
- the agent cannot inspect a durable lodging value, only a same-day projection.

Fix: persist a `lodgingPct` (or lodged flag) on the crop stand when weather causes it (or read the persisted stress history) and make both `buildObservation` and `combineLossFromSettings` consume that one value. Positive regression: a stand lodged on day N stays priced and visible on day N+2. Negative: a standing stand cut in calm weather keeps the base loss.

## Notes

- Wet-field handling is a real gate (pause or priced `trafficOverride`), not a cosmetic note.
- No header-specific "too wet to cut" pre-commit alert beyond trafficability; that is a design choice, not a defect.
