# Spatial-convective-rain farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/05-spatial-convective-rain-farmer.md`. Focus: the Guided Farm experience of seeing a storm as a footprint across fields, and deciding how much to spread the farm's exposure.

## Player fantasy

You stand on the yard and watch one dark cell walk across the county: it soaks the north block, misses the river field, and leaves a third field somewhere in between. You own that picture. You place fields knowing that neighbours share weather and distant ground does not, and you can argue your diversification plan with a map, not a hunch - "if the cell lands there, I lose two fields, not five."

## Goals

- **See the map:** each field's position, its zone, and the distance between fields, so the player can reason about shared weather.
- **See the cell:** a convective storm drawn as a footprint with a fading edge, so the rain a field receives reads as distance-decayed rather than all-or-nothing.
- **Read per-field rain:** each field's own gauge and soil moisture, compared with its neighbours, so the player sees fields diverge under one storm.
- **Test a footprint:** a diversification planner that compares a spread layout with a concentrated one on the same storm history, with correlated flood and dry risk shown side by side.
- **Settle it:** the season outcome reflects the correlated rain each field actually got, not one uniform farm value.
- **Learn correlation:** the student can explain why two fields 2 km apart flood together while a field 20 km away stays dry.

## Where it appears

- **Guided Farm:** the Farm map on the Field desk with field pins, zones and a storm overlay; a Storm footprint card; a per-field Rain gauge card; a Diversification planner comparing layouts; and the season recap's exposure panel.
- **Manual:** field-status and climate forms with field and zone pickers, plus a correlation readout between two selected fields when the engine publishes one.
- **AI cockpit:** the spatial weather calls the model made, the per-field values returned, and any rejected call with its code.

## Core loop

1. **Notice** the map: field pins, the zone rings, and a storm cell forming with its estimated track and spread.
2. **Choose** a field to inspect or a layout to test in the planner.
3. **Confirm** a layout comparison or a work order on the fields the storm is likely to spare.
4. **See** the storm land: per-field mm, the fields that flooded together, and the ones that stayed dry.
5. **Plan** the next season's footprint from the exposure panel.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the map | Field desk > Map | - | Field pins, zones, distances, storm overlay |
| Inspect a field gauge | Map pin | Field | Rain, soil moisture, and comparison with nearby fields |
| Compare two fields | Map > Compare | Two fields | Distance, shared zone, and correlation when published |
| Open a storm footprint | Storm card | Storm | Cell centre, radius, per-field rain, fade edge |
| Test a layout | Diversification planner | Layout choice | Correlated flood and dry risk for spread vs concentrated |
| Review exposure | Season recap | - | Per-field rain spread, correlated losses, diversification value |

- **Map display controls:** rain unit (mm or inches), distance unit (km or miles) and ring spacing are pickers with the farm's metric defaults, remembered per player; the field list sorts by distance, rain or zone, and keyboard focus follows the field list rather than map position.

## Screens and panels

- **Farm map:** field pins with names and hectares, zone shading, distance rings at fixed intervals, and a storm overlay with a solid core and a dashed fade edge.
- **Storm footprint card:** the cell's centre and radius, then a small table of fields with their distance from the centre and their received mm - sorted by distance so the decay is visible.
- **Field gauge card:** this field's rain, its nearest neighbour's rain, and the difference, plus a "shared weather" chip when the two sit inside the correlation zone.
- **Diversification planner:** two mini-maps side by side - the current spread layout and a concentrated alternative - with a risk bar for flood and for dry spell; the bars are labelled "correlated" and carry the estimator's name.
- **Exposure panel:** per-field season rain as dot clusters rather than one average, so a dry field is not hidden by a wet one.
- **Empty state:** "No storm has crossed the farm yet. The map fills in as weather moves." with a link to the forecast.

## Feedback and consequences

- **Before commitment:** a layout comparison shows which fields would flood together and which would hedge, with the correlation assumption stated.
- **After commitment:** a journal line such as "Cell 4 crossed the north block: 19 mm at Home, 12 mm at Mill, 2 mm at River. Home and Mill flooded together."
- **Warnings:** a storm forecast whose footprint covers two or more fields in the same zone, and a dry field inside a wet week - each shown on the map, not just in text.
- **Never hide:** the distance used for the correlation, the fact that the footprint is an estimate, or which fields shared a cell.

- **In-dialog receipt:** a layout comparison ends with both layouts' risk bars, the correlation scale and distance used, and a plain sentence - "spread hedged flood risk, raised dry risk" - that stays until the player switches layout, instead of a one-off toast.

## Progression and unlocks

- **New player:** one field and a simple gauge; the map and storm overlay open when a second field is acquired.
- **Mid game:** the compare tool and the diversification planner unlock after the first storm that hits one field and misses another.
- **Later:** multi-zone layouts and a season-over-season exposure comparison appear when the farm spans more than one zone.

## Failure and recovery

