# Recurring florist contracts - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/62-flower-specialty-contract-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Not supported** - the engine already defines a recurring florist bunch programme with a per-bunch premium, a per-bunch shortfall charge, morning and afternoon slots, four required documents and bunch-unit settlement, but the dashboard never shows an offer or those terms, the one specialty ticket surface is the seed board that filters the florist programme out, and signing, filing documents, booking a slot and delivering exist only as raw tools reached through the Manual tool index.

## What the prompt asks for

- An offer readable before signing: price, premium, delivery schedule, required variety, documents and the shortfall penalty.
- Obligations made visible: a slot calendar, a document checklist and an identity requirement on every delivery.
- Contracts taught as a relationship: good deliveries build standing, missed slots cost money and trust.
- Honest settlement: the filed terms decide the price, and a mismatched variety or missing document is refused, not quietly paid.
- A comparison of the contract against selling spot before committing.
- Guided Farm: a Contracts inbox card, an active Contract detail screen and deadline suggestion cards.
- Manual: More Tools > Markets > Contracts to sign, deliver and read terms, plus Records for filed documents.
- AI cockpit: a contract job view with the slot booked, documents checked, the delivery outcome and the shortfall charge.
- A sign dialog with a start-day picker defaulting to the first free slot and a first-due/shortfall preview.
- A slot-booking dialog whose lot picker shows variety, bunches and grade, and disables a mismatched variety with the reason.
- A documents dialog that requires both a document type and evidence and lists what is still missing.
- In-dialog receipts for signing and delivering, with the filed terms or settlement, premium or shortfall, the next due slot, and "Deliver next slot"/"Done".
- A review that labels the premium a projection until a delivery settles it, and shows cash before -> after.
- Failure recovery for wrong variety, missing document, missed slot with the posted charge, and an at-risk contract, each with its enabling button.
- Accessibility: keyboard path, text-plus-icon status, a list view of the calendar, written-out dates, unit-bearing tabular numbers, 360 px bottom sheets with 44 px targets, and an axe-clean detail and dialogs.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Offer card with premium, schedule, variety, documents, shortfall | no | no | no | No offer surface exists. The programme is a constant terms row (`specialty-contracts.ts:999-1033`) exposed only by `get_specialty_terms`; no desk renders it. |
| Contract detail with status, settlement summary and delivery log | no | no | no | The Seed ticket board renders specialty contracts only from seed programmes (`observation.ts:2730-2785`; `seed-production-card.tsx:188-245` in the Crop desk at `crop-desk.tsx:1006`), and the florist programme has no approved seed SKUs so it is filtered out. |
| Slot calendar with booked, delivered and missed slots | no | no | no | A contract carries one `deliveryDay`, one `deliveryYearIndex` and one optional `deliverySlot` (`markets-specialty.ts:505-545`); no calendar or recurring cadence is rendered. |
| Document checklist and filing | no | partial | no | `file_specialty_document` validates against the programme's document list (`markets-specialty.ts:545-620`), but no catalog action exposes it (`action-catalog.ts` has only `settle-specialty` at `:775-780`). |
| Variety identity on the contract and the delivery lot | no | partial | no | The variety gate is engine-side (`specialty-contracts.ts:1120-1137`); the dashboard never shows a contracted variety, and lot rows print raw product ids (`market-depth.tsx:104-120`). |
| Deliver against the filed terms | partial | yes | no | `settle-specialty` exists as a catalog verb with `contract_id` and `lot_id` (`action-catalog.ts:775-780`), and the tool settles through the specialty path (`markets-specialty.ts:811-...`); the form is generic and shows no premium or shortfall. |
| Sign a contract | no | yes | no | `sign_specialty_contract` validates the published slots and defaults the delivery day (`markets-specialty.ts:372-545`), but there is no catalog entry and no offer list to pick from. |
| Shortfall shown before and after | no | partial | no | The rate is engine terms (`specialty-contracts.ts:1029, 1095-1115`) and the settlement reports it, but no pre-sign preview or meter exists; only the journal deadline is surfaced (`observe-alerts.ts:643-655`). |
| Spot comparison before signing | no | partial | no | The price board lists commodity quotes with units (`market-desk.tsx:820-905`), but nothing places the contract premium beside the flower spot quote. |
| Deadline reminders | partial | partial | no | Specialty delivery deadlines feed `context.deadlines` (`observe-alerts.ts:643-655`), the HUD pin (`deadline-pin.ts:1-120`) and the Journal deadlines tab (`journal-panel.tsx:62-146`); there is no suggestion card or next action. |
| At-risk state with plan-a-cut action | no | no | no | No delivered-versus-required meter is projected; the contract record keeps `committedQuantity` and `settledLotIds` only (`markets-specialty.ts:480-520`). |
| AI cockpit contract job view | no | no | partial | The decision trace groups `settle_` calls by round with rejections explained (`decision-trace-panel.tsx:120-278`); no slot, documents, premium or shortfall summary exists. |
| In-dialog receipt for sign and deliver | partial | partial | no | The action dialog keeps a receipt stage with the net and money lines (`action-dialog.tsx:849-980`); it prints only the first four `*Cents` keys and no next obligation. |

