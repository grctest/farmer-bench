# Government direct credit - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-11-government-direct-credit.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported as a player-facing flow, though its raw materials are present. The Money desk has a `Farm plan` panel backed by `record_farm_plan` and `get_farm_plan_variance` (`src/_astro/src/components/game/finance-desk.tsx:698-777`, `:707-712`), and the language layer can explain a denial and a disbursement (`src/_astro/src/game/language.ts:231-232`, `:517`). There is, however, no government credit card, no eligibility gate tied to a recorded commercial denial, no application wizard, no decision/disbursement timeline, no debt row after funding, and no AI application tracker: a repository-wide search finds only the generic farm-plan actions and one `CREDIT_DISBURSED` message. The player sees none of the denial-to-disbursement sequence the prompt describes.

## What the prompt asks for

- Honest denial gate: the guaranteed product is a fallback after a commercial `no`, not a shortcut.
- A farm-plan and cash-flow checklist a student can complete, not a mystery upload.
- Visible decision timeline and disbursement lag so the student plans around the wait.
- Exactly one application, decision, disbursement and debt record.
- Teach that guaranteed credit is still debt with terms, not a grant.
- Guided Farm: a `Credit` section in the Money desk with eligibility, plan readiness, decision day and funds day; events in Inbox and Deadline wall.
- Manual: `More tools -> Finance` credit application actions with product/evidence pickers and `get_credit_status`.
- AI cockpit: an `Application tracker` with product, denial evidence, plan checklist, decision, lag, disbursement and model calls.
- Wizard: apply/accept reviews that repeat cap, rate, term, lag, first payment and total cost before commitment.
- In-dialog receipts with application id, decision/funds day, plan version and resulting debt row.
- Failure copy for no denial, missing plan item, pending duplicate, late funds and short repayment.
- Accessibility: text timeline, `Done`/`Missing` words, keyboard wizard, no colour-only status, 360 px, axe-clean.

## Current UX support

Legend: yes = a dedicated working surface; partial = a generic or read-only surface covers part of it; no = nothing in the dashboard presents it.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Credit card with eligibility + plan readiness | no | no | no | no credit card in `finance-desk.tsx:830-880` desk body |
| Farm plan persisted and editable | partial | partial | no | `FarmPlanCard` `finance-desk.tsx:698-777`; `record_farm_plan` `:707-712` |
| Cash-flow projection panel with stress test | no | no | no | no projection view in `finance-plan.ts` exports `finance-plan.ts:1-120` |
| Denial gate reads a recorded decision | no | no | no | only copy `language.ts:231-232` (`CREDIT_DENIED`) |
| Apply / accept wizard with review step | no | no | no | generic wizard only `action-dialog.tsx:471-505` |
| Decision + funds days before commit | no | no | no | no application state projected anywhere |
| Disbursement timeline | no | no | no | `DeadlineList` generic `evidence-lists.tsx:484-525` cannot show one |
| Debt card after funding | partial | no | no | generic `LoanRow` `finance-plan.ts:13-21`, `loanRows` `:178` |
| One application / one disbursement | no | no | no | no structured application state |
| `Records > Credit` | no | partial | no | `RecordsDialog` exists `GameScreen.tsx:1244`; no credit rows |
| Failure copy (`NOT_ELIGIBLE`, duplicate, late) | partial | partial | no | `language.ts:776`, `:556`, humanised codes `:1064-1079` |
| AI application tracker | no | no | no | log stream `log-panel.tsx:239`; `AIScreen.tsx:432` |

## Gaps

