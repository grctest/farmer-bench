# Union representative - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-15-union-representative.md` against the current FarmBench dashboard.

## Verdict

Partially supported. `consult_union_rep` exists and the crew panel already shows wages and morale, but there is no "Ask the union rep" entry point, no reply card and no labour-plan comparator, so the one-night advice loop is invisible.

## What the prompt asks for

- Consult a union rep for wage and working-condition advice cheaply and quickly.
- Make the one-day lag useful: engage close to a hiring or pay decision, but not after it.
- Keep advice and action separate: the rep does not set wages.
- Be honest about standing: standing-neutral unless a real effect exists.
- Keep the consultation observable, cancellable and billed once.
- Provide a crew-panel entry, brief composer, reply card, labour plan and consult tracker.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See wages, conditions, morale | partial | partial | no | `workforce-panel.tsx` lists role, skill, wage, fatigue, morale, certifications |
| Ask the union rep | partial | partial | partial | `consult_union_rep` is a specialist action in `GameScreen.tsx` -> "More tools"; `schema-form.tsx` in Manual |
| One-night reply tracker | no | no | no | No consult chip; reply lands in `inbox-card.tsx` |
| Advice vs action separation | partial | partial | no | Advice is text; wage tools are separate generic forms |
| Compare wage bands and costs | no | no | no | No labour-plan table; `workforce-panel.tsx` has no cost simulation |
| Apply a wage/condition change | partial | partial | partial | `manage_workforce` chore in Guided; payroll tools in Manual |
| Standing honesty | no | no | no | `reputation` is skipped by `records.ts`; no note |
| Cancel with fee outcome | no | partial | no | Cancel is an action on `manage_consultation`; no confirmation copy |

## Gaps

- `workforce-panel.tsx`: no `Ask the union rep` button and no "Representation" section with standing.
- `Guided Farm`: `consult_union_rep` is not in the chore catalog (`action-catalog.ts`), so it appears only as a generic specialist entry under "More tools".
- `ActionDialog`: no brief composer with role, current wage, condition and a character count.
- `InboxCard`: advice is plain text; no trade-off line ("higher wage costs $X/day, may improve retention") and no `Open labour plan`.
- No labour plan: wage bands per role, condition toggles with cost, before/after payroll estimate.
- `AIScreen`: no decision line "advice only, no term changed"; transcript lists tool names.

## Proposed UX

Add a **Labour plan** card and integrate the rep into the crew panel.

- **Crew panel integration:** a "Representation" section with the rep's standing (or "standing-neutral") and `Ask the union rep`.
- **Union rep panel:** "$50 - replies tomorrow - labour specialist", scope note and the cheapest/fastest badge.
- **Brief composer:** role, current wage, the condition in question, a 12-character minimum with examples and a fee line.
- **Reply card:** plain-language recommendation, the trade-off estimate, confidence, and `Open labour plan` instead of an auto-apply button.
- **Labour plan:** wage bands per role, condition toggles with cost, and a before/after payroll estimate with a confirm.
- **Consult tracker:** pending / ready with the reply night ("Replies tonight").
- **Cancellation:** a dialog stating the standing and fee outcome before confirming.

Primary flow: labour decision -> inspect crew -> consult -> wait one night -> read advice -> open labour plan -> apply or decline -> payroll updates.

## Data and server needs

- Add a `labour` projection to `TurnContext`: wage bands per role, condition options with cost, payroll estimate, retention signal and morale.
- Add `consultations` with union-rep advice, arrival day, confidence and `payrollGate` state; add consultation ids to `entity-options.ts`.
- Include counterparty standing (skipped by `records.ts`) or an explicit `standingNeutral: true`.
- Add `LabourPlanView` and `WageBandView` to `protocol.ts`, sourced from the payroll engine so the cost shown matches the charge.
- Reuse `consult_union_rep`, `manage_workforce`, `pay_payroll`.

## Accessibility

- Wage bands are a table with numeric values and a text summary, not a colour heat map.
- The one-night countdown is text ("Replies tonight").
- Money is dollars; wages per day with units.
- Reply arrival is announced in a live region.
- Reduced motion removes rep-walk animations; the advice text remains.
- The brief box shows a character count and an example.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can consult the rep, read the advice and then make or decline a wage change.
- [ ] The advice alone changes no wage or condition.
- [ ] The $50 fee posts once and the one-night lag is visible.
- [ ] Applying a change shows cost before confirmation and updates payroll once.
- [ ] The rep's standing effect is stated honestly.
- [ ] The pending consult and its reply night are inspectable.

## Core dependencies (out of scope)

- The full labour system, retention model and how advice affects decisions are engine-owned; the UX surfaces the numbers that exist.
- Whether a union relationship should carry standing or bargaining consequences is a core design question; the UI does not invent them.
- Worker home life and off-duty stories are explicitly out of scope.
