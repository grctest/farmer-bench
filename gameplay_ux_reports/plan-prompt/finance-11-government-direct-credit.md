# Government direct credit - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-11-government-direct-credit.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** The credit request and denial tools exist and applications appear as records, but there is no denial-gate card, plan checklist, cash-flow panel or disbursement timeline.

## What the prompt asks for

- A `Money desk` → `Credit` card where a government-backed product appears only after a recorded commercial denial (or an active objective), with eligibility, plan readiness, decision day and funds day.
- A four-row eligibility checklist with `Done` / `Missing` / `Not needed` and a `Fix` link each.
- A persisted farm-plan panel (`What you grow`, `What you owe`, `What you expect`) and a cash-flow panel with a projected low point and a stress-test toggle.
- An application wizard with a review step, and a decision card (`Approved` / `Declined` / `Pending`) with reasons and next steps.
- A disbursement timeline (`applied → decided → accepted → funds day`) with dates, plus a warning if funds arrive after the season horizon.
- Exactly one application, one decision, one disbursement and one debt record; a second attempt refused with a link to the existing one.
- A post-funding debt card (principal, rate, term, schedule, `Repay`).
- `Records > Credit` and an AI cockpit `Application tracker` with the evidence the model relied on.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Denial-gated credit card | no | partial | no | `request_credit` and `record_credit_denial` are generic Manual tools; no card or gate explanation |
| Eligibility checklist | no | no | no | No projection of denial/plan/cash-flow readiness |
| Farm plan + cash-flow panels | no | partial | no | Free-form tool args via `SchemaForm`; no persisted plan panel |
| Decision/funds timeline | no | no | no | Disbursement lag exists in engine; no timeline UI |
| Duplicate-application guard | no | partial | no | Engine error text via `explainCode`; no link to the existing application |
| Debt card after funding | no | no | no | `FinanceView` has only debt total; no per-loan card |
| Records > Credit | no | partial | no | `RecordsDialog` lists `application`/`loan` ids, copy only |
| AI application tracker | no | no | partial | `AIScreen` logs; `RunDetail` transcript only |

## Gaps

- `GameScreen` has no Credit card; `action-catalog.ts` has no credit verbs, so the path is only through generic tools.
- `PlayScreen`'s `SchemaForm` makes the plan and cash-flow evidence look like arbitrary fields; nothing persists or validates them as a checklist.
- `TurnContext` does not project application status, decision day, funds day or the denial record; only flat records and raw observation are available.
- There is no timeline component and no warning when disbursement crosses the year/season boundary, even though the engine knows (`crossYearSettlement`).
- The duplicate-application error is a string with no link to the existing application.

## Proposed UX

- **Credit card** (Money desk): header `Commercial: denied day 12 · Guaranteed product: eligible · Plan 4/5 · Decision day 20 · Funds day 34`; body a checklist and an `Apply` button (disabled with a `Fix` link if incomplete).
- **Eligibility checklist**: four rows with word states and a `Fix` link that opens the plan or cash-flow panel at the exact field.
- **Farm plan panel**: three short sections with saved-evidence list; `Save plan` persists.
- **Cash-flow panel**: a small table of inflows/outflows, a projected low point, and a `Stress test` toggle; `Why this number?` per row.
- **Application wizard**: product, amount, plan attach, cash-flow attach, review, submit. The review shows cap, rate, term, lag and what happens if the season ends first.
- **Timeline card**: applied → decided → accepted → funds, current step highlighted, dates, and a cross-year warning.
- **Debt card** after funding: principal, rate, term, payment schedule, `Repay`.
- **Primary flow**: (1) bank denies → the card becomes eligible; (2) complete the checklist; (3) review and submit; (4) follow the decision; (5) accept; (6) funds day posts cash and debt; (7) repay from the debt card.

## Data and server needs

- Add a `credit` projection to `TurnContext`: each application id/product/amount/status/decision day/funds day, the denial record, plan checklist items, cash-flow projection, cap/rate/term/lag and `enablingTool`.
- Persist the farm plan and cash-flow evidence as session state rather than free text in a tool argument.
- Expose a read-only credit product catalogue for the compare view.
- Add structured `NOT_ELIGIBLE` and `APPLICATION_PENDING` reasons with enabling tools.
- Redaction: hide underwriting internals; keep caps, rates and dates visible.

## Accessibility

- The timeline is a text list with dates as well as a visual stepper.
- Each checklist row states `Done` or `Missing` in words.
- Amounts carry separators and units; `rate` is explained with one example.
- Wizard focus lands on the step heading; review is one action away; `Escape` cancels with a discard confirm.
- `prefers-reduced-motion` removes stepper animation only.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain why the guaranteed product requires a commercial denial.
- [ ] The farm plan and cash-flow evidence are visible, editable and persisted.
- [ ] The decision and funds dates are shown before the player commits.
- [ ] Exactly one disbursement and one debt record are created.
- [ ] A forged denial claim or duplicate application cannot mint cash.
- [ ] The AI cockpit can follow one application from denial to repayment.

## Core dependencies (out of scope)

- Product caps, eligibility, denial authority and disbursement lag are engine-owned.
- The farm-plan and cash-flow evidence must be persisted state, not free text in a tool argument.
- Night disbursement must create the cash and debt posting exactly once.
- The credit product catalogue and terms need a read-only view the UI can compare.
- A structured `NOT_ELIGIBLE` reason with an enabling tool is needed for the eligibility card.
