# Mineral-and-copper-safety farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/75-mineral-copper-safety-farmer.md`. Focus: the Guided Farm experience of trace-mineral balancing and copper safety.

## Player fantasy

You are the one who reads the herd's trace minerals like a blood panel. You spot a deficiency before it shows in the coat, you dose from the right lot at the right amount, and you know exactly how close copper is to the line where it turns from medicine into poison. The fantasy is precision: a herd with nothing missing and nothing overdosed.

## Goals

- **Read the mineral picture**: inventory, daily need, days of cover, reported deficiency flags, condition trend and copper band - without implying a diagnosis the engine cannot make.
- **Balance honestly**: dose `mineral-mix` or `sheep-mineral` from a real inventory lot in kilograms, debit the lot, clear the deficiencies that are truly corrected, and see the Night consume reserves.
- **Keep deficiency evidence honest**: flags come from persisted state, and a player cannot invent a flag that creates a health or economic effect.
- **Respect copper**: assess risk read-only, then commit; a toxic dose books health and head loss, a vet cost, individual stamps or group treatment, and a 28-day withdrawal.
- **Live with withdrawal**: it blocks every live-animal and product outlet through the sale gate, with the release day visible.
- **Watch the hazard interplay**: mycotoxin, abrupt feed switches, species cross-use and copper mismatch reach condition, mortality and observations without bypassing the mineral safeguards.
- **Judge cost**: mineral purchases, inventory consumed, vet bills, condition and survival, and terminal herd NAV through a second dosing cycle.

## Where it appears

- **Guided Farm:** the Animals desk with a Minerals card; the copper-risk card; the withdrawal chip on the sale ticket; the condition trend; the season summary.
- **Manual:** livestock, animal-care and read-tool groups - brief here: `assess_mineral_status`, `manage_livestock action=minerals|set_mineral_deficiencies|feed`, `assess_copper_risk`, `get_herd_status`, `get_welfare_report`, `track_condition`.
- **AI cockpit:** mineral and copper calls, Night deltas, withdrawal state and rejected-call codes - brief here.

## Core loop

