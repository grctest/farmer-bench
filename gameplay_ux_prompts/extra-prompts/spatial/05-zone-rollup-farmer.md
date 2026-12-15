# Zone-rollup farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/spatial/05-zone-rollup-farmer.md`. Focus: the Guided Farm experience of seeing how cells become zone means, field quality and farm value.

## Player fantasy

You manage a field cut into zones of very different sizes, and you can open the arithmetic at any moment: this small zone is excellent, that large zone is poor, and here is exactly how much each one moves the field and the farm's value. The numbers stop being a black box and become a conversation you can follow.

## Goals

- **See the whole chain**: per-zone soil and crop state, zone acreage, field quality and the NAV breakdown are visible before the player acts.
- **Trust the mean**: zone quality is weighted by worked area or acreage, not a plain average of cells.
- **Respect uneven zones**: a small high-quality zone cannot outweigh a large low-quality one.
- **Connect value**: zone crop value reaches scoring and appears in NAV rather than sitting in an unused reader.
- **See cause and effect**: changing one zone moves field quality and NAV by the weighted amount in the same season.
- **Stay honest**: an empty zone is neutral and an unavailable zone reading is never shown as zero.
- **Leave evidence**: a season report with pass, fail or unavailable for weighting, zone value and settlement.

## Where it appears

- **Guided Farm:** the field card's zone list and quality chips, the field quality gauge, the Holdings NAV breakdown and the Season report's Rollup evidence card.
- **Manual:** the field status read and the zone readers in the schema-driven form.
- **AI cockpit:** the job view shows rollup calls, the values returned and the NAV delta.

## Core loop

1. **Notice** the zone cards with quality, acres and a "weighted" label, plus field quality and NAV at the top.
2. **Choose** a zone to inspect and see its cells and its contribution to the field.
3. **Confirm** a change (a treatment or a harvest) after the preview shows the field-quality and NAV delta.
4. **See** the updated zone mean, field gauge and NAV line in the journal.
5. **Plan** the next zone, or compare two zones to understand the weighting.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open the zone list | Field card | Field | Zone rows with acres, quality and weight share |
| Inspect a contribution | Zone card | Zone | Cells, mean and share of field quality |
| Change one zone | Zone card > Act | Treatment or harvest | A previewed field-quality and NAV delta |
| Compare zones | Zone list > Compare | Two zones | Side-by-side quality, acres and weight |
| Open NAV breakdown | Holdings | Farm | Zone crop values and the total |
| Open Rollup evidence | Season report > Rollup evidence | Season | Pass, fail or unavailable per guarantee |
| Sort the zone table | Zone list | Sort key | A select of "weight share", "acres", "quality"; the current sort and direction stay visible |
| Pick the treatment | Zone card > Act | Treatment | A picker of treatments valid for the zone's crop, with cost and affected acres beside each |

## Screens and panels

- **Zone table:** name, acres, cells, quality, weight share and contribution, sortable by weight.
- **Field quality gauge:** the weighted mean with a "by acres" label and the number in large type.
- **NAV breakdown:** crop value per zone, the total, and a line saying "quality affects value".
- **Uneven-zone comparison:** a small high-quality zone beside a large low-quality zone, with both weight shares visible.
- **Empty zone state:** "No cells in this zone - it contributes nothing to the mean", styled neutrally.
- **Evidence card:** weighting, zone value, field quality, NAV and settlement rows.

## Feedback and consequences

- **Before commitment:** "Harvesting Zone B raises field quality by 0.8 and NAV by about $1,240" with the estimate labelled.
- **After commitment:** "Field quality 71.2 (+0.8). NAV $184,300 (+$1,180)." - settled values, not estimates.
- **Warnings:** "Zone A is 4% of the field; its high quality cannot outweigh Zone C's 60%."
- **Never hide:** an unused zone value, an empty zone, or a zone reading that is unavailable.
- **Deal before commitment:** the treatment preview shows the field-quality delta, the NAV delta, the cost and the zone's weight share together, with the estimate labelled.
- **In-dialog receipt:** after the change the zone card keeps the receipt - zone mean, field quality and the NAV line - beside the previous values, with "Compare" and "Close".

## Progression and unlocks

- **New player:** a single-zone field and a simple quality bar.
- **Mid game:** multi-zone fields and the zone table.
- **Later:** NAV contribution, the uneven-zone comparison and the evidence card.

## Failure and recovery

