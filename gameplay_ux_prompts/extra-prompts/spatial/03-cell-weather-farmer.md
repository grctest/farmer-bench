# Cell-weather farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/spatial/03-cell-weather-farmer.md`. Focus: the Guided Farm experience of reading weather at field scale and trusting that what the map shows is what the season simulates.

## Player fantasy

You stand at the field edge with the sky moving: a rain cell crossing three rows, a hail band grinding north, a warm pocket where the crop is ahead. You plan the day around what you can actually see, and the map never shows you weather that the simulation is not using.

## Goals

- **See the grid weather**: under Realism, per-cell rain, temperature and hail are readable, along with any map-detail downgrade, before the player acts.
- **Trust repetition**: the same seed and day produce the same weather deltas, so a plan made yesterday still holds today.
- **Feel the water**: rain refills moisture in the cells it hits, and the field card shows that change.
- **Feel the heat**: the temperature delta feeds crop heat and quality rather than sitting in a side panel.
- **See hail honestly**: the hail band is a contiguous swath that debits physical quality on the cells it crosses.
- **Know what is live**: values come from the live tick; a helper that nothing consumes is marked unavailable rather than displayed as if it were real.
- **Know what is off**: under Standard the grid weather layer says it is not simulated, with the whole-field weather that is available.
- **Leave evidence**: a season report with pass, fail or unavailable for each part of the weather path.

## Where it appears

- **Guided Farm:** the Farm map's Weather layer, the field card's weather row, the morning briefing, the spray dialog's drift card, the LOD downgrade notice and the Season report's Weather evidence card.
- **Manual:** the field status and grid status reads, plus the weather form and the detail selector.
- **AI cockpit:** the job view shows weather reads, the deltas applied, any downgrade notice and any rejected call with its code.

## Core loop

1. **Notice** the morning briefing: "Rain 6 mm over 3 cells, hail band north, map detail 5 m."
2. **Choose** whether to spray now or wait, with the drift preview open.
3. **Confirm** after the dialog shows the cells likely to be wet, the drift estimate and the hail risk.
4. **See** the map after the day: wet cells, a hail-scarred strip and a thermal quality note on the field card.
5. **Plan** the next day: wait for the band to pass, switch fields, or open the Weather evidence card.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open the Weather layer | Farm map > Layers | Field | Rain, temperature and hail overlays with a legend and units |
| Inspect a cell | Weather layer | Cell | Moisture, temperature, hail exposure and the source of each value |
| Track the hail band | Morning briefing | Day | Band geometry, affected acres and the expected quality debit |
| Plan a spray around drift | Spray dialog | Product, time | A drift estimate and the cells it may reach |
| Compare two days | Weather layer > History | Two days | Side-by-side values with the same seed and day check |
| Open Weather evidence | Season report > Weather evidence | Season | Pass, fail or unavailable per guarantee |
| Set map detail | Weather layer > Detail | 1 m / 5 m / 10 m | A labelled selector with the current rung and the cell size each rung shows |
| Pick the spray product | Spray dialog | Product | A picker of products on hand; no free-text id |

## Screens and panels

- **Weather layer:** rain drawn as drops, temperature as a warm band and hail as a white hatch; the legend carries mm, degrees and acres.
- **Cell inspector:** moisture in mm, temperature, hail exposure and a "from the live tick" label on every value.
- **Hail swath card:** the band shape, affected acres, the cells crossed and the quality debit once it lands.
- **Drift card:** direction, estimated exposure and an "estimate" label that becomes "actual" after the spray.
- **Determinism chip:** "Same seed and day gives the same weather" with a check when two reads match.
- **Unavailable card:** under Standard, "Grid weather is not simulated in Standard seasons" followed by the whole-field weather that is available.
- **LOD notice:** "Map detail reduced to 5 m - cell weather is smoothed" with a link to raise detail on a smaller field.
- **Evidence card:** seeded delta, live wiring, thermal, hail, crop and spray outcome, and settlement rows.

## Feedback and consequences

- **Before commitment:** "Hail band is two hours out; spraying now risks drift into Zone C."
- **After commitment:** "Day 143: 6 mm rain on 42 cells; hail hit 9 cells; quality -1.4."
- **Warnings:** the LOD downgrade is announced before the day runs, and a forecast is always styled differently from an observation.
- **Never hide:** a value that comes from an unwired helper is marked unavailable; the map never fills it with a plausible number.
- **Deal before commitment:** the spray dialog shows the drift estimate, the cells it may reach, the hail risk and the cost together before Confirm.
- **In-dialog receipt:** after the spray the dialog keeps the weather receipt - cells wetted, hail cells, quality delta - beside the forecast it replaces, instead of a toast.

## Progression and unlocks

- **New player:** a whole-field weather card with today's rain and temperature.
- **Mid game:** the Weather layer and the cell inspector under Realism.
- **Later:** hail band tracking, drift planning, day comparison and the Weather evidence card.