- **No credit panel at all.** `FinanceDesk` composes emergency credit, farm plan, co-op capital and loan/policy lists (`finance-desk.tsx:872-881`, `:1236-1340`); there is no government/guaranteed credit section and no `get_credit_status` action lookup.
- **The farm plan is a record, not an evidence checklist.** `FarmPlanCard` shows a plan id, year, filed date, version, rows and acreage table (`finance-desk.tsx:722-777`) but no `Done`/`Missing` rows with `Fix` links, and no cash-flow stress toggle.
- **No denial evidence is read.** The only denial handling is generic `CREDIT_DENIED` copy (`language.ts:231-232`); `explainCode` (`language.ts:1064-1079`) cannot turn a recorded commercial decision into an eligibility state.
- **No timeline or lag.** The generic deadline list (`evidence-lists.tsx:484-525`) and finance calendar (`finance-plan.ts:683-744`) can show a due day but have no applied -> decided -> accepted -> funds sequence.
- **No product comparison.** `loanRows` (`finance-plan.ts:178`) reads rate/payment from records without product caps, lag or requirements; there is no side-by-side view.
- **No disbursement receipt.** `CREDIT_DISBURSED` exists as a message key (`language.ts:517`) but no card or receipt renders an application id and debt row.
- **No AI tracker.** `AIScreen.tsx:432` promises "watch its decisions stream in" and `:697` tells the operator to watch for tool errors; `LogPanel` shows tool-tagged lines (`log-panel.tsx:111`, `:239`), not application state.
- **No duplicate guard surfaced.** `DUPLICATE_CREDIT_REQUEST` (`language.ts:556`) is a code with generic copy, not a link to the existing pending application.

## Proposed UX

