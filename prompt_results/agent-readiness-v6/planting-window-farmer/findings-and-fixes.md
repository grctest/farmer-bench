# Findings and fixes - planting window

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## F28-A - Low - Caller `crop` overrides the persisted stand crop in replant advice

- **Evidence (SV):** `src/farmbench/tools/registry/observability.ts` `get_replant_advice` computes `cropArg = stringArgAny(input,'crop','cropId','crop_id') || stand?.cropId`, then reads `REPLANT_TRIGGERS[cropId]`. `plantingDay` and `rainMmLast48h` are already state-derived and caller copies are echoed as ignored, so this is the remaining override.
- **Impact:** the agent can read a trigger row for a crop it is not growing; no state or cash changes.
- **Fix:** use `stand?.cropId` only, echo a caller `crop` in `ignoredArgs`, and return `cropId: null` when there is no stand.
- **Positive regression:** a corn stand queried with `crop: 'potato'` still reports the corn trigger table and lists `crop` as ignored.
- **Negative regression:** a bare field returns no trigger regardless of caller crop.

## F28-B - Low - Window default vs explicit late-tier behavior is not disclosed in the result

- **Evidence (SV):** `plantingWindowsForCrop` prefers `CALIBRATED_PLANTING_WINDOWS` and falls back to `PLANTING_SLOPES`; the view carries `lateTiers` but not which authority produced them (`lat.md/scheduler.md#Planting windows and deadlines`).
- **Impact:** the agent cannot tell calibrated from legacy advice.
- **Fix:** add a `windowSource: 'calibrated' | 'legacy-slopes'` field to `PlantingWindowView`.
- **Positive regression:** corn reports `calibrated`; a crop without a calibrated window reports `legacy-slopes`.
- **Negative regression:** no crop reports both.

## F28-C - Low - Replant advice does not price the replant itself

- **Evidence (SV):** `get_replant_advice` returns `trigger`/`feasible` but no seed, fuel or opportunity cost; the actual replant is a separate `plant_field` booking.
- **Impact:** the agent must estimate economics itself.
- **Fix:** add an advisory `replantCostEstimateCents` from catalog seed + machine hours, labelled advisory.
- **Positive regression:** the estimate appears beside the trigger.
- **Negative regression:** it never enters settlement.
