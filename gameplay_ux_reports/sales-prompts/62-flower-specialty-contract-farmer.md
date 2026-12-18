# Recurring florist contracts - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/62-flower-specialty-contract-farmer.md`. Re-audited against the current FarmBench dashboard on 2026-12-18 through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Not supported as a recurring-contract flow; partially supported as one-off florist sales. The build has a florist bench with grade rules and a cooler gate (`florist-bench.tsx:27-39`, `:70`, `:411`, `:528`), a `settle_florist_demand` action (`action-catalog.ts:1326-1330`, `action-fields.ts:943`) and a generic contract book with receivables and shortfall (`protocol.ts:1340-1388`, `contract-book.tsx:29-30`, `:189`). The contract card, however, covers forward/basis/HTA/min-price grain contracts (`protocol.ts:1360-1388`); there is no recurring florist offer, signing flow, slot calendar, document checklist, variety-identity gate or shortfall meter. A player can sell to a florist once, but cannot become a dependable weekly supplier.

## What the prompt asks for

- Make an offer readable before signing: price, premium, schedule, variety, documents and shortfall penalty.
- Make obligations visible: slot calendar, document checklist and identity on every delivery.
- Teach contracts as a relationship: good deliveries build standing, missed slots cost money and trust.
- Keep settlement honest: filed terms decide price; mismatched variety or missing documents are refused.
- Let the player compare a contract against selling spot before committing.
- Provide an offer card, contract detail, slot calendar, identity panel, shortfall meter and delivery log.
- Preview premium versus spot, shortfall per unit, documents, first due date and cash before -> after.
- End signing and delivering in an in-dialog result card with the next obligation.
- Give AI mode a contract job view with slot booking, documents, outcome and shortfall charge.

## Current UX support

Legend: yes = the flow exists and is legible end to end; partial = a generic or incomplete affordance exists; no = nothing in the dashboard.

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Florist outlet with grade rules and cooler gate | partial | partial | no | `florist-bench.tsx:27-39`, `:70`, `:411`; grade ladder `processing-desk.tsx:685` |
| One-off florist sale action | partial | partial | no | `action-catalog.ts:1326-1330`; `action-fields.ts:437`, `:943`; label `settlement-preview.ts:435` |
| Recurring offer card with premium and expiry | no | no | no | No offer surface; contract book is grain-forward `protocol.ts:1360-1388` |
| Sign contract with start day and addenda | no | no | no | No signing flow for florist contracts |
| Slot calendar and delivery log | no | no | no | No slot calendar; `contract-book.tsx:29-30` only Contracts/Receivables tabs |
| Document checklist and evidence | no | no | no | No document state in the contract view `protocol.ts:1340-1356` |
| Variety identity gate on a lot | partial | no | no | Grade badges `florist-bench.tsx:30-39`; cull cannot take premium `:528`; no variety identity field |
| Standing from on-time deliveries | partial | partial | no | Buyer standing rows `protocol.ts:1243-1259`; no delivery event feed |
| Shortfall meter and charge | partial | partial | no | `shortfallQuantity` on grain contracts `contract-book.tsx:189`, `protocol.ts:1372`; no per-slot charge |
| Spot comparison before signing | no | no | no | No premium-versus-spot view |
| In-dialog signing/delivery receipt | no | no | no | Generic receipt `action-dialog.tsx:969-1129`; no contract result card |
| AI contract job view | no | no | partial | Decision trace `decision-trace-panel.tsx:326-335`; raw tool `:332`; no slot/document payload |

## Gaps

