# Co-op capital call and default - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/finance-13-coop-capital-call-and-default.md` against the current FarmBench dashboard.

## Verdict

**Partially supported.** Co-op tools and call alerts exist, but there is no Co-op card, no pay/defer/default comparison and no call history, so the obligation is only visible as a generic notice.

## What the prompt asks for

- A `Co-op` card with membership since, equity, patronage this year, standing band and `View history`.
- A formal `Capital call` card: amount, `10% of equity` explanation, issue day, due-day countdown, deferrals remaining, and `Pay` / `Defer` buttons.
- An options sheet comparing `Pay now`, `Defer` and `Default` with cash after, new due day, equity after, standing after and debt added.
- A payment sheet showing cash before/after and other obligations due the same day; a deferral sheet showing the new due day, deferrals left and a year-boundary warning.
- A default receipt with one equity write-down, one standing hit and one debt key, plus repayment options.
- Co-op history by year (patronage, equity, calls, outcomes).
- Guards: one call per year, no double pay/defer, refusal past the cap with a specific message.
- A year-end settlement note so a call near day 365 is never stranded.
- An AI cockpit `Co-op monitor` with call ids, deferral count, due day and the ledger lines produced.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Co-op card with equity/standing | no | no | no | Observation `coop` slice exists (`observe.ts:3372`) but is not projected in `TurnContext` |
| Call card with due day/deferrals | partial | partial | no | Call alerts carry `coop_capital_call`; `DeadlineList`/`JournalPanel` show kind, days and amount |
| Pay/Defer/Default comparison | no | no | no | No comparison UI; `pay_coop_call`, `coop_capital_call`, `schedule_coop_capital_call` are generic tools |
| Payment/deferral sheets | no | partial | no | `SchemaForm` renders raw fields; no cash-after or year-boundary warning |
| Default receipt | no | partial | no | `record_coop_failure` exists; outcome appears as engine notice/error text |
| Co-op history | no | partial | no | `RecordsDialog` lists co-op-related ids; `get_coop_equity` returns text |
| Duplicate/cap guards | no | partial | no | Engine messages via `explainCode`; no dedicated card |
| AI co-op monitor | no | no | partial | `AIScreen` logs; `RunDetail` transcript |

## Gaps

- `GameScreen` has no Co-op card; `action-catalog.ts` has no co-op verbs, so calls are handled through generic specialist tools.
- The call notice in `JournalPanel` shows a deadline summary without equity, deferrals left or the default terms.
- `TurnContext` does not project co-op equity, standing, call id, deferral count or due day.
- There is no three-way comparison and no year-boundary warning, even though the engine tracks deferral caps and shifted due days (`coop-system.ts:375`).
- Default consequences are scattered across notice text rather than one receipt.

## Proposed UX

- **Co-op card** (Money desk/Community): header with membership year, equity, patronage, standing band; `View history` link.
- **Call card**: formal notice styling `Capital call · $1,200`, `10% of your equity`, `Issued day 30`, `Due in 14 days`, `3 deferrals remaining`, buttons `Pay` and `Defer`.
- **Options sheet**: three columns with cash after, new due day, equity after, standing after and debt added; `Default` styled as a consequence with a warning icon.
- **Payment sheet**: cash before/after, other obligations due the same day, confirm. **Deferral sheet**: new due day, deferrals left, and an amber `This settles in the new year` note when applicable.
- **Default receipt**: equity write-down, standing change, debt created, `Repay debt` and `Talk to co-op` buttons.
- **Co-op history**: a table by year with patronage, equity, calls and outcomes.
- **Primary flow**: (1) call notice appears; (2) open the card; (3) compare the three options; (4) pay or defer with a preview; (5) confirm; (6) read the receipt and updated deferral count; (7) if ignored, the default receipt explains the write-down and repayment path.

## Data and server needs

- Add a `coop` projection to `TurnContext`: equity, patronage, standing band/score, membership shares, active call (id, amount, issue day, due day/year, deferrals used/remaining, default terms), history entries and `enablingTool`.
- Include the call in `deadlines` with `enablingTool` and amount (engine already schedules the item).
- Expose a structured default/deferral result in `ToolEnvelopeSummary` so the receipt is not parsed from prose.
- Redaction: keep call percentage and equity visible; hide internal standing score components if sensitive.

## Accessibility

- The comparison sheet is a real table with headers, readable at small sizes.
- `Pay`, `Defer` and `Default` each have a text description, not only colour.
- The due-day countdown is expressed in words (`due in 5 days`).
- Keyboard path card → options → confirm, focus returned to the call card.
- Money uses separators and units; `equity` and `write-down` have one-sentence tooltips; reduced motion keeps the state change.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every irreversible or expensive action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] A student can explain what a capital call is and how it differs from a loan.
- [ ] The call amount, due day and remaining deferrals are visible at all times.
- [ ] Deferral is a real bounded action, with the count and new due day shown.
- [ ] Default shows the equity write-down, standing hit and debt in one receipt.
- [ ] Only one call exists per year and a call cannot be paid or deferred twice.
- [ ] A year-end call has a safe settlement path.
- [ ] The AI cockpit can follow the call from issue to settlement.

## Core dependencies (out of scope)

- The call percentage, deferral cap, write-down share and standing penalties are engine-owned.
- The day-30 issue and due-day settlement must run in the Night system; the UI cannot create a call.
- One authoritative call id per year is engine state; a shadow pay-now path would need removal in core.
- Deferral must be a real engine action with persisted count.
- Year-boundary settlement behaviour is engine-owned; the UI can only warn.
