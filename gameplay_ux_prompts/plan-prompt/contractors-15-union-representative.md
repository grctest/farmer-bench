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

## Acceptance criteria

- [ ] A student can consult the rep, read the advice and then make or decline a wage change.
- [ ] The advice alone changes no wage or condition.
- [ ] The $50 fee posts once and the one-night lag is visible.
- [ ] Applying a change shows cost before confirmation and updates payroll once.
- [ ] The rep's standing effect is stated honestly.
- [ ] Out-of-scope, duplicate and no-cash paths are specific and charge nothing wrongly.
- [ ] The pending consult and its reply night are inspectable.

## Core dependencies (out of scope)

- The full labour system, retention model and how advice affects decisions are engine-owned. The UX surfaces the numbers that exist.
- Whether a union relationship should carry standing or bargaining consequences is a core design question; the UI does not invent them.
- Worker home life and off-duty stories are explicitly out of scope.
