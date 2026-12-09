# Conservation easement - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/land-10-conservation-easement.md` against the current FarmBench dashboard.

## Verdict

Partially supported - `enroll_land_enterprise`, `terminate_land_enterprise`, `honour_land_enterprise_duty` and `get_land_enterprise_status` exist as tools and results land in the journal/inbox, but there is no Conservation card, contract card, acres-removed indicator, payment calendar or clawback preview.

## What the prompt asks for

- Enrollment as a clear contract: acres, rate, term, duties, clawback.
- Enrolled acres visibly removed from production everywhere - field cards, planting pickers, work orders.
- Annual payment posted once, on the documented day, from acres and rate.
- Duties as a completable checklist, not a surprise notice.
- Clawback preview before signing and again before exiting.
- NAV kept honest: easement income and removed crop value both visible.
- Guided Farm Conservation card in Holdings, easement tab per parcel, payment inbox card, duty reminder.
- Manual Programs tools, Land enterprises records, parcel picker.
- AI trace of enroll/exit, payment and duty notices.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Conservation card / easement tab | no | no | no | Holdings has animals, equipment, workers, buildings, inventory only (`holdings-card.tsx`); Records lists generic entities (`records-dialog.tsx:76-105`) |
| See eligible acres and rate | no | partial | no | Land-enterprise tools return text in the inbox (`journal-panel.tsx:198-241`); no eligibility card |
| Enroll acres | partial | partial | no | `enroll_land_enterprise` is a specialist tool (`action-catalog.ts:624-640`) or tool-list entry (`PlayScreen.tsx:667-792`) |
| Read contract: term, duties, payment day, clawback | no | no | no | No contract view; tool form shows raw inputs only (`schema-form.tsx`) |
| Enrolled acres removed from planting/harvest pickers | no | no | no | Field target list is built from all fields (`action-catalog.ts:340-355`); no enrolled-acres filter |
| Duty checklist with status | no | no | no | No duty surface; `honour_land_enterprise_duty` is a bare tool |
| File annual report / deadline | no | partial | no | Deadline card shows kind, days until, amount, enabling tool (`evidence-lists.tsx:272-356`) |
| Payment inbox card and history | partial | partial | no | Inbox text only (`journal-panel.tsx:198-241`); no payment calendar |
| Clawback preview before exit | no | no | no | No preview beyond generic `PreviewResult` (`protocol.ts:690-698`) |
| NAV shows income vs removed crop value | partial | partial | no | Single NAV figure in HUD/badges (`view-model.ts:156-163`, `PlayScreen.tsx:463-465`) |

## Gaps

- No land-enterprise surface at all: enrollment, status, duties and termination exist only as tool calls.
- Enrolled acres are not excluded or badged in field pickers, the map or work orders, so a player can plan a crop on easement acres.
- No contract card, payment calendar, clawback meter or exit dialog.
- Duties are invisible until a notice appears; there is no checklist or "mark done".
- The NAV bucket split (income versus removed crop value) is not exposed.
- Duplicate enrollment and overlapping-program refusals are plain tool errors without a link to the existing contract.

## Proposed UX

- **Conservation section in Holdings** with one card per contract: acres, rate, annual amount, start/end, duty status chips and a clawback meter ("$4,800 would be repaid today").
- **Parcel easement tab**: eligible acres, published rate, estimated annual payment, a term table and an Enroll button; the confirm dialog shows income over the term, opportunity cost of cropping and first-year clawback.
- **Acres-removed indicator** on field cards and map tiles: "35 ac in easement, 205 ac croppable", enrolled acres greyed out; planting and harvest pickers exclude or badge them with an override reason.
- **Duty checklist** with due dates, Mow / Seed / File actions and an inbox reminder; a completed duty posts a receipt.
- **Exit dialog**: exact clawback, restored acres, next plantable crops, Cancel as the default button.
- **Payment calendar** with next date, amount and history.
- Primary flow: notice eligible acres -> read rate -> enroll with preview -> keep cover and complete duties -> payment -> review/renew or exit.

## Data and server needs

- Add `LandEnterpriseView` (kind easement/hunting, acres, rate, annual amount, term, duties with due days, clawback, status) to `TurnContext`; the state already lives under land enterprises but is not projected in `observation.ts`.
- Protocol: `LandEnterpriseView`, `EasementPreviewView`, `ProgramPaymentView` in `protocol.ts`; routes `GET /api/sessions/:id/land-enterprises` and `GET /api/sessions/:id/land-enterprises/:id`.
- Field projection needs `enrolledAcres`/`croppableAcres` so pickers can filter; today `fields` is passed through raw and the frontend reduces it to id/crop/stage/acres (`view-model.ts:72-88`).
- `records.ts` skips `evidence` and `market` (`records.ts:15-29`), so contract terms cannot be rebuilt from Records; explicit projection is required.
- `redactSeeds` (`observation.ts:22-36`) hides cover-crop seed details; the duty card should use a safe cover description.

## Accessibility

- Dates written out ("March 1, 2027") with days remaining.
- Money in tabular figures with a currency unit.
- Clawback meter has a text value; duty checklist is keyboard-operable and announced with status.
- Color is never the only signal for a duty.
- Reduced motion stops payment confetti.

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] Enrolled acres disappear from planting and harvest choices.
- [ ] Annual payment preview and clawback are shown before signing and before exiting.
- [ ] Duties are listed with deadlines and a way to complete them.
- [ ] The payment posts once and appears in the inbox and ledger.
- [ ] Early exit restores acres and debits the published share once.

## Core dependencies (out of scope)

- The exact annual rate, duty day, term, early-exit clawback share and NAV bucket are engine/catalog rules.
- Payment posting happens in the Night settlement; the UI displays it.
- Whether stacked conservation programs are allowed on separate acres is engine policy.