Legend: yes = the surface exists and is named for this feature; partial = reachable only through a generic tool form, a flat fact or a raw slice; no = nothing in the dashboard.

## Gaps

- There is no offer list: the player must already know the programme id `florist_recurring` to type it into `sign_specialty_contract`, and the terms table is not rendered anywhere (`specialty-contracts.ts:669-1033`; `action-catalog.ts` has no sign entry).
- The florist ticket never appears: the Seed board filters tickets to programmes with approved seed SKUs (`observation.ts:2730-2736`), so the florist contract's premium, unit, shortfall and delivery day are invisible even after signing.
- No document checklist: the four required rows (`grade_certificate`, `variety_record`, `delivery_slot`, `cool_holding_log`; `specialty-contracts.ts:1005-1010`) are only discoverable from a refused settle or a raw tool form.
- No slot booking surface: the slots `morning` and `afternoon` exist as contract data and are validated at sign time (`markets-specialty.ts:421-435`), but the calendar, booked/missed distinction and "delivery due in 1 day - no slot booked" warning do not exist.
- The shortfall is engine-only in the UI: the per-bunch rate and the priced shortfall helper (`specialty-contracts.ts:1029, 1095-1115`) never reach a card or preview; the only player-visible trace is a Journal deadline.
- The premium is never set beside spot: the flower quote is on the Market price board (`market-desk.tsx:820-905`) and the $0.18/bunch premium is in the terms table, but no screen joins them.
- `settle-specialty` is a generic form with `contract_id` and `lot_id` free of context (`action-fields.ts` has no field hints for it); a student must paste ids that no screen shows.
- No variety badge is projected onto the delivery lot, so a wrong-variety refusal arrives as a code rather than a visible mismatch.
- No at-risk or standing view: the contract is a relationship in the prompt, but the dashboard shows neither delivered-versus-required nor the trust consequence.
- The AI cockpit cannot distinguish a signed contract from a walk-up sale: both are `settle_` rows in a round group with no terms.

## Proposed UX

- **Contracts inbox card** in the Market desk header: `Florist standing order - $0.18/bunch premium - delivers day 160 - 4 documents - shortfall $0.15/bunch`, with `Review terms` and `Compare with spot`. One card, not a new desk.
- **Contract detail** opened from the card and from the Journal deadline: status chip (`Offered`, `Active`, `At risk`, `Missed`, `Completed`), a terms summary (`$0.18/bunch over the graded quote`, `day 160`, `morning or afternoon`, `cut_flowers` or `sunflower_flowers`), a documents checklist with filed/missing rows, and a delivery log of settled lots with premium and shortfall lines.
- **Slot strip** rather than a full calendar: the next due day, the two published slots as two buttons, the lot reserved for each, and a plain `No slot booked` state. The strip expands to a week list on request.
- **Sign dialog**: programme name, delivery day picker defaulting to the published day, slot select, committed quantity with the bunch unit, a premium-versus-spot line (`spot $6.50/bunch; contract $6.68`), a shortfall line (`$0.15 per undelivered bunch`), the documents required, and cash before -> after. The premium is tagged `(projection - settles per delivery)`.
- **Delivery dialog**: lot picker showing variety, grade, bunches and vase days; a mismatched lot is disabled with `This lot is Mixed; the contract takes Named variety`. Review shows bunches, unit, projected premium, projected shortfall and cash before -> after.
- **Refusal cards**: `Delivery refused: variety mismatch` -> `Choose a matching lot`; `Missing document: variety declaration` -> `File document`; `Slot missed - $48.00 shortfall posted` -> `View settlement`; `At risk: 2 deliveries left, 120 bunches on hand` -> `Plan a cut`.
- **Receipts** stay in the dialog: signed -> filed terms, documents missing, next due day; delivered -> lot, bunches, premium, shortfall, next obligation, with `Deliver next slot` and `Done`.
- **Empty state**: "No florist contracts yet. Deliver a few good bunches and the florist will offer a standing order."

## Data and server needs

- Project signed specialty contracts (including `florist_recurring`) into a typed desk view: programme, status, unit, committed quantity, premium, shortfall rate, delivery day, slot, documents filed and missing, settled lots. `SeedTicketView` (`protocol.ts:4066-4086`) is the shape to generalize, not duplicate.
- Publish the programme catalogue with its terms, documents, slots and allowed crops from `SPECIALTY_PROGRAMME_TERMS` (`specialty-contracts.ts:669-1033`), so an offer can be read without a raw tool call.
- Add `sign_specialty_contract` and `file_specialty_document` to `action-catalog.ts` with argument hints; prefill `contract_id` from the selected contract.
- Expose the graded flower spot quote next to the contract premium so the comparison is one row.
- Project the shortfall charge and the delivered-versus-committed meter from the contract record and settlement history.

## Accessibility

