# Stage 4 - Anthesis heat

Re-audit, static only: no runtime probe. **source-verified**.

## What works

- `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES` (lines 585-675)
  publishes per-crop two-band rules: `thresholdC`/`minimumHotDays` for graded
  loss and `killThresholdC`/`killMinimumHotDays` for stand death.
  `floweringHeatYieldFactor` (lines 678-696) applies the graded curve only in
  the crop's flowering stage.
- `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` (lines
  140-269) counts flowering hot days above the crop threshold (lines 154-171),
  applies the heat-dome impact band only when the crop's own
  `floweringHeatMinimumHotDays()` is met (lines 174-187, helper at lines
  67-73), and kills on the crop's own lethal band (lines 247-260).
- `HEAT_DOME_REQUIRED_HOT_DAYS = 5` now arms only the heat dome
  (`src/farmbench/engine/events.ts`, lines 528-534 and 791-796); it no longer
  gates crop flowering kill. **This part of the prompt's remediation claim is
  verified.**
- The dome's temperature uplift is settled once in
  `src/farmbench/engine/weather.ts#resolveWeatherForDay` (lines 2098-2121) and
  reaches the agronomy field read because `createAgronomySystem` passes
  `events` and `tick` (`agronomy.ts`, lines 1272-1273). The dome loss band is
  passed into the flowering gate (`agronomy.ts`, lines 1627 and 1913).
- The crop flowering-heat alert and `get_field_status` publish the hot-day
  count and factor (`observe-alerts.ts`, lines 1346-1379;
  `observe-views.ts`, lines 3853-3855).

## Gaps

- **[High] Anthesis heat never reaches bee pollination, honey or colony
  health (H1 / F34-01, still present).** The bee-side authorities read no heat
  term:
  - `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor`
    (lines 8-28) passes only hives, acres and `forageWeatherFactor`.
  - `src/farmbench/engine/bees.ts#pollinationFactor` (lines 688-713) reads
    hives, acres, crop sensitivity and forage weather.
  - `updateColony` (lines 410-439) reads nectar flow, mites, mortality and
    forage weather.
  - The colony nectar-flow path (`bees.ts`, lines 1291-1327) reads
    `forageIndex`, not `floweringHeatFactor`; `FLOWERING_HEAT_RULES` never
    appears in `bees.ts` (grep: zero matches).
  Heat can still reach a pollination contract indirectly: if the stand is
  killed its stage becomes `failed`, `bloomOverlapDays` stops and the contract
  settles a booking fee only (`bees.ts`, lines 1729-1736 and 1788-1809). That
  is stand failure, not a bee-side heat effect.
- **`forageWeatherFactor` cannot price heat even in principle**
  (`bees.ts`, lines 722-746): its temperature term is
  `0.25 + 0.75 * clamp01((meanC - 5) / 20)`, which is already 1 at a mean of
  25 C, so a 40 C bloom day scores exactly like a mild one. Only rain and wind
  reduce it.
- **Heat-dome uplift never reaches the apiary (new, N4).** The apiary tick
  calls `weatherForRunDay` without `events`/`tick` (`bees.ts`, lines
  1068-1073); `get_apiary_quality` (`foundation.ts`, lines 783-788), the
  observation weather view (`observe-views.ts`, lines 4501-4506) and
  `forage_report` (`registry-livestock-bees-actions.ts`, lines 1566-1571) do
  the same. During an active dome the field sees +5 to +9 C but the bees and
  every apiary readout see the undomed day.
- **The catalog advertises apiary impact that no apiary code consumes**:
  `heat_dome` and `heat_wave` both declare `"affected_systems": [...,
  "apiary"]` (`src/farmbench/catalog/data/events/events.json`, lines 164 and
  173), yet `heat_dome` appears in no apiary module. `heat_dome` is also
  excluded from staged watch/warning notices (`events.ts`, line 310), so there
  is no advance apiary heat warning (new, N7).
- Colony water demand is not heat-scaled (`consumeColonyWater`, `bees.ts`,
  lines 128-136, draws a flat 1 L/tick), so a hot spell does not increase the
  water the agent must supply.
- Doc drift: `lat.md/weather.md` says `HEAT_DOME_REQUIRED_HOT_DAYS` is
  "(1 day)" while `events.ts` exports 5 (and `lat.md/events-markets.md` says
  five). (Low, N10)

## Verdict

**Live for crops, absent for bees.** The five-day arming constant is
correctly decoupled from crop kill, but F34-01 itself is not resolved: no heat
term reaches pollination service, honey gain or colony health, and the dome's
heat does not even reach apiary weather reads.
