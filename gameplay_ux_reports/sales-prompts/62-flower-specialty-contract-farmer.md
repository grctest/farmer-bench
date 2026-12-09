# Recurring florist contracts - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/62-flower-specialty-contract-farmer.md` against the current FarmBench dashboard.

## Verdict

Partially supported - `sign_specialty_contract`, `file_specialty_document`, `get_specialty_terms` and `settle_specialty_contract` are available as generic forms, but the offer card, contract detail, slot calendar, document checklist and shortfall meter do not exist.

## What the prompt asks for

- A Contracts inbox card with offers, premium badges and expiry dates.
- An offer card that reads back price, premium, delivery schedule, required variety, required documents, shortfall penalty and a spot comparison before signing.
- A contract detail screen with status (offered, active, at risk, completed), settlement summary, slot calendar, document checklist and delivery log.
- Identity feedback: the contracted variety is badged on the delivery lot; a wrong-variety lot is greyed out with a reason.
- A shortfall meter: delivered versus required, with the estimated charge if the season ended today.
- Refusal handling for wrong variety or missing documents, each with the enabling action.
- A cancel flow with a penalty preview, and a journal entry for every settlement or shortfall.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| See contract offers | no | no | no | No offer projection in `TurnContext` (`src/_elysia/app/src/protocol.ts:647`); no Contracts card |
| Sign a contract | partial | partial | no | `sign_specialty_contract` via "More tools" (`tool-index-dialog.tsx`) |
| Read terms before signing | partial | partial | no | `get_specialty_terms` / `get_contract_terms` read tools; output lands in the inbox as text |
| File required documents | partial | partial | no | `file_specialty_document`; generic form only |
| Deliver / settle | partial | partial | no | `settle_specialty_contract`; generic form |
| Slot calendar and delivery log | no | no | no | No calendar component; journal deadlines are a flat list (`journal-panel.tsx:261`) |
| Shortfall meter / penalty preview | no | no | no | Penalty exists in the engine; not projected |
| Wrong-variety / missing-document block | partial | partial | no | Engine refusal only; UI shows a code in `journal-panel.tsx` |

## Gaps

- `action-catalog.ts` has no contract verb; every contract action is buried in "More tools" with a schema form that does not distinguish signing from delivering.
- `TurnContext` carries no contract list, premium, schedule, required variety, documents, shortfall or status, so the offer card and detail screen cannot be built from the current protocol.
- The `records` projection (`records.ts`) includes contract ids with a short detail string, but not terms or status; `RecordsDialog` only copies ids.
- There is no slot calendar, no identity badge on lots and no document checklist UI.
- Refusals arrive as a code and message; the UI does not offer the enabling action ("Choose a matching lot", "File document").
- No cancel path with a penalty preview is exposed in Guided Farm.

## Proposed UX

- **Contracts inbox card** on the farmstead: offer rows with florist name, premium badge, required variety and "expires in 4 days".
- **Offer detail**: header with florist standing and term; a two-column comparison "Contract vs spot"; required documents as a checklist; minimum quantity and shortfall penalty; Sign and Decline buttons.
- **Active contract screen**: status chip, settlement summary (contract price vs spot), a week-grid slot calendar with booked/delivered/missed cells and a list-view toggle, a document checklist, a delivery log and a shortfall meter with "if the season ended today".
- **Deliver dialog**: lot picker filtered to the contracted variety; wrong-variety rows are disabled with "Requires Sunflower, this lot is Mixed"; quantity; settlement preview; Deliver.
- **Cancel dialog**: penalty preview with the exact amount and a typed confirmation for irreversible cancellation.
- **Primary flow**: inbox -> offer -> compare -> sign -> file documents -> book slot -> deliver -> read settlement/shortfall -> adjust next week's plan.

## Data and server needs

- Add `ContractOfferView` and `ContractView` to `TurnContext`: `contractId`, `floristName`, `standing`, `premiumPct`, `minimumQuantity`, `requiredVariety`, `requiredDocuments` (with filed state), `shortfallPenaltyCentsPerUnit`, `status`, `startDay`, `endDay`, `slots` (day, phase, booked lot, delivered), `deliveredQuantity`, `shortfallCentsEstimate`.
- Add `SettlementView` fields for contract price, spot comparison, premium or shortfall, and the document/variety check outcome.
- Ensure refusal envelopes include `enablingTool` and `reason` (the engine already returns such patterns in other domains) so the UI can render the next action.
- Reads can extend `GET /api/sessions/:id` or add `GET /api/sessions/:id/contracts`; writes stay on `POST /api/sessions/:id/turns`.
- Redact seed material as today; do not expose the counterparty's internal formula, only the published terms.

## Accessibility

- Keyboard path: Contracts inbox -> offer -> sign -> calendar -> deliver, with focus trapping in dialogs.
- Status uses text labels (Active, At risk, Missed) plus icons, never colour alone.
- The calendar has a list view for screen readers; dates are written out ("Day 120, morning slot").
- Numbers use units and tabular figures ("300 bunches, $21.40 net").

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can read an offer, sign, book a slot and deliver from the Contracts card.
- [ ] Premium and shortfall penalty are shown before signing.
- [ ] Required documents and variety identity are visible on the contract and on the delivery lot.
- [ ] A wrong-variety or missing-document delivery is refused with the enabling action.
- [ ] Cancelling shows the penalty before confirmation.

## Core dependencies (out of scope)

- The exact programme premium, shortfall formula and slot mechanics are engine rules; the UI displays published terms.
- Whether a recurring florist programme exists is catalog truth; the UI must show offers only when the game can settle them.
- Identity gating and cleanout/handling evidence are engine checks; the UI explains pass/fail.
- Delivery scheduling and receivable posting are engine systems.
