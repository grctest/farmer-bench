# Waste duty - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/manure-06-waste-duty.md` against the current FarmBench dashboard.

## Verdict

Partially supported - `get_waste_status` and `collect_waste` are available tools and waste obligations can surface through the deadline list and journal, but there is no duty board, dead-stock countdown, notice card, rider card or penalty history.

## What the prompt asks for

- Eleven kinds of duty, each with a due date and a consequence.
- The recurring rhythm taught: weekly collection, a 24-72 hour dead-stock window, a 14-day notice to comply.
- The cost of a miss in plain money and the recovery step.
- The pollution rider understandable: what it covers, what it costs, when to activate it.
- A real urgency ladder - calm, amber due-soon, red overdue - without panic.
- The whole thing recoverable: a missed pickup is a fee and a reschedule, not a lost season.
- Guided Farm Waste duties card, dead-stock banner, compliance-letter inbox notice.
- Manual Manure > Waste tools, Compliance > Waste records.
- AI trace of what it scheduled, missed or paid.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Duty board with statuses and due dates | partial | partial | no | `get_waste_status` is a generic tool (`PlayScreen.tsx:667-792`); output is text, not a board |
| Schedule a collection | partial | partial | no | `collect_waste` specialist tool (`action-catalog.ts:624-640`); generic schema form (`schema-form.tsx`) |
| Dead-stock countdown and banner | no | no | no | No waste entity or countdown in any view; deadlines list is generic (`evidence-lists.tsx:272-356`) |
| Notice-to-comply countdown and response | no | partial | no | Journal deadlines tab shows kind/days/amount (`journal-panel.tsx:261-284`); no notice card or Respond action |
| Activate pollution rider | partial | partial | no | `activate_pollution_rider` is a specialist tool (`src/farmbench/tools/registry/manure.ts:774-780`); no quote card |
| Penalty history | no | no | no | Inbox text only (`journal-panel.tsx:198-241`) |
| Urgency ladder (calm/amber/red) | no | no | no | No severity styling beyond generic alert badges (`evidence-lists.tsx:143-239`) |

## Gaps

- No waste duty board; the eleven duties are invisible as a set.
- Dead stock is not urgent or visible: no timer, no animal list, no disposal options.
- Notice-to-comply has no dedicated card or response action; it is a deadline row at best.
- The pollution rider has no quote, coverage summary or status.
- Penalty history is not retained in a readable list.
- The urgency ladder is absent; everything reads at the same volume.

## Proposed UX

- **Waste duties card** in the Manure hub (and Play right rail): a weekly table - duty, next due, status chip, penalty if missed, next action. Rows sort by urgency with a 3-step ladder (Clear / Due soon / Overdue).
- **Dead-stock card**, pinned above everything while active: a bold hour countdown, animal list, disposal options and a pickup request. Announced once as a polite alert, not repeatedly.
- **Notice-to-comply card**: notice type, issue date, 14-day countdown, what is asked, Respond action.
- **Rider card**: coverage summary, premium quote, active status and Activate.
- **Penalty history**: each miss with its fine and how it was resolved.
- **Empty state**: "No waste duties yet. They start when you have animals or stored manure."
- Primary flow: notice board -> choose duty -> confirm cost -> receipt and reset -> next due date.

## Data and server needs

- `TurnContext` needs `WasteDutyView` (kind, dueDay, daysUntil, status, penaltyCents, enablingTool), `DeadStockView` (hoursLeft, animals, disposal options) and `PollutionRiderView` (coverage, premium, active).
- Protocol: those views in `protocol.ts`; routes `GET /api/sessions/:id/waste` and `GET /api/sessions/:id/waste/notices`.
- The schedule/dispose preview should return the cost and the penalty avoided in `PreviewResult.details` (`protocol.ts:690-698`).
- `records.ts` skips `events`/`notices` (`records.ts:15-29`); waste history needs explicit projection.
- `redactSeeds` (`observation.ts:22-36`) is not relevant here.

## Accessibility

- Countdowns are text with an hours value, not a ticking animation alone.
- Status uses words plus icon.
- The board is a keyboard-navigable table with a caption.
- The dead-stock banner is announced once as a polite alert with a link.
- Reduced motion stops the countdown pulse.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] All duties, due dates and consequences are visible in one board.
- [ ] A weekly collection can be scheduled and its receipt appears in the ledger.
- [ ] The dead-stock window is urgent, visible and recoverable.
- [ ] A notice to comply shows the countdown and a response action.
- [ ] The pollution rider can be quoted, activated and understood.

## Core dependencies (out of scope)

- The eleven duty kinds, weekly interval, dead-stock hour window, notice days and penalty amounts are engine constants.
- The pollution rider premium and liability are server-side pricing.
- Whether disposal compounding applies under a ruleset is engine configuration.
- The Night tick that advances waste deadlines is server-side; the UI reflects settled state.
