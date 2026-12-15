# Conservation easement - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/plan-prompt/land-10-conservation-easement.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine has a complete easement lifecycle (published per-acre bands, prorated annual payment, duty day with a clawback on breach, an early-exit clawback preview, cropping exclusion and a NAV haircut key) and the dashboard exposes an enrollment action plus count-only readouts; but there is no contract card, no duty checklist, no payment card, no exit dialog, and the termination and duty tools are uncurated text-id chips.

## What the prompt asks for

- Make enrollment a clear contract: which acres, how many, what rate, what term, what duties, what clawback.
- Show acreage actually leaving production everywhere - field cards, planting pickers, work orders - not just in one report.
- Pay the annual amount once, on the documented day, from acres and rate.
- Make duties a checklist the player can complete, not a surprise notice.
- Preview early exit and clawback before the player signs, and again before exiting.
- Keep NAV honest: easement income and removed crop value both visible.
- Guided Farm: a Conservation card in Holdings, an easement tab on each eligible parcel, a payment card in the inbox, a duty reminder in the plan queue.
- Manual: More Tools > Programs (enroll, terminate, file), Records > Land enterprises, a parcel picker in the action dialog.
- AI cockpit: the enroll/exit decision, the annual payment and the duty notices in the trace.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Conservation card in Holdings with contract terms | no | partial | no | The office Land tab prints only `Easements: 2 · 3 published band(s)` (`office-dialog.tsx:421-437`) from a slice that actually carries enrollments, alerts, bands, clawback previews and enrolled acres (`protocol.ts:1974-1983`) |
| Easement tab per eligible parcel | no | partial | no | The Land desk easements table lists id, kind, acres, width, expiry and obligations (`land-desk.tsx:498-569`) from record fields (`land-plan.ts:204-232`); there is no per-parcel tab or rate/term/payment |
| Enroll with acres bounded and defaulted | partial | partial | no | The `land-enterprise` action requires `kind`, `fieldId` and `acres` (`action-catalog.ts:1336-1340`; `action-fields.ts:427`, kind options `930-936`); `fieldId` is a field picker (`entity-options.ts:171-199`) but acres is a plain number with no eligible-acres bound or default |
| Annual amount live from acres × rate | no | no | no | Bands publish $65/ac for a conservation easement (`land-enterprises.ts:64-80`), but no surface multiplies acres by the rate; the enrollment pays a day-prorated amount (`land-enterprises.ts:204-207`) |
| Duty checklist with deadlines | no | no | no | Duties live in the enrollment with due day and acknowledged day (`land-enterprises.ts:220-227`, `honourLandEnterpriseDuty` at `441-490`); `honour_land_enterprise_duty` is uncurated (`tools/registry/land-enterprises.ts:95-124`) and appears as a specialist chip |
| Payment card in the inbox | no | no | no | The Night pays on `paymentDueDay` 30 and posts the ledger line (`land-enterprises.ts:64-80`, `advanceLandEnterpriseNight` at `492-520`); the inbox shows a generic turn line |
| Exit preview with clawback | no | partial | no | `terminate_land_enterprise` is uncurated with a text `enrollmentId` (`tools/registry/land-enterprises.ts:66-94`); the engine computes a 20% clawback (`land-enterprises.ts:104-121, 356-362, 675-694`) but the form shows no preview |
| Enrolled acres removed from cropping | partial | partial | no | Agronomy excludes enrolled acres and zones (`agronomy.ts:1243-1253, 2118`; `land-enterprises.ts:50-72`), and `enrolledAcresByField` publishes croppable acres (`land-enterprises.ts:713-722`); the field card does not state `35 ac in easement, 205 ac croppable` |
| Duplicate enrollment refused with a reason | partial | partial | no | The engine returns `PRECONDITION_FAILED` for a second active enrollment on a field (`land-enterprises.ts:193-203`); `language.ts` has no easement-specific explanation |
| NAV honesty for the easement bucket | no | partial | no | A NAV haircut key exists (`land-enterprises.ts:727-740`) and the NAV breakdown lists generic buckets with a residual check (`finance-desk.tsx:1436-1468`); no easement line is explained |
| Duty reminder in the plan queue | no | no | no | Engine alerts exist (`land-enterprises.ts:610-640`) and land deadlines render in the deadline tab (`journal-panel.tsx:546-643`); there is no easement duty card |
| AI trace of enroll, payment and duty | no | no | partial | Round trace groups tool calls with codes explained (`decision-trace-panel.tsx:107-160, 240-366`); no land-enterprise grouping |

Legend: yes = the mode exposes the task end to end; partial = something exists but the information, preview or recovery is incomplete; no = absent from that mode.

## Gaps

