# Partial-coverage application farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/spatial/02-partial-coverage-application-farmer.md`. Focus: the Guided Farm experience of treating half a field on purpose and seeing exactly where the product landed.

## Player fantasy

You are the careful farmer who feeds only the weak rows, keeps the product out of the creek buffer, and watches the pests move to the neighbour instead of vanishing. The farm map becomes an honest coverage drawing: worked cells, protected cells and drifted cells are all visible before you commit.

## Goals

- **See before you paint**: coverage masks, zone acreage and setback geometry are readable before a half-field pass is requested.
- **Carry the mask through**: the worked cells you painted are the cells that receive product; the mask is never silently discarded.
- **Feed locally**: a half-field pass at double rate raises N, P and K only in the worked zones and burns locally.
- **Respect buffers**: manure and spray keep out of setbacks even when the pass is partial.
- **Keep damage local**: over-spray burns only the over-sprayed zone, and pest pressure moves to a named neighbour rather than disappearing.
- **Let weather matter**: wind and hail shift which cells receive the spray, and the shift is shown as a forecast and then as an actual.
- **Leave evidence**: a season report with pass, fail or unavailable for coverage, deposits, buffers, spray and weather.

## Where it appears

- **Guided Farm:** the Farm map's Coverage mask, Buffer hatch and Drift arrow layers; the application dialog with rate and mask; zone cards; the application receipt in the journal; and the Season report's Partial-coverage evidence card.
- **Manual:** the fertilize, manure and spray forms with a mask picker and buffer toggle, plus the field status read.
- **AI cockpit:** the job view shows the mask sent, the worked fraction, blocked buffer cells, pest deltas and any rejected call.

## Core loop

1. **Notice** the field card: a weak strip, a creek buffer and a pest badge on the neighbouring zone.
2. **Choose** "Feed the weak rows" - a half-field preset at 2x rate - or paint the mask yourself.
3. **Confirm** after the preview shows worked acres, blocked buffer acres, projected gain per zone, projected burn, drift direction and cost.
4. **See** only the worked strip gain product; the buffer stays unshaded; the pest badge appears in the neighbour zone.
5. **Plan** the follow-up: spray the moved pests, rest the field, or open the evidence card.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Paint a coverage mask | Farm map > Apply | Brush, field | Worked cells outlined with a worked-fraction readout |
| Toggle the buffer overlay | Farm map > Layers | Field | Protected cells hatched with a distance label |
| Set the rate multiplier | Application dialog | Product rate | Total product and local rate shown together |
| Compare worked and unworked | Application dialog > Preview | Mask | Per-zone nutrient, burn and pest projections |
| Confirm the pass | Application dialog > Apply | Crew, time | A committed work order and a cost line |
| Read the application receipt | Journal or field card | - | Worked acres, blocked acres, burned cells and pest movement |
| Open Partial-coverage evidence | Season report > Partial-coverage evidence | Season | Pass, fail or unavailable per guarantee |
| Pick the product and rate | Application dialog | Product, rate | A product picker with on-hand stock and unit labels; the rate is a bounded stepper with a per-acre default and a "same total" readout |

## Screens and panels

- **Coverage mask layer:** worked cells outlined, unworked cells neutral, and a worked-fraction readout that matches the receipt.
- **Buffer hatch:** protected cells cross-hatched with a "buffer" label and the setback distance in metres.
- **Rate card:** product per acre, total product and the plain sentence "2x on 50% spends the same total as 1x on 100%, but concentrates it".
- **Drift card:** downwind direction, the cells likely to receive drift, and an "estimate" label that changes to "actual" after the pass.
- **Zone summary:** each zone's acreage, worked acres, nutrient delta and burn count side by side.
- **Pest movement card:** from zone to zone, with a count and a "neighbour" note rather than a disappearing badge.
- **Weather strip:** today's wind and hail, with "hail day: spray outcome may differ" when relevant.
- **Evidence card:** coverage truth, local deposit, buffers, spray and pests, weather, and settlement rows.

## Feedback and consequences

- **Before commitment:** the preview lists worked acres, blocked acres, projected local nutrient and burn, expected pest movement and cost.
- **After commitment:** a journal line such as "Fed 10 of 20 acres at 2x. Buffer blocked 1.2 acres. 4 cells burned. Pests moved to Zone B: +12."
- **Warnings:** "Wind is toward Zone C - drift may reach two rows" and "This mask includes cells inside the creek buffer."
- **Never hide:** blocked buffer cells or unworked cells; a whole-field average is never substituted for the local result.
- **Deal before commitment:** the Apply footer shows cost, cash after, worked and blocked acres, and the burn and pest estimates in one block; the pass cannot commit with an empty mask.
- **In-dialog receipt:** after Apply the dialog keeps the receipt - worked acres, blocked acres, burned cells, pest movement and cost - with "Do another" and "Close", instead of a toast.

## Progression and unlocks

- **New player:** whole-field fertilize with the buffer shown as a fence icon.
- **Mid game:** the mask brush, the buffer toggle and the rate multiplier.
- **Later:** the drift forecast, the pest movement card and the evidence card, with a practice field for comparison.

## Failure and recovery