- There is no recurring contract. The contract card models crop, buyer, quantity, price, delivery day and status for forward/basis/HTA/min-price deals (`protocol.ts:1360-1388`), not a standing weekly florist order with slots and documents.
- No offer or sign surface exists, so premium-versus-spot, shortfall per unit and required documents cannot be reviewed before commitment.
- No slot calendar or delivery log. The contract book has only `Contracts` and `Receivables` tabs (`contract-book.tsx:29-30`) and renders contract ids (`contract-book.tsx:147`).
- No document checklist or evidence field exists in the contract view (`protocol.ts:1340-1356`), so a missing-document refusal cannot be produced.
- Variety identity is only a grade badge (`florist-bench.tsx:30-39`) and a cull rule (`:528`), not a contracted-variety gate on a delivery lot.
- Standing has no fulfilment feed; buyer rows carry score and multipliers (`protocol.ts:1243-1259`) but no on-time/missed events or shortfall charge.
- The AI trace prints a raw tool (`decision-trace-panel.tsx:332`) with no slot, document or shortfall payload.

## Proposed UX

- **Contract offer card** in the Contracts inbox: florist name and standing, contract length, premium, minimum quantity, required variety, required documents and a countdown to offer expiry, with `Review` and `Spot comparison` actions.
- **Contract detail**: status (`offered / active / at risk / completed`), settlement summary (contract price vs spot), slot calendar with booked/delivered/missed slots and the next due slot highlighted, a document checklist, an identity panel with the contracted-variety badge, a delivery log and a shortfall meter (`delivered vs required`, charge if the season ended today).
- **Sign dialog** reusing the shared preview + receipt: start-day picker of open days from the next week (default the first free slot), optional addenda, and a deal block showing premium versus spot, shortfall per unit, required documents, first due date and cash before -> after; the premium is labelled a projection until a delivery settles it.
- **Book slot dialog**: day and slot pickers plus a lot picker with variety, bunches and grade; a wrong-variety lot is disabled with the reason on the row. Filing evidence uses a document-type select and an evidence field, both required, with a list of what is still missing.
- **Deliver** ends on an in-dialog result card — filed terms or settlement line, premium and shortfall as separate lines, next due slot — with `Deliver next slot` / `Done`.
- **Refusals** stay on the contract detail with the enabling action (`Choose a matching lot`, `File document`, `View settlement`, `Plan a cut`); a missed slot posts a visible shortfall charge to the journal.
- **Empty states**: `No contract offers yet. Florists offer contracts once you've delivered a few good bunches.`
- **Manual**: keep Markets > Contracts tools (sign, deliver, terms) and Records for filed documents; render the same deal block and status list from published data.
- **AI cockpit**: a contract job view — slot booked, documents checked, delivery outcome and shortfall charge — with no raw tool id.

## Data and server needs

- Publish a typed recurring-contract view: florist id/name, standing, offer expiry, length, premium, spot comparison, minimum quantity, required variety, required documents and shortfall formula/rate.
- Publish a slot calendar (day, slot, booked/delivered/missed state), a document checklist with evidence state and a delivery log.
- Publish a lot-identity gate on delivery (variety, grade, bunches) with refusal reason and enabling tool; publish a shortfall meter and per-slot charge tied to the filed terms.
- Publish a once-only signing and delivery receipt with premium and shortfall as separate lines; a settled total must reconcile to the filed terms.
- Redaction: florist terms and standing are farm-private; keep them out of shared leaderboards and compare views.

## Accessibility

- Keyboard path: Contracts inbox -> offer -> sign -> calendar -> deliver, with a visible focus ring and focus trap in dialogs.
- Status uses text labels (`Active`, `At risk`, `Missed`) with icons, not colour alone; the calendar has a list view for screen readers and keyboard users.
- Dates are written out (`Day 120, morning slot`); numbers use units and tabular figures (`300 bunches, $21.40 net`).
- At 360 px the calendar opens in list view and the sign/deliver dialogs become bottom sheets; no horizontal overflow, and calendar cells, checkboxes and lot rows keep 44 px targets.
- Axe is clean of serious/critical findings on contract detail and both dialogs; each control's name matches its visible label (`Variety declaration, missing`, not a document code).
- Reduced motion removes any slot pulse; the highlight remains in text.

## Player mental model and learnability

