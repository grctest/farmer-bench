# Beekeeper-coordination-bloom-spray farmer - gameplay UX prompt

> Adapted from `prompts/environmental-prompts/36-beekeeper-coordination-bloom-spray-farmer.md`. Focus: the Guided Farm experience of spray windows, hive adjacency, pollinator notices and standing.

## Player fantasy

You are the beekeeper everyone calls before the sprayer rolls. You want to feel the responsibility of a blooming field, a full hive and a spray window - and the payoff when one good notice keeps the bees safe and the neighbours happy.

## Goals

- **See the risk:** spray windows, pollinator restrictions, hive adjacency and your standing in one place.
- **Make legality clear:** spraying a blooming crop beside hives should be blocked or warned with the reason, not quietly allowed.
- **Show drift:** off-target drift from a neighbouring spray should be visible as exposure at each hive.
- **Make poisoning legible:** colony strength and honey lost to spray exposure should be attributed to the spray event.
- **Make coordination matter:** notifying pollinators before application should visibly change the outcome, and a late notice should visibly not.
- **Protect standing and yield:** fallout should dock standing, and the bee-hazard yield factor should read from live colonies.
- **Learn the year:** the recap shows coordination wins and careless sprays.

## Where it appears

- **Guided Farm:** the Spray window board on the Apiary desk, the hive adjacency card, the Notify button with lead time, the standing ledger and the fallout receipt.
- **Guided Farm:** Journal alerts when a neighbouring spray is scheduled and when a hive sits within drift distance.
- **Manual:** `get_apiary_quality`, `get_bee_treatment_guard`, `nearestSensitiveNeighbour`, the spray form with `pollinatorAllowed`, and the `notifyPollinators` form.
- **AI cockpit:** the apiary job view with the spray window inputs, the notice call and its effect, the standing delta, and rejected calls.

## Core loop

1. **Notice** the spray board: a bloom field, a hive nearby, a scheduled application.
2. **Choose** to notify the pollinator, move the hive, delay the spray, or accept the risk.
3. **Confirm** with lead time, recipients, expected drift exposure and the standing consequence.
4. **See** the outcome: notice effective or late, exposure suppressed or damage posted, standing changed.
5. **Plan** ahead: keep the low-drift buffer, schedule sprays outside bloom, or relocate before the next window.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read the spray board | Apiary desk > Spray | - | Windows, bloom stage, hive distance, wind |
| Check legality | Spray form | Field, product | `pollinatorAllowed`: allowed, blocked or warned with a reason |
| Notify pollinators | Spray board > Notify | Field, lead time | Notice recorded; effect on exposure shown |
| Move a hive | Hive card > Move | Hive, site | Move stress and new drift exposure previewed |
| Spray a field | Field card > Spray | Field, window | Application outcome, drift and any fallout |
| Read standing | Standing ledger | - | Standing, recent changes and causes |
| Inspect fallout | Journal > Fallout | Event | Colony damage, standing hit, honey loss |
| Review the season | Season recap | - | Coordinated vs careless sprays |

- The notice composer takes field, recipient and lead-time controls, and as lead time changes it reads "effective before 14:00" or "too late" in words; hive moves use hive and site pickers with drift exposure previewed at the destination.
- The spray form's legality is a read-only chip (allowed, blocked, warned) with the pollinator reason spelled out, and the spray window is a picker of scheduled applications, not a typed time.

## Screens and panels

- **Spray board:** each scheduled application as a row with field, bloom stage, distance to the nearest hive, wind forecast band and a legality chip.
- **Notice composer:** field, recipients, a lead-time control with "effective before X" vs "too late", and a plain-language summary.
- **Hive adjacency card:** hives sorted by distance, drift exposure estimate and the buffer certification state.
- **Standing ledger:** the standing value, the last five changes, each with its event and a link.
- **Fallout receipt:** colony, spray event, strength lost, honey lost, standing hit, and the notice status at application time.
- **Spray dialog:** wind band, buffer distance, bloom stage and the pollinator warning before confirm.
- **Empty state:** "No spray windows nearby. Hives are clear of scheduled applications."

## Feedback and consequences

- **Before commitment:** legality, drift exposure as an estimate with wind uncertainty, the standing consequence, and whether a notice would be effective.
- **After commitment:** the application result, whether the notice suppressed exposure, colony and honey deltas, the standing change, and journal lines.
- **Warnings:** a spray scheduled within the drift buffer of a hive, bloom on the target field, a notice that will arrive too late, wind shifting toward the hive.
- **Never hide:** that a notice was sent but was too late to protect, or that a standing loss came from a specific fallout.
- **Receipt:** a notice receipt shows field, recipients, sent time and whether it was effective before application; a fallout receipt keeps colony, strength lost, honey lost, standing hit and the notice status at application time.
- **The deal before commitment:** the notice confirm says "effective" or "too late" in words before sending, and the spray preview shows drift exposure as an estimate with the wind band.

## Progression and unlocks

- **New player:** one field, one hive and one spray window; Notify is introduced with a drafted notice.
- **Mid game:** drift distance, standing and moving hives.
- **Later:** low-drift certification buffers, multiple neighbours, and the season comparison.