## Failure and recovery

- "Weather for this cell is unavailable at this detail." -> raise detail or read the whole-field value.
- "The hail band changed after the forecast." -> forecasts are estimates; the receipt shows what actually landed.
- "Grid weather is off in this season." -> switch to Realism or use the whole-field card.
- "Two reads at the same seed and day disagree." -> keep both receipts and file them as a finding.

## Workers and automation

A crew will not spray in high wind unless the player overrides, and the override shows the drift estimate first. Automation may wait for a dry window, but it never hides a hail warning or sprays through one without a visible decision.

## Accessibility and comfort

- Weather uses pattern, icon and text (rain drops, hail hatch, warm band), never color alone.
- The cell grid is keyboard-navigable with arrows, and a table view lists the same values for screen readers.
- Units are mm, degrees and acres; forecasts are visually distinct from observations.
- Reduced motion removes falling rain and marching hail; the static layer carries the same meaning.
- "Drift" is explained as "spray carried by the wind" on first use.
- At 360 px the weather legend, cell inspector and drift card stack with no horizontal overflow, and the layer and detail controls are 44 px targets.
- Axe is clean with the Weather layer and the cell inspector open, and each overlay's accessible name matches its legend word ("hail", "rain", "warm"), never a raw layer id.

## Player mental model and learnability

- **Prerequisites:** the student knows weather varies across a field and that wind carries spray.
- **Likely misconception:** "It rained at the farmhouse, so the field is wet." The correction is the field card separating rainfall from the moisture profile, and the cell inspector showing both.
- **First success:** opening the Weather layer and finding a dry cell worth spraying.
- **Teaching order:** whole-field weather, the cell layer, the hail band, drift, then the evidence card.
- **Safe practice:** a practice season where forecasts are estimates and no spray is committed until confirm.

## Usability risks

- **The forecast is read as settled** - prevention: dotted styling and an "estimate" label; recovery: the receipt compares forecast against actual.
- **An LOD downgrade hides a cell** - prevention: a downgrade banner and a "smoothed" label on the layer; recovery: raise detail.
- **Trust risk: the layer shows values from a helper the tick never uses** - prevention: every value names its source; recovery: unwired sources are marked unavailable in the evidence card.
- **The hail band is read as a single row** - prevention: the band card shows affected acres and cells; recovery: the cell inspector.
- **A dry-looking cell is actually wet because the layer is smoothed** - prevention: the "smoothed" label rides on every value at reduced detail; recovery: raise detail or open the cell inspector.
- **The detail selector silently changes the numbers** - prevention: the selected rung and its cell size stay visible beside the layer; recovery: the history comparison re-reads both days at the same detail.

## Emotional experience and pacing

- **Before:** anticipation of the sky.
- **During:** watchfulness - planning around a moving band.
- **After:** relief when the plan avoids hail; humility when it does not.
- **Peak and ending:** the hail band crossing the map with its quality receipt is the peak; the ending is a season of weather you can explain. Remove the feeling that weather is random noise.

## Juice and feedback moments

- **Rain crosses** (level 2): drops sweep the wet cells; reduced motion: static tint; sound: soft rain, opt-in.
- **Hail lands** (level 3): the hatch marches across and the damage count ticks; reduced motion: static band and count; sound: muffled taps, opt-in.
- **Determinism check** (level 1): a small matching fingerprint appears beside both reads; reduced motion: static check; sound: none.

## Open questions

- Should students see raw mm and degrees, or only "wet", "dry" and "hot" first?
- Is the hail band better as a forecast or as a surprise with a clear receipt?
- How much weather history should the map keep?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The same seed and day show the same weather values on re-read.
- [ ] The Weather layer distinguishes a forecast from an observation.
- [ ] Hail shows a contiguous band and a quality debit on the cells it hits.
- [ ] Under Standard the grid weather layer is unavailable with a reason, never a fake grid.
- [ ] Every weather value names its source, and an unwired source is marked unavailable.
- [ ] A map-detail downgrade is visible before the player acts.
- [ ] Every weather number is bounded and unit-labelled (mm, degrees, acres), and the detail selector shows its current value and default.
- [ ] The deal (drift cells, hail risk, cost) is visible before the spray commits, and the result ends in a receipt that keeps the forecast beside the actual.
- [ ] No layer id, helper name or raw enum appears on the map; "unavailable" replaces any value the live tick does not publish.
- [ ] At 360 px there is no horizontal overflow, the overlay controls are 44 px, and axe is clean with the layer open.
- [ ] A test names the behaviour: two reads at the same seed and day produce identical layer values and the determinism chip shows a match.

## Core dependencies (out of scope)

- Per-cell weather generation, the hail swath and the grid tick are engine-owned.
- The wiring status of the exported weather-inputs helper is engine-owned; the UI does not simulate it.
- Crop and spray responses to weather are engine-owned; the UI displays the outcome.