1. **Notice** the Minerals card: flags, inventory lots, daily need, cover, copper band.
2. **Choose**: dose a mineral, record or inspect a deficiency, assess copper, or feed.
3. **Confirm** after a preview of the lot, kg, cost, expected flag change and copper risk.
4. **See** the Night result: flags cleared or still low, reserve change, condition, any toxicity.
5. **Plan** the next dose and the withdrawal release date if copper went wrong.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read mineral status | Minerals card | Herd | Flags, lots, need, cover, copper band |
| Dose minerals | Minerals card | Lot, kg, clear flags | Debits inventory and balances on the Night |
| Assess copper | Copper card | Herd, product, dose | Read-only risk band |
| Record a deficiency | Manual form | Herd, flags | Records a validated flag from a published set |
| Read withdrawal | Sale ticket | Herd | Days left and release date |
| Compare cost | Season summary | Herd | Mineral, vet and NAV lines |
| Pick the lot | Dose sheet | Herd, product | A lot picker filtered by species; each row names product, kg left and expiry, and an incompatible lot is disabled with its reason |
| Set the dose | Dose sheet | Herd, lot, kg | A bounded kg field (minimum and step from the lot's unit, default the daily need) with the unit "kg", the remaining kg and the cost beside it |

## Screens and panels

- **Minerals card:** a flag list with source and age, inventory lots with product name and kg, daily need and cover days, and a dose button.
- **Dose sheet:** lot picker filtered by species, quantity in kg, cost, flags expected to clear, and the reserve after.
- **Copper card:** species and product selectors, dose, a risk band with the reason, and a confirm that restates the withdrawal if toxicity occurs.
- **Withdrawal chip:** on the herd header and every sale ticket: days left, product, release date, and a link to the health board.
- **Condition trend:** a sparkline with a text summary and the copper band marked on it.
- **Empty state:** "No mineral flags. The herd's flags appear here when the engine reports a deficiency."

## Feedback and consequences

- **Before commitment:** lot, kg, cost, flags to clear, copper risk band, and the withdrawal that could follow - estimates labelled.
- **After commitment:** the Night result ("iron cleared; selenium still low"), reserve debit, condition delta, vet cost and deaths if toxic.
- **Warnings:** copper caution band, withdrawal active, lot near empty, flag unchanged after a dose, hazard from the active feed lot.
- **Never hide:** the cost, the copper risk reason, the withdrawal, or the fact that a deficiency flag readout is unavailable at a detail level. The UI never computes a deficiency it cannot read from the engine.
- **In-dialog receipt:** a dose or a copper event keeps its receipt in the dialog - seal, lot, kg, cost, flags cleared or still low, the copper outcome and any withdrawal end day - until the player dismisses it.
- **Deal before commitment:** the review repeats lot, kg, cost, flags expected to clear, the copper band and a possible withdrawal on one screen, labelled where estimated, and Back keeps the selection.

## Progression and unlocks

- **New player:** one herd, flags, and a first mineral dose.
- **Mid game:** copper assessment and withdrawal after the first toxic scare or the first sheep herd.
- **Later:** multi-species mineral plans, hazard coupling and a season cost review.

## Failure and recovery

- "There is no mineral-mix left in this lot." -> pick another lot; the quantity is preserved.
- "You dosed 2.5 kg - enter whole or supported units." -> the sheet shows the unit rule.
- "Sheep were dosed with cattle mineral. Copper toxicity booked: 3 head lost, 420 vet, 28-day withdrawal." -> the card shows the cause and the release date.
- "The withdrawal blocks this sale until day 240." -> the chip links to the health board.
- "This herd's detail level does not publish individual attribution above 100 head." -> the card states the cap and the group treatment.
- Every rejection stays in the journal with a plain-language code and the next valid action.

## Workers and automation

- Dosing can be assigned to a stockperson; the crew panel shows skill, hours and what is skipped.
- Night balancing and copper consequence run without the player; the card shows the last Night's result.
- Automation never suppresses the copper risk confirm.

## Accessibility and comfort

- Keyboard: card -> lot picker -> quantity -> confirm, focus trapped and restored.
- No colour-only risk: copper band and withdrawal carry an icon and a word.
- Units: kg, head, days, cents - tabular figures.
- The copper band is text first ("Caution: sheep dose of cattle mineral").
- Reduced motion removes the gauge pulse; sound is opt-in.
- 8th-grade copy; trace minerals, copper toxicity, withdrawal and attribution explained on first use.
- At 360 px the dose sheet and copper card fit one column with no horizontal overflow, and lot rows, the kg field and steppers keep 44 px targets.
- Axe reports no serious or critical violations with the dose sheet and copper card open; the copper band's accessible name states the band word, not only its colour.

## Player mental model and learnability

- **Prerequisites:** animals need small amounts of minerals; too much copper hurts sheep; a treated animal's products may need time before sale.
- **Likely misconception:** "More minerals is always better." Copper has a narrow safe band and sheep are far more sensitive than cattle. The copper card must show the band before the dose, and the first toxicity must be explained, not just penalized.
- **First success:** clearing a deficiency flag with one honest dose.
- **Teaching order:** flags and lots, then a dose, then the Night result, then copper assessment, then a toxic outcome, then withdrawal.
- **Safe practice:** practice herd; copper assessment is read-only; a dose is previewed; the withdrawal is visible before any sale.

## Usability risks

- **A mineral dose is given to the wrong species** - prevention: lots filter by species and the copper band appears before confirm; recovery: the outcome card explains toxicity and the withdrawal.
- **A flag is assumed cleared when it is not** - prevention: only the Night result clears a flag, with a timestamp; recovery: the flag history shows the dose and the result.
- **Withdrawal is discovered at sale** - prevention: the chip is on the header and every ticket; recovery: the release date and the blocked outlets.
- **Trust risk: the attribution cap silently changes the gate** - prevention: when the 100-head cap applies, the card says how many head are stamped individually and how many are group-treated, and how that affects sale blocks; the gate should expose an `attributionCapped` state and the UI must not pretend it does before the engine does.
- **A missing lot balance reads as an empty lot** - prevention: an unpublished balance shows "balance not published", never 0 kg; recovery: the inventory panel lists the lot's last known count.
- **The copper confirm is disabled with no visible reason** - prevention: the confirm names the failing input (unknown product, dose out of band); recovery: the band reason is one line and the dose field is focused.

## Emotional experience and pacing

- **Before:** careful attention, like reading a chart.
- **During:** a precise, slightly tense dose decision, sharper at the copper card.
- **After:** quiet satisfaction at a cleared flag; real alarm and responsibility after a toxicity.
- **Peak and ending:** the first fully balanced herd is the peak; the season cost summary is the ending. Remove the feeling of random loss: every flag and every death has a named cause.

## Juice and feedback moments

- **Flag cleared** (level 2): the flag fades with a "cleared on day N" note; reduced motion: static text swap; sound: none.
- **Copper caution band** (level 1): the band appears with its reason as the dose changes; reduced motion: static band; sound: none.
- **Toxicity booked** (level 2): the outcome card settles on head lost, vet cost and withdrawal; reduced motion: static card; sound: one low tone, opt-in.
- **Withdrawal released** (level 3): the chip turns to "released" on the release day and the sale re-enables; reduced motion: static; sound: one warm tone, opt-in.

## Open questions

- Should copper risk be shown as a band, a number, or a story warning?
- How should the attribution cap be explained so a student sees why a group treatment blocks more than expected?
- Is a mineral deficiency best taught by a visual animal cue or by a lab-style report?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Deficiency flags show their source and age, and change only with an engine timestamp.
- [ ] A mineral dose shows lot, kg and cost, and the Night result says which flags cleared.
- [ ] Copper risk is shown read-only before any dose, with the reason.
- [ ] A toxic dose shows head lost, vet cost and the 28-day withdrawal, and the withdrawal blocks every outlet.
- [ ] A species/product mismatch is prevented or explained before it is committed.
- [ ] The 100-head attribution cap is stated where it applies, with its sale-gate consequence.
- [ ] The season summary separates technical support from economic viability.
- [ ] No raw tool name, JSON or product id appears on the dose sheet or copper card; lots are chosen from labelled rows.
- [ ] Dose kg is bounded by the lot and species rule, unit-labelled and defaulted, with the remaining kg and the cost beside it.
- [ ] An incompatible lot is disabled with its reason, and a missing balance reads "not published", never 0 kg.
- [ ] The review shows lot, kg, cost, flags, the copper band and any possible withdrawal before commitment, and ends in an in-dialog receipt.
- [ ] At 360 px both cards have no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape closes with focus returned to the Minerals card.

## Core dependencies (out of scope)

- Mineral balancing, deficiency validation, copper assessment and consequences, withdrawal days and sale-gate authority are engine-owned; the UI displays their results.
- The gate not having an `attributionCapped` field (MN-01) is an engine gap; until it exists the UI states the cap in words and does not simulate a gate outcome.