- Keyboard path: Market desk -> contracts card -> contract detail -> sign or deliver -> documents -> receipt, with focus trapped in each dialog and returned to the card.
- Status uses a word plus an icon (`At risk`, `Missed`), never colour alone.
- The slot strip has a list view with written dates ("Day 120, morning slot"), and the documents checklist reads `Variety declaration, missing` rather than a document code.
- Money and bunches use tabular figures with units (`300 bunches`, `$21.40 net`).
- At 360 px the detail stacks terms, documents and delivery log in one column and the dialogs become bottom sheets with sticky confirm; checklist rows and lot rows keep 44 px targets.

## Player mental model and learnability

- **Prerequisites:** the student has made a flower sale and knows a delivery needs a lot, a quantity and a day.
- **Likely misconception:** a contract guarantees the premium. It pays only when the variety matches, the documents are filed and the slot is met, so the detail must put the shortfall rate beside the premium from the start.
- **First success:** sign one short contract, file its documents, book a slot and make one on-time delivery that pays a premium line.
- **Teaching order:** read the offer, compare with spot, sign, file documents, book a slot, deliver, then reconcile premium against shortfall.
- **Safe practice:** the first contract is short, with a lenient penalty and a tutorial delivery, so a mistake is a lesson rather than a wipeout.

## Usability risks

- **Delivering the wrong variety** - prevention: the contracted variety is a badge on the contract and on each lot row, with mismatched lots disabled and the reason on the option; recovery: `Choose a matching lot`.
- **Missing a required document** - prevention: the checklist shows missing rows before the slot; recovery: `File document` opens prefilled with the missing type.
- **Missing a slot without seeing the charge** - prevention: the slot strip and Journal deadline precede the due day; recovery: the posted shortfall line links to the settlement.
- **Signing without comparing to spot** - prevention: the offer card carries the spot line; recovery: the cancel preview shows the penalty before the contract ends.
- **Trust risk: reading the premium as guaranteed income** - prevention: the premium is labelled a projection and the shortfall rate sits beside it; recovery: the delivery receipt prints premium and shortfall as separate lines.
- **A disabled Deliver with no reason** - prevention: the button carries its blocking reason (`No slot booked`, `Document missing`) beside the fix; recovery: the reason links to the calendar or the checklist.

## Emotional experience and pacing

- **Before:** ambition - a standing order feels like a real business.
- **During:** steady diligence on slots, documents and variety; the detail screen is the calm decision surface.
- **After:** reliable pride when the premium lands; accountability, not panic, when a shortfall hits.
- **Peak and ending:** the first on-time contracted delivery is the peak; the premium-versus-shortfall reconciliation is the ending. Remove the feeling that a refusal was arbitrary by naming the gate that refused it.

## Juice and feedback moments

- **Contract signed** (level 2): the card stamps `Active` and the slot strip fills; reduced motion: instant strip; sound: pen scratch, opt-in.
- **Delivery settled** (level 2): the premium line posts and the shortfall meter drops; reduced motion: final meter; sound: none.
- **Slot reminder** (level 1): the next due slot highlights once in the strip; reduced motion: static highlight; sound: none.
- **Shortfall charge** (level 3): the charge appears in amber on the meter and in the Journal; reduced motion: static amount; sound: none.

## Open questions

- Is one contract at a time enough for a first season, or should the florist offer several?
- Should the shortfall penalty scale with the missed premium or stay flat per bunch?
- How much paperwork is teaching, and how much is friction?

## Acceptance criteria

- [ ] A student can read an offer, sign, book a slot and deliver without reading JSON or a tool name.
- [ ] The premium and the shortfall penalty are shown before signing, with the premium labelled a projection.
- [ ] Required documents and the contracted variety are visible on the contract and on the delivery lot.
- [ ] A wrong-variety or missing-document delivery is refused with the enabling action.
- [ ] A missed slot posts a visible shortfall charge and appears in the journal.
- [ ] The contract can be cancelled with a penalty preview.
- [ ] Settlement results can be inspected from the contract screen.
- [ ] A refused delivery leaves cash and inventory unchanged.
- [ ] No raw tool name, JSON or contract id appears on the offer or delivery screens; the contract is named by programme and terms.
- [ ] Every field is bounded and defaulted: the delivery day is a picker, the quantity is capped by the reserved lot, and premium and shortfall carry $ and the bunch unit.
- [ ] Current state sits beside each choice: spot price next to the contract price, documents filed or missing, and the next due slot.
- [ ] Signing and delivering end in an in-dialog receipt showing the premium or shortfall and the next obligation.
- [ ] A 360 px render of the contract detail and dialogs has no horizontal overflow and passes axe with no serious/critical findings.

## Core dependencies (out of scope)

- The exact programme premium, shortfall formula and slot mechanics are engine rules; the UI displays the published terms.
- Whether a recurring florist programme exists in the catalog is catalog truth; the UX must show offers only when the game can settle them, and mark a term unavailable rather than decorate with it.
- Identity gating and cleanout/handling evidence are engine checks; the UI explains pass/fail.
- Delivery scheduling and receivable posting are engine systems.
