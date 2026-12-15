# Cell-kernel-close farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/spatial/11-cell-kernel-close-farmer.md`. Focus: the Guided Farm experience of understanding the daily quality close and trusting the number that settles.

## Player fantasy

Dusk comes and the field's day is folded into one quality number per cell. You can open that fold: six channels, their weights and the way they combine - and on a cold March day with no growing heat, the number stays honest instead of collapsing to zero. Tomorrow starts clean because today closed cleanly.

## Goals

- **See the close**: grid geometry, per-cell quality channels and the last closed day are visible before the player acts.
- **Feed every channel**: the day's phases accumulate all six channels and the unweighted thermal fallback per cell.
- **Close once**: the Night close writes quality for every dirty cropped cell exactly once.
- **Combine honestly**: quality is the product of channel means raised to their sensitivities, not an arithmetic blend.
- **Survive a cold day**: a zero-GDD March day stays finite through the thermal fallback.
- **Reset cleanly**: accumulators and tick weights return to zero after the close so the next day cannot double-count.
- **Settle from the live value**: settlement reads the closed raster, not a diagnostic recomputed from stale samples.
- **Reach the ledger**: the closed quality flows into zone means, field quality and NAV in a fixed-seed year.

## Where it appears

- **Guided Farm:** the field card's Day close section, the per-cell quality layer, the day-close receipt, the March "no heat today" note and the Season report's Day close evidence card.
- **Manual:** the grid status and field status reads, plus the phase-end action.
- **AI cockpit:** the job view shows the close call, the channel values and the quality checksum.

## Core loop

1. **Notice** the field card: the last closed day, the quality, and an expandable channel summary.
2. **Choose** to inspect a cell, or take an action that affects quality before the close.
3. **Confirm** the action after its preview, or simply wait for dusk.
4. **See** the day-close receipt: six channel means, their weights, the resulting quality and a "closed once" checksum.
5. **Plan** tomorrow around the weakest channel.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open the day-close receipt | Field card | Day | Channels, weights, quality and checksum |
| Inspect a cell | Quality layer | Cell | Channel values and the cell's quality |
| View channel weights | Receipt | - | Each channel's weight and contribution |
| Compare two days | Receipt > History | Two days | Side-by-side channels and quality |
| Open Day close evidence | Season report > Day close evidence | Season | Pass, fail or unavailable per guarantee |
| Inspect a channel | Receipt | Channel | The channel's mean, weight and contribution with units, and the combination in words |
| Pick two days | Receipt > History | Day picker | Two day pickers listing closed days by date, defaulting to today and yesterday |

## Screens and panels

- **Day-close card:** date, cells closed, mean quality and the checksum.
- **Channel table:** channel, mean, weight and contribution, with the combination written in words ("quality is the product of each channel raised to its weight").
- **Zero-GDD note:** "No growing degree days today. Quality uses the unweighted thermal average, so it stays finite."
- **Cell inspector:** the six channel values and the closed quality for one cell.
- **Live versus diagnostic label:** "Settled from the live day close" or "Diagnostic only - not settled".
- **Evidence card:** channel coverage, product contract, fallback, clean-up, live settlement and downstream rows.

## Feedback and consequences

- **Before commitment:** "The day closes at dusk; 240 cropped cells will settle."
- **After commitment:** "Day 88 closed: quality 0.71. Moisture 0.8, nutrients 0.6, ... Thermal fallback used (0 GDD)."
- **Warnings:** "Some cells have no crop; they are not closed."
- **Never hide:** a diagnostic value or a fallback; both are labelled where they appear.
- **Deal before commitment:** the dusk preview names the cropped cells that will settle, the last closed day and the checksum to be written, before the phase ends.
- **In-dialog receipt:** the day-close card is the receipt - channel means, weights, quality, checksum and the zero-GDD note - and it stays until dismissed.

## Progression and unlocks

- **New player:** one field and a single daily quality number.
- **Mid game:** the channel breakdown.
- **Later:** the cell inspector, the zero-GDD explanation and the evidence card.

## Failure and recovery

- "The day close did not run for 3 cells." -> list them and retry at the next phase.
- "Quality is unavailable for this cell." -> show the last closed value with its date.
- "Settlement used a diagnostic value." -> mark it and file a finding.
- "Quality collapsed to zero on a cold day." -> the fallback should prevent this; keep the receipt and file it.

