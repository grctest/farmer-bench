# Recurring florist contracts - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/62-flower-specialty-contract-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - a recurring florist programme exists in the engine with documents, slots and a priced shortfall, and the dashboard offers a generic Deliver action, a Sample action, a deadline row and an identity-preserved premium fact, but no offer card, slot calendar, document checklist, shortfall meter or identity panel ever shows a contract's obligations.

## What the prompt asks for

- A readable offer before signing: price, premium, schedule, required variety, documents and the shortfall penalty.
- A Contracts inbox card, an active Contract detail screen and deadline suggestion cards.
- A slot calendar, a document checklist and an identity requirement on every delivery.
- Contracts as a relationship: good deliveries build standing, missed slots cost money and trust.
- A spot comparison before committing.
- Honest settlement: the filed terms decide the price; a mismatched variety or missing document is refused, not quietly paid.
- Warnings: delivery due with no slot, wrong variety, missing document.
- A shortfall meter with the estimated charge if the season ended today.
- Failure recovery with enabling actions: choose a matching lot, file the document, view settlement, plan a cut.
- An AI cockpit contract view: slot booked, documents checked, outcome and shortfall.
- A teaching empty state: "No contract offers yet."

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Contracts inbox card and offers | no | partial | no | `get_specialty_terms` exists (`markets-specialty.ts:765`) but no card; `programHints` carries only program application ids (`observe-views.ts:1240-1252`) |
| Offer card with premium, variety, documents | no | partial | no | Programme definitions include premium, documents and recurring slots (`specialty-contracts.ts:1004-1030`); none is projected as a card |
| Sign a contract | no | partial | no | `sign_specialty_contract` (`markets-specialty.ts:372`) is absent from `action-catalog.ts` |
| Contract detail with status and settlement summary | no | no | no | Signed contracts live in `extendedSystems.signedSpecialtyContracts` (`specialty-contracts.ts:46-56`) and are never projected as records |
| Slot calendar | no | no | no | Named slots are programme data (`specialty-contracts.ts:548-551`); there is no calendar |
| Document checklist and filing | no | partial | no | `file_specialty_document` (`markets-specialty.ts:560`) is a raw form; filed documents are not shown anywhere |
| Identity panel: contracted variety on the lot | partial | partial | no | Identity-preserved lots list `premiumCentsPerBu` in the Credentials slice (`observe-views.ts:1216-1236`, `market-desk.tsx:723`); no variety badge or mismatch reason |
| Deliver against filed terms | partial | partial | no | One catalog action "Deliver a specialty contract" (`action-catalog.ts:532-540`) with free-text `contract_id` and `lot_id` |
| Spot comparison before signing | no | no | no | No comparison surface |
| Shortfall meter and charge | no | no | no | Shortfall is priced in the engine (`specialty-contracts.ts:1090-1130`); no meter or estimate |
| Deadline reminder | partial | partial | no | Deadlines list shows `specialty_delivery` with days left (`observe-alerts.ts:577-590`, `office-dialog.tsx:631-665`); no slot or document context |
| Settlement and reconciliation | partial | partial | no | `settlement-desk.tsx:53-59` recognizes only quantity, price, basis, discount and net |
| AI cockpit contract view | no | no | partial | Decision trace lists calls and codes (`decision-trace-panel.tsx:107-158`) |
| Empty state | no | no | no | No contract surface exists |

Legend: yes = the surface exists and is named; partial = the capability exists only through a generic tool form, a flat fact or inbox text; no = nothing in the dashboard.

## Gaps

