# Burn-threshold farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/spatial/01-burn-threshold-farmer.md`. Focus: the Guided Farm experience of trusting a burn warning on the farm map, cell by cell.

## Player fantasy

You walk a sprayed field at dusk and read the burn yourself: which rows took too much, which rows were never touched, and whether the damage matches what a whole-field pass would have done. The map is the witness - a half-field pass at double strength must never hide its scorch inside an average.

## Goals

- **See the truth at the right scale**: per-cell nutrient and spray state when the season simulates cells, and a clearly labelled whole-field value when it does not.
- **Feel the locality of burn**: a half-field pass at double rate burns the worked half, and unworked cells contribute nothing to that severity.
- **Match the legacy result**: at the same total product, the worked cells burn as severely as they would under a whole-field pass.
- **Know when the mechanic is live**: the player can tell a real burn from a preview, and a simulated cell from a fallback number.
- **Settle the damage**: burned cells visibly reduce quality, yield or farm value in the same season, not in a footnote.
- **Explain the ruleset**: why zone and cell views are unavailable in a Standard season, without pretending they exist.
- **Leave evidence**: a season report that says pass, fail or unavailable for each part of the guarantee.

## Where it appears

- **Guided Farm:** the Farm map's Burn layer, the field card's nutrient and spray rows, the spray/fertilize dialog with its coverage brush and burn-risk meter, the morning journal entry after a pass, and the Season report's Spatial evidence card.
- **Manual:** the fertilize and spray work-order forms with a coverage-mask picker and the field status read.
- **AI cockpit:** the job view lists the application call, the worked fraction it sent and the burn flags that came back.

## Core loop

1. **Notice** the field card: nutrient bars, a spray shield and a burn badge - or a "Whole-field only" note when the season is Standard.
2. **Choose** "Spray half the field at 2x" from the field's guided verbs, or paint the mask yourself.
3. **Confirm** after the dialog shows worked acres, rate, projected burned cells and cost, each estimate clearly labelled.
4. **See** the map scorch only the worked strip; read the journal line with cells worked, cells burned and the quality delta.
5. **Plan** the next step: rest the field, switch product, or open the Season report to compare against the whole-field result.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open the Burn layer | Farm map > Layers | Field | Cell burn overlay, legend and a fallback note when per-cell data is unavailable |
| Paint a half-field pass | Field card > Spray | Coverage brush, product, rate | A preview mask with worked acres and rate |
| Compare with whole-field | Application dialog > Compare | Same total rate | Side-by-side burn severity for half-field and whole-field passes |
| Confirm the pass | Application dialog > Apply | Crew, time | A committed work order and a cost line |
| Read the burn receipt | Journal or field card | - | Burned cells, quality delta and next-day notes |
| Open Spatial evidence | Season report > Spatial evidence | Season | Pass, fail or unavailable per guarantee, with links to evidence |
| Match the total rate | Comparison drawer | Half-field rate | The whole-field column recalculates to the same total product, and both burn estimates update together |
| Choose the product | Application dialog | Product | A picker of products on hand with stock and unit labels, never a free-text product id |

## Screens and panels

- **Field card nutrition row:** N, P and K bars with the burn floor drawn as a notch and a text label when a value sits at the limit.
- **Burn layer:** cells shaded by severity with a hatch pattern for burned cells; unworked cells stay neutral and are never shaded as if burned.
- **Coverage brush:** a worked-fraction readout and the rate, plus a "2x on half" preset that keeps the total product equal.
- **Comparison drawer:** two columns, "Half-field at 2x" and "Whole field at 1x", with the same total product and a per-column burn severity.
- **Ruleset notice:** "Zones and cells are simulated in Realism seasons. Standard seasons show whole-field values." with a link to season setup.
- **Spatial evidence card:** rows for threshold parity, partial coverage, live application and settlement, each pass, fail or unavailable with an evidence link.
- **Empty state:** "No spray or fertilizer pass yet. The burn layer appears after your first application."

## Feedback and consequences

- **Before commitment:** the preview names covered acres, rate, product amount, projected burned cells and cost; projected burn is marked as an estimate.
- **After commitment:** a journal line such as "Sprayed 12 of 24 acres at 2x. 8 cells at the burn floor, 3 burned. Field quality -2.1."
- **Warnings:** "This pass spends the whole product budget on half the field" and "Standard season: per-cell burn is not simulated."
- **Never hide:** when burn data is unavailable, say "unavailable" with the reason; never show zero burn as if it were measured.
- **Deal before commitment:** the Apply footer shows cost, cash after, worked acres and the burn estimate in one block, and Apply stays disabled until the mask has at least one cell.
- **In-dialog receipt:** after Apply the dialog keeps the receipt - cells worked, cells burned, quality delta and cost - with "Do another pass" and "Close", instead of closing into a toast.

## Progression and unlocks

- **New player:** whole-field nutrient bars; burn appears as a simple warning icon with a tooltip.
- **Mid game:** the coverage brush and the half-field comparison unlock after the first spray.
- **Later:** the Burn layer, the comparison drawer and the Spatial evidence card, plus a practice comparison on a practice field.

## Failure and recovery

- "The spray pass could not be applied: this field is locked for the day." -> wait for the next day or choose another field.
- "No per-cell burn data for this season." -> switch to a Realism season, or read the whole-field value.
- "The comparison needs the same total rate." -> the dialog offers "Match total rate" and updates both columns.
- "This result looks different from the whole-field pass." -> keep the receipt and file it as a finding; do not retry blindly.

