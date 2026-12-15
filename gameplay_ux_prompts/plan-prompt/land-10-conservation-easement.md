# Conservation easement - gameplay UX prompt

> Adapted from `prompts/plan-prompt/land-10-conservation-easement.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

You sign away the right to plow a piece of ground and get paid every year for keeping it wild. It is a long handshake: money now, duties every year, and a clawback if you walk early. Done right, it is the quiet income line that makes the rest of the farm possible.

## Goals

- Make enrollment a clear contract: which acres, how many, what rate, what term, what duties, what clawback.
- Show acreage actually leaving production everywhere - field cards, planting pickers, work orders - not just in one report.
- Pay the annual amount once, on the documented day, from acres and rate.
- Make duties a checklist the player can complete, not a surprise notice.
- Preview early exit and clawback before the player signs, and again before exiting.
- Keep NAV honest: easement income and removed crop value both visible.

## Where it appears

- **Guided Farm:** a "Conservation" card in Holdings; an easement tab on each eligible parcel; a payment card in the inbox; a duty reminder in the plan queue.
- **Manual:** More Tools index > Programs (enroll, terminate, file), Records directory > Land enterprises, parcel picker in the action dialog.
- **AI cockpit:** the model's enroll/exit decision, the annual payment and the duty notices in the trace.

## Core loop

1. **Notice** eligible acres and the published rate.
2. **Read** the contract card: annual amount, term, duties, payment day and clawback share.
3. **Enroll** the acres and confirm - the preview shows income over the term and the cropping you give up.
4. **Keep** the cover and complete the annual duties.
5. **Receive** the payment in the inbox and the ledger.
6. **Review** each year, renew at term, or exit early after seeing the clawback.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| View eligible acres | Parcel > Easement tab | - | Acres, rate, estimated annual payment |
| Enroll | Easement tab > Enroll | Parcel, acres | Contract active; acres removed from cropping |
| Read contract | Contract card | - | Term, duties, payment day, clawback |
| Maintain cover | Duty checklist | Mow or plant | Duty satisfied or at risk |
| File annual report | Plan queue | Report | Duty cleared; receipt |
| Terminate early | Contract card > Exit | Reason | Clawback preview, then acres restored |
| Renew at term | Contract card | - | New term or acres released |

- **Enrolled acres:** a bounded whole number from 1 to the parcel's eligible acres, defaulted to all eligible acres, with the rate and the annual amount recomputing live (`$` with cents).
- **Parcel picker:** enrollment picks the parcel by name, acres and eligible acres; the contract is opened from the parcel's tab, not by contract id.
- **Exit reason:** a short select of reasons plus optional note, with the clawback figure shown for each reason before `Exit anyway` is enabled.

## Screens and panels

- **Contract card:** acres, rate, annual amount, start and end dates, duties checklist with status chips, and a clawback meter showing how much would be repaid today.
- **Acres-removed indicator:** on the field card - "35 ac in easement, 205 ac croppable" - with the enrolled acres greyed on the map.
- **Payment calendar:** next payment date and amount, plus a history of posted payments.
- **Exit dialog:** the exact clawback figure, the restored acres and the crops you could plant next, with Cancel as the default button.
- **Empty state:** "No conservation easements. Owned parcels with eligible acres are listed here."

## Feedback and consequences

- **Before enrollment:** annual income over the term, total value, opportunity cost of cropping those acres, and the clawback if you exit in year one.
- **Before exit:** the exact clawback from payments received, and what happens to cover and acres.
- **After:** a ledger line for the payment, a NAV bucket update, and a journal entry.
- **Warnings:** a duty due in N days, cover at risk, payment delayed, acres overlapping another program, a sale blocked by the easement.

- **In-dialog receipt:** enrollment ends in a contract receipt (acres, rate, annual amount, term, duties, payment day); a payment lands as an inbox card with its ledger line; an exit ends with a receipt of the clawback debited and the acres restored.
- **Deal before commitment:** the enroll confirm shows annual income over the term, total value, the opportunity cost of cropping, and the year-one clawback; the exit dialog shows the exact clawback from payments received with `Cancel` as the default button.
- **Program honesty:** the annual amount is labelled `est.` until the Night settlement posts it, and the term end date sits beside the amount so it is never read as forever.

## Progression and unlocks

- Appears after the player owns land and has seen a conservation option.
- Tutorial chain: read rate -> enroll one parcel -> complete one duty -> receive one payment.
- Later: multiple easements, stacking with CRP on separate acres, and exiting at term to farm again.

## Failure and recovery

- "These acres are already enrolled." -> "View the existing contract".
- "The easement runs to 2031; exiting now would repay 60% of payments received." -> "Keep the easement" or "Exit anyway".
- "Cover was mowed during the nesting window; a compliance notice is open." -> "View notice" and "Restore cover".
- "The planter excludes enrolled acres." -> "Choose another field".
- A refused enrollment or exit posts nothing and leaves the contract intact.

## Workers and automation

- Cover maintenance appears as a chore for the crew; annual reporting appears as a clerk task.
- The crew panel shows the duty and who is assigned.
- AI mode: the cockpit shows the enrollment choice, the payment and any duty response so a student can judge the trade-off.

## Accessibility and comfort

- Dates are written out ("March 1, 2027") and also shown as days remaining.
- Money uses tabular figures with a currency unit.
- The clawback meter has a text value ("$4,800 would be repaid today").
- The duty checklist is keyboard-operable and announced with status.
- Color is never the only signal for a duty.
- Reduced motion stops the payment confetti.

- Keyboard path: Holdings -> Conservation card -> parcel easement tab -> contract card -> enroll or exit dialog -> receipt, with focus returned to the tab; the exit dialog opens on `Cancel`.
- At 360 px the contract card, duty checklist and payment calendar stack without horizontal overflow, enroll and exit buttons keep 44 px targets, axe is clean for serious/critical, and the clawback meter's accessible name is its text value ("$4,800 would be repaid today").

## Player mental model and learnability

- **Prerequisites:** the student knows a parcel has acres, that cropped acres earn money, and that land can be owned.
- **Likely misconception:** an easement is free money. The contract card shows duties, the payment day and the clawback meter next to the annual amount.
- **First success:** read the rate on one parcel, enroll it, complete one duty and receive one payment in the inbox.
- **Teaching order:** eligible acres and rate, the contract terms, enrollment, annual duties, the payment, then early exit and clawback.
- **Safe practice:** the exit dialog opens with Cancel as the default, and a refused enrollment leaves the parcel untouched.

## Usability risks

- **Forgetting enrolled acres are still owned but not croppable** - prevention: the field card reads "35 ac in easement, 205 ac croppable"; recovery: the planting picker explains why the parcel is missing and points to the contract.
- **Signing without seeing the clawback** - prevention: the preview shows the year-one exit cost beside the term income; recovery: the contract card keeps the clawback meter visible all year.
- **Missing a duty deadline** - prevention: a duty reminder lands in the plan queue with days remaining; recovery: the checklist shows the mow or plant action and the compliance-notice path.
- **Reading the annual amount as guaranteed forever** - prevention: the term end date sits beside the amount; recovery: the renew-or-release choice is explained at term.
- **An annual amount read as settled before the Night settlement** - prevention: the amount is labelled `est.` until the payment posts, then shows the settled figure with its acres times rate breakdown; recovery: the posted payment card and ledger line reconcile it.
- **An exit dialog that hides the clawback** - prevention: the exact clawback is shown with `Cancel` as the default; recovery: the contract card's meter stays visible after a cancel.
- **Enrolled acres silently missing from the planter** - prevention: the picker explains the exclusion and links to the contract; recovery: the exit path restores the acres.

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
- [ ] Enrolled acres disappear from planting and harvest choices.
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

- The exact annual rate, duty day, term, early-exit clawback share and NAV bucket are engine/catalog rules.
- The payment posting happens in the Night settlement; the UI displays it.
- Whether stacked conservation programs are allowed on separate acres is engine policy.
