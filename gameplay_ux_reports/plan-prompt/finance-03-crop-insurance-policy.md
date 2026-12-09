# Crop insurance policy - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-03-crop-insurance-policy.md` against the current FarmBench dashboard.

## Verdict

**Partially supported** - buying, reporting acreage, filing claims, prevented planting and appeals are all available as finance tools, but there is no policy card, deadline rail, claim wizard or indemnity math on screen.

## What the prompt asks for

- One policy per crop understandable: coverage, premium, deadlines, what is covered, what is not.
- The three deadlines (sales / acreage / report) taken from the live policy, with reminders before each.
- The prevented-planting path (55% factor) as a separate claim path.
- The indemnity calculation shown when a claim is filed, with numbers.
- The whole policy life: buy, report, claim, adjust, appeal, settle, renew.
- Premium billing and cash consequences clear.
- Deadlines and claim status impossible to miss.
- A policy card, a deadline rail, policy detail with exclusions, a claim wizard, an adjuster report, an appeal panel and a ledger.
- An AI-cockpit trace of the policy choice, deadline actions, claim and settlement.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Buy a policy with coverage and premium | partial | partial | no | `enroll_insurance` raw form (`insurance.ts`); no coverage/premium comparison |
| Three deadlines from the live policy | partial | partial | no | `DeadlineList` (`evidence-lists.tsx`) shows context deadlines with days left; no per-policy rail or one-click report action |
| Report acreage by deadline | partial | partial | no | `file_acreage_report` raw form; deadline does not link to it |
| File a claim with evidence | partial | partial | no | `report_crop_loss` raw form; no wizard or evidence fields surfaced meaningfully |
| Prevented planting path | partial | partial | no | `claim_prevented_planting` raw form; the 55% factor is not explained |
| Adjuster status / denial / appeal | partial | partial | no | `appeal_insurance_denial` exists; claim status is not a UI object |
| Indemnity math displayed | no | partial | no | Only in tool output prose; no line-by-line calculation |
| Premium billing and receipts | no | partial | no | Ledger not surfaced; `get_insurance_status` output goes to the inbox |

## Gaps

- Policies have no card: coverage level, acres, premium, due dates and status are not projected into `TurnContext`.
- Deadline rail exists only as a generic list; the three insurance-specific deadlines are not distinguished, and none has a one-click action.
- No claim lifecycle object (filed → inspected → approved/denied → paid/appealed), so status is only prose.
- The indemnity formula is never shown as a calculation.
- Prevented planting is a form field, not an explained alternative path.
- Live policy dates versus legacy promo dates are not reconciled anywhere in the UI.

## Proposed UX

- **Insurance center** opened from the Finance desk or the header:
  - **Policy cards**, one per crop: crop, coverage level, acres, premium, status (active / lapsed / claim open), and a deadline countdown.
  - **Deadline rail:** each of the three deadlines as its own row with date, days left and a one-click action (Report acreage, Pay premium, File claim). Amber at 7 days, red at 1 day.
- **Policy detail:** coverage summary, premium schedule, exclusions in plain language, prevented-planting note, claim history.
- **Claim wizard:** cause → affected acres → evidence → review with estimated indemnity. Each step is keyboard navigable and announces its title.
- **Adjuster report:** findings, approved/denied reason, and the indemnity math as a table:
  `expected production × price × coverage − actual production × price = indemnity`.
- **Appeal panel:** grounds, timeline, status.
- **Ledger:** premium payments and indemnity receipts, reconciled.
- **Prevented-planting branch:** a clearly separate path from a loss claim, with the 55% factor explained in one sentence.

## Data and server needs

- Project policies into `TurnContext`: policy id, crop, coverage level, acres, premium, due dates, status, claim state, prevented-planting state. `protocol.ts` has no insurance view.
- Project each claim's status and the adjuster findings so the wizard can resume.
- Add a dedicated `insurance` deadline kind (or link each deadline to the enabling tool) so the rail is actionable.
- Expose the indemnity calculation inputs from the engine; the UI must not recompute coverage math on its own.
- Add structured `details` to `TurnResultView` for indemnity, premium and claim status.
- Show only the live policy dates; do not mix in legacy promotional dates.

## Accessibility

- Keyboard: wizard steps, deadline actions, appeal.
- Dates and amounts with units; claim status icon plus text.
- Forms have field hints and error links; the wizard announces each step for screen readers.
- Reduced motion.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can buy, report, claim and read the settlement without JSON.
- [ ] The three deadlines are shown from the live policy and can be acted on.
- [ ] Coverage, premium and exclusions are clear before buying.
- [ ] Prevented planting is a separate, explained path.
- [ ] The indemnity math is visible at settlement.
- [ ] Denials are explained and appealable.

## Core dependencies (out of scope)

- Coverage, premium, indemnity and prevented-planting math live in the engine.
- Legacy and live deadline dates have differed (15/137/200 versus 74/196/227); the UI must display the live policy dates only.
- Adjuster standing and fraud-fine handling are engine-side fairness rules; the UI can only report the outcome.
