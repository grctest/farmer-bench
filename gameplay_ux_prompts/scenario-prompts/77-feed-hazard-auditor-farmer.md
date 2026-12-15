# Feed-hazard auditor farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/77-feed-hazard-auditor-farmer.md`. Focus: the Guided Farm experience of screening feed before it hurts the herd.

## Player fantasy

You are the farm's food-safety nose. Before anything goes in the bunk, you know the lot, its moisture, its age in the wet pile, its mold risk and whether it is safe for this species. You refuse the bad load, save the good one, and the herd never pays for your mistake. The fantasy is a refusal you are proud of.

## Goals

- **See the feed before it is fed**: active lot, ration components, reserve quality, moisture, wet-holding clock, mycotoxin index and spoilage warnings.
- **Trigger hazards honestly**: dangerous ingredients, abrupt ration switches, species cross-use and copper mismatch must produce specific outcomes, never silent acceptance.
- **See the cuts**: feed-time hazard penalties and the Night downgrade reaching herd health, dairy product dumps and named notices through persisted feed state.
- **Watch condition and mortality**: the effect persists across ticks and is visible before irreversible head loss.
- **Recover for real**: select a safe lot, reformulate with a TMR mix, or dry/aerate stored grain - and know whether a true lot quarantine or hold exists rather than treating a notice as one.
- **Follow the mycotoxin path**: wet holding, silo heating, spoilage, sample-grade suspicion, stored-quality aging and feed versus sale quality, driven by weather and storage state rather than labels.
- **Judge the year**: avoided health and mortality losses against mitigation and disposal costs, with technical support reported separately from economic viability.

## Where it appears

- **Guided Farm:** the Animals desk with a Feed-safety board; the active-lot card; the hazard refusal card; the health board; the storage risk panel; the recovery drawer; the season summary.
- **Manual:** livestock, storage, inputs and observability tool groups - brief here: `manage_livestock action=feed|inspect`, `manage_storage action=dry|aerate`, `mix_tmr`, `get_storage_status`, `get_herd_status`, `get_welfare_report`.
- **AI cockpit:** feed calls, assay readouts, hazard notices, Night deltas and rejected-call codes - brief here.

## Core loop

