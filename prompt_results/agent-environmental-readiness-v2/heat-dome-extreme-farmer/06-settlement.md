# 6. Settlement

Scope: do the extreme's effects flow into harvested bushels, revenue, and any
disaster assistance where applicable?

## What works

- **Yield channel.** `cumulativeQuality` (which contains the dome's
  `floweringHeatFactor` and `thermalQuality`) prices harvested quantity:
  `yieldPotentialPerAcre × cumulativeQuality` in `phenology.ts`; the harvested
  lot then sells through the normal `sell_spot` / `settle_elevator` paths. So a
  firing dome with a flowering stand does reduce bushels and revenue.
- **Event accounting.** `createEventSystem` writes an `EVENT_HEAT_DOME` notice
  and (when applicable) a `NOTICE-COMPOUND-*`; `scoreEventResponse` can grade
  a response. The event is visible in `get_events` with `impactBandMidpoint`
  and `tMaxUpliftC`.
- **Public arming route.** `arm_disaster_campaign` with `eventId: heat_dome`
  charges the published retainer (250,000c) and stages the event, which is a
  real state mutation (verified in a dispatched probe).

## What is broken or missing

1. **No insurance / disaster-aid eligibility for the dome.** The force-majeure
   set is `PREVENTED_PLANTING_EVENT_IDS ∪ FORAGE_DISASTER_EVENTS`
   (`src/farmbench/engine/insurance-engine.ts#insuranceForceMajeurePolicy`).
   It contains `heat_wave` but **not** `heat_dome`:
   - `FORAGE_DISASTER_EVENTS = ['drought','flood','winter_storm','forage_failure','heat_wave','cold_snap']`
   - `PREVENTED_PLANTING_EVENT_IDS = ['flood','drought','frost','hail','cold_snap','winter_storm','heat_wave']`

   Therefore `claim_disaster_aid` / `report_crop_loss` / `claim_prevented_planting`
   cannot recognise a `heat_dome` record. A dome-caused loss settles to lower
   yield/revenue with no aid or indemnity path. This is especially odd because
   the cascade dome is the more severe sibling of `heat_wave`.
2. **Livestock and apiary never see the settlement heat** (see stage 4): their
   weather reads omit `{events, tick}`, so the dome's `affected_systems` of
   `livestock` and `apiary` do not settle into heat stress, forage or mortality.
   The calibrated `livestockHeatMortality: [0.015, 0.015]` band in
   `CALIBRATED_EXTREMES` is therefore never applied by the dome path.
3. **Disaster-assistance metadata.** `CALIBRATED_EXTREMES` for `heat_dome`
   declares a `livestockHeatMortality` band, but no code reads it for the dome;
   the only consumer of the severity midpoint is
   `cornPollinationLossPerDay`.
4. **Settlement visibility gap.** The observation's `weather.tMaxC` does not
   carry the uplift (stage 4), so an agent reconciling "why did my yield drop?"
   sees an ordinary July day in the weather card while the event card says a
   heat dome is active.

## Evidence

- Runtime/source: dome uplift probe (settlement sees +9 °C; observation does
  not); source trace of `insurance-engine.ts` and `disaster-aid.ts`
  event-id sets.
- Source: `src/farmbench/engine/insurance-engine.ts#insuranceForceMajeurePolicy`,
  `#PREVENTED_PLANTING_EVENT_IDS`;
  `src/farmbench/engine/disaster-aid.ts#FORAGE_DISASTER_EVENTS`;
  `src/farmbench/engine/phenology.ts` (yield × quality);
  `src/farmbench/engine/livestock.ts` and `src/farmbench/engine/bees.ts`
  (weather reads without events).
- Docs: `lat.md/events-markets.md`, `lat.md/finance.md`,
  `lat.md/environmental-systems.md`, `lat.md/crops.md`.

## Stage verdict

**Fail.** Bushels and revenue are affected where the dome fires, but there is
no disaster-aid or insurance path for `heat_dome`, and the catalogued livestock
and apiary impacts never settle.