- **The richest easement data is thrown away.** `desks.landEnterprise` carries every contract, its alerts, the published bands, the per-contract clawback preview and the enrolled/croppable acres (`protocol.ts:1974-1983`; `land-enterprises.ts:697-726`), yet the UI shows two counts (`office-dialog.tsx:421-437`).
- **Enrollment is a bare form.** Kind, field and acres are asked (`action-fields.ts:427`), but the rate, the prorated payment, the duty day and the clawback share are never shown before signing.
- **Acres are unbounded.** The number input has `min: 1` only (`action-fields.ts` `acres`), while the engine rejects anything over the field (`land-enterprises.ts:186-188`); no default and no eligible-acres context.
- **The contract has no home.** Term, duties, payment day and clawback meter exist only in the engine record and the generic obligations list (`land-plan.ts:126-139`).
- **Duty completion is hidden.** `honour_land_enterprise_duty` is a specialist chip with a raw `enrollmentId` and `dutyCode` (`tools/registry/land-enterprises.ts:95-124`).
- **Exit is dangerous and blind.** `terminate_land_enterprise` takes a text id and immediately books the clawback, with no preview, no `Cancel` default and no receipt (`land-enterprises.ts:356-425`).
- **The cropping exclusion is only a silent refusal.** Agronomy handles it (`agronomy.ts:1243-1253`), but a planting picker that omits the parcel explains nothing.
- **No payment card.** The annual amount is settled in the Night with no inbox card, no acres × rate breakdown and no term end date beside it.
- **No empty state.** Nothing says `No conservation easements. Owned parcels with eligible acres are listed here.`

## Proposed UX

- **Conservation card** in Holdings: `Conservation · 1 easement · $13,650 a year · next payment day 30` with a `View contract` button and a small `2 parcels with eligible acres` line.
- **Easement tab** on each eligible parcel: `Acres`, `Rate $65/ac`, `Annual amount $13,650 (est. until posted)`, `Term ends year 5`, `Payment day 30`, `Duties` with status chips and a `Clawback meter $2,730 would be repaid today`.
- **Enroll dialog** (shared shell): a parcel picker by name, acres bounded `1-240` with `all eligible acres` as the default, a live `$65/ac × 240 ac = $15,600 a year` line and `prorated for the days left this year: $X`, the term and duty day, and `Year-one exit would repay $3,120`. `Sign the easement` is the explicit confirm; `Not yet` is the default.
- **Enrollment receipt:** acres, rate, annual amount, term, duties, payment day, and the ledger line.
- **Duty checklist:** each row `Easement Stewardship · due day 120 · 12 days left` with `Complete duty` (calls the honour tool with the contract and code pre-filled) and a status chip in words; a breach shows the clawback booked and the accounts-payable remainder.
- **Payment card** in the inbox: `Easement payment $13,650 posted · 240 ac × $65/ac · day 30`, expanding to the ledger line and the NAV bucket.
- **Acreage indicator** on the field card: `35 ac in easement, 205 ac croppable`, with the enrolled acres greyed on the map.
- **Exit dialog:** the exact clawback, what cash pays and what becomes payable, the acres restored and the crops that could be planted next; `Cancel` is the default and `Exit anyway` requires a reason.
- **Planting picker:** the excluded field appears disabled with `35 of 240 ac in an easement - open the contract`.
- **Empty state:** `No conservation easements. Owned parcels with eligible acres are listed here.`
- **Primary flow:** read the rate -> enroll one parcel -> complete one duty -> receive one payment -> review the clawback meter -> renew or exit.

## Data and server needs

- Render `desks.landEnterprise` in full (`enrollments`, `alerts`, `bands`, `clawbackPreviews`, `enrolledAcresByField`) instead of two counts (`office-dialog.tsx:421-437`; `protocol.ts:1974-1983`).
- Curate `terminate_land_enterprise` and `honour_land_enterprise_duty` with contract and duty pickers, and show the clawback preview before confirming (`tools/registry/land-enterprises.ts:66-124`; `land-enterprises.ts:675-694`).
- Bound and default `acres` in the `land-enterprise` form from the selected field's croppable acres (`action-fields.ts:427`; `land-enterprises.ts:186-207`).
- Publish the prorated annual amount and the full-year amount separately so the card can label the estimate (`land-enterprises.ts:204-207`).
- Surface the payment posting and the duty notices as structured inbox entries with amount, acres, rate and day (`advanceLandEnterpriseNight`, `land-enterprises.ts:492-520`).
- Explain `PRECONDITION_FAILED` for a duplicate enrollment and `DUTY_OVERDUE`/`UNKNOWN_DUTY` in `language.ts` (`land-enterprises.ts:193-203, 441-490`).
- Show the easement NAV line beside the generic buckets (`finance-desk.tsx:1436-1468`; `land-enterprises.ts:727-740`).