## Workers and automation

A crew applies the pass, and the crew card shows the mask they will walk and the time it takes. Auto-repeat reuses the last mask and rate but never changes either without showing the change. The burn receipt stays in the field's history so a later crew cannot erase what an earlier one did.

## Accessibility and comfort

- Burn severity uses color, a hatch pattern and a word ("light", "heavy"), never color alone.
- The coverage brush is keyboard-operable: arrow keys move, shift extends, and the worked acres are announced.
- Numbers carry units: product per acre, acres to one decimal, burned cells as integers; estimates have a dotted underline and an "estimate" label.
- Reduced motion turns ember pulses into a static hatch; sound is opt-in and never the only channel.
- "Burn" is explained on first use as "too much product in one spot".
- At 360 px the burn legend, comparison columns and receipt stack in one column with no horizontal overflow, and the brush and rate controls stay 44 px targets.
- Axe is clean (no serious/critical) with the application dialog open, and each control's accessible name matches its visible label ("Rate", "Worked acres"), not an engine argument name.

## Player mental model and learnability

- **Prerequisites:** the student knows fertilizer helps up to a point, that more is not always better, and that a field has parts.
- **Likely misconception:** "Half the field at double rate is the same as the whole field." The correction is the comparison drawer: same total product, but the worked half can burn while the other half is untouched.
- **First success:** painting a half-field mask and watching only that half darken in the preview.
- **Teaching order:** see the whole-field warning, paint a mask, compare half against whole, read the receipt, open the evidence.
- **Safe practice:** a practice season with a small field; a pass can be cancelled before the day closes.

## Usability risks

- **The player reads an average and misses local burn** - prevention: the map shows burned cells and a count, not just a field average; recovery: open the Burn layer and the receipt.
- **The player assumes Standard shows cells** - prevention: the field card says "whole-field only" and links to ruleset help; recovery: switch to Realism or read the scalar value.
- **Trust risk: a green burn badge while cells are burned** - prevention: the badge derives from the worst cell and shows the count; recovery: the evidence card lists the disagreement.
- **The player compares passes with different total rates** - prevention: Compare offers "Match total rate"; recovery: reset the dialog.
- **Apply is disabled with no visible reason** - prevention: the reason sits beside the button ("paint at least one cell", "crew busy today"); recovery: the reason links to the control that fixes it.
- **A missing burn reading reads as zero burn** - prevention: the same slot says "unavailable" with its reason; recovery: switch seasons or read the whole-field value.

## Emotional experience and pacing

- **Before:** caution - "I want to feed this field without hurting it."
- **During:** focus, painting the mask and watching the risk meter.
- **After:** relief when the burn matches expectation; healthy suspicion when it does not.
- **Peak and ending:** the side-by-side comparison is the peak; the ending is a receipt that confirms parity or becomes a filed finding. Remove the feeling that the numbers are decorative.

## Juice and feedback moments

- **Mask painted** (level 1): cells tint under the brush; reduced motion: instant tint; sound: a soft brush tick.
- **Burn appears** (level 2): ember-orange cells pulse once with a count; reduced motion: static hatch and count; sound: dry crackle, opt-in.
- **Comparison settles** (level 2): both columns stamp "match" or "differs"; reduced motion: static stamp; sound: one comparison tone.
- **Evidence card passes** (level 3): a milestone seal when every row passes; reduced motion: static seal; sound: a quiet completion chime.

## Open questions

- Should a student see the burn threshold values, or only the words "at the limit"?
- Is the half-versus-whole comparison a teaching moment or too technical for a first season?
- How much burn history should the map keep before it becomes noise?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The Burn layer shades worked cells only; unworked cells are never shown as burned.
- [ ] A half-field pass at double rate shows the same burn severity on worked cells as a whole-field pass at the same total rate, or an honest unavailable state explains why not.
- [ ] Standard seasons show whole-field values with a visible reason, never a fake cell grid.
- [ ] Burned cells produce a downstream quality or value delta in the same season.
- [ ] The Spatial evidence rows are pass, fail or unavailable, each linked to its evidence.
- [ ] The comparison refuses unequal total rates or explains the difference.
- [ ] No raw tool name, JSON or id (field id, product id, mask id) appears on the burn layer, the dialog or the receipt; ids live only in a details disclosure.
- [ ] Every number in the dialog is bounded and unit-labelled (rate per acre, acres to one decimal, burned cells as integers, cost in dollars), and the rate defaults to the last used value.
- [ ] The deal block (cost, cash after, worked acres, projected burn) is visible before Apply, and the dialog ends in a receipt stage with "Do another pass".
- [ ] At 360 px the dialog and the comparison drawer have no horizontal overflow, and axe reports no serious/critical violations with the dialog open.
- [ ] A test names the behaviour: a half-field mask at 2x produces a burn receipt whose worked-cell severity matches a whole-field pass at the same total product.

## Core dependencies (out of scope)

- Per-cell burn thresholds, coverage measurement and the zone/cell gating are engine-owned; the UI displays them and never recomputes burn.
- The legacy whole-field scalar path remains the authority for Standard seasons.
- If the engine does not publish a per-cell value, the UI shows an honest unavailable state rather than an estimate.
