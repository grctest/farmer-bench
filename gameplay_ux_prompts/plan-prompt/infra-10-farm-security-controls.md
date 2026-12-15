# Farm security controls - gameplay UX prompt

> Adapted from `prompts/plan-prompt/infra-10-farm-security-controls.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Somebody is casing the farm. You want to make the yard a harder target: string lights, install an alarm, buy better locks, hide a GPS tag in the tank. Then one night you get the alarm, you investigate, and the loss is smaller because of what you built. Security should feel like a plan coming together, not a random penalty.

## Goals

- Make security a catalogue of understandable, priced choices with trade-offs: coverage, power needs, cost and persistence.
- Show one honest deterrence meter that connects controls, patrols and cameras to realized theft loss.
- Make patrol and alarm response active decisions with time and money costs, not passive buffs.
- Show a theft receipt that explains the loss and credits the choices that reduced it.
- Prevent illusion: a control that does not change the loss path is called out, not sold as protection.

## Where it appears

- **Guided Farm:** a `Security` card in the `Buildings & works` or `Money desk` area, with a deterrence meter, installed controls and `Patrol` / `Investigate` actions. Theft warnings and alarm events arrive in the `Inbox` and on the `Deadline wall`.
- **Manual:** `More tools` -> `Security`; install control, run patrol, raise alarm, investigate alarm, `get_security_status`; the schema form uses a control picker with cost and coverage.
- **AI cockpit:** a `Security monitor` with the deterrence breakdown, installed controls, patrol clock, alarms and the model's calls, plus the theft line each decision affected.

## Core loop

1. The player sees `Theft risk this week` and a deterrence meter at `Low`.
2. They open the Security card and compare controls: lighting $1,800 (0.2 coverage, needs power), alarm $2,600 (0.28), locks $450 (0.12), GPS $1,200 (0.22).
3. They install one, see the cost and the meter rise, and schedule a patrol.
4. During the week an alarm fires; they investigate and get a report: intruder left, loss avoided or a smaller loss.
5. At the next theft event the receipt shows `Loss $X - reduced by lighting, locks and a recent patrol`. The meter and the ledger agree.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Browse controls | Security card > `Harden` | None | Catalogue with cost, coverage, power, persistence |
| Install control | Catalogue row | Site, confirm | Posts one cost, records one control id, raises deterrence |
| Run patrol | Security card | Worker, hours | Refreshes the patrol clock for seven days |
| Raise alarm | Security card or event | Site, reason | Records an alarm with a time and location |
| Investigate alarm | Inbox or Security card | Worker, hours | Turns the alarm into a paid response with an outcome |
| View status | Security card | None | Deterrence breakdown and installed controls |
| Remove or expire | Control row | Confirm | Removes an expired control with a receipt |
| Set patrol reminder | Security card | Day | Inbox reminder when the patrol clock is stale |

- Install is one confirm that names the control and price (`Install lighting - $1,800`); a powered control checks power before the cost posts.
- Worker, site and control fields are pickers; worker options are grouped by availability, a disabled worker keeps the reason (`off shift until day 4`), and patrol hours are bounded to the shift.

## Screens and panels

- **Deterrence meter:** a labelled bar from `Low` to `High` with the numeric factor and a `Why?` breakdown: cameras, controls (coverage × condition), patrol recency, exposure (fences/gates), cap.
- **Control catalogue:** cards with name, one-line effect, cost, coverage, power need, 365-day persistence and `Install`.
- **Installed controls list:** name, site, installed day, expires day, condition, coverage contribution, `Remove`.
- **Patrol panel:** last patrol day, `deterrence active for N more days`, `Run patrol` with cost and worker picker.
- **Alarm inbox:** alarm time, site, `Investigate` and `Dismiss` (with a warning that dismissing leaves it unresolved).
- **Investigation report:** who responded, hours, cost, outcome, and the loss effect.
- **Theft receipt:** loss amount, inventory or cash account, and the deterrence breakdown with each contribution.
- **Records > Security:** history of controls, patrols, alarms and thefts.

## Feedback and consequences

- **Before installing:** cost, coverage, power need, persistence, and the meter after installation.
- **On install:** cash decreases once, the control appears, the meter moves, and a receipt names the id.
- **Patrol:** cost and worker hours post once, and the meter's patrol segment renews for seven days with a countdown.
- **Alarm:** an Inbox item with a time and site; investigation costs money and time and produces an outcome.
- **Theft night:** one loss line capped at available cash, with the deterrence factors listed. No unexplained debit.
- **Warnings:** patrol stale, control expiring, alarm unresolved, power missing for a powered control.
- **Fairness:** the player can inspect the breakdown at any time, before and after a loss.
- **In-dialog receipt:** install, patrol and investigation keep their outcome on screen - control id in a disclosure, cash after, meter before → after - with a link to Records > Security.
- **Deal visible before commitment:** the install sheet and the patrol panel restate cost, meter after and the expiry or active days above the confirm.

## Progression and unlocks

- Unlocks with the first theft warning or the `Farm security` objective.
- Tutorial 1: install one control and see the meter. Tutorial 2: run a patrol. Tutorial 3: investigate an alarm.
- Later: cameras from automation, better controls, a security plan checklist and a `Risk review` objective.
- Mastery badge: "No unresolved alarms for a season" and "Reduced a theft loss with a planned defence".

## Failure and recovery

- `A control is already installed.` The install is refused and the existing control is shown; it must not stack silently.
- `No power for this control.` Offers generator or a non-powered control.
- `The patrol clock expired.` Explains the lost deterrence and offers `Run patrol`.
- `Alarm already investigated.` Read-only report.
- `No cash for the patrol.` Gap and alternatives.
- `Theft occurred despite controls.` The receipt explains the factors and what would have helped, without blame.
- A rejected action changes no cash, controls or deterrence.

## Workers and automation

- A `security worker` performs patrols and investigations; hours and fatigue appear in the action.
- Cameras are an automation asset: serviced, powered cameras contribute to deterrence and appear in the breakdown.
- Automation can raise an alarm and notify; investigation stays a decision.
- The AI cockpit shows the model's patrol/investigate choices and the deterrence before and after.

## Accessibility and comfort

- Deterrence is a number and a word, not only a colour.
- The breakdown is a real list with each factor and its contribution.
- Alarm events are announced and keyboard reachable.
- The catalogue is a table with headers and readable prices.
- Sound alarms are optional with a visual equivalent.
- Reduced motion keeps the meter update instant.
- At 360 px the control catalogue rows stack as cards without horizontal scroll; `Install`, `Patrol` and `Investigate` keep 44 px targets.
- Axe is clean (no serious/critical) on the Security card and the alarm inbox; `Investigate` names the alarm site and time.

## Player mental model and learnability

- **Prerequisites:** the student knows theft exists in the game and that a patrol, a lock or a camera costs money and worker hours.
- **Likely misconception:** buying any control removes theft. The deterrence meter is a capped sum of coverage, patrol recency, exposure and condition, so the `Why?` breakdown must be open before and after a purchase.
- **First success:** install lighting and watch the deterrence factor rise on the meter with the cost posted once.
- **Teaching order:** read the meter and its breakdown, install one control, run a patrol, investigate an alarm, read a theft receipt.
- **Safe practice:** a week with no theft event where the player can experiment with controls and a patrol before the first loss.

## Usability risks

- **Stacking the same control twice** - prevention: the install action checks for an existing control and refuses with it shown; recovery: the card opens the existing control with its condition and expiry.
- **Letting the patrol clock lapse unnoticed** - prevention: the patrol panel counts down the seven active days and the Inbox warns when it is stale; recovery: `Run patrol` sits on the warning itself.
- **Dismissing an alarm by accident** - prevention: `Dismiss` warns that the alarm stays unresolved; recovery: Records > Security reopens it read-only.
- **Distrusting the theft line** - prevention: every loss lists the deterrence contributions and the cash cap; recovery: the receipt can be reopened any time from the ledger.
- **A coverage figure read as guaranteed protection** - prevention: the meter is labelled a deterrence factor with a cap, never `% safe`; recovery: the theft receipt credits each factor and states the cap.
- **A powered control installed with no power and no warning** - prevention: the catalogue row says `needs power` and the confirm blocks with `No power at the yard`; recovery: the confirm links the generator or a non-powered control.

## Emotional experience and pacing

- **Before:** vulnerability after a theft warning, mixed with curiosity about the catalogue.
- **During:** planning satisfaction as controls and a patrol come together, then a jolt when the alarm fires.
- **After:** agency - the loss was smaller because of choices the player made - or an honest explanation when it was not.
- **Peak and ending:** investigating the alarm is the peak; the theft receipt is the ending, and it must credit the plan without blaming the player.

## Juice and feedback moments

- **Deterrence meter rises on install** (level 1): the bar steps up with the factor and the `Why?` entry that caused it highlighted; reduced motion: instant value; sound: none.
- **Alarm arrives** (level 2): an Inbox item and a card pulse with time and site; reduced motion: static card with a badge; sound: optional alarm tone with a visual equivalent.
- **Theft receipt** (level 3): the loss settles once while each deterrence factor is credited in turn; reduced motion: final breakdown shown at once; sound: none.

## Open questions

- Should a control's coverage be shown as a percentage or as expected dollars saved per theft night?
- What patrol cadence feels worth the worker hours without becoming a chore?
- Does investigating an alarm need a chance of a false lead to feel real, or would that just feel unfair?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain what each control does and what it costs.
- [ ] The deterrence meter has a readable breakdown before and after a purchase.
- [ ] A patrol visibly renews deterrence and expires after its window.
- [ ] An alarm has a real investigation outcome, not just a notice.
- [ ] A theft receipt credits the controls that reduced the loss.
- [ ] The same control cannot be installed twice or stack beyond the published cap.
- [ ] A rejected action changes nothing.
- [ ] The install confirm names the control and price and shows the meter after before the cost posts.
- [ ] The patrol panel shows active days, cost and worker hours, and renews the meter segment for seven days.
- [ ] The deterrence meter is labelled a capped factor, never a safety percentage.
- [ ] The theft receipt lists each contribution and the cap, and can be reopened from Records > Security.
- [ ] A test names the behaviour: a second install of the same control is refused and the existing control is shown.

## Core dependencies (out of scope)

- Control pricing, coverage, caps and the deterrence formula are engine-owned.
- The theft-night loss path and its breakdown must be exposed in the journal or observation.
- Patrol recency and alarm outcomes need persisted state.
- Duplicate-install refusal and the deterrence cap are engine rules; if the engine currently stacks duplicates, that is a core fix before the UI can promise otherwise.
- Camera servicing and power come from the automation and power seams.
