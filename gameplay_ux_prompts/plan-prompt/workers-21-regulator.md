# Regulator counterparty - gameplay UX prompt

> Adapted from `prompts/plan-prompt/workers-21-regulator.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You run a farm the inspector is happy to visit. You keep your filings straight, fix violations before they stack up, and your standing with the regulator is a shield when prices and terms are set. When something goes wrong, you know exactly what happened and how to get back in good graces.

## Goals

- Make compliance a clear calendar and checklist, not a scare.
- Show standing and what it changes: prices, terms, insurance riders.
- Make violations specific: what happened, the severity, the fine and the fix.
- Teach that a breach has a lasting effect and a repair path.
- Keep the regulator a counterparty with no personal or home-life dimension.

## Where it appears

- **Guided Farm:** the Regulator card, the Compliance center, inspection notices, violation alerts and the standing panel.
- **Manual:** compliance, filing and reputation tools in the tool browser.
- **AI cockpit:** a compliance job view with standing, filings, violations and their economic effects.

## Core loop

1. **Notice.** An alert says "Filing due in 3 days", "Inspection scheduled" or "Violation recorded".
2. **Choose.** Open the compliance center and pick the filing, the inspection prep or the violation response.
3. **Confirm.** Preview the cost, the standing effect and the deadline.
4. **See.** The filing posts, standing updates, and the violation is marked resolved or open.
5. **Next.** Keep the calendar clear and watch the pollution rider premium drop as standing recovers.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View standing | Regulator card | none | Score, band, trusted threshold and history |
| File a report | Compliance center → Filings | filing, period | Filing recorded, late penalty avoided |
| Prepare for inspection | Inspection notice → Prepare | checklist items | Readiness score and open gaps |
| Respond to a violation | Violation card → Respond | evidence or payment | Violation marked resolved or disputed |
| Review insurance rider | Regulator card → Liability | none | Pollution rider premium and its basis |
| Check deadlines | Compliance calendar | none | Upcoming filings and inspections |
| Choose a filing period | Compliance center → Filings | period from the allowed list | Due date, cost and late penalty previewed |

## Screens and panels

- **Regulator card:** counterparty name, standing band, trusted-threshold progress and open items.
- **Compliance center:** three tabs: Filings, Inspections, Violations. Each row has a status, due date and action.
- **Violation card:** kind, severity, date, fine and the exact fix.
- **Inspection checklist:** categories with pass, gap or not applicable, and a readiness percentage.
- **Standing panel:** score history with causes and the effect on prices and the pollution rider premium.
- **Empty state:** "No compliance items. Keep an eye on the calendar."

## Feedback and consequences

- **Before commitment:** filing cost, standing effect, fine avoided and any price/term effect.
- **Warnings:** "Filing is late; a penalty will apply." "A severe violation hits standing harder."
- **After commitment:** standing moves with a signed delta and a reason, the calendar clears, and the rider premium updates.
- A violation is never just a toast; it stays on the card until resolved.
- **The deal, visible before commitment:** the filing and violation dialogs restate cost, standing delta, fine avoided or paid, and due date above the action.
- **In-dialog receipt:** a filed report or resolved violation stays on screen with the posted delta and "File another" / "Done", and the card updates in place.

## Progression and unlocks

- **First week:** the regulator card and the first simple filing.
- **First inspection:** the checklist.
- **First violation:** the response flow and the standing effect.
- **Later:** pollution liability, multiple permits and a trusted-standing bonus.

## Failure and recovery

- **Late filing:** "The filing is late. A penalty was posted." Button: File now.
- **Violation:** "Recorded: manure runoff, severe. Standing dropped 12 and a fine applies." Buttons: Pay, Fix, Dispute.
- **Inspection failure:** a list of gaps and the re-inspection date.
- **Standing collapse:** prices and terms worsen and the rider rises; the card lists what repairs them.
- **Double-count worry:** the same violation is listed once and marked resolved once.

## Workers and automation

- Compliance work may be delegated to a foreman or an accountant, but the regulator card always shows the result.
- Reminders are automatic; filings require confirmation.
- AI mode shows each compliance decision, the filing, and the standing delta.

## Accessibility and comfort

- Standing is number plus band plus threshold.
- Violations use severity words, not just red.
- The calendar has a list view and a keyboard path.
- Money formatting is consistent.
- Reduced motion disables the progress-ring animation.
- Long regulator text is summarized first, with the full text expandable.
- The compliance tabs, checklist and violation card are keyboard-complete, the center stacks at 360 px with no horizontal overflow, and File, Prepare and Respond keep 44 px targets.
- Axe is clean of serious/critical violations in the violation card, and severity's accessible name is the word ("severe"), paired with the fine and the fix.

## Player mental model and learnability

- **Prerequisites:** the student knows the farm has obligations beyond production - filings and inspections - and that prices can depend on standing.
- **Likely misconception:** compliance is a fine you pay after the fact. The calendar must show deadlines before they pass, and the standing panel must show the rider premium moving with standing.
- **First success:** file one report on time, watch the calendar clear and the standing delta post, then open the inspection checklist and see readiness.
- **Teaching order:** standing and the trusted threshold, filing on time, preparing for inspection, responding to a violation, then the pollution rider.
- **Safe practice:** the inspection checklist and violation card are readable before any penalty, and preparing shows gaps without charging.

## Usability risks

- **Missing a deadline in a busy season** - prevention: the Deadline tab carries filings and inspections with countdowns; recovery: File now accepts a late filing and shows the penalty that was posted.
- **Not connecting standing to money** - prevention: the standing panel shows the price and rider effect beside the band; recovery: the history lists what a recovery would restore.
- **Responding to a violation without the facts** - prevention: the violation card names cause, severity, fine and fix before the response; recovery: Dispute keeps the item open and never double-counts it.
- **A late-filing penalty applied invisibly** - prevention: the filing preview shows the late penalty before confirm and the calendar row keeps its overdue state; recovery: the posted penalty appears on the standing panel with its cause.
- **A fine read as optional because the fix is not named** - prevention: the violation card pairs the fine with the exact fix and its cost; recovery: `Fix` lists what it will do before it charges.

## Emotional experience and pacing

- **Before:** a little anxiety - inspections are stressful.
- **During:** order and control, helped by a clear checklist.
- **After:** relief and trust when standing holds; resolve when a violation is fixed.
- **Peak and ending:** the inspection readiness score going green is the peak; the rider premium dropping after recovery is the ending. Remove fear-mongering - no siren red, no vague "compliance failed" toast.

## Juice and feedback moments

- **Filing accepted** (level 2): the calendar row clears with a check and the standing delta ticks; reduced motion: instant row update; sound: none.
- **Violation posted** (level 1): the card stays pinned with severity word, fine and fix; reduced motion: same; sound: one low chime, opt-in.
- **Inspection readiness** (level 1): the checklist percentage updates as items are checked; reduced motion: text only; sound: none.

## Open questions

- Does a standing-driven rider premium change behaviour, or do players only feel it at renewal?
- Are students ready to read a violation severity scale, or does it need a worked example first?
- Should inspections be scheduled by the player or arrive as surprise events?

## Acceptance criteria

- [ ] A student can see standing, file a report and understand the cost without reading JSON.
- [ ] A violation names its cause, severity, fine and fix.
- [ ] Standing visibly affects prices, terms or the insurance rider.
- [ ] Late filings and inspections have visible consequences and recovery actions.
- [ ] A resolved violation is not double-counted.
- [ ] The regulator is presented as a working counterparty with no persona.
- [ ] No raw tool name, JSON or filing id appears on the compliance center; filings are named by kind and period.
- [ ] Filing cost, standing delta, penalty and due date are previewed before filing, and every penalty posted is traceable to a cause on the standing panel.
- [ ] A filed report or resolved violation ends in an in-dialog receipt and the card updates in place, with no double-counting.
- [ ] Missing data (no rider quote yet) reads "not published", never a zero premium.
- [ ] At 360 px the center stacks without horizontal overflow, axe is clean of serious/critical violations, and a test names the late-filing penalty.

## Core dependencies (out of scope)

- Standing deltas, compliance factors, rider rates, violation marking and price effects are engine rules. The UX presents them.
- The regulator is a reputation key with no named person in the catalog.
- No home-life or social dimension is simulated for the regulator.
