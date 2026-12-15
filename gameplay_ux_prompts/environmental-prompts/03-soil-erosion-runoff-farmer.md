# Soil-erosion runoff farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/03-soil-erosion-runoff-farmer.md`. Focus: the Guided Farm experience of watching rain strip soil and nutrients off sloping fields, and answering the neighbour who notices.

## Player fantasy

You farm a slope and you can see what the rain takes. Every hard storm writes a thin line of topsoil into the ditch, and the phosphorus and potassium go with it - off your field, into someone's waterway. You want to stand on the field edge after a storm, read the rill, and know exactly what it cost: soil depth, nutrient units, yield, and a neighbour's trust. Conservation stops being a badge and becomes a visible ledger of what you kept.

## Goals

- **See exposure:** slope, cover and drainage for each field, so the player knows which ground erodes before the first storm.
- **Choose cover:** tillage policy and residue cover with a preview of the erosion and runoff they prevent or invite.
- **Watch the loss:** after rain, show soil removed and P/K runoff with units, attributed to the field and the storm.
- **Own the externality:** a neighbour water-quality complaint arrives as a real inbox item with a community-standing consequence and a way to answer it.
- **Feel the fertility debit:** lost topsoil and nutrients reduce pools and show up in settled yield, not just a cosmetic number.
- **Learn stewardship economics:** the recap compares what the erosion cost against what the cover cost, so the student can see when conservation paid.

## Where it appears

- **Guided Farm:** the Field desk with an Erosion tab - a per-field erosion card, the tillage and cover picker, a Storm loss card after heavy rain, the Community inbox for water-quality complaints, and the season recap's soil-kept ledger.
- **Manual:** field-status, soil-report and tillage work-order forms, with field pickers and residue cover in percent.
- **AI cockpit:** the field, soil and complaint calls the model made, the state deltas, and any rejected call with its code.

## Core loop

1. **Notice** the erosion card: slope, cover, and the last storm's soil and nutrient loss.
2. **Choose** a tillage policy or a cover change, or answer the neighbour's complaint.
3. **Confirm** the work order with the predicted cover, erosion reduction and cost in view.
4. **See** the next storm's loss drop or spike, and the complaint's standing change post to the journal.
5. **Plan** the season's cover rotation and check the soil-kept ledger in the recap.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read erosion exposure | Field desk > Erosion | Field | Slope, cover fraction, drainage, last storm loss |
| Change tillage or cover | Erosion tab > Tillage | Field, policy | Work order with predicted residue cover and erosion effect |
| Inspect a storm loss | Storm loss card | Storm | Soil kg/ha and P/K runoff for the field, with the receiving waterway |
| Answer a complaint | Community inbox | Complaint, reply or fix | Records the response; standing changes per the engine's rule |
| Read the soil report | Field card > Soil | Field | Topsoil depth, nutrient pools, erosion history |
| Review the ledger | Season recap | - | Soil kept vs lost, nutrients kept, cover cost, standing |

- **Tillage picker controls:** field is a named label; the policy is picked from cards, never typed as an id, each card showing residue cover in percent, cost, work window and whether it can run today; the selected card previews the delta against the current policy, and a wet-blocked policy is disabled with the next workable day in text.

## Screens and panels

- **Erosion card:** a slope badge (percent and arrow), a cover ring, and two tabular readouts - soil loss and P/K runoff - each with units and a "last storm" or "season-to-date" tag.
- **Tillage picker:** policy cards showing residue cover left behind, the erosion trend arrow, the cost and the work window; the selected card previews the delta against the current policy.
- **Storm loss card:** the storm's mm, the field, soil lost in kg/ha, phosphorus and potassium in kg/ha, and the waterway that received them; a "where it went" line links to the drainage view.
- **Complaint inbox:** neighbour name, waterway, the complaint kind in plain words, the standing at stake, and two verbs - "reply and remediate" or "dispute".
- **Soil report drawer:** topsoil depth, P/K pools, and a small sparkline of erosion events.
- **Empty state:** "No erosion events yet. Sloped fields with low cover are the ones to watch." with a link to the first field's erosion card.

## Feedback and consequences

- **Before commitment:** the tillage preview names the cover change, the expected erosion reduction, the cost and the work window; the complaint reply previews the standing effect.
- **After commitment:** a journal line such as "Storm 31 mm on Riverbend: 1.8 t/ha soil, 2.1 kg/ha P lost to Mill Creek. Neighbour complaint opened." and the soil report's pool delta.
- **Warnings:** a storm forecast on a low-cover sloped field, a waterway sediment trend rising, and a standing threshold close to a complaint - each with the field and the number.
- **Never hide:** the nutrient loss behind a yield number, the identity of the waterway, or the standing delta from a complaint response.

- **In-dialog receipt:** the tillage confirmation ends with the policy chosen, residue cover before -> after, cost, work window and the expected erosion trend - labelled an estimate - plus "Do another field"; the complaint reply receipt names the standing change and the due day.

## Progression and unlocks

- **New player:** one sloped field, the erosion card and a single tillage choice.
- **Mid game:** residue cover options, waterway sediment view and the complaint inbox unlock after the first storm loss.
- **Later:** multi-field erosion comparison and conservation contracts appear once the player finishes a season without a complaint.

## Failure and recovery

- "Tillage is not possible: the field is too wet for this implement." -> the card names the next workable day.
- "The complaint was already answered with a remediation plan." -> the inbox shows the open plan and its due day.
- "Runoff detail is unavailable for this field." -> the card says so and keeps the soil-loss figure visible.
- "The cover change would leave the field below the erosion threshold." -> the picker marks the option and still lets the player choose it, with the consequence stated.