## Workers and automation

Crew actions during the day feed the channels, and the day-close receipt shows what they contributed. Automation may run the close, but it never skips it, and the receipt is written whether or not a player is watching.

## Accessibility and comfort

- Channel values carry units and a bar, and weights are shown as percentages.
- Quality is 0 to 1 with two decimals and a word ("fair 0.71").
- Keyboard: expand the channels, move between cells, copy the checksum.
- Reduced motion: numbers settle without a count-up.
- "Sensitivity" is explained as "how much a channel matters" on first use.
- At 360 px the channel table stacks into one block per channel with no horizontal overflow; the expand and copy controls are 44 px targets.
- Axe is clean with the receipt open, and the quality ring's accessible name reads "Quality 0.71, fair" to match the visible number and word.

## Player mental model and learnability

- **Prerequisites:** the student knows crops do better in good conditions and that a daily score summarizes them.
- **Likely misconception:** "A cold day means zero quality." The zero-GDD note corrects it: the fallback uses the thermal average.
- **First success:** opening the channel table and spotting the weakest channel.
- **Teaching order:** daily quality, channels, weights, the zero-GDD note, the evidence card.
- **Safe practice:** a practice season; the close is read-only.

## Usability risks

- **Quality is read as a yield guarantee** - prevention: label it "quality, not yield"; recovery: a link to the yield explanation.
- **A zero-GDD day looks broken** - prevention: the explicit fallback note; recovery: the explainer.
- **Trust risk: the displayed value comes from a diagnostic while settlement uses another** - prevention: a "live" label on settled values; recovery: the evidence card.
- **The next day double-counts** - prevention: the "closed once" checksum and a reset note; recovery: the next receipt shows fresh totals.
- **A channel with no reading shows as zero and drags quality down** - prevention: "unavailable" per channel, excluded with a note; recovery: the last closed value with its date.
- **The checksum is copied but never shown, so two closes look identical** - prevention: the short checksum sits beside "closed once"; recovery: the details view shows the full value.

## Emotional experience and pacing

- **Before:** curiosity at dusk.
- **During:** watching the channels settle.
- **After:** understanding why the field scored what it did.
- **Peak and ending:** the zero-GDD save is the peak; the ending is a daily rhythm you trust. Remove mystery numbers.

## Juice and feedback moments

- **Day close** (level 2): the six channel bars fold into the quality ring; reduced motion: final ring; sound: a soft dusk bell, opt-in.
- **Zero-GDD fallback** (level 2): a small "no heat" snowflake appears and the ring stays full; reduced motion: static; sound: none.
- **Season milestone** (level 3): a year of closes sealed; reduced motion: static; sound: a quiet chime.

## Open questions

- Should students see the six weights or only the resulting quality?
- How do we explain "product of sensitivities" without math?
- Is a daily close too frequent for feedback?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The day-close receipt shows every channel, its weight and the resulting quality.
- [ ] The combination is the product of channel means raised to the sensitivities, shown in words.
- [ ] A zero-GDD day keeps quality finite and explains the thermal fallback.
- [ ] Accumulators reset after the close and the next day does not double-count.
- [ ] Settlement uses the live closed value, labelled, never a diagnostic.
- [ ] The closed quality appears in zone means, field quality and NAV.
- [ ] A missing close is listed per cell.
- [ ] Every channel mean and weight is a bounded number with units, and the day pickers list closed days by date with a default.
- [ ] The close's deal (cells to settle, checksum, last closed day) is visible before the phase ends, and the day-close card is the receipt.
- [ ] No channel key, raw accumulator name or checksum field name appears on the card; the combination is written in words.
- [ ] At 360 px there is no horizontal overflow, the controls are 44 px, and axe is clean with the receipt open.
- [ ] A test names the behaviour: a zero-GDD day closes to a finite quality and the receipt shows the thermal fallback note.

## Core dependencies (out of scope)

- The day-close kernel, its sensitivities and the thermal fallback are engine-owned.
- Grid tick accumulation and dirty-bit handling are engine-owned.
- The UI displays closed values and never recomputes quality itself.