- Signed contracts are state, not records, so they never enter the record browser, the Programs desk or the Market desk (`programs-desk.tsx:449-470` filters record kinds only).
- The deliver form asks for opaque ids: `contract_id` has no entity options because contracts are not records (`entity-options.ts:34-115`).
- Documents are an array inside contract state, so filed paperwork is invisible and a missing document is discovered only from a refusal.
- The recurring programme's slot structure (`specialty-contracts.ts:548-551`) has no calendar; a missed slot is felt only after the shortfall posts.
- The premium fact in the Credentials slice is uncapped and unpaired with the spot alternative, so it can overstate the payoff.
- Deadline rows name the day but not the variety, document or slot that will decide the delivery.
- No surface explains the identity gate or greys out a mismatched lot before delivery.
- `suggestions.ts:97-341` never proposes filing a document, booking a slot or planning a cut for a contract.
- The AI cockpit cannot say whether the model checked the variety, the documents or the slot before delivering.

## Proposed UX

- **Contracts inbox card (Guided Farm).** One card per offer or active contract: florist name and standing, `+$0.42/bu premium`, length, minimum quantity, required variety, documents `2 of 4`, and an expiry countdown.
- **Offer sheet.** Terms in a two-column table (premium, shortfall per unit, variety, documents, first due date) with a spot comparison line: `Contract $4.42 vs spot $4.00 - +$0.42/bu if you keep every obligation`. `Sign` is disabled with a reason until the terms are read.
- **Contract detail.** Status header (`Offered`, `Active`, `At risk`, `Completed`), a slot calendar week grid (booked, delivered, missed, next due), a document checklist with `File` per missing item, and a delivery log.
- **Identity panel.** The contracted variety badge sits on the contract and on each lot; a mismatched lot is greyed with `Mixed, not Sunflower` and `Choose a matching lot`.
- **Shortfall meter.** `Delivered 180 / required 300 bunches · $48.00 charge if the season ended today`.
- **Delivery flow.** Pick lot -> slot -> preview (quantity, premium, shortfall avoided, net) -> confirm -> settlement ticket with the premium line and the shortfall meter drop.
- **Warnings.** `Delivery due in 1 day - no slot booked`, `This lot is Mixed but the contract requires Sunflower`, `Document missing: variety declaration`.
- **Empty state.** "No contract offers yet. Florists offer contracts once you've delivered a few good bunches."
- **Primary flow:** inbox card -> offer sheet -> sign -> file documents -> book slot -> deliver -> ticket -> reconcile.

## Data and server needs

- Project signed specialty contracts as first-class records or a typed slice: id, programme, status, premium, required variety, documents filed and required, slots booked and delivered, shortfall estimate, next due day and delivery lot.
- Publish the recurring florist programme's slot list and the offer terms (`specialty-contracts.ts:1004-1030`) so the calendar and offer card are engine-driven.
- Cap the premium fact at the settlement maximum and add the spot alternative so the comparison is honest (`observe-views.ts:1216-1236`).
- Add contract ids to `buildEntityOptions` (`entity-options.ts:34-115`) so delivery is a picker.
- Return the settlement receipt (premium, shortfall, deciding gate) in `InboxEntryView.details` with stable keys (`protocol.ts:1231-1238`).
- Add `sign_specialty_contract`, `file_specialty_document`, `record_isolation` and slot booking to the action catalog.
- Redaction: keep the shortfall formula and premium calibration in the catalog; publish the applied values.

## Accessibility

- Keyboard path: inbox -> offer -> sign -> calendar -> deliver, with focus trapping and a visible ring.
- Status uses text labels (`Active`, `At risk`, `Missed`) with icons, not colour alone.
- The calendar has a list view for screen readers and keyboard users; dates are written out (`Day 120, morning slot`).
- Numbers use units and tabular figures (`300 bunches`, `$21.40 net`).
- The shortfall meter is text plus a bar, and the estimate is labeled as an estimate.
- Reduced motion removes the stamp and meter animation; values are unchanged.

## Player mental model and learnability

- **Prerequisites:** the student has made a direct florist sale and knows a delivery needs a lot, a quantity and a day.
- **Likely misconception:** a contract guarantees the premium. It pays only if the variety matches, documents are filed and slots are met, so the offer must put the shortfall penalty beside the premium.
- **First success:** sign one short contract, file its documents, book a slot and make one on-time delivery.
- **Teaching order:** read the offer, compare with spot, sign, file documents, book a slot, deliver, reconcile the premium.
- **Safe practice:** the first contract is short with a lenient penalty and a tutorial delivery; a refused delivery changes nothing.