- "That pass would apply product inside the creek buffer." -> the dialog clips the mask or asks you to redraw it.
- "No coverage mask was received; the pass would have been whole-field." -> cancel and retry; never apply silently.
- "Zone B has no nutrient reading yet." -> show unavailable until the next day close.
- "The spray drifted farther than forecast." -> keep the receipt and file it as a finding; the next plan can use the actual.

## Workers and automation

A crew walks the painted mask, and the crew card shows the mask preview and any buffer detour. Auto-repeat reuses the mask but never expands it, and a crew that cannot finish the mask leaves the remainder visible on the map instead of claiming full coverage.

## Accessibility and comfort

- Mask and buffer use pattern plus label plus color, never tint alone.
- Keyboard painting: arrows move the brush, shift extends, B toggles the buffer overlay and plus/minus changes the rate.
- Units are acres, product units and ppm; the worked fraction is a percentage with the underlying acres available.
- Reduced motion freezes the drift arrow and turns spray particles into a static outline; sound is opt-in.
- "Buffer" is explained as "the protected strip near water" on first use.
- At 360 px the mask tools, rate card and receipt stack in one column with no horizontal overflow, and the brush, buffer toggle and rate buttons meet 44 px targets.
- Axe is clean with the application dialog open, and the brush's accessible name includes the worked fraction and rate ("Brush, 10 of 20 acres, 2x").

## Player mental model and learnability

- **Prerequisites:** the student knows a field is not uniform and that some areas are protected.
- **Likely misconception:** "Half at 2x equals whole at 1x." The correction is the rate card: the total is the same, but the worked half gets double and can burn.
- **First success:** painting a mask and seeing the buffer refuse the paint.
- **Teaching order:** paint a mask, meet the buffer, set the rate, read the receipt, follow the pest movement.
- **Safe practice:** a practice field; the pass can be cancelled before commit and the mask is not saved unless confirmed.

## Usability risks

- **A whole-field average hides a local burn** - prevention: the receipt reports per zone and the map shows burned cells; recovery: open the Burn layer.
- **The player assumes the buffer was spread** - prevention: blocked acres appear before and after; recovery: re-read the receipt.
- **Trust risk: the pest badge drops without a source** - prevention: the pest movement card names both zones and the count; recovery: inspect the zones.
- **Drift is a surprise** - prevention: the drift forecast is labelled as an estimate; recovery: the receipt lists the actual cells.
- **The rate stepper accepts a value past the safe band** - prevention: the field clamps on blur and shows the allowed range with units; recovery: "Reset rate" restores the default.
- **A blocked buffer cell is invisible until commit** - prevention: blocked acres are counted beside Apply; recovery: the dialog clips the mask or offers a redraw.

## Emotional experience and pacing

- **Before:** care for the land and the creek.
- **During:** precision - small, deliberate decisions about where the product goes.
- **After:** satisfaction when only the weak rows changed; alertness when pests move.
- **Peak and ending:** the receipt reconciling worked, blocked and burned is the peak; the ending is a field healthier where it needed it. Remove the feeling that the map is decorative.

## Juice and feedback moments

- **Mask snaps** (level 1): cells click into the mask; reduced motion: instant; sound: a soft click.
- **Buffer refuses** (level 1): the hatch flashes once with a "protected" label; reduced motion: label only; sound: none.
- **Receipt reconciles** (level 2): worked, blocked and burned tiles stack into a balanced line; reduced motion: static; sound: one settling note.
- **Pests move** (level 2): a small arrow runs between zones; reduced motion: static badge; sound: a low warning, opt-in.

## Open questions

- Should drift be shown as a forecast before the pass or only as an actual afterwards?
- How much pest ecology can a student understand without a lesson?
- Is a half-field preset the right first teaching, or should free painting come first?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Only worked cells gain product; buffer cells never gain product on a partial pass.
- [ ] The worked fraction, not the whole field, is the denominator shown in the receipt.
- [ ] Over-rate spray damage appears only in over-sprayed zones.
- [ ] Pest pressure moves to a named neighbour zone rather than disappearing.
- [ ] Weather drift is labelled an estimate before the pass and listed as actual cells after it.
- [ ] The evidence card has pass, fail or unavailable rows for coverage, deposits, buffers, spray and pests, and weather.
- [ ] The product comes from a picker of what is on hand, and the rate is clamped to its band with the unit ("per acre") always visible.
- [ ] The deal (cost, cash after, worked and blocked acres, burn and pest estimates) is visible before Apply, and the dialog ends in a receipt.
- [ ] No mask id, zone id or product id appears on the map, the rate card or the receipt; ids live in a details disclosure.
- [ ] At 360 px there is no horizontal overflow, every control is a 44 px target, and axe is clean with the dialog open.
- [ ] A test names the behaviour: keyboard painting updates the worked fraction, and a mask that touches the creek buffer still applies product only to worked cells.

## Core dependencies (out of scope)

- Coverage rasterization, buffer masks, pest spread and drift are engine-owned; the UI displays their results.
- Weather values and the hail swath are engine-owned; the UI never invents a forecast.
- Any value the engine does not publish keeps an honest unavailable state instead of an estimate.
