# Rumour-reliability farmer - gameplay UX prompt

> Adapted from `prompts/extra-prompts/information/02-rumour-reliability-farmer.md`. Focus: the Guided Farm experience of weighing town gossip by its trust signal and turning what you learn at events into real, visible changes on the farm.

## Player fantasy

You are the farmer everyone talks to at the co-op: the rain rumour, the pest warning, the tip about a buyer. Some of it is gold and some is noise. You want to read the room, know which talkers have been right before, decide which event is worth your evening, and feel the knowledge you gained change a real decision the next morning.

## Goals

- **Weigh gossip:** every rumour row shows who said it, its reliability tag and its age.
- **See the trust signal work:** a rumour's truth rate is readable and visibly affects how the town board ranks it.
- **Convert listening into knowledge:** attending an event grants a knowledge flag the player can see and use.
- **Make flags matter:** a flag changes a risk rate or a work-order recommendation, not just a badge.
- **Spend evenings wisely:** events cost time and sometimes cash, so the trade-off is clear before the player goes.
- **Learn to discount:** after a rumour is confirmed or contradicted, the player can see the tag's track record.

## Where it appears

- **Guided Farm:** the Town board card in the inbox, the event calendar chip on the day planner, the knowledge-flag shelf on the farm desk, and the field risk card.
- **Manual:** the rumour read and event-attendance forms with a town picker - brief.
- **AI cockpit:** the rumour and flag call log with the trust tag applied to each decision - brief.

## Core loop

1. **Notice** a new rumour card on the town board, tagged by the speaker.
2. **Read** the claim, the reliability tag, the truth rate and the age.
3. **Choose** a follow-up: ask around, attend an event, or ignore it.
4. **Attend** an event and see the knowledge flag it grants.
5. **Watch** the flag change a field risk line or a work-order suggestion.
6. **Review** the rumour afterwards: confirmed, contradicted or still open.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read a rumour | Town board | Rumour card | Opens the claim with speaker, tag, truth rate and age |
| Compare speakers | Town board > Sources | Topic | Rows ranked by tag with past hits and misses |
| Attend an event | Event calendar | Event | Costs the evening; grants a knowledge flag |
| Inspect a flag | Flag shelf | Flag | Shows what it changes, where, and for how long |
| Apply a flag | Field risk card | Field | Opens the affected work order with the flag noted |
| Close a rumour | Town board | Outcome | Records confirmed or contradicted |

- **Control specificity:** "Attend an event" is an event picker grouped by evening with cost and knowledge kind on each option; "Close a rumour" is an outcome select (confirmed / contradicted / still open) with an optional note, not a free-text verdict.
- **Bounds, units, defaults:** the event list defaults to tonight's first affordable event; the evening is a whole unit and cash carries a currency unit, both read-only from the engine.
- **Picker over id:** a flag is applied from its shelf chip and a field from the field card's words (name, crop, current risk band), so no flag, rumour or field id is typed.

## Screens and panels

- **Town board:** rumour cards with a speaker portrait, a reliability tag ("usually right", "guessy"), a truth-rate chip and an age chip.
- **Event calendar:** tonight's events as cards with cost, time and the kind of knowledge they grant; a "what you already know" line.
- **Knowledge-flag shelf:** one chip per flag with its source event and its effect in plain words ("fox risk -10% at field 2").
- **Field risk card:** the current risk band with a "because you know..." note naming the flag.
- **Empty state:** "The town is quiet today. Check the event calendar, or read the board tomorrow morning."
- **Unavailable state:** "This speaker has no track record yet. Their tag will appear after two confirmed rumours."

## Feedback and consequences

- **Before commitment:** attending an event shows the evening cost, the cash cost if any, and the kind of flag expected - never a guarantee of a specific flag.
- **After commitment:** the flag lands on the shelf with a journal line "Learned from the harvest fair: fox pressure easier to spot".
- **Warnings:** "This rumour is older than the phase it describes" and "This speaker has been wrong twice this season".
- **Never hide:** the speaker, the tag, the age, or the fact that a truth rate is a historical estimate rather than a promise.
- **In-dialog receipt:** the event dialog ends with a receipt - event, evening spent, cash spent, the flag granted or "no new knowledge" - and a "Read the board" action; closing a rumour shows the speaker's tag before -> after.
- **The deal is visible before commitment:** the attend preview names the evening and cash cost, the kind of knowledge expected (never a guaranteed flag) and what the speaker's tag currently claims, above the button.

## Progression and unlocks

- **New player:** one speaker and one simple rumour, so the tag is explained with a single example.
- **Early:** the event calendar opens and the first knowledge flag appears on the shelf.
- **Mid:** multiple speakers disagree, and flags stack on the same field.
- **Later:** flags can be compared, and expired flags fade with a date rather than disappearing silently.

## Failure and recovery

- "That event has already started. The next one is tomorrow evening." -> the calendar offers the next slot.
- "You already know what this event teaches." -> shows the existing flag instead of charging again.
- "This flag does not apply to the selected field." -> the field picker greys out the field and says why.
- "This rumour was contradicted. The speaker's tag was lowered." -> the card stays on the board with its outcome.
- No failed attendance is silent: the evening or cash is either returned or clearly spent.

