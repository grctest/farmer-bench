# Farm-security farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/79-farm-security-farmer.md`. Focus: the Guided Farm experience of deterrence, patrols and alarm response over a full season.

## Player fantasy

You are the night watch. The yard lights come on, the alarm wakes you, and the patrol makes a thief choose another farm. The fantasy is protective and a little tense: you never see most of what you prevent, so the reward is a quiet season, a full shed, and an alarm that was answered in time.

## Goals

- **See the gaps**: installed controls, open alarms, patrol recency, deterrence, power needs and coverage per site before a theft night.
- **Buy the right control**: lighting, alarm, lock or GPS tracker - with site validity, cost, condition and power shown.
- **Keep deterrence fresh**: patrol on a seven-day rhythm and understand what refreshes the clock.
- **Answer alarms**: raise, investigate and resolve, with paid response and a bounded record.
- **Understand losses**: theft severity scaled by deterrence, posted once, and never hidden in a vague total.
- **Weigh the spend**: protected versus unprotected seasons, and avoided losses against control and response cost.

## Where it appears

- **Guided Farm:** a Security desk on the farmstead map; a site coverage card; a control palette; a patrol card with the seven-day clock; an alarm inbox; a deterrence breakdown; a power panel link; a theft log; a season comparison; suggestion cards and journal entries.
- **Manual:** the farm-security tool group with entity pickers and schema-driven forms - brief here.
- **AI cockpit:** a security view of install calls, alarm state changes and rejected codes - brief here.

## Core loop

1. **Notice** the security overview: per-site coverage, open alarms, days since patrol, deterrence band, power state and the next enabling action.
2. **Choose** to install a control, run a patrol, investigate an alarm, or check power.
3. **Confirm** after a preview that names cost, coverage gained, power need, response cost and the deterrence effect.
4. **See** the result: control active, alarm resolved, patrol clock refreshed, cash posted.
5. **Plan** the next patrol before the clock lapses, with the season comparison as the long view.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read security status | Security desk | Site | Controls, alarms, patrol age, deterrence, power and gaps |
| Install a control | Security desk > Site > Install | Site, control | Lighting, alarm, lock or GPS tracker with cost and condition |
| Run a patrol | Security desk > Patrol | Site | A paid patrol that refreshes the seven-day clock |
| Raise an alarm | Security desk > Alarm | Site | A high-severity alarm record that needs a response |
| Investigate an alarm | Alarm inbox > Investigate | Alarm | A paid response that resolves the alarm once |
| Review losses | Security desk > Theft log | Season | Each theft with its severity, deterrence and posted loss |
| Compare seasons | Season desk > Security comparison | Season | Protected and unprotected outcomes with costs |
| Pick a control | Control palette | Site, control | One card per control with coverage, cost, power need and condition; an owned or invalid control is disabled with its reason |
| Set the patrol site | Patrol card | Site | A site picker showing each site's patrol age and cost, defaulting to the oldest patrol |

## Screens and panels

- **Security overview (always visible):** one row per site with control icons, condition dots, power state, patrol age, deterrence band, open alarms and the enabling verb.
- **Control palette:** one card per control with what it covers, cost, power need, condition, and the effect it adds.
- **Patrol card:** days since the last patrol, the seven-day clock, the cost, and what lapses when it runs out.
- **Alarm inbox:** alarm rows with site, severity, time raised, response cost and a one-time "investigate" action.
- **Deterrence breakdown:** each factor - serviced and powered cameras, control condition, persistence, power availability, patrol recency - as a separate labelled row, with the combined band.
- **Theft log:** date, site, severity, the loss, and a plain sentence on what lowered or raised it.
- **Power panel link:** which controls need power and what happens in an outage.
- **Season comparison:** protected and unprotected columns with losses, control cost, response cost and net.
- **Empty state:** "No controls yet. The palette shows what each one covers and the patrol card shows what a patrol costs."

## Feedback and consequences

- **Before commitment:** control cost, coverage gained, power requirement, patrol cost, response cost, and the deterrence change as an estimate or engine value.
- **After commitment:** cash posts, the control appears on the site, the patrol clock resets, the alarm resolves, and the journal records it.
- **Warnings:** coverage gap, open alarm, patrol about to lapse, power outage, and a theft that occurred at an unprotected site.
- **Never hide:** that deterrence lowers risk rather than guaranteeing safety, the response cost of an alarm, or the loss that was actually posted.
- **In-dialog receipt:** an install, patrol or alarm response keeps its receipt in the dialog - seal, site, control or alarm, cost, the coverage or deterrence change and the clock reset - until the player dismisses it.
- **Deal before commitment:** the review repeats cost, coverage gained, power need, response cost and the deterrence change on one screen, marked estimate or engine value, and Back keeps the site and control.

## Progression and unlocks

- **New player:** one site and one lighting control; "See the gap" -> "Install a light" -> "Run a patrol".
- **Mid game:** alarms, locks, GPS trackers, multiple sites.
- **Later:** a hardened farm, alarm response routine, and the protected-versus-unprotected comparison.

## Failure and recovery

- "No power at this site. The alarm is installed but not deterring." -> Open the power panel.
- "This site already has a lock." -> The palette marks owned controls.
- "The alarm was already investigated." -> Link to the resolved record.
- "The alarm list is full. Investigated records are pruned as new alarms arrive." -> The inbox shows open alarms first and keeps resolved records inspectable.
- Every rejection stays in the journal with a plain code and the next valid action.