## Workers and automation

- Tillage and cover-crop passes are work orders: the crew panel shows the implement, the operator and the phase.
- A complaint remediation plan can be queued as a work order; the inbox shows its progress and what it waits on.

## Accessibility and comfort

- Keyboard path: Field desk -> Erosion tab -> field -> tillage picker -> confirm, with focus returning to the field card.
- Slope and cover use text and shape as well as colour; the erosion trend carries an arrow and a word ("rising", "falling").
- Soil loss is shown in t/ha or kg/ha with a unit toggle that remembers the choice; nutrient figures always name the element (P, K).
- Reduced motion: the storm card's soil particle animation is replaced by a static loss bar; sound is opt-in.
- Jargon - residue cover, runoff, waterway, dockage - gets a one-line tooltip on first use.

- At 360 px the tillage policy cards stack one per row and each erosion readout wraps under its unit with no horizontal scroll; every card and the confirm button are 44 px targets.
- Axe clean with the tillage picker and the complaint inbox open; the trend arrow's accessible name is "erosion rising" or "erosion falling", matching the visible word, and the waterway is a named link, not an icon.

## Player mental model and learnability

- **Prerequisites:** the student knows soil can wash away, that slopes shed water, and that nutrients travel with sediment.
- **Likely misconception:** that erosion is a cosmetic environmental score. The erosion card ties the lost soil and P/K to the nutrient pool and to settled yield, and the complaint ties it to standing, so the externality has a price.
- **First success:** seeing the post-storm loss on a low-cover field, then watching it fall after a cover change.
- **Teaching order:** slope and cover -> storm loss -> waterway -> nutrient debit -> complaint -> conservation economics in the recap.
- **Safe practice:** Practice mode; a complaint can be answered before it escalates, and tillage changes are previewed before committing.

## Usability risks

- **The player blames rain alone** - prevention: the storm card separates rain from cover and slope, and shows the same storm on two fields with different cover; recovery: the erosion history lists each event with its cover at the time.
- **A complaint feels like a random fine** - prevention: the inbox names the waterway, the storm and the field that fed it; recovery: the reply dialog shows how remediation changes the outcome.
- **Nutrient loss is confused with fertilizer applied** - prevention: the soil report shows pools as "in the soil", runoff as "leaving the field", with separate units and colours; recovery: the season ledger reconciles both.
- **Trust risk:** the erosion figure can look exact when it is a model estimate - prevention: label it "engine estimate" and show the inputs (slope, cover, rain) it is based on.

- **A disabled tillage policy with no visible reason** - prevention: a wet-blocked policy stays in the list with "too wet for this implement - next workable day Tuesday"; recovery: the picker offers to reschedule it.
- **A missing runoff figure read as no runoff** - prevention: "runoff detail not published for this field" sits beside the kept soil-loss figure; recovery: the soil report's history shows what was recorded.

## Emotional experience and pacing

- **Before:** custodial pride - this is good ground and the player wants to keep it.
- **During:** a sting at the storm card, then agency while choosing cover or answering the neighbour.
- **After:** satisfaction when the next storm's loss is smaller, or resolve when the complaint still lands.
- **Peak and ending:** the peak is the first storm after a cover change showing less loss; the ending is the recap's soil-kept ledger. Remove shame: the complaint should invite a response, not punish without a path.

## Juice and feedback moments

- **Storm loss posts** (level 2): the erosion card's soil bar drops by the settled amount and the waterway line lights once; reduced motion: final bar and a text delta; sound: a brief rain swell, opt-in.
- **Cover change settles** (level 2): the cover ring fills to the new percent and the trend arrow flips; reduced motion: final ring and arrow; sound: none.
- **Complaint resolved** (level 3): the inbox item folds into a resolved stamp and the standing meter settles; reduced motion: static stamp and final meter; sound: one warm note, opt-in.

## Open questions

- Should the neighbour be a recurring named character, or an anonymous waterway notice?
- Is t/ha the right loss unit for students, or would "wheelbarrows per acre" teach the scale better before switching to metric?
- How visible should the profit cost of conservation be before the recap, without turning the field into a spreadsheet?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Each field's erosion card shows slope, cover and drainage before the first storm.
- [ ] A storm visibly removes soil and P/K, attributed to the field and the receiving waterway.
- [ ] A water-quality complaint shows its standing consequence and a way to answer it.
- [ ] Lost topsoil and nutrients are reflected in the soil report and reconciled in the recap.
- [ ] Any erosion or runoff value the engine does not publish shows an honest unavailable state.

- [ ] No raw tool name, JSON or field id appears on the erosion card, tillage picker or complaint inbox; fields and waterways are named.
- [ ] Every erosion figure carries its unit (t/ha or kg/ha), an "engine estimate" tag where it is modelled, and the inputs it used.
- [ ] The tillage picker shows cover before/after, cost and window before Confirm, and ends in a receipt.
- [ ] A disabled policy states its reason and next workable day; Escape closes the picker with focus back on the erosion card.
- [ ] A test names the behaviour: a storm posts soil and P/K loss attributed to field and waterway, and a cover change lowers the next storm's loss.

## Core dependencies (out of scope)

- Erosion loss, P/K runoff, slope and cover fractions, waterway sediment and the complaint record are engine systems; the UI displays their values and never recomputes them.
- Community standing effects of a complaint response are engine authority.
- Yield and settlement debits from lost topsoil and nutrients remain engine authority.
