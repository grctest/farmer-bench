# No-op / subsistence control farmer - gameplay UX prompt

> Adapted from `prompts/testing_prompts/10-noop-subsistence-control-farmer.md`. Focus: the Guided Farm experience of doing nothing on purpose - advancing phases and days - and watching the farm's own systems run without you.

## Player fantasy

You are the farmer who stands still and watches: no planting, no selling, just the clock and the Night. The fantasy is *the world keeps its own accounts*: insurance, payroll, tax, upkeep debt and interest all post whether or not you act, and the season's floor is an honest number rather than a blank. It is the quietest kind of test - and the player should leave it knowing that doing nothing is still a choice with consequences.

## Goals

- **The clock is complete**: every phase of every day commits, with no drift and no skipped tick.
- **The tick order holds**: the canonical systems run in order, invariants pass on each tick, and a divergent system set is refused rather than silently changing the physics.
- **The Night posts once**: insurance premia, payroll, tax, obligations, upkeep debt and interest each post exactly once per Night, in the documented order.
- **Neglect accrues**: neglected assets gain upkeep debt points and haircuts as documented, and the player can see the debt grow.
- **The terminal check is consistent**: a do-nothing farm may eventually go bankrupt, and the reason is the same in the dispatcher, the snapshot and the score.
- **The floor is honest**: the NAV is shown under holding and forced-liquidation bases, the score is reproducible, and it is not accidentally positive.
- **The record closes cleanly**: snapshots, the run store and the archive are written and sealed without error.

## Where it appears

- **Guided Farm:** the Farm summary's day strip with an "idle" card, the Finance desk's settlement ticket, the Integrity desk's score floor, and the Day recap. The idle card explicitly says "nothing done today - the Night still ran."
- **Manual:** `end_phase`, `end_day` and `reflect`, plus the settlement and snapshot readouts - brief.
- **AI cockpit:** the sequence of advances, the settlement deltas, and the terminal or score state - brief.

## Core loop

1. **Notice** the idle card: today's phase, the next settlement, and the runway of cash against obligations.
2. **Choose** to advance a phase, advance a day, or reflect - nothing else.
3. **Confirm** the advance, with a preview of what the Night will settle.
4. **See** the settlement ticket post once and the day recap summarize the change.
5. **Plan** nothing - or decide to stop being idle, which the card offers as the next chapter.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Advance a phase | Day strip | - | the next phase, with a committed snapshot |
| Advance a day | Day strip | days | the Night runs once per day, up to 365 |
| Reflect | Journal | - | a summary of the state and the next settlement |
| Read the settlement | Finance desk | night | each posting once, in order |
| Read the score floor | Integrity desk | basis | NAV holding vs forced liquidation |
| Inspect upkeep debt | Equipment desk | asset | debt points, haircut, next accrual |
| Read the terminal reason | Integrity desk | - | the bankruptcy reason or "not terminal" |

- **Control specificity:** advancing a day is a number of days with a stepper bounded to the season's remaining days, and the basis toggle on the score floor is a radio pair (holding NAV / forced liquidation) - never a free-text basis id.
- **Bounds, units and defaults:** the day advance defaults to 1 and is capped at the days left in the year, currency carries its dollar unit and the NAV basis is named in the label, and the upkeep view counts debt points as whole numbers.
- **Picker over id:** the settlement ticket is chosen by Night date from a list of settled nights, and each posting links to its ledger line by name, not by posting id.

## Screens and panels

- **Idle card:** "You did nothing today. The farm still ran its books." with the settlement preview and a one-click "start farming" link.
- **Settlement ticket:** each posting as a row - insurance, payroll, tax, obligation, upkeep, interest - with amount, once-only marker and the order number.
- **Upkeep debt view:** each asset with its debt points, the haircut applied to its value, and a service action that is greyed out only if the asset is unreachable.
- **Score floor panel:** NAV under both bases side by side, the score, and a note that a no-op is a floor, not a strategy.
- **Day recap:** phases advanced, days advanced, postings, and the cash runway.
- **Terminal card:** if the farm fails, the reason, the day, and what liquidation left.
- **Empty state:** "Nothing has been settled yet. Advance the day to run the first Night."

## Feedback and consequences

- **Before commitment:** advancing shows what will settle that Night and the runway after it.
- **After commitment:** the ticket posts and the runway shrinks; nothing is summarized away.
- **Warnings:** the runway under 10 days, an upkeep debt crossing a threshold, an obligation due.
- **Never hide:** a posting that was skipped, a debt that compounded, or a score component that is unavailable - each is shown, and an uncomputed basis is "unavailable", never zero.
- **In-dialog receipt:** the advance confirmation keeps the settlement ticket in place - each posting once, in order, with the runway after - until dismissed, rather than closing into a toast.
- **Deal visible before commitment:** before advancing, the card lists what the Night will settle (each expected posting with its last known amount, labelled as last known) and the runway after, so the idle day is still an informed choice.

## Progression and unlocks

- **Day 1:** the idle card and one phase advance.
- **Early:** day advance and the settlement ticket.
- **Mid:** the upkeep debt view and the score floor.
- **Later:** the terminal path, if the farm runs out, as a deliberately witnessed outcome.
- **After:** the "start farming" link opens the first real action, so the control is also a tutorial.

