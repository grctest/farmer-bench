# Union representative - gameplay UX prompt

> Adapted from `prompts/plan-prompt/contractors-15-union-representative.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You're about to set wages or change a working condition, and you want to hear how the crew's side sees it before you commit. The union rep is the cheapest and fastest professional on your list - one night, fifty dollars - but the advice is just advice. The wage decision is still yours.

## Goals

- Let the player consult a union rep for wage and working-condition advice, cheaply and quickly.
- Make the one-day lag useful: the rep can be engaged close to a hiring or pay decision, but not after it.
- Keep advice and action separate: the rep does not set wages.
- Be honest about standing: the rep is standing-neutral unless a real effect exists.
- Keep the consultation observable, cancellable and billed once.

## Where it appears

- **Guided Farm:** Crew panel -> "Ask the union rep"; labour plan card with wage bands and condition toggles; pending-consult chip with a one-night countdown; reply card with advice and a "Apply to labour plan" suggestion (never automatic).
- **Manual:** request_consultation form (specialist: union rep, topic: labour); wage/condition form; professional-fee ledger line.
- **AI cockpit:** the trace shows the agent checking the labour plan, requesting the cheap consult, waiting one night, and then deciding whether to change a term. A decision line records "advice only, no term changed".

## Core loop

1. **Notice** - a labour card shows a wage decision, a crew complaint or a hiring step.
2. **Inspect** - open the crew panel: current wages, conditions, morale signals and the cost of a change.
3. **Consult** - request the rep with a short brief; pay $50 and see the reply on the next night.
4. **Read** - the reply gives wage/condition advice with a confidence note. It does not change anything.
5. **Decide** - apply a wage or condition change yourself, or leave it; the labour plan records the decision and the cost. Next: watch crew retention or cost.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Open crew panel | Guided Farm sidebar | - | Workers, wages, conditions |
| Ask union rep | Crew panel | Brief (>= 12 chars), topic labour | Charges $50; queues a 1-night reply |
| Track reply | Consult chip | - | Reply night and status |
| Read advice | Reply card | - | Wage/condition guidance, confidence |
| Compare wage bands | Labour plan | Role, wage | Cost and retention effect |
| Apply change | Labour plan | Role, wage/condition | Updates terms; posts payroll impact |
| Dismiss advice | Reply card | Reason (optional) | Records the decision |
| Cancel consult | Consult chip | Confirmation | Standing and fee outcome stated |
| Write a brief and set terms | Brief composer / labour plan | Role picker by name and current wage, never a role id; brief 12-4000 characters with a counter and an example; wage stepper bounded by the published band | The reply night sits beside Submit; the labour plan posts the payroll delta before Confirm |

## Screens and panels

- **Union rep panel:** "$50 - replies tomorrow - labour specialist", a one-line scope note, and the cheapest/fastest badge.
- **Crew panel integration:** a small "Representation" section with the rep's standing and a link to the labour plan.
- **Brief composer:** role, current wage, the condition in question, and a 12-character minimum with examples.
- **Reply card:** a plain-language recommendation, the trade-off ("higher wage costs $X/day, may improve retention"), confidence, and "Open labour plan" instead of an auto-apply button.
- **Labour plan:** wage bands per role, condition toggles with cost, and a before/after payroll estimate.
- **Consult tracker:** pending / ready, with the reply night.

## Feedback and consequences

- **Before engaging:** fee, one-night lag, scope and a note that the rep advises but does not set terms.
- **At reply:** advice-only banner; no wage change.
- **Before applying a change:** cost delta, retention expectation and a confirm.
- **After applying:** payroll changes, the journal records it, and the crew panel updates.
- **Standing:** if the rep is standing-neutral, the panel says so; no decorative reputation bar.
- The $50 fee cannot mint cash or change wages on its own.
- **In-dialog receipt:** the consult receipt states the $50 fee, "replies tonight" and "advice only"; a wage or condition change ends with its own receipt (old -> new, payroll delta per day, crew affected). Both stay until dismissed, and the reply card never applies anything itself.
- The labour plan shows the deal before Confirm (wage band, new rate, payroll delta per day, retention note) as one block, in the same units as the reply's trade-off line so advice and action reconcile.

## Progression and unlocks

- Unlocks when the first worker is hired.
- First task: ask the rep once, then make or decline a wage change.
- Later layers: multi-role wage planning, condition trade-offs, and timing a consult before a hiring wave.
- Complexity grows with crew size, not with hidden fees.

## Failure and recovery

- **Same-day decision:** "The rep replies tomorrow - this decision closes today. Decide now or delay it." with both options.
- **Out-of-scope brief:** point to the accountant for tax or the lawyer for contracts; no charge.
- **Short brief / exhausted budget / duplicate:** inline copy, no charge.
- **No cash:** show the shortfall; the consult stays available.
- **Overdue reply:** the chip stays with a waiting state.
- Cancellation states the standing and fee outcome first and stays non-destructive.

## Workers and automation

- Workers are working capacity only; the rep advises on wages and conditions, not home life. The panel keeps that boundary in its copy.
- The plan queue can chain "consult -> apply wage change" with a preview.
- In AI mode the agent may consult and then change a term; the cockpit shows the advice and the chosen action so the reasoning can be reviewed.

## Accessibility and comfort

- Wage bands are a table with numeric values and a text summary, not a colour heat map.
- The one-night countdown is text ("Replies tonight").
- Money in dollars; wages per day with units.
- Reply arrival is announced in a live region.
- Reduced motion removes rep-walk animations; the advice text remains.
- The brief box shows a character count and an example.
- At 360 px wage bands become stacked rows per role with no horizontal overflow, and the condition toggles keep 44 px targets.
- Axe is clean for serious/critical; toggle labels match visible text and the one-night countdown is in the consult chip's accessible name ("Replies tonight").

## Player mental model and learnability

- **Prerequisites:** the student has hired a worker and can see wages and conditions in the crew panel.
- **Likely misconception:** "the union rep sets the wage." The reply is advice only; the labour plan is where the player applies a change.
- **First success:** ask the rep once with a short brief, read the recommendation, then make or decline a wage change in the labour plan.
- **Teaching order:** the pending wage decision, the cheap fast consult, the wage-band comparison, then the player's own decision.
- **Safe practice:** the wage-band table is a preview; payroll changes only after a confirmed change.

## Usability risks

- **Missing a same-day decision while waiting for the reply** - prevention: the labour card warns when the decision closes before the reply; recovery: the choice is to decide now or delay it, both explicit.
- **Assuming advice changed the wage** - prevention: the reply carries an advice-only banner; recovery: the labour plan records who changed what.
- **Misreading a wage band as a recommendation** - prevention: bands are a table with numeric values and text, not a heat map; recovery: the reply's trade-off line ("higher wage costs $X/day") grounds the choice.
- **Expecting a standing effect that does not exist** - prevention: the panel states when the rep is standing-neutral; recovery: no decorative reputation bar appears.
- **A missing wage-band value shown as $0/day** - prevention: an unpublished band reads "not published"; recovery: the rep's reply remains the guidance and the plan says the band is unknown.
- **A disabled Apply with no reason** - prevention: the change button names what blocks it (reply pending, payroll cap, unchanged value) beside the control; recovery: the plan links to the fix.

## Emotional experience and pacing

- **Before:** a people decision - wages and working conditions feel weightier than a purchase.
- **During:** quick, low-stakes deliberation - one night and $50 to hear the crew's side.
- **After:** ownership of the decision, whichever way it goes.
- **Peak and ending:** the reply's trade-off line is the peak; the payroll change or recorded no-change is the ending. Remove the feeling that the rep makes the decision for you.

## Juice and feedback moments

- **Reply ready** (level 2): the consult chip flips to ready with a live-region notice; reduced motion: static chip; sound: soft bell, opt-in.
- **Wage change applied** (level 2): the payroll estimate updates and the journal records the change; reduced motion: final numbers; sound: pencil scratch, opt-in.
- **Same-day warning** (level 1): the card shows "replies tomorrow" against the closing date; reduced motion: same; sound: none.

## Open questions

- Do students understand why a one-night professional is cheaper than a vet or lawyer?
- Is the labour plan's before/after payroll estimate enough to make the wage decision legible?
- Should the rep ever have a real standing effect, or is neutrality the honest default?

## Acceptance criteria

- [ ] A student can consult the rep, read the advice and then make or decline a wage change.
- [ ] The advice alone changes no wage or condition.
- [ ] The $50 fee posts once and the one-night lag is visible.
- [ ] Applying a change shows cost before confirmation and updates payroll once.
- [ ] The rep's standing effect is stated honestly.
- [ ] Out-of-scope, duplicate and no-cash paths are specific and charge nothing wrongly.
- [ ] The pending consult and its reply night are inspectable.
- [ ] The consult and payroll-change receipts stay in-dialog, and the reply alone never changes a wage.
- [ ] The brief is bounded with a counter, the role is a picker named by visible state, and the wage is bounded by the band with the payroll delta shown before Confirm.
- [ ] A missing wage-band value reads "not published", never $0.
- [ ] At 360 px there is no overflow, targets meet 44 px, the flow is keyboard-complete with Escape and focus return, and axe is clean for serious/critical.
- [ ] A test names the advice-only rule and the fee-posts-once rule.

## Core dependencies (out of scope)

- The full labour system, retention model and how advice affects decisions are engine-owned. The UX surfaces the numbers that exist.
- Whether a union relationship should carry standing or bargaining consequences is a core design question; the UI does not invent them.
- Worker home life and off-duty stories are explicitly out of scope.