## Accessibility

- Dates are written out (`March 1, 2027`) and also shown as days remaining.
- Money uses tabular figures with a currency unit.
- The clawback meter has a text value (`$4,800 would be repaid today`), and its accessible name is that value.
- The duty checklist is keyboard-operable and announced with status; colour is never the only duty signal.
- Keyboard path: Holdings -> Conservation card -> parcel tab -> contract card -> enroll or exit dialog -> receipt, with focus returned to the tab; the exit dialog opens on `Cancel`.
- At 360 px the contract card, checklist and payment calendar stack without horizontal overflow, buttons keep 44 px targets, and reduced motion stops the payment celebration.

## Player mental model and learnability

- **Prerequisites:** the student knows a parcel has acres, that cropped acres earn money, and that land can be owned.
- **Likely misconception:** an easement is free money. The contract card shows duties, the payment day and the clawback meter next to the annual amount.
- **First success:** read the rate on one parcel, enroll it, complete one duty and receive one payment in the inbox.
- **Teaching order:** eligible acres and rate, the contract terms, enrollment, annual duties, the payment, then early exit and clawback.
- **Safe practice:** the exit dialog opens with `Cancel` as the default, and a refused enrollment leaves the parcel untouched.

## Usability risks

- **Forgetting enrolled acres are owned but not croppable** - prevention: the field card reads `35 ac in easement, 205 ac croppable`; recovery: the planting picker explains the exclusion and links the contract.
- **Signing without seeing the clawback** - prevention: the preview shows the year-one exit cost beside the term income; recovery: the contract keeps the meter visible all year.
- **Missing a duty deadline** - prevention: a duty reminder in the plan queue with days remaining; recovery: the checklist offers the honour action and the compliance path.
- **Reading the annual amount as forever** - prevention: the term end date sits beside the amount; recovery: the renew-or-release choice is explained at term.
- **An annual amount read as settled before the Night posting** - prevention: `est.` until the payment posts, then the settled figure with its acres × rate breakdown; recovery: the payment card and ledger line reconcile it.
- **An exit dialog that hides the clawback** - prevention: the exact figure with `Cancel` as the default; recovery: the contract meter stays visible after a cancel.

## Emotional experience and pacing

- **Before:** quiet interest in a payment that asks something of you.
- **During:** mild responsibility - the duty checklist and the nesting window keep you honest.
- **After:** satisfaction at a posted payment and a NAV bucket that moved for the right reason.
- **Peak and ending:** the first payment is the peak; the yearly review - renew or exit - is the ending. Remove the fear that signing is a trap.

## Juice and feedback moments

- **Enrollment confirm** (level 1): the contract card flips from available to active and the croppable acres number drops; reduced motion: instant state change; sound: none.
- **Payment posted** (level 2): the inbox card shows the amount and the ledger line settles; reduced motion: static amount; sound: soft chime, opt-in.
- **Duty at risk** (level 1): the checklist chip turns amber with days left, never red panic; reduced motion: same; sound: none.

## Open questions

- Is one enrolled parcel enough to teach the trade-off, or does stacking with CRP need to appear in the tutorial?
- Do students understand NAV well enough for the easement bucket to mean anything, or does it need its own explainer?
- Should the payment day be fixed by the program or chosen by the player at enrollment?

## Acceptance criteria

- [ ] A student can enroll acreage and receive a payment without reading JSON or a tool name.
- [ ] Enrolled acres disappear from planting and harvest choices, with an explanation in the picker.
- [ ] The annual payment preview and the clawback are shown before signing and before exiting.
- [ ] A duplicate enrollment is refused with a reason.
- [ ] Duties are listed with deadlines and a way to complete them.
- [ ] The payment posts once and appears in the inbox and ledger.
- [ ] Exiting early restores the acres and debits the published share once.
- [ ] The enroll and exit dialogs share one shell, and no program code, contract id or tool name appears on a player surface.
- [ ] Enrolled acres are bounded and defaulted, the annual amount shows its rate and term, and it is labelled `est.` until the payment posts.
- [ ] Enrollment, payment and exit each end in a receipt, and the exit dialog defaults to `Cancel` with the exact clawback shown.
- [ ] 360 px has no horizontal overflow, axe is clean for serious/critical, and a test names "an early exit debits exactly the published clawback share once".

## Core dependencies (out of scope)

- The exact annual rate, duty day, term, early-exit clawback share and NAV bucket are engine/catalog rules (`land-enterprises.ts`).
- The payment posting happens in the Night settlement; the UI displays it.
- Whether stacked conservation programs are allowed on separate acres is engine policy.
