# Stage 1 - Orientation

## What works (source-verified)

- `get_apiary_quality` reports bloom/forage state and the observation projects the full `APIARY_BLOOM_CALENDAR` as `bloomCalendar` rows (`observe-views.ts` line 4437), so the agent can see the windows.
- Crop bloom stage is on the field stand (stage `flowering`/`grain_fill`), and `get_field_status` publishes it.
- Alerts name out-of-bloom-window conditions ("Outside calibrated bloom windows: expect limited nectar flow", bees.ts line 860) and low water reserves.

## Gaps for an agent

- The bloom calendar rows are published in month/day form but not converted to actual run days, and the engine's conversion is wrong (stage 3), so the agent cannot reconcile the displayed window with the day the simulation uses (High, shared with stage 3).
- No "nectar window today" summary with an enabling tool exists on the field readout (Low).

## Verdict

**Exposed**; the calendar is visible but its mapping to days is not trustworthy.
