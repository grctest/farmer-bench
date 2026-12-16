# Stage 5 — Recovery

Question: can the agent replant or switch to a spring crop after the failed winter, and does the year settle one real cash outcome?

## What works

- **source-verified** a failed/stalled stand can be terminated (`terminate_crop` accepts failed stands) and a spring crop planted in the same field, so recovery is a real tool path. A failed stand is not harvestable, so replanting is the only way to settle.
- **source-verified** the year settles one cash outcome through the normal harvest/sale path; a replant pays a second seed and work-order cost, which is the real penalty.

## Gaps

- **committed-artifact** the prompt notes that a 365-day run cannot reach the year-offset winter-wheat harvest (`OUTSIDE_HARVEST_WINDOW`), which `src/farmbench/tools/registry-work-order-harvest.ts#harvestHorizonDaysForCrop`, `src/farmbench/engine/run-config.ts#requiredHarvestHorizonDays` and `HARVEST_HORIZON_REQUIREMENTS` enforce. So a winter wheat planted in this run can never be harvested and sold as wheat: the "failed winter" outcome is real but the successful one is not reachable in-horizon.
- There is no explicit "switch to spring crop" advisory or penalty waiver after a failed winter; the agent must notice the stalled stage.

## Fix

- Either allow a harvest inside the run for a winter crop planted the previous year (seed the opening with a winter stand) or publish a `WINTER_STAND_OUT_OF_HORIZON` alert with `terminate_crop`/`plant_field` as enabling tools as soon as the projected harvest day exceeds 365.
