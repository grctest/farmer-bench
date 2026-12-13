# Stage 6 - Settlement

Question: do field-specific hail losses flow into harvested bushels, revenue and any claims?

## Bushels

Field-specific hail intensity enters `physicalQuality` (`hailDamageFactor`) and the young-stand kill gate. `physicalQuality` is one channel of `dailyQualityProduct`; the Night average becomes `dailyQuality`, then `qualityHistory` -> `seasonQualityIndex` -> `cumulativeQuality` -> `biologicalYieldPerAcre` and harvest yield. A stand killed by hail settles `failed` with cumulative quality capped at 0.02.

Because intensity is per field, harder-hit fields do settle lower yields - the per-field chain is real. The unit bug does not change settlement here (the damage factor itself is 0..1); it corrupts the *reported* percentage and every reader that decides replant/grade from it.

## Other event settlement

A hail event also:
- can take the grid down (`GRID_OUTAGE_EVENT_IDS` includes hail through `STORM_OUTAGE_EVENT_IDS`) and open a power outage;
- applies structure and machine storm damage (`STORM_DAMAGE_EVENT_IDS` includes hail through `applyStructureWeatherDamage`/`applyMachineStormDamage`) using `eventSeverityMagnitude`;
- opens a hail incident whose response actions post repairs costs.

These are real cash/condition effects, but they are regional-event effects, not swath-position effects: they do not depend on where a field sits in the band.

## Revenue

Revenue is harvested quantity times the engine sale quote. Hail changes revenue through reduced bushels and through the flower grade collapse caused by the double-percentage bug (HS-01). Hail does not change the market price.

## Claims

Hail is a prevented-planting event and force majeure (`insurance-engine.ts`). The generic crop-loss notice + APH settlement is the only indemnity path; there is no hail-event-linked claim id. The hail incident's repair costs are posted to `repairs`/`cash`, and insurance may cover the loss only through the ordinary year-end yield settlement.

## Stage verdict

Field-specific losses reach bushels and revenue: yes. Claims: generic only. The per-field severity is not correctly carried into the decision readouts.
