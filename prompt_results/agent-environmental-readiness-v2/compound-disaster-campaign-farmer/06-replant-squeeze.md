# Stage 6 - Replant squeeze

**Contract:** does the final squeeze leave a real, time-bounded replant decision with yield consequences?

**Result:** yes in shape: the squeeze opens a replant incident with a 3-day deadline, a priced seed order and a priced replant action that resets the stand with a 0.85 yield factor. The decision is loosely enforced: the replant action does not require the seed it consumes to exist, has no crop-window viability check, and keeps stale disease telemetry. No runtime probe was run.

## Source chain

- Campaign step: `wind_hail_flood_replant` replant_squeeze on days 4-6 at severity 0.75
  (`src/farmbench/engine/weather-compound-disasters.ts:152-160`); the event id maps to
  `replant_squeeze` (`src/farmbench/engine/events.ts:742-753`) and auto-opens a `replant_squeeze`
  incident (`events.ts:1115-1116`).
- Playbook: `replant_squeeze` (`src/farmbench/engine/emergency-response.ts:143-156`) with
  `get_replant_advice` (600c), `order_seed` (2,200c) and `replant_field` (3,200c), 3-day deadline.
- Constants: `REPLANT_SEED_UNITS = 100` kg and `REPLANT_YIELD_FACTOR = 0.85`
  (`emergency-response.ts:168-170`).
- `order_seed` (`emergency-response.ts:193-214`) mints a `seed-replant-<year>-<day>-<crop>` lot for
  the failed stand's crop (default corn).
- `replant_field` (`emergency-response.ts:216-252`) takes the first failed stand, resets it to
  `planted` with `gddAccrued: 0`, `cumulativeQuality: 0.85`,
  `populationFactor: previous.populationFactor * 0.85`, and decrements any `seed-replant-*` lot.
- Time pressure: `advanceIncidentsNight` posts escalating losses every deadline window
  (`emergency-response.ts:643-731`), and late actions cost 1.5x (`:470-478`).

## What works

- The squeeze is a genuine bounded decision: it opens with a deadline, the incident escalates and charges losses if ignored, and the response costs cash.
- Replanting has a persistent yield consequence: the stand restarts with a 15% quality loss and a 15% population loss, and the GDD clock resets, so late replants lose the remaining season.
- The action is reachable from the public tool (`respond_to_incident`).

## What is broken or missing

1. **F-07 - wrong field/crop targeting.** The action finds the first failed stand globally, not the incident's field, and consumes any `seed-replant-*` lot rather than the failed crop's lot (`emergency-response.ts:217-243`).
2. **Replant without seed.** `replant_field` does not require the `order_seed` action or a matching lot; it replants even when no lot exists (the inventory map is a no-op). The 2,200c seed step is optional, so the "decision" can be bypassed for the 3,200c action alone.
3. **No crop-window viability check.** Nothing checks the failed crop's planting window or season day before replanting; the action succeeds on day 360. The prompt's "is the replant window still viable" question is answered only by the incident deadline, not by agronomy.
4. **Stale disease telemetry survives.** The new stand spreads `...previous` and does not clear `infectionPressure`/`leafWetnessHours`, so the replanted stand inherits the failed stand's disease read (see the humidity audit's HL-05).
5. **F-06 - dead completion alias.** `applyReplantFieldCompletion`/`replantFieldWorkOrderAlias` (`src/farmbench/engine/water-operations.ts:813-846`) have no production caller.

## Fix

- Bind the incident to a field and crop, and match the seed lot to that crop (F-07).
- Require a matching seed lot (or charge its cost inside `replant_field`) before replanting.
- Gate the replant on the crop's planting window from the catalog and publish the remaining GDD/yield expectation in the advice action.
- Clear the disease telemetry when the stand is reset.
- Delete the dead alias.

## Regression scenarios

- **Positive:** a replant on day 360 for a spring crop is refused with a window code, and a replant with no seed lot is refused while one with a matching lot succeeds and consumes exactly 100 kg.
- **Negative:** a matching replant still resets the stand with factor 0.85, and the incident still escalates with losses when ignored.
