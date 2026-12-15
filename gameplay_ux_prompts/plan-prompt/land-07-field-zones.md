# Field zones - gameplay UX prompt

> Adapted from `prompts/plan-prompt/land-07-field-zones.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You stop seeing a field as one flat rectangle and start seeing it as a neighbourhood: a wet corner, a sandy ridge, a rich hollow. You split it into management zones - up to six - and treat each one like it deserves: its own seed rate, its own spray day, its own harvest slice. Precision farming that finally looks like farming.

## Goals

- Make zones visible everywhere: on the map, on the field card and in work orders.
- Let the player create zones from soil samples or draw them by hand, bounded to 1-6 zones whose acres add up to the field.
- Show each zone's soil and yield potential in a readable band, not a raw number.
- Allow zone-scoped planting, spraying and harvesting without silently turning into a whole-field order.
- Keep a heterogeneous field honest: the rollup must expose the lagging zone, not average it away.
- Explain blocked zone work in plain language (spray interval, re-entry, plant-back, buffer).
- Persist zones, zone soil and zone history across seasons.

## Where it appears

- **Guided Farm:** a "Zones" tab on every field detail; a zone overlay on the farm map; a zone briefing card in the inbox when something differs; zone chips on the field card.
- **Manual:** More Tools index > Fields (create zones, edit zones, plant/spray/harvest by zone); the schema-driven zone form with a field picker and a zone picker; the Records directory field entry.
- **AI cockpit:** a zone briefing view showing each zone's stage, soil and next action, and the model's zone-scoped calls.

## Core loop

1. **Notice** a zone alert: "Zone 3 is drying slower than the rest of the field."
2. **Open** the zone board and compare zones side by side.
3. **Choose** one or several zones and an action - plant, spray, harvest.
4. **Commit** the zone-scoped work order after a preview of acres, seed, cost and blocks.
5. **See** the per-zone result in the journal - and the field rollup that still shows the outlier.
6. **Next season:** zone histories carry forward and inform the next plan.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Create zones from samples | Zones tab > From samples | Sample points | 1-6 zones with soil and acres |
| Draw or edit zones | Zones tab > Edit | Shapes, yield potential | Bounded zone set; acres must match |
| Set yield potential | Zone editor | 0-200% | Zone potential saved and shown |
| Plant a zone | Zone board > Plant | Zone, crop, seed | Zone-scoped planting order |
| Spray a zone | Zone board > Spray | Zone, product | Blocked zones refused with a reason |
| Harvest a zone | Zone board > Harvest | Zone | Per-zone lot and history entry |
| View zone history | Zone board > History | Zone | Past crops and outcomes |

- **Yield potential:** a 0-200% bounded number with a percentage unit and a band word (`Excellent`, `Good`, `Fair`, `Poor`) beside it; the slider and the number stay in sync.
- **Acres:** the zone editor's acre counter is read-only arithmetic from the shapes, with the field total and the gap shown in `ac` to one decimal; a manual acres entry is not offered where the shapes decide it.
- **Zone and field pickers:** the zone form picks the field by name and acres and the zone by name and band, never by id; zone-scoped orders require an explicit zone selection with no silent `all zones` default.

## Screens and panels

- **Zone board:** one row or card per zone with a name, acres, soil texture, a yield-potential bar with a band label ("Excellent / Good / Fair / Poor"), current crop and stage, moisture and trafficability, and an alert chip.
- **Zone editor:** the field map with draggable zone shapes and a simple table underneath; a live acre counter against the field total; the zone count against 1-6; a yield-potential slider per zone; a "Reset to samples" option.
- **Zone briefing:** per-zone stage, next action, weather and the next enabling tool.
- **Heterogeneous rollup:** "Field average 82% - but Zone 3 is at 41%. Inspect Zone 3." with a link.
- **Work-order preview:** zone chips, total acres, seed or product, estimated cost, and any blocked zone with its reason.
- **Empty state:** "This field has no zones yet. Create them from a soil sample or draw them by hand."

## Feedback and consequences

- **Before commitment:** acre total versus field total, zone count, per-zone expected yield, spray blocks, and the cost per zone.
- **After commitment:** one journal line per zone, with the field total beneath it.
- **Warnings:** zones exceed the field, fewer than one or more than six, a zone with zero acres, a blocked spray, a zone that has no soil record.
- **Rollup honesty:** a zone that failed or lagged is always named in the field summary; it is never folded into an average without a flag.

- **In-dialog receipt:** a zone-scoped order ends in a receipt listing each zone's acres, seed or product and cost, with the field total and per-zone journal links; the zone editor ends with a saved-set receipt (zones, acres, count).
- **Deal before commitment:** the work-order preview shows zone chips, total acres, seed or product, cost per zone and every blocked zone with its reason before `Commit`.
- **Estimate honesty:** expected yield per zone is labelled `est.` from the band, while the rollup's actual figure is the settled number and names its lagging zone.

## Progression and unlocks

- Unlocks with the first soil test or on a field large enough to be worth splitting.
- Tutorial chain: view a sample-based zone set -> edit one boundary -> plant one zone -> harvest one zone.
- Later: hand-drawn zones, per-zone irrigation, zone history comparison across seasons, and multi-field zone templates.

## Failure and recovery

- "Zones cover 38.4 of 40.0 acres. Adjust the shapes to match the field." -> the acre counter highlights the gap.
- "A field can have 1-6 zones. Merge two zones before adding another."
- "Zone 2 is under a 14-day spray interval; the earliest harvest is Aug 3." -> "View the interval".
- "This nozzle has a buffer near the creek; Zone 1 is inside it." -> "Choose another product or zone".
- "The zone plan was not saved. The field is unchanged." -> the editor stays open with the draft.

## Workers and automation

- Zone work orders bind a machine and crew per zone; the crew panel shows each zone task and its status.
- The irrigation controller can be linked to specific zones from the zone card.
- AI mode: the cockpit shows the model reading the zone briefing and choosing zone slices; the player can compare that with their own plan.

## Accessibility and comfort

- Zones use labels and patterns as well as color.
- The map overlay has a keyboard-editable table alternative; dragging is never required.
- Yield potential is announced as a number with a band word.
- The zone board is a real table with headers and captions.
- Reduced motion removes the map hover animation.
- Focus moves from the field card to the zone board and back.

- Keyboard path: field card -> Zones tab -> zone board row -> zone editor table -> action dialog -> preview -> receipt, returning focus to the row; drawing shapes is never required.
- At 360 px the zone board rows become stacked cards and the editor table scrolls within its own labelled region, never the page; yield sliders keep a 44 px thumb with a numeric twin, axe is clean for serious/critical, and each zone row's accessible name includes its band word, not only its colour or pattern.

## Player mental model and learnability

- **Prerequisites:** the student knows a field can vary across its acres and that orders are normally whole-field.
- **Likely misconception:** zones are cosmetic overlays. The zone board must show that a zone-scoped order changes acres, seed, cost and blocks, and the rollup must name the lagging zone.
- **First success:** create zones from samples, plant one zone, and see a per-zone journal line with the field total beneath it.
- **Teaching order:** view a sample-based zone set, edit one boundary, plant one zone, harvest one zone, read the rollup.
- **Safe practice:** the zone editor validates count and acre total before anything is saved.

## Usability risks

- **Saving zones whose acres do not match the field** - prevention: a live acre counter against the field total and a 1-6 count; recovery: the counter highlights the gap and the draft stays open.
- **A zone order silently becoming whole-field** - prevention: the work-order preview shows zone chips and total acres; recovery: the review requires an explicit whole-field choice.
- **A blocked zone spray with no reason** - prevention: the blocked zone names the interval, re-entry, plant-back or buffer; recovery: the preview shows the next valid date or another product.
- **Reading a zone average as every zone's state** - prevention: the rollup names the lagging zone and each row shows its own band; recovery: the link opens that zone's history.
- **A zone with no soil record read as healthy** - prevention: the row says `no soil record` with a sampling action instead of an empty bar; recovery: planting warns or offers a sample before it proceeds.
- **A yield-potential slider changed without saving** - prevention: the editor shows a dirty state and `Save` with the count and acres summary; recovery: leaving prompts `Discard changes?` and the draft is kept on refusal.

## Emotional experience and pacing

- **Before:** the field looks flat and simple.
- **During:** discovery and precision - reshaping the field into a neighbourhood.
- **After:** a sense of control when each zone gets what it needs.
- **Peak and ending:** the first per-zone harvest is the peak; the field rollup that names the outlier is the honest ending.

## Juice and feedback moments

- **Zone created** (level 2): the zone card appears with acres and a band label; reduced motion: instant card; sound: none.
- **Zone order committed** (level 2): per-zone journal lines post with the field total below; reduced motion: instant lines; sound: none.
- **Rollup flags a lagging zone** (level 1): the field summary names Zone 3 and links to it; reduced motion: same; sound: none.

## Open questions

- Should yield potential be player-set, sample-derived, or both, and which wins when they disagree?
- How many zones are useful before management becomes fiddly - is six too many?
- Should a zone with no soil record block planting, or only warn?

## Acceptance criteria

- [ ] A student can create, edit and use zones without reading JSON or a tool name.
- [ ] The zone count and acre total are validated before the plan is saved.
- [ ] Each zone shows its soil, yield potential and current state.
- [ ] A zone-scoped order never becomes a whole-field order without an explicit choice.
- [ ] A blocked zone spray names the reason and the next valid date or zone.
- [ ] The field rollup names any lagging zone instead of hiding it in an average.
- [ ] Zone histories survive into the next season.
- [ ] Zones are readable by keyboard and screen reader.
- [ ] The zone editor and zone orders share one shell, and no tool name, JSON or raw zone id appears where a zone name works.
- [ ] Yield potential is a bounded 0-200% control with a band word, and the acre counter shows the field total and the gap.
- [ ] Zone orders end in a receipt with the field total, and expected yield is labelled `est.` beside the settled rollup.
- [ ] 360 px has no horizontal overflow, axe is clean for serious/critical, and a test names "a zone-scoped order never silently becomes a whole-field order".

## Core dependencies (out of scope)

- Soil sampling, zone soil derivation, yield-potential effect on harvest and zone NAV are engine models.
- Spatial realism gating (`realism_v1`) and the bit-identical `standard` path are engine rules.
- Per-zone weather and microclimate come from the weather system; the UI displays them.