## Failure and recovery

- "Notice sent 2 h before application - the required lead time is 24 h. Protection: none." -> Resend now or move the hive.
- "This spray is blocked: the field is in bloom and hives are within the pollinator buffer." -> Choose another window.
- "Fallout recorded: Hive 2 lost strength; standing -N." -> The receipt links to the notice timeline.
- "No sensitive neighbour information is available for this site." -> Honest unavailable state.

## Workers and automation

- The sprayer is a work order; the queue shows the application time, the notice state and the wind gate.
- A notice is a scheduled task with a lead time; the crew panel shows who sends it and when.
- A hive move is a work order with move stress and a settle period on the hive card.

## Accessibility and comfort

- Standing is a number with a label and a trend, not a color.
- Lead time is shown in hours and as a plain sentence ("too late").
- Wind in km/h, distances in m, money with currency.
- Notices are announced to screen readers with field, time and status.
- Reduced motion: the board does not flash; fallout uses a static receipt.
- No sound-only warning for a spray window.
- At 360 px the spray board rows and notice composer stack with no horizontal overflow; Notify, Move and Spray are 44 px targets.
- Axe clean on the Apiary desk with the notice composer open; standing is announced as "standing 64, falling", matching its visible label and trend.

## Player mental model and learnability

- **Prerequisites:** bees forage on blooming crops, spray drift can reach hives, and neighbours share the landscape.
- **Likely misconception:** "A notice is just a courtesy; the spray is the sprayer's business." A timely notice changes exposure - the composer shows effective vs too late, and the receipt repeats it.
- **First success:** send a timely notice and see the drift exposure drop on the hive card.
- **Teaching order:** spray window -> bloom + adjacency -> legality -> notice lead time -> drift exposure -> fallout and standing.
- **Safe practice:** Practice mode; the first spray is a neighbour's, with a notice already drafted.

## Usability risks

- **The "notified" badge is trusted after a late notice** - prevention: the badge reads "protected" only when the lead time was met, otherwise "late"; recovery: the receipt shows the timeline.
- **Moving hives looks free** - prevention: the move dialog shows the move stress and the days to recover; recovery: the hive card tracks recovery.
- **Standing loss is unexplained** - prevention: every change links to its fallout event; recovery: the ledger history.
- **Trust risk: drift exposure is shown as a precise number** - prevention: label it an estimate with the wind band; recovery: the receipt shows the actual damage.
- **Notify is disabled with no reason** - prevention: the control says "no pollinator contact for this field" or "notice already sent 2 h ago"; recovery: the board shows the neighbour contact and the notice history.
- **An unknown neighbour distance shows as 0 m** - prevention: "distance not published" instead of a number; recovery: the board marks the field as unavailable rather than near.

## Emotional experience and pacing

- **Before:** neighbourly vigilance.
- **During:** urgency while the spray window narrows.
- **After:** relief when the notice lands; a heavy, attributable regret when it does not.
- **Peak and ending:** the peak is a spray that passes with no hive harm; the ending is the standing ledger at season close. Remove: vague guilt with no receipt.

## Juice and feedback moments

- **Notice delivered** (level 1): the notice chip flips to "protected" and the hive card's exposure eases down; reduced motion: chip and value only; sound: none.
- **Spray window passes safely** (level 2): the board row closes with a soft check and the hives stay green; reduced motion: static check; sound: a distant sprayer fading, opt-in.
- **Fallout receipt** (level 2): the receipt lands with each line counting up - strength, honey, standing; reduced motion: final lines; sound: none - no fanfare for harm.

## Open questions

- How long should a notice remain effective - the rest of the day, the application, or the whole window?
- Should the player ever control the sprayer as well as the hives, or is this always a neighbour?
- How recoverable should standing be after a fallout?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] The spray board shows bloom stage, hive distance, wind and legality for each window.
- [ ] Spraying a blooming field beside hives is blocked or warned with a reason.
- [ ] A timely notice visibly reduces exposure; a late notice visibly does not.
- [ ] Drift exposure appears on the hive card and in the fallout receipt.
- [ ] Standing changes are itemized and linked to their cause.
- [ ] The season recap distinguishes coordinated and careless sprays.
- [ ] Field, recipient, lead time, hive, site and spray window are pickers; no hive, field or neighbour id is typed.
- [ ] The notice composer states "effective" or "too late" before sending, and the receipt keeps the sent time and outcome.
- [ ] Drift exposure is labelled an estimate with the wind band, and the fallout receipt shows the settled colony, honey and standing losses.
- [ ] An unknown neighbour distance says "not published", never 0 m.
- [ ] The Apiary desk at 360 px has no horizontal overflow; axe is serious/critical clean with the notice composer open.

## Core dependencies (out of scope)

- Pollinator legality, off-target drift, spray exposure on colonies, fallout standing and the bee-hazard yield factor are engine-owned.
- Whether a notice suppresses exposure, and for how long, is engine behavior; the UI displays the published state and never promises protection the engine does not apply.
- The low-drift buffer certification thresholds are catalog values.
