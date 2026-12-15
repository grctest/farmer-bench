# Flex and crop-share lease farmer - gameplay UX prompt

> Adapted from `prompts/scenario-prompts/80-flex-crop-share-farmer.md`. Focus: the Guided Farm experience of farming other people's ground on terms you understand.

## Player fantasy

You farm land you do not own, and the term sheet is your edge. You want to feel the deal: reading a lease, choosing fixed rent or a flex or 50/50 share, hitting the notice date, and settling a share at harvest without a dispute. A good lease is a partnership you keep renewing.

## Goals

- **Know every lease**: structure, rent, installments, notice days, scheduled shares, auction windows.
- **Choose terms deliberately**: fixed, flex with a trigger, or 50/50 crop share - each with its cash rhythm shown.
- **Hit the deadlines**: notice windows, renewals and terminations before they slip.
- **Settle shares cleanly**: bushels, price, share and input cost - with the math on screen.
- **Lease pasture properly**: by acre or by animal-unit month, never both.
- **See the base of the farm**: NAV, obligations and cash reflecting the terms you signed.

## Where it appears

- **Guided Farm:** a Land desk with a Lease list; a parcel card per lease; a Terms comparison; a Notice calendar; a Share settlement sheet; suggestion cards ("Notice window for the Miller lease closes in 10 days"); journal and inbox.
- **Manual:** the leases and land-auction tool groups - lease status, land auctions, observation, upcoming obligations, create lease, bid on land auction, request rent renegotiation, give lease notice, terminate lease, settle crop share, lease pasture - with parcel and lease pickers.
- **AI cockpit:** a lease view of calls and deltas - rent due, notice dates, share settlements, obligations, rejected calls with codes.

## Core loop

1. **Notice** the lease list: each lease with its structure, next payment or notice date, and a countdown chip.
2. **Choose** bid for a parcel, renegotiate, give notice, settle a share, or lease pasture.
3. **Confirm** after a preview: rent and installments, notice consequence, share bushels and value, auction reserve.
4. **See** the result: the lease row updates, the obligation calendar changes, and the ledger posts.
5. **Plan** the next notice or settlement on the plan queue.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Read lease status | Land desk > Lease list | - | Structures, rent, installments, notice days, shares |
| Bid on a parcel | Auction board > Bid | Parcel, bid | Reservation and fee with the auction window |
| Create a lease | Land desk > New lease | Parcel, acres, rent, structure | Adds the lease and materializes fields |
| Request renegotiation | Parcel card > Renegotiate | Lease, proposed terms | Sends an offer; accepted or refused with a reason |
| Give notice | Parcel card > Notice | Lease, filing day | Starts the notice clock |
| Terminate | Parcel card > Terminate | Lease | Ends the lease and cleans up future items |
| Settle crop share | Share sheet > Settle | Lease, structure inputs | Posts the share math and the settlement |
| Lease pasture | Pasture panel > Lease | Acres or AUM, rate | Binds pasture with one basis only |

- **Lease forms:** parcel and lease are pickers showing the parcel name, its acres and the current structure; acres are bounded to the parcel's available acres and unit-labelled `ac`; rent is a bounded dollar field with an installment-frequency select and a live $/ac equivalent; the filing day defaults to today and is clamped inside the notice window; the pasture basis is a radio pair where the inactive basis is disabled with the reason written ("AUM basis is active").

## Screens and panels

- **Lease list:** rows with parcel, structure (fixed, flex, 50/50), annual rent, next installment, notice countdown, share schedule chip.
- **Parcel card:** acres, fields, term start and end, improvement ownership, rent history, and the actions available now.
- **Terms comparison:** three columns - fixed, flex, 50/50 - with rent rhythm, trigger, upside and downside in plain words.
- **Notice calendar:** every lease with its notice window shaded, renewals marked, and a missed-notice state that explains recurrence.
- **Share settlement sheet:** bushels, price, share %, input cost, and the resulting payment - each line with its source.
- **Pasture panel:** a mode switch between acres and AUM with the conversion shown, never both inputs live.
- **Empty state:** "No leases yet. Browse the auction board or create a lease from a parcel."

