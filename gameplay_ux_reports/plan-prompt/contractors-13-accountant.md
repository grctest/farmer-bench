# Accountant - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/contractors-13-accountant.md` against the current FarmBench dashboard.

## Verdict

Partially supported. The accountant consult, tax elections, tax filing and lender-package tools all exist, but the dashboard has no tax desk, no election comparison, no engagement tracker and no projection document, so the five-day lag versus the lender window cannot be planned visually.

## What the prompt asks for

- Engage an accountant for a tax filing, a depreciation election and a lender-ready cash-flow projection.
- Make the wait and deadline real: five-day reply against the lender's day 1-30 review window.
- Teach the trade-off between §179, bonus depreciation and MACRS without requiring tax-code knowledge.
- Keep the fee honest: $200 posts once, duplicate requests do not double-bill, late or stale engagements have consequences.
- Show the projection as a document that actually feeds the lender package.
- Provide a tax desk with election cards, a package checklist row, a pending-engagement countdown and an engagement report.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See the lender window and tax deadline | partial | partial | no | `DeadlineList` in `PlayScreen.tsx`; `JournalPanel` deadlines tab in Guided |
| Engage the accountant | partial | partial | partial | Specialist `manage_consultation` action via "More tools"; `schema-form.tsx` in Manual |
| Track the five-day reply | no | no | no | No engagement card; inbox appears only when the reply lands |
| Compare §179 / bonus / MACRS | no | partial | no | `set_tax_election` is a generic form; no side-by-side impact |
| File taxes | no | partial | no | `file_tax_return` form only |
| Attach projection to lender package | no | partial | no | `file_lender_package` form; no package checklist or attachment state |
| Duplicate-request dedupe | partial | partial | no | Enforced by `requestKey` in the engine; the form does not surface "already requested" |
| Fee/standing outcome on cancel | partial | partial | no | Cancel is an action on the consult tool; no confirmation copy |

## Gaps

- `Guided Farm`: no Finance -> Professionals entry, no tax desk and no lender package checklist row. The accountant is one more item in "More tools".
- `ActionDialog`: no deadline ribbon, no "this will arrive after the window closes" warning and no reply-day calendar.
- `set_tax_election` form: raw keys and numbers; no plain-language cards, no dollar impact and no "recommended for this asset" labelled as advice.
- No projection document: the consult reply text lands in the inbox, but the document cannot be inspected, attached or marked stale.
- `DeadlineList` lists deadlines but has no links into the accountant or lender flows.
- `AIScreen`: no decision line explaining the timing choice; transcript lists tool names.

## Proposed UX

Add a **Finance -> Professionals** desk with an accountant panel.

- **Panel header:** "$200 - replies in 5 days - finance specialist", deliverables, and a deadline ribbon that turns amber inside the lender window.
- **Composer:** what the accountant will read (books, inventory, asset basis), a brief box and a duplicate-request warning with the existing reply day.
- **Engagement tracker:** requested -> 1 of 5 -> ... -> ready, a locked fee line, and "reply arrives on Day X".
- **Tax desk:** asset list with basis and three election cards - `Deduct now (§179)`, `Bonus depreciation`, `Spread over years (MACRS)` - each with immediate deduction, future depreciation and estimated tax effect in dollars; a clearly labelled "recommended" hint from advice.
- **Projection document:** a one-page cash-flow chart plus table, a "prepared by accountant" stamp, an accuracy note and `Attach to lender package`.
- **Lender package row:** "Accountant cash-flow projection: pending / ready / attached / stale".
- **Late warning:** "This will arrive after the lender window closes" with `File as incomplete (80% limit)` or `Wait for next year`.

Primary flow: deadline card -> engage -> wait -> read report -> compare elections -> apply -> attach -> file.

## Data and server needs

- Add a `finance` extension to `TurnContext`: lender window dates, tax election options with dollar impacts, engagement status/reply day, projection document state and lender-package rows.
- Add `consultations` with accountant-specific deliverables (`taxDeliverables`, `deliverable`) and the `requestKey` for dedupe; add consultation ids to `entity-options.ts`.
- Expose a `ProjectionDocumentView` and `TaxElectionView` in `protocol.ts`, sourced from the engine's tax package rather than recomputed in the browser.
- Add a lender package status projection shared with the lender report, so both desks agree.
- Existing tools: `manage_consultation`, `set_tax_election`, `file_tax_return`, `file_lender_package`.

## Accessibility

- Election cards use plain-language titles with the tax term as a subtitle ("Deduct now (§179)").
- The projection chart has a data-table alternative and a text summary.
- Deadline countdowns are text plus a progress bar with an announced warning at five days.
- Money is dollars; percentages are labelled "tax rate" or "premium".
- The engagement tracker is a real list for screen readers, not a spinner.
- Forms keep required documents first and collapse optional notes.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can engage, wait five days, apply an election and attach the projection.
- [ ] The fee posts once; a duplicate request does not double-bill.
- [ ] The reply day and lender deadline are visible before committing.
- [ ] A late engagement is warned about, and a stale projection is marked in the package.
- [ ] Election cards explain the trade-off in plain language with dollar impacts.
- [ ] The projection is inspectable as a document and as a table.

## Core dependencies (out of scope)

- The full tax code, depreciation rules, lender credit mechanics and how strongly an accountant's accuracy/bias draw degrades a filing are engine-owned; the UX translates the outcome.
- Whether a projection is required versus optional for the lender package is a core credit rule; the UI reflects it.
- A named accounting firm identity and portrait would be catalog content, not gameplay logic.
