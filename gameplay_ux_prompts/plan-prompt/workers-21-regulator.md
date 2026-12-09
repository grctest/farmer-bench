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

## Acceptance criteria

- [ ] A student can see standing, file a report and understand the cost without reading JSON.
- [ ] A violation names its cause, severity, fine and fix.
- [ ] Standing visibly affects prices, terms or the insurance rider.
- [ ] Late filings and inspections have visible consequences and recovery actions.
- [ ] A resolved violation is not double-counted.
- [ ] The regulator is presented as a working counterparty with no persona.

## Core dependencies (out of scope)

- Standing deltas, compliance factors, rider rates, violation marking and price effects are engine rules. The UX presents them.
- The regulator is a reputation key with no named person in the catalog.
- No home-life or social dimension is simulated for the regulator.