- "Zone quality is unavailable until the day closes." -> wait, or show the previous day with its date.
- "This zone has no crop." -> treat it as neutral, not zero-quality.
- "Field quality did not change after the harvest." -> keep the receipt and file a finding.
- "NAV is missing the zone value." -> show unavailable, never $0.

## Workers and automation

A crew harvests zone by zone, and the crew card lists which zones are assigned. Automation may harvest every zone, but the plan lists each zone once and the settlement receipt repeats that list so a double count is visible.

## Accessibility and comfort

- Quality is a number plus a word ("good 71") plus a shape, never color alone.
- Weight share is shown as a percentage with acres beside it.
- Keyboard moves through zone rows, and a table view offers the same data without the gauge.
- Reduced motion settles the gauge without a sweep; sound is opt-in.
- "Rollup" is explained as "how the field average is built from zones".
- At 360 px the zone table becomes stacked rows (name, acres, share, contribution) with no horizontal overflow, and the gauge and sort control are 44 px targets.
- Axe is clean on the field card and the zone detail, and the gauge's accessible name reads "Field quality 71.2, weighted by acres" to match the visible label.

## Player mental model and learnability

- **Prerequisites:** the student knows a field has zones of different sizes and that an average can be unfair.
- **Likely misconception:** "All zones count equally." The correction is the weight-share column and the uneven-zone comparison.
- **First success:** seeing a small zone's quality barely move the field gauge.
- **Teaching order:** zone cards, weight share, field gauge, NAV, then comparison.
- **Safe practice:** a practice field where every change is previewed before commit.

## Usability risks

- **An arithmetic mean is read as field quality** - prevention: a "weighted by acres" label and weight shares; recovery: open the breakdown.
- **A small zone dominates visually** - prevention: zone card size scales with acres; recovery: sort by weight.
- **Trust risk: NAV changes without a matching zone change** - prevention: NAV breakdown lines per zone; recovery: the evidence card.
- **An empty zone skews the mean** - prevention: a neutral empty state; recovery: check the zone geometry.
- **A zone shows quality 0 because the reading is missing** - prevention: "unavailable" with the last known date; recovery: re-open after the day closes.
- **The NAV delta looks settled while it is an estimate** - prevention: an "estimate" label with a dotted underline on the preview; recovery: the journal receipt shows the settled values.

## Emotional experience and pacing

- **Before:** curiosity about the field's weakest part.
- **During:** reading the zone table and comparing contributions.
- **After:** confidence when the numbers reconcile; suspicion when they do not.
- **Peak and ending:** the uneven-zone comparison is the peak; the ending is a NAV line you can explain. Remove the feeling that averages hide things.

## Juice and feedback moments

- **Zone inspected** (level 1): the zone's strip lifts slightly; reduced motion: an outline; sound: none.
- **Field gauge settles** (level 2): the needle moves and the number counts to the settled value; reduced motion: final value; sound: one soft tick.
- **NAV milestone** (level 3): a ledger line stamps with the delta; reduced motion: static; sound: a coin, opt-in.

## Open questions

- Should weight share be visible to new players or only on demand?
- Is NAV per zone motivating or overwhelming?
- Which words for quality map cleanly to the numbers?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Zone means are acreage- or worked-area weighted, and the weight share is visible.
- [ ] A small high-quality zone does not outweigh a large low-quality zone in field quality.
- [ ] Zone crop value appears in the NAV breakdown and the total.
- [ ] A changed zone moves field quality and NAV by the shown weighted amount in the same run.
- [ ] Empty zones are neutral and labelled, and unavailable zone values are never shown as zero.
- [ ] Evidence rows are pass, fail or unavailable.
- [ ] Zone quality, acres and weight share are bounded numbers with units, and the sort control is a select with a visible current value.
- [ ] The deal (field-quality delta, NAV delta, cost) is visible before a zone action commits, and the result ends in a receipt with the settled values.
- [ ] No zone id, cell index or raw field name appears on the zone card or the NAV breakdown; ids live in a details disclosure.
- [ ] At 360 px the zone table has no horizontal overflow, the controls are 44 px, and axe is clean on the field card.
- [ ] A test names the behaviour: halving a zone's acres halves its weight share and its pull on field quality.

## Core dependencies (out of scope)

- Cell quality, zone weighting and NAV scoring are engine-owned; the UI displays them.
- The zone geometry that defines acreage is engine-owned.
- Missing values keep an honest unavailable state rather than a UI estimate.
