# Vertebrate-pest farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/62-vertebrate-pest-farmer.md`. Focus: the Guided Farm experience of wildlife scouting, exclusion and neighbour relations over a full season.

## Player fantasy

You read the field edge like a tracker: tracks in the mud, droppings on the row, a stripped patch of corn. Then you build the defence that holds - netting, exclusion, repellent, rodent control - before the herd finds the next field. The fantasy is protective and practical: fewer losses because you saw the sign first.

## Goals

- **Read the sign**: observed wildlife pressure, which species, how stale the observation is, and where the damage is heading.
- **Know the controls**: species targets, crop coverage, cost and efficacy for exclusion, netting, repellent and rodent profiles.
- **Install deliberately**: pay the cash, place the control, and see its expiry date on the field.
- **Watch decay**: an installed control fades; re-scout and re-install before the damage returns.
- **Keep the peace**: high-pressure alerts, crop-damage complaints, and neighbour standing.
- **Measure the defence**: protected versus unprotected fields through yield, sale gates, cash and NAV.

## Where it appears

- **Guided Farm:** a Pest desk with a Wildlife tab; a field wildlife card with observed pressure and staleness; a scouting sheet; a control catalog; an install dialog; a control timeline with expiry; a complaint card; a standing panel; a season comparison; suggestion cards and journal/inbox lines.
- **Manual:** the wildlife and field-work tool group with entity pickers and schema-driven forms - brief here.
- **AI cockpit:** a wildlife view of scouting calls, control state and rejected install codes - brief here.

## Core loop

1. **Notice** the field wildlife card: observed pressure with a noise range, species hint, days since the last observation, active controls and their remaining life.
2. **Choose** to scout, browse a control, install, re-scout, or read a complaint.
3. **Confirm** after a preview that names cost, target species, crop coverage, expected reduction, duration and the standing consequence.
4. **See** the result: the control appears on the field, cash posts, pressure updates, and the expiry is on the calendar.
5. **Plan** the next scout before expiry, with the season comparison as the long view.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read status | Pest desk > Wildlife | Field | Observed pressure, staleness, active controls and the next enabling action |
| Scout wildlife | Pest desk > Wildlife > Scout | Field | A dated, noisy observation with a species hint and a fee |
| Browse controls | Pest desk > Wildlife > Catalog | - | Species targets, crop coverage, cost, efficacy and duration per control |
| Install a control | Pest desk > Wildlife > Install | Field, control | An active control with a dated expiry and a cash posting |
| Read a complaint | Inbox > Neighbour complaint | Complaint | The affected field, the claimed damage and the response options |
| Compare fields | Season desk > Wildlife comparison | Season | Protected and unprotected fields in yield, cash and standing |
| Review an install | Install dialog > Review | Field, control | Reads back the species and crop match, cost, expected reduction, duration and expiry, and the field's current pressure; the field and control are pickers, and a control that does not cover the crop stays listed with its reason |

## Screens and panels

- **Field wildlife card (always visible):** pressure band with a noise range, "observed 4 days ago" chip, species hint with a confidence word, active controls with days remaining, and the one enabling verb.
- **Scouting sheet:** zone rows with sign counts, a species guess, notes and a "record" action; the fee is shown before the walk.
- **Control catalog:** one card per control with target species, crops covered, cost, efficacy, duration, and a one-line "best for" note.
- **Install dialog:** the match check ("this netting covers corn against deer"), cost, expected reduction, expiry, and the field's current pressure.
- **Control timeline:** a strip per control with install date, expiry and the pressure line underneath, so gaps are visible.
- **Complaint card:** the neighbour, the field, the claimed damage, the standing effect, and the actions - inspect, install, or respond.
- **Standing panel:** current standing, recent complaint events, and what improves or worsens it.
- **Empty state:** "No wildlife observations yet. Scout a field - the pressure is noisy until you walk it."

## Feedback and consequences

- **Before commitment:** scouting fee, control cost, target match, crop coverage, expected reduction, duration, and the standing risk of doing nothing.
- **After commitment:** cash posts, the control badge appears, observed pressure updates on the next read, and the expiry is scheduled.
- **Warnings:** high pressure, a stale observation, a control expiring within the week, a neighbour complaint, and a control that does not cover the crop.
- **Never hide:** that observed pressure is noisy and may lag the hidden pressure, that a control suppresses existing loss rather than creating safety, or the standing effect of a complaint.
- **Receipt in the dialog:** after installing, the dialog keeps the receipt - control, field, cost, target species, expiry date - until dismissed, with "scout this field" as the next step; a work-ordered install says "queued for day X" and links to the queue.
- **The deal before the commitment:** cost, match, expected reduction, expiry and standing risk sit above Confirm; expected reduction is labelled an estimate because observed pressure is noisy.

## Progression and unlocks

- **New player:** one field and one species; "Scout the edge" -> "Install netting" -> "See the damage stop".
- **Mid game:** repellent and rodent profiles, multiple fields, expiry planning.
- **Later:** a protected farm, standing management, and the protected-versus-unprotected comparison.

## Failure and recovery