## Workers and automation

- Crew do not attend events for the player; the evening is the player's own time.
- A field hand can show the flag on the work order, but the flag is knowledge, not a task, and never auto-changes a job.
- If an automation suggests a treatment because of a flag, the suggestion card names the flag and stays skippable.

## Accessibility and comfort

- Rumour cards read as "speaker, claim, tag, truth rate, age" for screen readers.
- Reliability is a word plus an icon, never a colour alone; confirmed and contradicted use plain labels.
- Truth rate is shown as a band with its sample size ("right 4 of 5"), not a bare percentage.
- Reduced motion: flag chips appear without a bounce; sound for a confirmed rumour is opt-in.
- The board is keyboard navigable, and closing a card returns focus to its place in the list.
- Event cards state time and cost in plain words before the player commits.
- Keyboard path: town board -> rumour card -> event calendar -> Attend -> flag shelf, with Escape closing the card and focus returning to its board row.
- At 360 px the board, calendar and shelf stack in one column with no horizontal overflow; speaker cards and Attend buttons are 44 px targets; axe reports no serious or critical violations with the event dialog open.

## Player mental model and learnability

- **Prerequisites:** the student knows people can be wrong and that a track record is evidence, not truth.
- **Likely misconception:** "A rumour repeated by three people is more true." The board shows that repetition is one speaker agreeing with another, while the tag counts independent hits.
- **First success:** attending one event and seeing a flag change a field risk line.
- **Teaching order:** what a rumour is -> who said it -> how reliable they have been -> what an event teaches -> how a flag changes a decision.
- **Safe practice:** Practice mode with a fixed town cast; attending and closing rumours costs nothing there.

## Usability risks

- **A truth rate is read as certainty** - prevention: the chip shows the band and the sample size; recovery: the speaker card lists the actual hits and misses.
- **A flag is assumed permanent** - prevention: every flag chip shows its expiry; recovery: the shelf keeps expired flags greyed with their date.
- **A repeated rumour feels more credible** - prevention: the card groups repeats under one speaker instead of inflating the count; recovery: the compare view shows independent sources.
- **Trust risk: the tag looks like an engine truth value** - prevention: the card labels it "based on past rumours" and never shows a hidden pressure number; recovery: the player can read the underlying hits and misses.
- **The Attend button is disabled with no visible reason** - prevention: a sold-out or unaffordable event stays listed with "starts tomorrow" or the shortfall; recovery: the calendar offers the next slot.
- **A missing truth rate is read as a perfect record** - prevention: a speaker with no confirmed rumours shows "no track record yet", not 100% or a blank; recovery: the tag appears after two confirmed rumours.

## Emotional experience and pacing

- **Before:** the cosy curiosity of a small town.
- **During:** social judgment - who to trust, which evening to spend.
- **After:** the quiet satisfaction of knowing something that changes tomorrow's work.
- **Peak and ending:** the peak is a rumour that turns out true and a flag that saves a field; the ending is a town board that feels like a network the player has learned to read, not a slot machine.

## Juice and feedback moments

- **Flag earned** (level 2): the chip snaps onto the shelf with its source event; reduced motion: chip fades in; sound: a short brass note, opt-in.
- **Rumour confirmed** (level 2): the card stamps "confirmed" and the speaker's tag ticks up; reduced motion: static stamp; sound: a soft stamp, opt-in.
- **Town milestone** (level 3): after five confirmed rumours the board gains a small almanac ribbon; reduced motion: static ribbon; sound: a brief fair bell, opt-in.

## Open questions

- How many rumours per day keep the board interesting without turning it into a checklist?
- Should truth rate be a percentage, a band or a simple hit count for students?
- Do knowledge flags need to expire, or does a permanent flag teach the wrong lesson about evidence?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every rumour row shows its speaker, reliability tag and age.
- [ ] Attending an event grants a flag that is visible on the shelf and changes a risk or work-order recommendation.
- [ ] A rumour's outcome (confirmed or contradicted) updates the speaker's track record.
- [ ] No screen shows a hidden wildlife or pest draw behind a rumour.
- [ ] No speaker, rumour, flag or event id appears on a player surface; cards read by name, claim and tag.
- [ ] The event's evening and cash cost are unit-labelled and previewed before attendance, and the granted flag appears in a receipt afterwards.
- [ ] A flag's field picker offers only fields the flag affects and says why the others are greyed out.
- [ ] A speaker without a track record, and a rumour without a truth rate, show honest states instead of zeros.
- [ ] At 360 px the board and event dialog have no horizontal overflow, targets are 44 px, and axe is clean.

## Core dependencies (out of scope)

- Seeded rumour generation, reliability tags and truth rates are engine-owned; the UI displays the published tag and never invents a rate.
- Knowledge-flag effects on risk rates are decided by the engine; the UI shows the flag and its published effect, or an honest "effect not published" state.
- Event content and flags come from the engine's event system; the UI does not author them.
