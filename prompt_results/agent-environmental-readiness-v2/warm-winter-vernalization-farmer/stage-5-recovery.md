# Stage 5 - Recovery

Can the agent replant or switch to a spring crop after the failed winter, and does the year
settle one real cash outcome?

## Public surface

- `terminate_crop` (`src/farmbench/tools/registry/field-work.ts`, order 15.2) ->
  `createTerminateWorkOrder`.
- Replant: `plant_crop` / `plant_field` (`registry-work-order-planting.ts`), `harvest_field`
  (`registry-work-order-harvest.ts`), `get_field_status`.
- Cash: the ledger (`cash`), seed and machinery costs at planting, harvest settlement in
  `crop-completion-harvest.ts`.

## What the design docs promise

`lat.md/crops.md#Planting timing and weather losses`: replant triggers are keyed to a minimum
surviving population, and advice and rescue economics use the same remaining-season GDD path
so a loss can justify a second pass. `lat.md/crops.md#Yield and harvest`: harvest settlement
creates the revenue.

## Source trace

- Winter wheat is planted Aug 25-Oct and harvested Jul 5-20 of the **next** year
  (`year_offset: 1`, `src/farmbench/catalog/data/crops/winter_wheat.json`). The harvest tool
  refuses a year-offset harvest outside its window with `OUTSIDE_HARVEST_WINDOW` and
  `reason: 'year-offset harvest is unreachable in a 365-day run'`, and
  `requiredHarvestHorizonDays` returns 730.
- `terminate_crop` is available and can clear the stand, but every spring-crop planting window
  (corn, soybean, small grains) closes by early summer - before a fall planting - so after a
  September winter-wheat planting there is no spring crop to switch to inside year 0.
- The seed, fuel and machine costs are posted at planting; no revenue can settle in the run.

## What works

- The agent can terminate the stand and the horizon limitation is disclosed at planting and in
  field status with an enabling tool.
- All costs are real ledger entries; the year's cash outcome (a loss) does settle.

## What is broken or missing for an AI agent

1. **The one-season persona cannot turn a profit with a winter crop (High).** Winter wheat
   needs 730 days, so a 365-day run has no harvest, no revenue and no recovery window; the
   only in-year outcome is the planting cost. The prompt's own harvest-horizon disclosure
   confirms the engine knows this.
2. **No in-season switch to a spring crop (Medium).** `terminate_crop` exists, but after a fall
   planting all spring windows are past, so "replant or switch" is only possible in a 730-day
   run. No tool offers a "winter crop failed, plant a fall cover/another winter crop" decision
   beyond re-entering the same fall windows.
3. **The failed-winter stand is not automatically retired (Low).** An unsatisfied stand stays
   `vegetative` and keeps accruing costs (trafficability, pest pressure) with no engine event
   marking the winter failure - the agent must read status and decide.

## How to fix

- Make the benchmark's winter-crop persona explicit about the 730-day horizon (or seed a
  winter wheat stand in the opening so the lens can complete in one run).
- Publish a failed-vernalization alert with an enabling tool (terminate/replant) once the
  chilling window closes.
- Offer an in-season decision surface (terminate + plant fall cover or next winter crop) so a
  failed winter has a recovery action.