1. **Notice** the active lot card: moisture, days wet, mold risk, mycotoxin index, species fit.
2. **Choose**: feed a safe lot, refuse and pick another, mix a TMR, dry or aerate storage.
3. **Confirm** after a preview of the hazard assay, the cost, and the health consequence of feeding anyway.
4. **See** the result: a refusal with a reason and an enabling tool, or a feed with a first-night notice.
5. **Plan** the safe replacement and a second cycle.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Inspect the lot | Active-lot card | Lot | Moisture, wet days, mold risk, mycotoxin index |
| Feed a lot | Feed sheet | Lot, kg, ration | Feeds the herd or refuses with a hazard |
| Mix a TMR | Recovery drawer | Ingredients | Reformulates around the risky lot |
| Dry or aerate | Storage panel | Structure, hours | Lowers moisture or heating risk |
| Read health | Health board | Herd | Condition, treatment, dumps |
| Read storage | Storage panel | Lot | Stored-quality aging and sale risk |
| Pick the lot | Active-lot card | Lot | A stored-lot picker with crop, moisture and species fit per row; a species mismatch is disabled with its reason |
| Set the feed amount | Feed sheet | Lot, kg, ration | A bounded kg field (1 to the lot's remaining kg, default the ration need) with the unit "kg", the lot left and the cost beside it |

## Screens and panels

- **Active-lot card:** lot ID, crop, moisture with a dry target, days in wet holding, mold-risk badge, mycotoxin index, species fit, and a feed button.
- **Hazard refusal card:** the hazard name, the assay values, why it was refused, the enabling tools, and "nothing was fed" as a reassurance.
- **Health board:** condition trend, any dumps, named notices, and the first-night effect.
- **Storage risk panel:** each lot with moisture, temperature, heating risk, spoilage share and the mitigation actions with cost.
- **Recovery drawer:** safe lots available, a TMR mixer, and storage actions, each with the projected result.
- **Empty state:** "No feed in the bunk. Select a stored lot to feed - the card will show its assay first."

## Feedback and consequences

- **Before commitment:** lot, kg, assay values, species fit, the refusal if any, cost and the health effect of feeding a risky lot - all from engine values, with a caller-supplied mold label shown as ignored when it is.
- **After commitment:** a feed line, the first-night notice, condition and mortality deltas, and any dairy dump.
- **Warnings:** wet-holding over the safe days, silo heating, mycotoxin index rising, copper mismatch, species cross-use.
- **Never hide:** the assay, the hazard reason, the fact that no physical quarantine may exist, or the cost of mitigation. A hazard notice is not a hold, and the UI must say so.
- **In-dialog receipt:** a feed or a refusal keeps its receipt in the dialog - seal, lot, kg, assay values, the hazard name and "nothing was fed" when refused, or the first-night notice when fed - until the player dismisses it.
- **Deal before commitment:** the review repeats lot, kg, assay, species fit, cost and the health effect of feeding anyway on one screen, and Back keeps the lot and amount.

## Progression and unlocks

- **New player:** one herd, one lot, and the assay read before feeding.
- **Mid game:** species fit, abrupt-switch warnings and the recovery drawer.
- **Later:** storage mitigation, mycotoxin tracking and a year of avoided losses.

## Failure and recovery

- "This lot is refused: mold risk high (assay), aflatoxin index above the safe band." -> pick another lot or dry it; the refusal names both.
- "You switched rations abruptly. Expect a transition dip for 5 days." -> the feed sheet shows the transition penalty before confirm.
- "This lot is for cattle; you are feeding sheep." -> the species picker filters and the refusal explains.
- "There is no quarantine action. This notice only warns." -> the UI says so and offers the real recovery actions.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Feeding is a work order for a stockperson; the crew panel shows who is assigned and the assay read is never skipped.
- The Night active-lot pass runs automatically; the board shows the last Night's downgrade and notice.
- Automation never feeds a refused lot: an automated feeder shows its own refusal in the journal.

## Accessibility and comfort

- Keyboard: board -> lot -> feed sheet -> confirm; storage panel with focus trapped.
- No colour-only risk: mold, heating and species fit each carry an icon and a word.
- Units: kg, %, days, ppb-style index with its scale, cents - tabular figures.
- Assay values are text with the safe band stated, not a colour alone.
- Reduced motion removes gauge pulses; sound is opt-in.
- 8th-grade copy; mycotoxin, wet holding, assay and TMR explained on first use.
- At 360 px the feed sheet and storage panel stack with no horizontal overflow, and lot rows, the kg field and mitigation buttons keep 44 px targets.
- Axe reports no serious or critical violations with the feed sheet open; the mycotoxin index's accessible name includes its scale and safe band, not only a colour.

## Player mental model and learnability

- **Prerequisites:** feed can be spoiled or contaminated; animals get sick from bad feed; a stored lot ages.
- **Likely misconception:** "If it smells fine and the animals eat it, it is safe." Mold risk, mycotoxins and wet-holding time are invisible to the senses. The active-lot card must lead with assay values, not appearance, and the first refusal must be explained with the reason.
- **First success:** refusing one bad lot and feeding a good one with no health loss.
- **Teaching order:** the assay, then a refusal, then a safe feed, then a first-night notice, then storage mitigation, then the mycotoxin path.
- **Safe practice:** practice herd; inspection is free; a feed is previewed; nothing is fed without seeing the assay.

## Usability risks

- **A moldy lot is fed because it looks dry** - prevention: the assay and mold badge are on the card before the feed; recovery: the hazard card explains the penalty and the recovery.
- **A caller label is trusted over the assay** - prevention: the UI shows "your label: low; assay: high - assay used"; recovery: the journal records the assay.
- **A warning notice is treated as a quarantine** - prevention: the notice card says "warning only - no hold" when no hold exists; recovery: the real mitigation actions.
- **Trust risk: the mycotoxin index has no scale** - prevention: always show the band and the source; recovery: the storage panel history.
- **A missing assay value reads as zero** - prevention: an unpublished assay shows "not published", never 0; recovery: the storage panel history shows the last known sample.
- **A refused lot is disabled with no visible reason** - prevention: the lot row names the reason (species mismatch, hazard) on its face; recovery: the recovery drawer offers the safe alternative.

## Emotional experience and pacing

- **Before:** cautious attention at the bunk.
- **During:** a sharp, satisfying refusal, or a careful reformulation.
- **After:** relief when the herd stays healthy; responsibility when a dump happens.
- **Peak and ending:** the first clean refusal-and-replace cycle is the peak; the season's avoided-loss summary is the ending. Remove the feeling of luck: every outcome traces to the assay and the choice.

## Juice and feedback moments

- **Hazard refused** (level 2): the feed sheet closes with a firm "nothing fed" stamp and the reason; reduced motion: static stamp; sound: one low, decisive tone, opt-in.
- **Safe feed accepted** (level 1): the lot row ticks and the bunk fills; reduced motion: static; sound: none.
- **Storage mitigated** (level 2): the heating-risk bar drops to its new band; reduced motion: final bar; sound: none.
- **First-night notice** (level 2): a calm amber notice on the health board; reduced motion: static; sound: one low note, opt-in.

## Open questions

- Should the mycotoxin index be a single number, a band, or a lab-style report?
- How should a student learn that a warning is not a hold without being told in a wall of text?
- Is the recovery drawer better as a menu of actions or as a guided "make this lot safe" flow?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The active-lot assay is visible before any feed is confirmed.
- [ ] A risky lot is refused with a named hazard, assay values, unchanged state and enabling tools.
- [ ] A caller mold label can never erase an assay-derived hazard.
- [ ] A first-night health and mortality effect is observable before head loss.
- [ ] The UI never calls a notice a quarantine unless a real hold exists, and offers the real recovery actions.
- [ ] Storage risk is driven by persisted lot state, and the same truth governs feed and sale quality.
- [ ] The season summary separates avoided losses from mitigation costs and from technical support.
- [ ] No raw tool name, JSON or lot id appears on the feed sheet; lots are chosen from labelled rows with crop and species fit.
- [ ] Feed kg is bounded by the lot and ration, unit-labelled and defaulted, with the lot remaining and the cost beside it.
- [ ] A missing assay value reads "not published", never 0, and the mycotoxin index always shows its scale and band.
- [ ] The review shows lot, kg, assay, cost and the health effect before commitment; a refusal ends with "nothing was fed" and a feed ends with a first-night receipt.
- [ ] At 360 px the sheet has no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape closes with focus returned to the active-lot card.

## Core dependencies (out of scope)

- Feed-safety assays, hazard detection on the Night pass, health factors, condition drift, mortality, storage aging, mycotoxin risk and sale-side spoilage are engine-owned; the UI displays their results.
- The exported `manage_livestock` schema missing a feed-safety action and the tool description omitting `manage_feed_safety` (F3), and the hazard lot having no alert projection (F4), are engine gaps; the UI must not invent an action or an alert to cover them.