- **Prerequisites:** the student has made a direct florist sale and knows a delivery needs a lot, quantity and day.
- **Likely misconception:** a contract guarantees the premium. It pays only if variety matches, documents are filed and the slot is met, so the detail must put the shortfall penalty beside the premium.
- **First success:** sign one short contract, file its documents, book a slot and make one on-time delivery.
- **Teaching order:** read the offer, compare with spot, sign, file documents, book a slot, deliver, reconcile the premium.
- **Safe practice:** the first contract is short with a lenient penalty and a tutorial delivery; a mistake is a lesson, not a wipeout.

## Usability risks

- **Delivering the wrong variety** - prevention: contracted-variety badge on contract and lot; recovery: refusal says `Choose a matching lot` and greys mismatched lots.
- **Missing a required document** - prevention: checklist shows what is missing before the slot; recovery: `File document` from the refusal.
- **Missing a slot and not seeing the charge** - prevention: calendar and inbox reminder precede the due day; recovery: charge posts with `View settlement`.
- **Signing without comparing to spot** - prevention: offer card includes spot comparison; recovery: cancel preview shows the penalty before the contract ends.
- **A disabled `Deliver` with no visible reason** - prevention: button carries the blocking reason (`No slot booked` / `Document missing`) beside the fix; recovery: reason links to calendar or documents.
- **Reading the premium as guaranteed income** - prevention: shortfall meter shows delivered vs required with the charge; recovery: receipt prints premium and shortfall as separate lines.

## Emotional experience and pacing

- **Before:** ambition - a standing order feels like a real business.
- **During:** steady diligence on slots, documents and variety.
- **After:** reliable pride when the premium lands; accountability, not panic, on a shortfall.
- **Peak and ending:** the first on-time contracted delivery is the peak; season reconciliation of premium versus shortfall is the ending. Remove the feeling that a refusal was arbitrary.

## Juice and feedback moments

- **Contract signed** (level 2): offer card stamps `active` and the calendar fills; reduced motion: instant calendar; sound: pen scratch, opt-in.
- **Delivery settled** (level 2): premium line posts and shortfall meter drops; reduced motion: final meter; sound: none.
- **Slot reminder** (level 1): next due slot pulses once; reduced motion: static highlight; sound: none.
- **Shortfall charge** (level 3): charge appears in amber on the meter and in the journal; reduced motion: static amount; sound: none.

## Open questions

- Is one contract at a time enough for a first season, or do florists offer several?
- Should the shortfall penalty scale with missed premium or be flat per unit?
- How much paperwork is teaching, and how much is just friction?

## Acceptance criteria

- [ ] A student can read an offer, sign, book a slot and deliver without JSON or a tool name.
- [ ] Premium and shortfall penalty are shown before signing.
- [ ] Required documents and variety identity are visible on the contract and the delivery lot.
- [ ] A wrong-variety or missing-document delivery is refused with the enabling action.
- [ ] A missed slot posts a visible shortfall charge and appears in the journal.
- [ ] The contract can be cancelled with a penalty preview.
- [ ] Settlement results can be inspected from the contract screen.
- [ ] A refused delivery leaves cash and inventory unchanged.
- [ ] No raw tool name, JSON or contract id appears; the offer is named by florist and terms.
- [ ] Every field is bounded and defaulted: start day is a picker of open days, quantity is capped by the reserved lot, premium and shortfall are unit-labelled currency.
- [ ] Current state sits beside each choice: spot next to contract price, documents filed or missing, next due slot.
- [ ] Signing and delivering end in an in-dialog receipt showing premium or shortfall and the next obligation.
- [ ] A 360 px render of contract detail and dialogs has no horizontal overflow and passes axe with no serious/critical findings.

## Core dependencies (out of scope)

- The exact programme premium, shortfall formula and slot mechanics are engine rules; the UI displays published terms.
- Whether a recurring florist programme exists in the catalog is catalog truth; offers must appear only when the game can settle them, and a term must be marked unavailable rather than decorated.
- Identity gating, cleanout/handling evidence, delivery scheduling and receivable posting are engine systems; a typed recurring-contract and slot read model must exist before these surfaces can be built.