- **Credit section in the Money desk** (reuse `OfficeDialog`'s `money` desk slot, `office-dialog.tsx:276`): a `Credit card` header reading `Commercial: denied day 12 · Guaranteed: eligible · Plan: 4 of 5 · Decision: day 20 · Funds: day 34`, with one greyed row reading `Requires a commercial decision first` and a `Apply to the bank` link while no denial exists.
- **Eligibility checklist** built from the plan record: four rows with `Done`/`Missing`/`Not needed` in words and a `Fix: cash-flow statement` link that opens the exact field. Reuse schema-driven forms (`src/_astro/src/components/forms/schema-form.tsx:440-452` for bounded numbers).
- **Farm plan panel** extends `FarmPlanCard` (`finance-desk.tsx:698-777`) with `What you grow / What you owe / What you expect` sections and a saved-evidence list; a `Stress test` toggle shows a bad-season projection labelled `estimate`.
- **Apply wizard** reuses the action dialog's Details -> Review -> Receipt stages (`action-dialog.tsx:471-505`): product picker with cap/rate/term/lag, amount stepper defaulting to the plan's need, and a Review block repeating cap, rate, term, lag, first payment and total cost next to `Submit application`.
- **Timeline**: a text list with dates and highlighted current step (`applied -> decided -> accepted -> funds day`), plus Inbox and Deadline-wall entries from the generic lists.
- **Decision card** with `Approved`/`Declined`/`Pending`, reasons and next steps; Accept repeats amount, rate, funds day.
- **Debt card after funding** reuses the existing loan row vocabulary (`finance-plan.ts:13-21`) with principal, rate, term, payment schedule and `Repay`, marked as guaranteed credit, never a grant.
- **Receipts** stay on screen with application id in a disclosure, decision day, funds day and plan version; `Records > Credit` row per application.
- **Manual / AI**: Manual exposes the same actions in `More tools -> Finance` with read-only status; the cockpit gets an `Application tracker` card at level 0-1 listing each model call and the evidence it used.

## Data and server needs

- Publish a structured credit application state: product terms (cap, rate, term, lag), recorded denial with day and reason, plan evidence checklist, decision day, funds day, status, and one debt id.
- Publish a read-only product catalogue comparison view; `loanRows` alone (`finance-plan.ts:178`) is insufficient.
- Return a structured `NOT_ELIGIBLE` reason with an enabling tool id so the disabled row can name its gate and link `Apply to the bank`.
- Provide a decision/disbursement quote (dry run) so lag and first payment are visible before accept.
- Ensure the night disbursement posts exactly one cash line and one debt record; the UI must be able to detect a duplicate and link the existing row.
- Redaction: application and debt ids belong in disclosures; visible copy uses product name, dates and dollars.

## Accessibility

- Timeline is a real text list with dates, not a colour stepper; each checklist row states `Done`/`Missing` in words.
- Full keyboard path through the wizard with the Review step before submit; focus returns to the credit card on close and Escape keeps a discard guard (`action-dialog.tsx:446-463`).
- No colour-only status: badges carry a word (`finance-desk.tsx:533-547` pattern); `Fix` links name the missing item so the accessible name matches visible text.
- Amounts use separators/units and the schema number input honours min/max/step (`schema-form.tsx:440-452`); rate gets a one-line example.
- Reduced motion removes only stepper animation; `prefers-reduced-motion` is seeded at `global.css:216`.
- At 360 px the plan form and product comparison stack to one product per row; 44 px touch targets; axe clean with the apply wizard open.

## Player mental model and learnability

- **Prerequisites:** a bank can deny credit; a guaranteed product is still debt.
- **Likely misconception:** guaranteed credit is a grant. The debt card and first payment must appear immediately after funding; today neither does.
- **First success:** read a denial, complete the plan checklist, submit, and follow the timeline to funds day.
- **Teaching order:** denial gate, plan and cash flow, submission, decision and lag, disbursement and first payment.
- **Safe practice:** a small-cap beginning-farmer scenario; none exists now, so this needs a teaching scenario.

## Usability risks

- **Claiming a denial that does not exist** - prevention: eligibility reads a recorded decision, never typed text; recovery: `Apply to the bank` is one click away.
- **Missing a plan item** - prevention: `4 of 5` with per-row `Done`/`Missing`; recovery: `Fix` opens the exact field.
- **Expecting funds before season end** - prevention: lag and funds day on Review plus a warning; recovery: shorter-lag product or cancel while pending.
- **Double disbursement** - prevention: one application id and accepted offer; recovery: a second attempt links the existing debt row.
- **Trust risk - a projected cash flow read as approved funds** - prevention: every projection carries `estimate` and only the decision card shows an approved amount; recovery: decision card separates approved from projected.
- **Disabled row with invisible reason** - prevention: `Requires a commercial decision first` is printed on the face with a link; recovery: the row flips to eligible without reload once a denial is recorded.

## Emotional experience and pacing

- **Before:** the sting of a bank `no`, then cautious hope.
- **During:** purposeful paperwork and an impatient wait.
- **After:** relief at funding, tempered by the first payment date.
- **Peak and ending:** the funds-day cash line is the peak; the debt card with first payment is the ending. Remove the feeling of a shortcut or free money.

## Juice and feedback moments

- **Plan item complete** (level 2): checklist row turns `Done` and the count rises; reduced motion: instant row; sound: none.
- **Decision arrives** (level 2): decision card flips with its reason; reduced motion: static; sound: none.
- **Funds day** (level 3): cash line and debt row appear together; reduced motion: final state; sound: none.
- **Lag warning** (level 1): warning text sits beside `Continue`; reduced motion: same; sound: none.

## Open questions

- Is the denial gate understood as fairness or as an obstacle to argue with?
- Which plan section is hardest for a student to fill honestly, and can the form derive it from records?
- Should the wait for funds be skippable in a tutorial, or is the wait itself the lesson?

## Acceptance criteria

- [ ] A student can follow denial -> plan -> application -> funds without reading a tool name, JSON or an id.
- [ ] Every expensive action has a preview and confirmation.
- [ ] Submission, decision and disbursement appear in the journal/inbox and are inspectable.
- [ ] A student can explain why the guaranteed product requires a commercial denial.
- [ ] Farm plan and cash-flow evidence are visible, editable and persisted.
- [ ] Decision and funds dates are shown before submit and accept.
- [ ] Exactly one disbursement and one debt record are created.
- [ ] A forged denial or duplicate application cannot mint cash.
- [ ] The AI cockpit can follow one application from denial to repayment.
- [ ] Amount is bounded, defaults from the plan and is labelled in dollars.
- [ ] Review repeats cap, rate, term, lag, first payment and total cost.
- [ ] Missing plan values read `Not published`/`Missing`, never zero.
- [ ] At 360 px the wizard and comparison do not overflow and axe is clean.
- [ ] A test would fail if a second pending application were accepted.

## Core dependencies (out of scope)

- Product caps, denial authority, eligibility and disbursement lag are engine-owned.
- Farm-plan and cash-flow evidence must be persisted state, not free text in a tool argument.
- Night disbursement must create cash and debt exactly once; the UI cannot enforce idempotence.
- The credit product catalogue and its terms need a read-only projected view.
- A structured `NOT_ELIGIBLE` reason with an enabling tool is needed for the eligibility card.