## Feedback and consequences

- **Before commitment:** rent and installment dates, trigger for flex, share split for 50/50, notice consequence, auction reserve and fee, settlement estimate.
- **After commitment:** the ledger posting ("Rent installment #2 posted: $14,200 on day 215"), the share settlement line, and the updated obligation calendar.
- **Warnings:** notice window closing, missed notice, installment shortfall, a flex trigger near its threshold, pasture with both bases typed.
- **Estimate versus settled:** a share settlement is an estimate until the crop is priced; the sheet marks which lines are settled.
- **Never hide:** the difference between fixed rent and a share's variable cost, or the improvement compensation terms.

- **In-dialog receipt:** every lease action ends on a receipt sheet - structure, parcel, the posted amount or the notice filing day, the obligation calendar rows it created or cleared, and `Do another`; a notice receipt repeats the deadline that was met and the renewal date it now sets.
- **Deal before commitment:** the confirm step shows rent rhythm (installments with dates), the notice consequence (renewal date if filed, recurrence if missed), and for a share settlement the bushels x price x share minus input cost with each line's source - the same numbers the receipt will quote, never a summary that the receipt then changes.

## Progression and unlocks

- **New player:** one fixed-rent lease and its first installment.
- **Mid game:** a flex or share lease, the notice calendar, and a pasture lease.
- **Later:** multiple parcels, renegotiation, auction bidding, and a full renewal cycle.
- **Unlock rule:** the share sheet opens with the first crop-share lease; auctions appear once cash allows a bid.

## Failure and recovery

- "Notice window closes in 3 days. If missed, the lease renews for a year." -> calendar link and the notice action.
- "Rent installment short by $1,800. The lease is past due." -> sell a stored lot or renegotiate.
- "This pasture lease already uses AUM. Clear that rate to enter acres." -> clear one basis.
- "Bid is below the reserve. Minimum bid: $42,000." -> show the reserve and a corrected field.
- Every rejection stays in the journal with the reason and the next valid action; the terms entered are kept.

## Workers and automation

- Shared acres and crews across parcels appear as work orders; the land desk links each parcel to its fields.
- The plan queue stages "notice -> renewal -> share settlement".
- No automation hides the notice action - a missed deadline is never caused by a hidden control.

## Accessibility and comfort

- Full keyboard path: map -> Land desk -> lease row -> parcel card -> action -> dialog -> confirm; focus trapped and restored.
- No colour-only deadline: each row has a word (open, closing, missed) and a countdown.
- Units everywhere: acres, AUM, bu, $/ac, $/bu, $ - tabular figures.
- The calendar has a list view; the share sheet has a text export.
- Reduced motion stops the countdown pulse; the number remains.
- 8th-grade copy; "flex lease", "crop share", "AUM", "notice" and "improvement" are explained on first use.
- 360 px: the lease list, parcel card and share sheet stack to one column with no horizontal overflow; the terms-comparison columns become stacked sections rather than a sideways scroll.
- 44 px targets on the notice, settle and renew buttons and on every calendar day cell; axe has no serious/critical violations on the Land desk and with the notice dialog open; each action's accessible name matches its visible label ("Give notice", not "submit_lease_notice").

## Player mental model and learnability

- **Prerequisites:** farmland can be rented; a lease has terms; rent is paid on a schedule; a share splits the crop.
- **Likely misconception:** a lease is just rent. The parcel card must show notice, share and improvement terms, and the comparison must show why structure changes risk.
- **First success:** reading a lease, giving notice or renewing, and seeing the calendar update.
- **Teaching order:** read a lease, pay installments, compare terms, give notice, settle a share, lease pasture.
- **Safe practice:** practice mode with one fixed lease; a notice can be previewed with its consequence, and a share settlement can be computed before it posts.