## Failure and recovery

- "Night settled: 6 postings, each once. Runway: 92 days." -> the ticket.
- "This asset's upkeep debt is past the haircut threshold; its value is reduced by 20%." -> the service action.
- "The farm is insolvent: cash and assets cannot cover the posted obligations. The run ends on day N." -> the terminal card with the reason.
- "This snapshot was already written; the advance was idempotent." -> no duplicate.
- "The score basis is unavailable for this run; only the holding NAV is shown." -> the honest state.
- Every refusal explains that advancing is the only allowed action in this control.

## Workers and automation

Payroll still posts even with nobody assigned, and the crew's idle hours are shown as zero-cost or as posted wages, whichever the engine says. The point is that automation and obligations run without player input, and the player can see them.

## Accessibility and comfort

- Keyboard: space advances the phase, an explicit button advances the day; focus stays on the strip.
- Status is icon + text + color: settled, due, terminal.
- Currency and NAV in tabular figures with the basis named.
- Reduced motion: no ticking clock animation; the phase chip changes instantly.
- The idle card can be dismissed for the session without losing the settlement.
- Keyboard path: the phase chip is a button, Space advances the phase, the day stepper takes digits and arrows, and the settlement ticket rows are focusable with their ledger link.
- At 360 px the settlement ticket rows stack amount under the posting name, the score floor shows the two NAV bases one above the other rather than side by side, and the phase strip wraps; axe reports no serious or critical violations.

## Player mental model and learnability

- **Prerequisites:** time passes, bills come due, and assets wear out.
- **Likely misconception:** that doing nothing is free. The correction: the runway and the upkeep debt are visible from the first advance.
- **First success:** advance one Night and read the ticket, matching each posting to a plain reason.
- **Teaching order:** phase advance -> Night settlement -> upkeep debt -> bankruptcy reason -> score floor.
- **Safe practice:** the whole control is safe by construction; nothing is spent on the player's behalf except what the engine settles.

## Usability risks

- **A do-nothing farm is assumed to be frozen** - prevention: the idle card states that the Night runs anyway; recovery: the ticket shows the postings.
- **The score floor is read as a strategy score** - prevention: the panel labels it a floor and shows both NAV bases; recovery: the "start farming" link.
- **A double-post is missed** - prevention: each ticket row is marked once-only and numbered; recovery: the ledger reconciles.
- **Bankruptcy arrives unannounced** - prevention: the runway warns below 10 days; recovery: the terminal card explains the reason.
- **A skipped posting is read as zero** - prevention: a posting with no amount yet reads "pending - not settled", never $0; recovery: the ticket fills in when the Night commits.
- **The service action is disabled with no visible cause** - prevention: an unreachable asset's row says "unreachable from the yard - move it or service at the shed"; recovery: the row links to the machine's location.

## Emotional experience and pacing

- **Before:** calm curiosity - what happens if I just wait?
- **During:** a quiet rhythm of advancing and reading, with small tension as the runway shortens.
- **After:** understanding that the world is not paused, and relief or acceptance at the outcome.
- **Peak and ending:** the peak is spotting a posting you did not cause; the ending is the score floor and, if it comes, an honest terminal screen. Remove boredom: each day should show one new fact.

## Juice and feedback moments

- **Night settles** (level 1): the ticket rows appear in order, once; reduced motion: instant list; sound: none.
- **Upkeep debt crosses a threshold** (level 2): the asset row shows the haircut with a text reason; reduced motion: static row; sound: one low note, opt-in.
- **Terminal check fires** (level 3): the screen slows and the reason and liquidation summary appear together, no fanfare; reduced motion: static summary; sound: none.
- **Score floor posted** (level 2): the two NAV bases settle side by side; reduced motion: final numbers; sound: none.

## Open questions

- Is an idle control a chapter a student should play, or only a reference run?
- Should the idle card push the player to act, or stay neutral?
- How long is the right idle runway before the floor becomes a lesson?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation (the advance previews its settlement).
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every phase of every advanced day commits a snapshot with no skipped tick.
- [ ] Each Night posting appears exactly once, in the documented order.
- [ ] Upkeep debt and its haircut are visible as they accrue.
- [ ] The bankruptcy reason matches across the dispatcher, the snapshot and the score.
- [ ] The score floor shows both NAV bases and is reproducible for the same seed.
- [ ] The archive closes cleanly.
- [ ] No posting id, phase code or raw tool name appears on the card or ticket; postings read in plain words with their order number.
- [ ] The day advance is bounded to the season and defaulted to 1, and every money figure is unit-labelled and tabular.
- [ ] Each ticket row is marked once-only with its order, and an uncomputed value reads "unavailable" or "pending", never zero.
- [ ] The advance shows the expected settlement and runway after before it is confirmed, and the ticket stays until dismissed.
- [ ] The idle card and ticket are keyboard-complete, 360 px overflow-free, and axe-clean.

## Core dependencies (out of scope)

- Tick order, phase clock and invariants are engine authority; the UI displays the commits and any refusal.
- Night settlement modules and their order are finance-system authority; the UI shows the ticket.
- Upkeep accrual and haircuts are engine authority; the UI shows the debt.
- Bankruptcy threshold and score computation are engine scoring authority; the UI shows the reason and the bases.
