# Manure management plan - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/manure-05-manure-management-plan.md` against the current FarmBench dashboard.

## Verdict

Partially supported - `get_mmp_status` and `file_report` exist as tools and MMP obligations can appear in the generic deadline list, but there is no status card, AU meter, fee panel, records vault or notice-to-action mapping.

## What the prompt asks for

- MMP status unambiguous at a glance: required or exempt, and why.
- The animal-unit meter toward the 500-AU threshold so the player sees it coming.
- The money taught: initial filing fee, annual fee scaling from a minimum to a cap, and a 10% late penalty.
- Record retention made concrete: five years of plans, applications and receipts in one vault.
- Deadlines as a calendar with a next action, never a silent notice.
- Readable as a compliance binder, not a tax form.
- Guided Farm Compliance card, threshold milestone suggestion, filing/payment inbox card.
- Manual Manure > MMP tools, Compliance > MMP records.
- AI filing/payment trace and the penalty or clean-status outcome.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| MMP status card (required/exempt + why) | partial | partial | no | `get_mmp_status` is a generic tool (`PlayScreen.tsx:667-792`); output is text, no card |
| AU meter toward 500 | no | no | no | No animal-unit projection in `TurnContext` (`protocol.ts:647-671`); Holdings shows species totals only (`holdings-card.tsx`) |
| Fee panel (initial/annual range/penalty) | no | no | no | Raw tool inputs in the schema form (`schema-form.tsx`) |
| File the plan | partial | partial | no | `file_report` specialist tool (`action-catalog.ts:624-640`); generic form |
| Pay annual fee | partial | partial | no | Tool call only; no receipt card |
| Deadline calendar with next action | partial | partial | no | Deadline list groups overdue/7/30/later with enabling tool chip (`evidence-lists.tsx:272-356`); journal deadlines tab (`journal-panel.tsx:261-284`) |
| Five-year records vault | no | no | no | Records lists live entities only (`records-dialog.tsx:76-105`); no documents archive |
| Notice card mapped to filing | no | no | no | Inbox shows text (`journal-panel.tsx:198-241`) with no action mapping |

## Gaps

- No MMP card; the required/exempt determination and its reason are buried in a tool response.
- No AU count or threshold meter anywhere, so the milestone is a surprise.
- Fees and the late penalty are not explained before the player files or pays.
- No records vault or retention countdown.
- Deadlines are passive rows; there is no "File now" that opens a pre-filled form.
- Construction-review notices are not distinguished from ordinary notices.
- A clean on-time year gives no positive feedback or avoided-cost label.

## Proposed UX

- **Compliance section** in the Manure hub (and Play right rail): a status chip ("MMP required" / "SAFO exempt"), AU count, threshold meter ("420 / 500 AU"), and one sentence of why.
- **Fee panel**: initial filing fee, estimated annual fee with minimum and cap, late penalty percentage, and a "what happens if late" line.
- **Deadline calendar**: filing, annual update, fee due, construction review - each with days remaining and a primary action that opens the pre-filled tool.
- **Records vault**: rows by year with plan, application, receipt and inspection documents, plus a retention badge ("kept until Y3").
- **Notice card**: notice type, date, what is asked, and the filing action it maps to.
- **Positive feedback**: "Compliant - next update in 300 days. Penalty avoided: $X."
- Primary flow: AU meter -> status -> prepare -> file -> pay -> vault receipt -> next year.

## Data and server needs

- `TurnContext` needs `MmpStatusView`: animalUnits, threshold, required/exempt reason, filing status, fee quote, penalty, next deadlines, retained documents.
- Protocol: `MmpStatusView`, `MmpFeeView`, `ComplianceDocumentView` in `protocol.ts`; routes `GET /api/sessions/:id/compliance/mmp` and `GET /api/sessions/:id/compliance/documents`.
- The filing preview should return the fee, deadline and late consequence in `PreviewResult.details` (`protocol.ts:690-698`).
- `records.ts` skips `notices` and `events` (`records.ts:15-29`); MMP documents and notices need explicit projection.
- `redactSeeds` (`observation.ts:22-36`) is not relevant here.

## Accessibility

- Status uses a word chip plus icon, not color alone.
- The AU meter has a numeric value and a threshold label.
- Money and dates are tabular and written out.
- The vault is a keyboard-navigable table with a caption.
- Reduced motion stops the meter animation.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] The student can see whether an MMP is required and why.
- [ ] The AU meter shows progress toward the threshold before it is crossed.
- [ ] Initial fee, annual fee range and late penalty are explained in plain language.
- [ ] Filing and paying each post once and leave a receipt in the vault.
- [ ] A missed deadline produces a specific penalty and a next action, and a construction-review notice has a filing action.

## Core dependencies (out of scope)

- The 500-AU threshold, fee minimum and cap, penalty percentage and retention years are engine constants.
- Whether the plan is required or the farm is exempt is a server-side determination.
- The Night posting of fees and penalties is server-side; the UI displays the settled figures.
- The calibrated-framework setting that disables synthetic-nitrogen threshold enforcement is engine configuration.