- "Your last wildlife observation is 9 days old. Controls may be mis-sized." -> Scout again.
- "This control does not cover the crop on this field." -> The catalog filters to compatible controls.
- "The netting expired 2 days ago and pressure is rising." -> Re-install or switch control.
- "A neighbour has complained about crop damage." -> Inspect the field and respond from the complaint card.
- Every rejection stays in the journal with a plain code and the next valid action.

## Workers and automation

- Scouting is an assignable task; the crew panel shows who walks the field and what waits when nobody is free.
- Installation is a work order with an operator and materials; the queue shows when it will run.
- Expiry reminders appear as chores; there is no auto-reinstall and no hidden control.

## Accessibility and comfort

- Full keyboard path: map -> Pest desk -> Wildlife tab -> field card -> catalog -> install dialog -> confirm; focus is trapped and restored.
- Pressure, control state and standing carry an icon and a word, never color alone.
- Units always: days, %, $ and head counts; tabular figures for money.
- The control timeline has a text summary and a table view.
- Reduced motion removes the badge pop; the settled state remains. Sound is opt-in.
- 8th-grade copy; "exclusion", "repellent" and "standing" are explained on first use.
- At 360 px the control catalog and install dialog stack one card per control with no horizontal scroll, and install/cancel are 44 px targets.
- Axe serious/critical clean on the Wildlife tab and the install dialog; the pressure band's accessible name reads "pressure high, observed 4 days ago, ±1 band", matching the visible chip.

## Player mental model and learnability

- **Prerequisites:** the student knows animals eat crops, that a fence can protect a field, and that neighbours notice damage.
- **Likely misconception:** that one control solves all wildlife, and that scouting creates the pest. The catalog must show species and crop coverage, and the scouting sheet must say it only records sign.
- **First success:** installing a matched control and seeing the next scouting record show less damage.
- **Teaching order:** scout -> identify the species hint -> match a control -> watch expiry -> handle a complaint -> compare fields.
- **Safe practice:** practice mode with one field; a control is a purchase but not irreversible; a complaint can be inspected before responding.

## Usability risks

- **A stale observation is read as current pressure** - prevention: the age chip and a warning at the pressure band; recovery: scout again.
- **The wrong control is bought for the species or crop** - prevention: the dialog names both matches and the catalog filters; recovery: the card shows the mismatch before expiry.
- **Hidden pressure is mistaken for no damage** - prevention: the card says observed pressure can lag the field; recovery: a fresh scout or an alert.
- **The pressure number is trusted as exact** - prevention: show a noise range and a confidence word; recovery: repeat scouting narrows it.
- **A disabled Install with no visible reason** - prevention: when cash, a species mismatch or a work-order conflict blocks the install, the reason is written on the control; recovery: the catalog filters to compatible controls.
- **A missing control efficacy read as full protection** - prevention: if the engine does not publish an efficacy, the card says "efficacy not published" and claims no reduction; recovery: the season comparison shows protected versus unprotected outcomes.

## Emotional experience and pacing

- **Before:** curiosity and a protective instinct - something is out there.
- **During:** detective work - reading sign, choosing the defence.
- **After:** relief when the rows stay standing; resolve when a complaint arrives.
- **Peak and ending:** the peak is a protected harvest with a quiet field; the ending is the season comparison and a standing report. Remove the feeling of helplessness: the player should always have a next control to try.

## Juice and feedback moments

- **Sign found** (level 1): the scouting row lands with a species hint and a small footprint icon; reduced motion: static row; sound: a soft rustle, opt-in.
- **Control installed** (level 2): the field edge draws the netting line and the expiry chip appears; reduced motion: static edge; sound: one firm stake tap, opt-in.
- **Complaint arrives** (level 2): a calm amber card with the neighbour and the field; reduced motion: static card; sound: one low note, opt-in.
- **Protected harvest** (level 3): the yield settles above the unprotected baseline; reduced motion: final numbers; sound: a quiet harvest, opt-in.

## Open questions

- How much of the hidden pressure should the player ever see?
- Should neighbours be named characters, or an aggregate standing number?
- Is a control's expiry shown as a hard date or as a fading efficacy bar?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Observed pressure shows its age, noise range and confidence word.
- [ ] A control shows target species, crop coverage, cost, efficacy and expiry before purchase.
- [ ] An expired control is visibly expired and stops claiming protection.
- [ ] A complaint shows its field, its claimed damage and the standing effect.
- [ ] Scouting or installing does not invent damage that was not already there.
- [ ] The season comparison shows protected and unprotected fields on the same axes.
- [ ] Any value the engine does not publish - hidden pressure, a future damage estimate - shows an honest unavailable state.
- [ ] The install dialog uses pickers for field and control, and an incompatible control is listed with its reason.
- [ ] The install receipt - control, field, cost, expiry - stays in the dialog until dismissed, and a queued install is labelled queued.
- [ ] Expected reduction is labelled an estimate; a missing efficacy says "not published", never 100%.
- [ ] At 360 px the catalog and dialog have no horizontal overflow, and axe reports no serious or critical violation.

## Core dependencies (out of scope)

- Wildlife pressure, species profiles, control efficacy, seasonal windows and the isolated wildlife random stream are engine models; the UI displays their outputs.
- Crop damage, yield and grade effects are engine authority.
- Complaint recording, neighbour standing and Night settlement are engine rules.
- If the engine does not publish hidden pressure or a damage forecast, the UI shows an honest unavailable state rather than a UI guess.