## Usability risks

- **A notice is filed late because the date was typed** - prevention: the filing day is defaulted from the calendar and shown against the deadline; recovery: the missed-notice recurrence is explained with the next opportunity.
- **A flexible-rent trigger is read as guaranteed bonus** - prevention: the trigger line shows the threshold and the current price; recovery: the share sheet shows the actual amount.
- **A crop-share settlement is trusted without its inputs** - prevention: bushels, price, share and input cost each carry a source; recovery: the line can be opened on the crop lot.
- **Pasture is leased on two bases at once** - prevention: the panel switches modes and the form refuses the second basis; recovery: clear one field.
- **A share settlement estimate is read as settled money** - prevention: each share line is tagged settled or estimate with the pricing day, and the total carries the weakest tag among its lines; recovery: the sheet lists which lines will settle and when.
- **The notice action is disabled with no visible reason** (outside the window, parcel in auction) - prevention: the button carries the reason beside it and the calendar says when it re-opens; recovery: the calendar cell links to the next valid window.

## Emotional experience and pacing

- **Before:** ambition - the farm can grow on leased ground.
- **During:** careful reading and arithmetic - a lease is a contract, and the numbers deserve attention.
- **After:** relief at renewal; a knot of tension at a notice; satisfaction at a clean share settlement.
- **Peak and ending:** the peak is the first renewal secured on good terms; the ending is the season's lease summary. Remove confusion: every number on a lease has a source and every deadline has a countdown.

## Juice and feedback moments

- **Lease renewed** (level 3): the parcel card stamps renewed and the term bar extends; reduced motion: static stamp; sound: one warm stamp, opt-in.
- **Installment posts** (level 2): the ledger line settles and the next date appears; reduced motion: final line; sound: none.
- **Share settled** (level 2): the share lines settle from bushels to payment; reduced motion: final lines; sound: none.
- **Notice window closing** (level 2): a calm amber card with the days left and the action; reduced motion: static card; sound: one low note, opt-in.

## Open questions

- Should the lessor ever be a named character with preferences?
- How much negotiation depth belongs in guided mode before it becomes a spreadsheet?
- Is crop share best taught by settling a real share, or by comparing it to fixed rent first?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and can be inspected.
- [ ] Every lease shows its next payment or notice date with a countdown.
- [ ] The terms comparison explains fixed, flex and share in plain words with their cash rhythm.
- [ ] A share settlement itemizes bushels, price, share and input cost with estimate/settled markers.
- [ ] Pasture leasing refuses two bases at once and shows the AUM conversion.
- [ ] A notice preview states the consequence of filing and of missing it.
- [ ] No raw tool name, JSON, parcel id or lease id appears on the Land desk, the parcel card or the share sheet; the lease is named by parcel and structure, and an id is only secondary text.
- [ ] Acres, rent, rate and filing day are bounded, unit-labelled and defaulted (acres from the parcel, filing day today inside the window).
- [ ] The confirm step shows current lease state (next installment, notice window, share schedule) beside the new choice, and the deal - rent rhythm, notice consequence, share math - before commitment.
- [ ] Every lease action ends in an in-dialog receipt naming the posted amount or cleared obligation, with `Do another`.
- [ ] A share settlement total is never labelled settled while any line is an estimate; the weakest line's status wins.
- [ ] The Land desk and notice dialog render at 360 px without horizontal overflow and pass axe with no serious/critical violations.
- [ ] A test names the behaviour: filing notice inside the window sets the renewal date, and a share line priced on an estimate keeps the total labelled estimate.

## Core dependencies (out of scope)

- Lease structures, rent schedules, share math and flex triggers are engine models.
- Notice deadlines, renewals and missed-notice recurrence are engine rules run at Night.
- Parcel eligibility, auction reserves and improvement compensation are engine/catalog truth.
- Obligations, NAV and tenant cash accounting are engine settlement.
