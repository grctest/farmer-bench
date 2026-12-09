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

## Acceptance criteria

- [ ] A student can enroll acreage and receive a payment without reading JSON or a tool name.
- [ ] Enrolled acres disappear from planting and harvest choices.
- [ ] The annual payment preview and the clawback are shown before signing and before exiting.
- [ ] A duplicate enrollment is refused with a reason.
- [ ] Duties are listed with deadlines and a way to complete them.
- [ ] The payment posts once and appears in the inbox and ledger.
- [ ] Exiting early restores the acres and debits the published share once.

## Core dependencies (out of scope)

- The exact annual rate, duty day, term, early-exit clawback share and NAV bucket are engine/catalog rules.
- The payment posting happens in the Night settlement; the UI displays it.
- Whether stacked conservation programs are allowed on separate acres is engine policy.
