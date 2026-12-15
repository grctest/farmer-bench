# Flower field zones - gameplay UX prompt

> Adapted from `prompts/plan-prompt/land-09-flower-field-zones.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Your flower field is not one field - it is a patchwork of zones that bloom at different times. You walk the rows, cut zone by zone, and every bunch you tie gets a tag that says exactly where it came from and what grade it earned. Four cuts later you have a season of flower lots, and no zone ever borrowed another zone's good name.

## Goals

- Make repeat-cut flowers a zone-by-zone rhythm: cut_flowers and sunflower_flowers each advance through four cuts.
- Keep one cut counter per zone (1-4) and show the parity rule: zones advance together, or the player records an explicit skip.
- Measure flowers in bunches and stems - never bushels, moisture or test weight.
- Mint a unique lot for every zone and cut, with a florist grade (a / b / c / cull) derived from that zone's stems.
- Preserve heterogeneity: a lagging or failed zone stays visible in the field view.
- Carry zone flower history into the next season so rotation memory is real.
- Teach the full cycle: plant, grow, cut, grade, sell, repeat.

## Where it appears

- **Guided Farm:** a flower field card with a "Cut board"; per-zone bloom chips; a cooler and grader card; bunch-lot cards in the inbox after each cut.
- **Manual:** More Tools index > Fields > Zones (plant, cut, grade) and > Sales (sell a bunch lot); zone and lot pickers in the action dialog.
- **AI cockpit:** a per-zone cut trace showing GDD, cut counter, weather gate, minted lot and grade.

## Core loop

1. **Notice** zones approaching bloom on the cut board.
2. **Check** each zone: stage, cut counter, weather (rain, frost, heat) and trafficability.
3. **Cut** ready zones, keeping the four-cut parity rule.
4. **Grade** the stems into a bunch lot with a unique ID.
5. **Sell** the lot at the grade it earned, or store it in the cooler.
6. **Repeat** for cuts 2-4, then read the season summary and plan next year's rotation.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Plant flowers by zone | Zone board > Plant | Zone, crop, seed lot | Zone stand with crop identity |
| Inspect growth | Zone board row | Zone | GDD progress, stage, days to bloom |
| Cut a zone | Zone board > Cut | Zone, cutter, crew | Stems cut; zone cut counter +1 |
| Grade and mint lot | Cut result > Grade | Stems, grade | Unique bunch lot tied to zone and cut |
| Sell bunch lot | Lot card > Sell | Buyer, quantity | Proceeds at the earned grade |
| Record a zone skip | Cut board > Parity | Zone, reason | Documented skip; parity unblocked |
| View zone history | Zone board > History | Zone | Past cuts, grades and crops |

- **Cut and grade inputs:** stems are a bounded whole number from the cut result, the grade is a picker (`a`, `b`, `c`, `cull` with words), and the minted lot id is generated and shown read-only - never typed by the player.
- **Buyer and quantity:** the sale form picks the buyer by name and takes a bounded quantity in bunches against the lot's stems, with the grade badge beside it.
- **Zone picker:** cut orders pick zones by name and pips, multi-select, with the parity state shown per zone; the cutter and crew are pickers with availability reasons.

## Screens and panels

- **Cut board:** one row per zone: zone name, acres, stage, cut counter as numbered pips (1-4), stems ready, weather gate (OK / rain / frozen / heat), last grade, next action.
- **Lot list:** lot ID (for example "FLW-Z3-C2"), zone, cut number, grade badge, stems, value and cooler location; filter by zone or grade.
- **Parity banner:** "Zone 4 has not made cut 2. Cuts 3-4 are paused until it catches up, or record a skip."
- **Heterogeneity strip:** per-zone mini-cards side by side; the field total is shown underneath with a note on how it was combined.
- **Cooler card:** capacity in bunches, temperature, days held, grade degradation.
- **Season summary:** stems by zone and cut, grade mix, revenue, costs, and the rotation note for next year.
- **Empty state:** "No flower zones yet. Create zones on a flower field, then plant cut flowers or sunflowers."

## Feedback and consequences

- **Before cutting:** expected stems, grade range, cooler space and labour.
- **After cutting:** "Zone 3, cut 2: 1,240 stems, grade b - lot FLW-Z3-C2 minted."
- **Warnings:** zone not at bloom, cut counter already at 4, zone wet or frozen, cooler full, duplicate lot, parity paused.
- **Grade honesty:** every bunch lot shows the zone and cut that produced it; a cull in one zone can never be relabelled as another zone's grade a.
- **Units:** bunches and stems everywhere, with a hover explanation - the bushel cap and moisture test never appear on a flower lot.

- **In-dialog receipt:** a cut and grade ends in a receipt - `Zone 3, cut 2: 1,240 stems, grade b - lot FLW-Z3-C2 minted` - with the cooler location and a `Sell now` or `Cut another zone` choice; a sale ends with the settled proceeds at the earned grade.
- **Deal before commitment:** the cut preview shows expected stems, grade range, cooler space and labour, with the value labelled `estimate` until grading mints the lot.
- **Parity honesty:** the parity banner states which zone is behind and what is paused, and `Record a skip` requires a reason before the later cuts unlock.

## Progression and unlocks

- Unlocks with the first flower field.
- Tutorial chain: create zones -> plant two zones -> cut one zone -> grade -> sell -> second cut.
- Later: four-cut seasons, multiple flower crops, cooler management, per-zone fertilizer and the rotation plan.

## Failure and recovery

- "Zone 2 is not at bloom yet (GDD 640 of 900)." -> "View growth".
- "This zone has already made all four cuts." -> "View history" or "Remove the stand".
- "Zone 3 is frozen; the cut is refused." -> "Cut another zone" or "Wait for the forecast".
- "A duplicate lot ID was refused; nothing was minted."
- "The cooler is full; the cut cannot be stored." -> "Sell now" or "Expand the cooler".
- Every rejection is specific, leaves the zone unchanged and names the next valid action.

## Workers and automation

- Each zone cut is a work order that binds a flower cutter and a crew; the crew panel shows per-zone cuts and their status.
- The cut board can fan out a cut plan across zones, but the player approves the parity rule.
- AI mode: the cockpit shows the model's zone choices, cut calls, lot grades and sales in order.

## Accessibility and comfort

- Cut counters are numbers with pips, not color alone.
- Grades are letter plus word ("b - good"), with an icon.
- The zone board is a real table with headers; the map overlay is optional.
- Keyboard path: field -> cut board -> zone row -> action dialog; focus returns to the row.
- Reduced motion stops the bloom pulse.
- Bunch and stem counts use tabular figures.

- At 360 px the cut board rows and the lot list stack as cards with no horizontal overflow, cut and sale buttons keep 44 px targets, and the parity banner stays above the fold rather than in a scrolled table header.
- Axe reports no serious/critical violations on the cut board, the grade form and the lot list; the cut-counter pips expose `cut 2 of 4` as text in the accessible name, and the grade badge reads `b - good`, not the letter alone.

## Player mental model and learnability

- **Prerequisites:** the student can read a field card (zone, acres, stage) and knows flowers are cut repeatedly and sold in bunches and stems, not bushels.
- **Likely misconception:** one field means one cut. The cut board shows four numbered pips per zone so a student sees each zone is cut up to four times.
- **First success:** plant two zones, cut the first zone at bloom, and watch lot FLW-Z1-C1 appear in the lot list with its grade badge.
- **Teaching order:** zones, bloom and the weather gate, cutting, grading and lot minting, parity, the cooler, then selling by grade.
- **Safe practice:** a starter flower field keeps the first cut low-stakes, and a refused cut leaves the zone and the lot list unchanged.

## Usability risks

- **Cutting a zone that is not at bloom** - prevention: the cut action is disabled with "GDD 640 of 900" beside it; recovery: the row offers "View growth" and nothing changes.
- **Reading one zone's grade as the field's grade** - prevention: every lot card names its zone and cut; recovery: the heterogeneity strip shows each zone's last grade side by side.
- **Forgetting the parity rule** - prevention: the parity banner names the lagging zone; recovery: "Record a skip" asks for a reason and unblocks the later cuts.
- **Trusting a lot value before grading** - prevention: the cut result is labelled "estimate" until grading mints the lot; recovery: the lot list shows the settled grade and value.
- **A sale of one zone's lot read as the field's grade** - prevention: every lot card names its zone and cut and the sale form repeats the grade badge; recovery: the heterogeneity strip shows each zone's last grade side by side.
- **A cut refused with no visible reason** - prevention: the disabled cut says `not at bloom (GDD 640 of 900)`, `frozen` or `cooler full`; recovery: the row offers `View growth`, `Wait for the forecast`, `Sell now` or `Expand the cooler`.
- **A duplicate lot id read as success** - prevention: minting is refused with `nothing was minted` and the list is unchanged; recovery: `View history` shows the existing lot.

## Emotional experience and pacing

- **Before:** curiosity about which zones are ready, with a little worry about frost or rain.
- **During:** a steady garden rhythm - walk the rows, cut one zone, tie and tag the bunch.
- **After:** pride in a lot list where every bunch traces to a zone and cut; a lagging zone is a task, not a failure.
- **Peak and ending:** the first grade-a lot is the peak; the season summary with next year's rotation note is the ending.

## Juice and feedback moments

- **Cut confirm** (level 2): the stem count ticks up and the zone pip advances from 1 to 2; reduced motion: the pip updates with a static result line; sound: shears snip, opt-in.
- **Lot mint** (level 2): the lot card slides into the list with its grade badge and ID; reduced motion: instant insert with a highlight; sound: none.
- **Parity pause** (level 1): the banner names the lagging zone in plain words, not an alarm; reduced motion: same; sound: none.

## Open questions

- Do students read a cut counter faster as pips or as "cut 2 of 4" text?
- Which comes first in a student's plan - the cooler or the sale - and should the cooler card be shown earlier?
- Is a free-text skip reason worth it, or is a short preset list enough?

## Acceptance criteria

- [ ] A student can plant, cut, grade and sell flower zones without reading JSON or a tool name.
- [ ] Each zone shows its own cut counter and the parity rule is explained.
- [ ] Flower lots are counted in bunches and stems, never bushels.
- [ ] Every lot ID is unique and shows its zone and cut.
- [ ] A cull from one zone cannot be sold as another zone's grade a.
- [ ] A lagging zone stays visible in the field view.
- [ ] Rain, frost or heat refusal is specific and offers a next step.
- [ ] Four cuts per zone can be completed and the season summary reconciles.
- [ ] The cut board, grade form and sale form share one shell, and no lot id is typed by the player - it is generated and shown read-only.
- [ ] Stems and bunches are bounded whole numbers with units, and a lot's value is labelled `estimate` until grading mints it.
- [ ] Each cut and sale ends in a receipt, and a cull never carries another zone's grade.
- [ ] 360 px has no horizontal overflow, axe is clean for serious/critical, and a test names "a zone's cull cannot be sold as another zone's grade a".

## Core dependencies (out of scope)

- Flower crop catalog entries, per-zone cut counters, bunch units and unique zone-cut lot IDs are engine capabilities; the source notes that some are still missing and the UI must not fake them.
- GDD targets and per-zone advancement for flower crops are engine phenology.
- Whether a flower cut operation binds a cutter and crew through the scheduler is engine work.
- Cooler capacity, grade derivation and sale settlement are server-side.