## Usability risks

- **Delivering the wrong variety** - prevention: the contracted variety badge on the contract and on each lot; recovery: the refusal says `Choose a matching lot` and greys mismatched lots.
- **Missing a required document** - prevention: the checklist shows what is missing before the slot; recovery: `File document` from the refusal.
- **Missing a slot without seeing the charge** - prevention: the calendar and inbox reminder precede the due day; recovery: the shortfall charge posts with a `View settlement` link.
- **Signing without comparing to spot** - prevention: the offer card includes the spot comparison; recovery: the cancel preview shows the penalty before the contract ends.
- **Trust risk: reading the premium as the whole price** - prevention: the receipt separates contract price, premium and shortfall; recovery: the delivery log reconciles each payment.

## Emotional experience and pacing

- **Before:** ambition - a standing order feels like a real business.
- **During:** steady diligence on slots, documents and variety.
- **After:** reliable pride when the premium lands; accountability, not panic, when a shortfall hits.
- **Peak and ending:** the first on-time contracted delivery is the peak; the season reconciliation of premium versus shortfall is the ending. Remove the feeling that a refusal was arbitrary.

## Juice and feedback moments

- **Contract signed** (level 2): the offer card stamps `active` and the slot calendar fills in; reduced motion: instant calendar; sound: pen scratch, opt-in.
- **Delivery settled** (level 2): the premium line posts and the shortfall meter drops; reduced motion: final meter; sound: none.
- **Slot reminder** (level 1): the next due slot pulses once on the calendar; reduced motion: static highlight; sound: none.
- **First shortfall charge** (level 3, milestone once): the charge appears in amber on the meter and in the journal, then later charges stay level 1; reduced motion: static amount; sound: none.

## Open questions

- Is one contract at a time enough for a first season, or do florists offer several?
- Should the shortfall penalty scale with the missed premium or be flat per unit?
- How much paperwork is teaching, and how much is just friction?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can read an offer, sign, book a slot and deliver without JSON.
- [ ] The premium and shortfall penalty are shown before signing.
- [ ] Required documents and variety identity are visible on the contract and the lot.
- [ ] A wrong-variety or missing-document delivery is refused with the enabling action.
- [ ] A missed slot posts a visible shortfall charge and appears in the journal.
- [ ] The contract can be cancelled with a penalty preview.
- [ ] A refused delivery leaves cash and inventory unchanged.

## Core dependencies (out of scope)

- The programme premium, shortfall formula and slot mechanics are engine rules.
- Whether a recurring florist programme exists in the catalog is catalog truth.
- Identity gating and cleanout/handling evidence are engine checks.
- Delivery scheduling and receivable posting are engine systems.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - Signed contracts are state, not records, so they never enter the record browser, the Programs desk or the Market desk (`programs-desk.tsx:449-470` filters record kinds only).
  - The deliver form asks for opaque ids: `contract_id` has no entity options because contracts are not records (`entity-options.ts:34-115`).
  - Documents are an array inside contract state, so filed paperwork is invisible and a missing document is discovered only from a refusal.
  - The recurring programme's slot structure (`specialty-contracts.ts:548-551`) has no calendar; a missed slot is felt only after the shortfall posts.
  - The premium fact in the Credentials slice is uncapped and unpaired with the spot alternative, so it can overstate the payoff.
  - Deadline rows name the day but not the variety, document or slot that will decide the delivery.
  - No surface explains the identity gate or greys out a mismatched lot before delivery.
  - `suggestions.ts:97-341` never proposes filing a document, booking a slot or planning a cut for a contract.
  - The AI cockpit cannot say whether the model checked the variety, the documents or the slot before delivering.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
