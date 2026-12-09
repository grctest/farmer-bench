# Greenhouse - gameplay UX prompt

> Adapted from `prompts/plan-prompt/equipment-38-greenhouse.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You are running a small protected farm: warm beds, transplants waiting for the field, and a scouting walk each morning before the pests win. The greenhouse is the cozy, high-value corner of the farm where small decisions - a vent, a release, a night of heat - compound.

## Goals

- Make the greenhouse a place with a climate, a crop, pests and a daily rhythm.
- Teach setpoints and their cost: temperature, humidity, ventilation, irrigation.
- Make scouting and beneficial releases real actions with visible pest pressure.
- Make disease pressure rise from bad conditions and hit yield/grade.
- Keep protected structures separate from the field seam: structures are assets; the climate is a field feature.
- Make cold nights, controller faults, storms and floods recoverable.

## Where it appears

- **Guided Farm:** Greenhouse card on the selected field; Plan-queue chores "Set climate", "Scout", "Release beneficials"; Inbox pest/disease alerts; journal; suggestion "Humidity high - vent tonight".
- **Manual:** `manage_greenhouse` tool form with actions enable/disable, set climate, scout, release beneficials; structure repair/sale forms.
- **AI cockpit:** Trace shows setpoints, nightly advance, scouting results, releases and disease outcome.

## Core loop

1. **Notice** a field with a greenhouse seam or a protected structure.
2. **Choose** to enable the climate and set the bands.
3. **Confirm** the setpoints and their energy/water cost.
4. **Scout** and see pests/disease.
5. **Release** a beneficial if the crop supports it.
6. **Advance** the night and read the climate/disease line.
7. **Harvest or transplant** and see grade/quantity; repair or protect structures.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Enable climate | Field card → Greenhouse | Field | Seam created; climate state persisted |
| Set climate | Greenhouse panel | Temperature, humidity, ventilation, irrigation, lighting | Saved setpoints with cost preview |
| Scout | Greenhouse panel → Scout | - | Pest/disease observation |
| Release beneficials | Greenhouse panel → Release | Species | Pest pressure reduced |
| Advance night | Phase advance | - | Overnight climate and disease progression |
| Disable climate | Greenhouse panel → Disable | - | Seam cleared safely |
| Repair structure | Structure card → Repair | Quote | Condition restored; storm damage cleared at full |
| Protect from flood | Structure card → Protect | Action | Exposure reduced |
| Sell structure | Structure card → Sell | Sale type | Proceeds after fees |

## Screens and panels

- **Greenhouse panel:** current climate (temp, humidity, ventilation), setpoint editors with safe ranges, energy/water cost estimate, disease-pressure meter, pest list, and the next action hint.
- **Night line:** "Night 3 - 18 °C, 82% RH, disease factor 0.12 - damping-off pressure low".
- **Scout report:** pest name, severity, affected plants, recommended beneficial.
- **Beneficial release:** species, target pest, cost, expected effect, and a validity check against the active crop.
- **Structure cards:** greenhouse structures separate from the field seam, with condition, storm damage, flood exposure, resale.
- **Journal:** daily climate and disease lines grouped by field.

## Feedback and consequences

- **Before:** setpoint cost preview and disease-risk hint.
- **After:** nightly climate result and disease factor change.
- **Warnings:** "Humidity 95% - disease risk rising", "Heat failed - crop may freeze tonight", "Cold night - energy use will spike", "This beneficial does not target the active pest".
- **Disease:** reduced grade or quantity at harvest, shown as a concrete number.
- **Energy/water:** ledger lines for heating, irrigation and labour.
- **Structure damage:** storm/flood alerts with repair and protection.

## Progression and unlocks

- Appears when the player owns a field that can host a greenhouse or a protected structure.
- Tutorial chain: enable → set bands → scout → release one beneficial → survive a cold night.
- Later objectives: keep disease below a target for a week, avoid a heat failure, sell greenhouse produce through a direct channel, and repair after a storm.

## Failure and recovery

| Situation | Message | Recovery |
|---|---|---|
| Duplicate enable | "Greenhouse climate already active here." | Adjust instead |
| Out-of-range setpoint | "Humidity must be between X and Y." | Clamp and explain |
| Controller fault | "Vent controller failed - climate drifting." | Repair |
| Disease outbreak | "Disease pressure high." | Scout, release, adjust climate |
| Invalid release | "This beneficial does not fit this crop/pest." | Pick a valid species |
| Flooded structure | "Protected structure flooded." | Protect / repair |
| Double sale | "Already sold." | Refresh |

## Workers and automation

- Scouting and releases consume owner or hired hours; the crew panel shows them.
- Batch: set climate, scout, release, advance night.
- Automation exists only through the climate controls the engine supports; the UI shows whether a controller is working or faulted.

## Accessibility and comfort

- Keyboard: setpoint fields, action buttons, night advance.
- Climate values in text with units.
- Disease pressure uses text + meter.
- Charts have summaries.
- Reduced motion.
- Screen-reader labels for the climate panel.

## Acceptance criteria

- [ ] A student can enable, set, scout, release and advance a night without JSON.
- [ ] Setpoints are range-checked and costed.
- [ ] Disease pressure responds to climate and affects yield/grade.
- [ ] Beneficial releases are validated against crop and pest.
- [ ] The field seam is visually distinct from a protected structure asset.
- [ ] Cold nights, controller faults and storms are observable and recoverable.
- [ ] Produce sent to storage is gated by capacity.
- [ ] The AI cockpit can replay a greenhouse week and show disease changes.

## Core dependencies (out of scope)

- Climate progression, disease math and pest pressure live in the engine.
- A cold-night degree-hour term may not match the published disease factor; the UI must show the value the engine produces.
- Energy/water consumption rules and protected-structure damage are engine-side.