- "Correlation is unavailable for this pair of fields." -> the compare card shows the distance and says the correlation is not published.
- "The planner needs at least two fields in different zones." -> the planner explains and offers to add a field.
- "The storm track is uncertain: the footprint is an estimate." -> the overlay keeps its dashed edge and the card gives the range if the engine publishes one.
- "This field has no gauge reading yet." -> the pin shows "no reading" rather than a zero.

## Workers and automation

- Work orders can target a field the storm is likely to miss; the map highlights them and the queue shows the weather dependency.
- The crew panel groups operators by zone so a storm-hit zone can be reassigned without moving the whole crew.

## Accessibility and comfort

- Keyboard path: Field desk -> Map -> pin -> gauge card -> planner, with focus order following field list order rather than map position.
- The storm core and fade edge use pattern as well as colour; field pins carry names, not just icons.
- Distances use km with one decimal; rain uses mm; the correlation chip always names its scale.
- Reduced motion: the storm overlay is static per day with an arrow for direction; map pans are instant.
- The map has a list view with the same data for players who cannot use a spatial view.

- At 360 px the map falls back to the list view by default and the planner's two mini-maps stack vertically with full-width risk bars; pins and layout choices remain 44 px targets.
- Axe clean with the map and planner open; each pin's accessible name starts with the field name ("Home field, 120 acres, 19 mm"), and the storm overlay's dashed edge is described as "estimated edge" in text.

## Player mental model and learnability

- **Prerequisites:** the student knows weather varies over space and that fields differ in soil and drainage.
- **Likely misconception:** that one farm has one weather. The storm footprint card sorts fields by distance and shows their mm, so the "one sky" assumption breaks with evidence.
- **First success:** finding two fields that got very different rain from the same storm, and seeing their distance explain it.
- **Teaching order:** field positions -> per-field gauges -> storm footprint -> shared-weather compare -> diversification planner -> recap.
- **Safe practice:** Practice mode with a fixed seed; layout tests are comparisons and never move a field.

## Usability risks

- **Diversification is assumed to always help** - prevention: the planner shows both flood and dry risk, since spread can help one and hurt the other; recovery: the exposure panel explains the season's actual result.
- **Correlation is read as causation** - prevention: the compare card says "shared weather, distance-decayed", not "one field flooded the other"; recovery: the storm footprint shows the cell.
- **A field average hides a dry field** - prevention: the exposure panel plots every field; recovery: the gauge card drills into one.
- **Trust risk:** a correlation number can look precise - prevention: it is labelled an estimate with its scale and the distance it used.

- **A missing gauge read as dry** - prevention: the pin says "no reading yet", never 0 mm; recovery: the gauge card lists the last reading date.
- **A correlation figure with no scale** - prevention: the chip always names the scale and the distance it used and says "estimate"; recovery: the footprint table shows the per-field mm behind it.

## Emotional experience and pacing

- **Before:** curiosity and a little unease as the cell forms.
- **During:** engagement while reading the footprint and testing layouts.
- **After:** either relief that the spread hedged, or an honest lesson that this storm hit the whole cluster.
- **Peak and ending:** the peak is the storm landing with the per-field table resolving; the ending is the exposure panel across the season. Remove the sense that weather is arbitrary: every field's number is attributed.

## Juice and feedback moments

- **Storm crosses the farm** (level 2): the cell footprint sweeps over the map and each pin's gauge ticks to its settled mm as it is passed; reduced motion: pins update in distance order with no sweep; sound: a rain swell that fades with distance, opt-in.
- **Layout comparison settles** (level 2): the two risk bars animate to their values and the better hedge is badge-marked; reduced motion: final bars and badge; sound: none.
- **Season exposure panel** (level 3): per-field dot clusters settle into their final positions with the farm mean drawn as a line; reduced motion: final plot; sound: a short wind bed, opt-in.

## Open questions

- What distance unit and ring spacing make correlation legible without turning the map into a diagram?
- Should the planner show risk as a probability, a range, or a plain "hedged / exposed" label?
- Do students read per-field dots better than a table of field averages?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The map shows each field's position, zone and distance before a layout decision.
- [ ] A storm card shows per-field rain sorted by distance from the cell centre.
- [ ] Two neighbouring fields can be compared and their shared-weather state shown.
- [ ] The diversification planner compares spread and concentrated layouts with both flood and dry risk.
- [ ] Any correlation or cell value the engine does not publish shows an unavailable state, not a guess.

- [ ] No raw tool name, JSON or field id appears on the map, gauge card or planner; fields are named with their hectares.
- [ ] Distance is in km with one decimal, rain in mm, and every correlation is labelled an estimate with its scale.
- [ ] The planner shows both flood and dry risk for both layouts before the player acts on it, and the comparison persists as a receipt.
- [ ] A field with no gauge reading shows "no reading", never 0 mm; an unpublished correlation says so.
- [ ] A test names the behaviour: two neighbouring fields under one cell receive different mm sorted by distance, and the list view matches the map.

## Core dependencies (out of scope)

- The convective cell draw, distance decay, correlation scale and per-field weather resolution are engine systems; the UI displays their output.
- Field locations and zone assignment come from the engine's field identity.
- Per-field yield and settlement from the rain each field received remain engine authority.
