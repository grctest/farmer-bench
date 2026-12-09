# The seedbed and plant-population farmer

## Verdict
Playable with manual fallback. The Manual plant form exposes population, depth, downforce, plate/meter, tender-cleanout, implement weight and tyre pressure, but Guided Farm's plant dialog shows only crop, seed units, machine and operator, and offers no population guide or replant advice.

## Player loop
- Read field texture, water-filled pore space, trafficability, prior stand, seed/lime/compaction state and replant feasibility.
- Choose a target population per crop and field from the population guide, prepare the seedbed, set depth/downforce/plate/meter/tyre pressure, and plant with a bound machine and operator.
- Watch emergence threats (frost, crusting), read replant advice, and replant or terminate only when the stand truly fails.
- Reconcile seed, machine/operator time, fuel/wear, establishment loss, replant, yield and NAV.

## Required actions
Reads: `get_field_status`, `get_soil_status`, `get_soil_report`, `get_replant_advice`, `get_seed_population_guide`.
Planting: `plant_field` with `seed_units`, `targetPopulationPerAcre`, `planterDepthIn`, `downForcePsi`, `seedPlateId`, `meterSetting`, `tenderCleanoutVerified`, `implementWeightKg`, `tyrePressureKpa`, `machine_id`, `operator`, `replant`.
Recovery: `terminate_crop`.
Clock: `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Field status (`get_field_status`) | Button "Check a field" | Yes | Partial: model only, no brief | No emergence/stand summary card |
| Population guide (`get_seed_population_guide`) | No | Yes: Inbox text | Partial | No per-crop population recommendation beside planting |
| Plant (`plant_field`) | Button "Plant a crop": field, crop, seed units, machine, operator | Yes: full union schema with field filter | Partial | Guided hides population, depth, downforce, plate, meter, tender cleanout, weight, tyre pressure, replant |
| Replant advice (`get_replant_advice`) | No | Yes: Inbox text | Partial | No decision card or replant button |
| Terminate (`terminate_crop`) | Button "Terminate a crop" | Yes | Partial | No stand-failure context in Guided |
| Soil report (`get_soil_report`) | No | Yes | Partial | Not surfaced in Guided |

## Critical gaps
- **Guided planting is generic.** The persona's edge is exactly the optional agronomy arguments, and `deriveInputs` never renders them.
- **No seedbed setup panel.** Depth, downforce, plate/meter, tender cleanout, implement weight and tyre pressure are buried in a long union form behind "More options".
- **No population calculator.** The player must compute seed units from acres and rate manually (Guided suggests seed units only when it can join field acres and crop rate).
- **No replant decision flow.** Replant advice is an Inbox string; there is no thin-stand warning, feasibility check or `replant:true` action.
- **No cost/stand preview.** The plant dialog does not show seed cost, expected population or establishment risk before submit.
- **AI cockpit cannot be briefed** with the stand-establishment strategy.

## Recommended UX
- Add a **Seedbed** section to the Guided plant dialog: target population (with guide ranges), seed units auto-computed, depth, downforce, plate/meter, tender-cleanout checkbox, implement weight, tyre pressure, with defaults and warnings.
- Add a **Stand** card per field: emerged population, seed quality, establishment factors, replant feasibility, and buttons "Replant" / "Terminate" when advised.
- Surface the population guide as an inline table filtered to the chosen crop.
- Show a pre-submit summary (seed cost, population, machine/operator binding, queued vs active order).
- Add a strategy-brief field to AI cockpit jobs.

## Priority
P0: population/depth/downforce controls and replant flow. P1: seedbed summary and stand card. P2: AI brief.

## Acceptance script
1. Start a Guided farm. Open "Plant a crop" and confirm no population, depth, downforce, plate, meter or tyre-pressure fields are shown.
2. Switch to Manual, run `get_seed_population_guide` for a crop and note the recommended band.
3. Search `plant_field`, choose a field and crop, set seed units, target population, depth, downforce and plate/meter, stage and submit; confirm the stand is created.
4. Run `get_field_status` and confirm emerged population/establishment are visible.
5. Run `get_replant_advice`; if advised, plant again with `replant:true`, otherwise terminate and confirm the field returns to fallow.
6. Confirm no Guided screen shows the population guide or replant advice.
7. Confirm the AI cockpit has no strategy-brief input.

## Core dependencies (out of scope)
- There is intentionally no separate public seedbed-preparation tool; seedbed factors are consumed by `plant_field`.
- Opening-scenario/ruleset selection and fixed-seed entry are not available in human modes.