## Workers and automation

- Patrols are work orders: the crew panel shows who runs them and what waits when nobody is free.
- Alarm response is a paid job with a crew and a cost; the inbox shows the waiting time.
- Power for controls is an infrastructure dependency, not a hidden assumption; an outage is visible and recoverable.

## Accessibility and comfort

- Full keyboard path: map -> Security desk -> site card -> install or patrol dialog -> confirm; focus is trapped and restored.
- Control state, alarm severity and deterrence band carry an icon and a word, never color alone.
- Units always: %, days and $, with tabular figures for money.
- The deterrence breakdown is a table with a text summary; no chart is required to understand it.
- Reduced motion removes the alarm pulse; the alarm remains in text. Sound is opt-in.
- 8th-grade copy; "deterrence", "coverage" and "GPS tracker" are explained on first use.
- At 360 px the security overview rows stack with no horizontal overflow, and control cards, alarm rows and the patrol button keep 44 px targets.
- Axe reports no serious or critical violations on the security desk and alarm inbox; the deterrence band's accessible name states the band word and each factor row its value.

## Player mental model and learnability

- **Prerequisites:** the student knows theft happens, that locks and lights discourage it, and that alarms need a response.
- **Likely misconception:** that one camera makes a farm safe, and that insurance is security. The deterrence breakdown and the theft log must show that controls, power and patrols combine.
- **First success:** installing lighting at a site and seeing the next alarm resolved with a paid response.
- **Teaching order:** see the gap -> install a control -> patrol -> answer an alarm -> read deterrence -> compare the season.
- **Safe practice:** practice mode with one site; controls are purchases but not irreversible; an alarm can be investigated at a shown cost.

## Usability risks

- **A coverage gap is believed covered** - prevention: the site row shows a gap icon and the deterrence breakdown names the missing factor; recovery: the palette suggests a matching control.
- **An alarm is left unanswered** - prevention: the inbox is in the daily view with severity and waiting time; recovery: the response action is one click.
- **The patrol clock is forgotten** - prevention: days remaining and a warning at the end of the week; recovery: a one-click patrol.
- **The deterrence number is read as a guarantee** - prevention: label it a factor that lowers risk, not a shield; recovery: the theft log shows losses at high deterrence.
- **A control is disabled with no visible reason** - prevention: an owned control says "installed" and an unpowered site says "no power" on the card; recovery: the power panel link shows the fix.
- **A missing deterrence factor reads as zero** - prevention: an unpublished factor shows "not published", never 0%; recovery: the deterrence breakdown lists what is actually measured.

## Emotional experience and pacing

- **Before:** vigilance - the farm is exposed at night.
- **During:** tension at an alarm, then purposeful response.
- **After:** relief when the alarm is resolved; resolve when a loss posts.
- **Peak and ending:** the peak is a theft prevented by a patrol that was just in time; the ending is the season comparison with losses below control cost. Remove the feeling of futility: a loss should always explain what to change.

## Juice and feedback moments

- **Control installed** (level 2): the site row lights its icon and the coverage gap closes; reduced motion: static row; sound: a solid latch click, opt-in.
- **Alarm raised** (level 2): the alarm card lands with severity and site; reduced motion: static card; sound: one urgent but low tone, opt-in.
- **Patrol completes** (level 1): the seven-day clock resets with the date; reduced motion: static clock; sound: none.
- **Theft prevented** (level 3): the theft log records a reduced loss and the deterrence band holds; reduced motion: final numbers; sound: a quiet, relieved exhale, opt-in.

## Open questions

- Should the player ever see the thief, or only the loss and the alarm?
- Is a patrol better as a click or as a small night-time route puzzle?
- How much should insurance interact with security, if at all?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Each site shows controls, condition, power, patrol age and coverage gaps.
- [ ] A control shows what it covers, its cost and its power need before install.
- [ ] An alarm can be investigated once, at a shown cost, and the resolved record stays inspectable.
- [ ] The deterrence breakdown lists each factor separately.
- [ ] A theft posts once with its severity, deterrence and loss.
- [ ] The season comparison separates control cost, response cost and avoided loss.
- [ ] Any value the engine does not publish - a future theft chance, a hidden thief - shows an honest unavailable state.
- [ ] No raw tool name, JSON or control id appears on the security desk; sites and controls are labelled choices.
- [ ] Each control card shows coverage, cost, power need and condition, and a disabled control carries its reason.
- [ ] The deterrence breakdown lists each factor separately, and an unpublished factor reads "not published", never 0.
- [ ] The review shows cost, coverage, power, response cost and deterrence change before commitment, and ends in an in-dialog receipt.
- [ ] At 360 px the desk has no horizontal overflow and 44 px targets, axe is serious/critical clean, and Escape closes with focus returned to the site row.

## Core dependencies (out of scope)

- Deterrence math, theft generation, severity and loss scaling are engine models; the UI displays their outputs.
- Control catalog, condition, power requirements and alarm caps are engine rules.
- Cash posting, NAV and the Night ordering of theft are engine authority.
- If the engine does not publish a theft forecast or a per-site deterrence, the UI shows an honest unavailable state rather than a UI estimate.
