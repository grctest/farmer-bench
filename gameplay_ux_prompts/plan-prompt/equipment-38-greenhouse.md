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

- **Control specificity:** setpoints are temperature, humidity, ventilation and irrigation sliders with the safe range drawn on the track and a live cost estimate; Release beneficials is a species picker that keeps invalid species listed and greyed with "does not target the active pest"; Scout records an observation instead of asking for free text.
- **Bounds, units, defaults:** setpoints default to the current climate and clamp to the published band with the reason shown; each setting shows its energy or water cost with units (kWh, L, $).
- **Picker over id:** field, beneficial species and structure are chosen by name with the active crop and pest shown beside them; no field or species id is typed.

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
- **In-dialog receipt:** after a night advance or a release the dialog keeps a receipt - night number, climate values, disease factor before/after, pest pressure, energy and water cost - with "Scout again" and "Release another".
- **The deal is visible before commitment:** the setpoint editor shows the cost and the disease-risk hint for each band before saving, and the release preview names the targeted pest and the expected pressure drop before confirming.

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
- At 360 px the greenhouse panel keeps each setpoint, its range and its cost line together with no horizontal overflow; the disease meter keeps a text value and factor.
- Accessible names match visible content ("Humidity setpoint 82%, safe 60-85%") and axe reports no serious or critical violations with the panel open; slider thumbs, Scout and Release are 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student knows a crop grows in a field and that a greenhouse changes the climate around it.
- **Likely misconception:** more heat and humidity always help. High humidity drives disease and a heat failure on a cold night can freeze the crop; the panel must pair setpoints with the disease meter and energy cost.
- **First success:** enable the climate on one field, set the bands, scout once and release one matching beneficial.
- **Teaching order:** enable and set bands, scout and read pest pressure, release a valid beneficial, advance the night, then repair or protect the structure.
- **Safe practice:** a starter greenhouse seam with a tolerant crop survives a first clumsy setpoint.

## Usability risks

- **Setting humidity high for "comfort"** - prevention: the setpoint editor shows the safe range and a disease-risk hint beside the value; recovery: the night line shows the disease factor and the vent action.
- **Releasing a beneficial that does not target the pest** - prevention: the release panel checks the active crop and pest and greys invalid species with a reason; recovery: the message names a valid species.
- **Confusing the field seam with the structure asset** - prevention: the panel and the structure card use different labels and icons; recovery: the journal groups climate lines by field and damage lines by structure.
- **Trusting the night line as a forecast** - prevention: label the line as last night's result, not a prediction; recovery: the disease meter shows the current pressure against the published factor.
- **A beneficial greyed out with no reason** - prevention: invalid species stay listed with "does not target the active pest" and the pest named; recovery: the recommended valid species is one click.
- **The energy cost preview read as the actual bill** - prevention: label it an estimate and show the ledger line after the night; recovery: the journal reconciles estimate and actual.

## Emotional experience and pacing

- **Before:** cozy ownership of a small protected farm.
- **During:** attentive daily walks - set, scout, release, advance.
- **After:** pride when disease stays low; a fair lesson when it spikes.
- **Peak and ending:** the first successful beneficial release is the peak; the harvest grade line is the ending.

## Juice and feedback moments

- **Night advance** (level 2): the climate line prints and the disease meter moves; reduced motion: meter jumps to the value; sound: soft rain on glass, opt-in.
- **Beneficial release** (level 2): the species chip flies to the pest row and the pressure drops; reduced motion: instant pressure change; sound: none.
- **Cold night** (level 2): the heat indicator strains and the temperature dips below the line; reduced motion: static dip marker; sound: wind, opt-in.
- **Scout report** (level 1): pest name, severity and a recommended species in one card; reduced motion: same; sound: none.

## Open questions

- Do students connect humidity setpoints to disease, or does it need a named cause in the night line?
- Which pest should the first scout show so that one beneficial release visibly works?
- Is the seam-versus-structure distinction better taught by the journal grouping or by a single labeled diagram?

## Acceptance criteria

- [ ] A student can enable, set, scout, release and advance a night without JSON.
- [ ] Setpoints are range-checked and costed.
- [ ] Disease pressure responds to climate and affects yield/grade.
- [ ] Beneficial releases are validated against crop and pest.
- [ ] The field seam is visually distinct from a protected structure asset.
- [ ] Cold nights, controller faults and storms are observable and recoverable.
- [ ] Produce sent to storage is gated by capacity.
- [ ] The AI cockpit can replay a greenhouse week and show disease changes.
- [ ] No raw field or tool id appears; greenhouse actions read as Set climate, Scout and Release.
- [ ] Setpoints default to the current climate and are clamped with a visible reason, never silently.
- [ ] Invalid beneficial species are listed, disabled and explained, with a valid alternative offered.
- [ ] The night advance ends in a receipt with climate, disease before/after and energy/water cost.
- [ ] A test asserts a high-humidity setpoint raises the disease factor on the next night.

## Core dependencies (out of scope)

- Climate progression, disease math and pest pressure live in the engine.
- A cold-night degree-hour term may not match the published disease factor; the UI must show the value the engine produces.
- Energy/water consumption rules and protected-structure damage are engine-side.
