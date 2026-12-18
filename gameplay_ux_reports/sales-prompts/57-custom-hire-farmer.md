# Custom hire services - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/57-custom-hire-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a custom-hire board, a side-income card, quote and accept actions and a real engine settlement with phase caps, late liability and a margin readout exist. But the board shows only an offer id, rate and units, there is no job detail, no phase-cap meter on the board, no standing history and no margin shown before accepting; the settlement receipt is the only place the caps and costs appear.

## What the prompt asks for

- A service business loop: publish offers, browse and book jobs, do the work, settle income.
- A "Custom hire" card under Services with local demand, an offer publisher, a job board, a job calendar, a settlement ticket and a standing card.
- Margin per job - rate, machine cost, fuel, labour and what is left - visible before accepting.
- Phase caps enforced visibly ("$4,200 of $6,000 settled this phase") with the reset day.
- Lateness and standing as real consequences, shown before they happen.
- Settlement tied to a published offer, never an amount typed at the end.
- Booking with capacity conflicts flagged per row ("double-booked on day 221").
- A rate bounded by a neighbour band shown as a hint, with the band's source.
- An in-dialog receipt reconciling gross, costs, net, standing delta and the phase cap after.
- Manual Services > Custom hire and Finance > Ancillary income; an AI cockpit custom-hire view.
- Keyboard-complete, axe-clean, 360 px no-overflow, margins as a table with a total, tabular money and acreage.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Custom-hire card with offers | partial | partial | no | Market desk board (`market-depth.tsx:928-993`); People desk side-income card (`people-desk.tsx:800-895`) |
| Local demand ("2 neighbours need combining") | no | no | no | Offers are synthesised per neighbour (`custom-job-market.ts:222-258`) but the view keeps only id, rate, units and a licence flag (`observe-views.ts:1833-1854`) |
| Publish an offer | no | partial | no | `post_custom_offer` is a specialist tool (`finance.ts:2703-2754`); the form asks for a typed `offerId`, unbounded `rateCents` and `units`, with no service, window or neighbour-band hint |
| Job board with farmer, service, acres, date, distance, margin | no | no | no | The board row shows `offerId`, rate and units only (`market-depth.tsx:956-977`) |
| Booking form with machine and crew conflicts | no | partial | no | `accept_custom_job` fields are optional `hours`, `completed`, `daysLate` (`action-fields.ts:338`, `finance.ts:1403-1427`); owner hours are checked in the engine (`custom-job-market.ts:375-387`) but not previewed |
| Phase cap meter | no | no | no | Phase caps are private constants (`ancillary-income.ts:17-22`); the view publishes only the season cap (`observe-views.ts:1846-1851`, `protocol.ts:1496-1501`) |
| Margin breakdown before accepting | no | partial | no | `record_ancillary_income` now returns gross, recorded, costs, net and liability (`finance.ts:3213-3232`) but nothing previews them before the call |
| Standing card with trend and reasons | partial | partial | no | Standing is one number in the board header (`market-depth.tsx:940-947`) and the side-income card (`people-desk.tsx:824-830`); no history or delivery outcomes |
| Late liability shown before it happens | no | partial | no | Late liability is computed at settlement (`custom-job-market.ts:412-420`) and returned in details; the deadline is dropped from the view |
| Settlement receipt with caps and standing | partial | partial | no | The receipt lists up to 12 flattened detail rows (`outcome-banner.tsx:174`, `218-227`); accepted details include `phaseCapCents`, `remainingPhaseCapCents`, `netCents` and `standingHit` (`finance.ts:3216-3231`) |
| Standing / cap reset explanation | no | no | no | No reset day anywhere |
| AI cockpit custom-hire view | no | no | partial | The cockpit is a job launcher plus live output (`AIScreen.tsx:633-647`); a decision trace exists only on the run detail page (`RunDetail.tsx:668`) |

Legend: yes = the mode supports it today; partial = a raw readout or one leg exists; no = nothing renders it. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- The offer view throws away what makes a job a job: `service`, `neighbourName` and `deadlineDay` exist on the engine offer (`custom-job-market.ts:43-55`, `222-258`) but `customHireView` keeps only `offerId`, `rateCents`, `units`, `licenceRequired` and `enablingTool` (`observe-views.ts:1833-1854`).
- No phase-cap meter on the board: the per-phase caps (morning $60, afternoon $90, evening $45, night $30) are private constants (`ancillary-income.ts:17-22`) and never published to the view; the board shows the season cap instead (`observe-views.ts:1846-1851`), while the protocol comment still calls `capCents` "remaining ancillary cap" without saying which (`protocol.ts:1499-1500`).
- Late liability is invisible until after the fact: settlement shrinks revenue by the late amount plus a 25% no-complete penalty (`custom-job-market.ts:412-420`), and the standing hit is days late plus 2 when incomplete (`custom-job-market.ts:421-423`), but no countdown or warning shows the deadline.
- Capacity is invisible before the call: owner hours are units x hours-per-unit against a 12-hour budget (`custom-job-market.ts:30-40`, `375-387`), so a refused booking reads `CAPACITY_EXCEEDED` with numbers only in details.
- Standing has no history: one number, no trend, no reasons, no per-delivery outcomes, even though the engine posts standing with reasons (`custom-job-market.ts:105-130`, `community.ts:749-765`).
- No margin preview before accepting: the offer row shows rate x units, but cap truncation, cost inputs and late liability are only folded in after settlement (`finance.ts:3013-3055`).
- The offer publisher is raw: `post_custom_offer` takes a player-typed `offerId` and unbounded `rateCents`/`units` (`finance.ts:2711-2728`); the posted offer later shows the typed id as the farmer name (`custom-job-market.ts:256-265`).
- `offerId` has no option list in `entity-options.ts`, so quote, accept and record forms all ask the player to type it.
- The settlement receipt has inconsistent semantics: `cappedCents` is the truncation in the paid branch (`finance.ts:3221`) but the full gross in the zero-income branch (`finance.ts:3065`), so a receipt can read "capped $0" or "capped $30" for the same situation depending on whether anything recorded.
- The Market board's "Record the job" button opens the enabling tool without prefilling the offer (`market-depth.tsx:967-976`); only the People desk prefills it (`people-desk.tsx:850-859`).
- No AI cockpit view of offers, bookings, margin or settlement.

## Proposed UX

- **Custom hire card** in the Market desk (one card, not a new tab) with three facts in the header: standing band, phase cap remaining with its reset day, and season cap remaining. The card shows neighbour offers as named rows - "Hansen Farms - combining - 12 ac - due day 221 - $48/ac - est. net $410" - and a `Quote` verb per row.
- **Offer row detail**: service, client name, units and acres, distance band, deadline with days left, rate, owner hours, the licence chip, and an estimated margin table (rate x units, fuel, labour, wear, travel, cap truncation, liability, net) with a total. The estimate is labelled "estimate until settlement".
- **Booking flow**: `Book` opens a Review showing rate, margin estimate, owner hours versus the remaining budget, phase cap remaining, season cap remaining and the late liability if the deadline is missed; Confirm dispatches `accept_custom_job`.
- **Phase cap meter** on the card: "This phase: $42 of $90 settled" with the reset note ("resets at the next phase"), not a bare bar.
- **Standing card** below: current band and score, a trend arrow, and the last few entries with their reason ("completed on time", "late by 2 days").
- **Settlement receipt**: gross, capped amount, liability, costs and net as money lines, then the standing delta and the phase cap after, with `View job` and `Book another`.
- **Publish offer sheet**: service select, rate in $/acre bounded to the neighbour band with the band's source line, units bounded by available equipment and crew, availability window defaulted to the next open days, licence status as a read-only chip.
- **Cancel job**: penalty preview (the engine's late and incomplete treatment) before confirmation.
- **Empty state**: "No custom-work offers today. Publish one to let neighbours hire your idle combine and crew."
- Primary flow: Market -> Custom hire card -> quote -> Review -> Confirm -> receipt -> standing and cap update -> next offer.

## Data and server needs

- Project the full offer: `service`, `neighbourName`/`clientId`, `units`, `hoursPerUnit`, `deadlineDay`, `deadlineYearIndex` and `source` (`custom-job-market.ts:43-55`).
- Publish the phase cap remaining for the current phase and the season cap remaining as separate typed fields (`ancillary-income.ts:17-37`), and fix the ambiguous `capCents` comment (`protocol.ts:1499-1500`).
- Project standing history entries (delta, reason, day) from the standing postings (`custom-job-market.ts:105-130`).
- Return the cap after and standing delta in the `accept_custom_job` result details so the receipt can reconcile (`custom-job-market.ts:508-542`), and make `cappedCents` mean one thing in both branches (`finance.ts:3065`, `3221`).
- Add a margin-estimate helper in `contractor-plan.ts` (or a sibling) using the published rate, units, owner hours and cap, clearly labelled as an estimate.
- Add catalog definitions with curated fields for `post_custom_offer` (bounded rate and units), `quote_custom_job` (offer picker), `accept_custom_job` (offer picker with the deadline shown) and `record_ancillary_income` (offer picker).

## Accessibility

- Standing, caps and licence use text plus icon, never colour alone.
- The margin table has a caption and a total row; money and acreage use tabular figures with units.
- The phase cap meter keeps its numeric label at 360 px ("$42 of $90").
- Keyboard: board rows -> quote -> Review -> Confirm -> receipt; Escape closes the booking dialog and returns focus to the job row.
- Reduced motion removes the field-progress animation; the deadline chip still flips in text.

## Player mental model and learnability

- **Prerequisites:** the student knows a machine plus a crew does field work and that a service is paid per acre or per hour.
- **Likely misconception:** every offered job can be taken. Owner hours, the phase cap and the season cap all bind, so the board must show what is left before a booking.
- **First success:** publish a small combining offer, book one local job, finish it on time and read the net margin on the receipt.
- **Teaching order:** read an offer, read its margin, book within capacity, finish by the deadline, then read the phase cap and standing.
- **Safe practice:** the first neighbour offer is small and local with no licence requirement and a deadline well inside the week.

## Usability risks

- **Double-booking owner hours** - prevention: the Review shows owner hours against the remaining budget; recovery: the refusal names the numbers and offers a smaller job.
- **Hitting the phase cap after booking** - prevention: the phase meter sits on the card and in the Review; recovery: the warning names the reset day and offers `Wait`.
- **Being late without seeing the cost** - prevention: the deadline countdown carries the late liability and standing hit; recovery: `Finish now` restates the penalty.
- **Reading the season cap as the phase cap (trust risk)** - prevention: two separate labels with different reset language; recovery: the receipt restates both after settlement.
- **Typing a settlement amount** - prevention: settlement is the published offer rate with no editable price field; recovery: a refusal names the offer it must match.
- **A receipt whose "capped" number flips meaning** - prevention: one label, "cut by caps", computed one way; recovery: the receipt shows gross minus recorded as its own line.

## Emotional experience and pacing

- **Before:** eagerness and a little pride - the neighbour needs you.
- **During:** deadline pressure while juggling machine, crew and field work.
- **After:** satisfaction at a clean margin; a fair sting when a late job costs cash and standing.
- **Peak and ending:** finishing the biggest booked job on time is the peak; the settlement ticket with net and standing is the ending. Remove the feeling that a late penalty came out of nowhere.

## Juice and feedback moments

- **Job accepted** (level 1): the offer row pins to the calendar with the reserved hours and a deadline chip; reduced motion: same; sound: none.
- **Work complete** (level 2): the deadline chip flips to "done" and the margin total settles; reduced motion: instant chip and numbers; sound: none.
- **Settlement ticket** (level 2): gross, capped and net count to their final values while the standing delta appears; reduced motion: final numbers; sound: register chime, opt-in.
- **Late penalty** (level 3): the receipt shows the deduction in amber with the standing drop; reduced motion: static numbers; sound: none.

## Open questions

- Should the player set rates freely, or choose from a band shaped by neighbour competition? The engine synthesises neighbour rates (`custom-job-market.ts:222-258`) but `post_custom_offer` accepts any positive rate (`finance.ts:2714`).
- Is the phase cap better taught by a first cap hit or by reading the meter early?
- Do standing changes motivate care, or feel like an opaque punishment when only a number is shown?

## Acceptance criteria

- [ ] A student can quote, book and settle a custom job without JSON.
- [ ] Settlement is tied to a published offer; the player cannot type an amount.
- [ ] The margin estimate, owner hours, phase cap and late liability are visible before accepting.
- [ ] Phase and season caps are separately labelled and explained when they bind.
- [ ] A late job debits cash and standing and explains both.
- [ ] Standing changes are visible with their causes.
- [ ] Cancelling shows the penalty before confirmation.
- [ ] A rejected booking leaves cash unchanged and names the reason.
- [ ] No offer id or tool name is the only label on the board; offers are picked from named rows.
- [ ] The rate is dollar-labelled, the margin is marked as an estimate and Settle offers no editable amount.
- [ ] Settlement ends in an in-dialog receipt that reconciles to the cap meter and standing card.
- [ ] The flow is keyboard-complete, axe-clean and free of horizontal overflow at 360 px.

## Core dependencies (out of scope)

- Custom-work rates, late-liability amounts, hours per unit and standing hits are engine values (`custom-job-market.ts:375-423`).
- Phase and season ancillary caps are engine rules (`ancillary-income.ts:17-37`).
- Standing and dominance rules come from the community/reputation system (`custom-job-market.ts:105-130`, `community.ts:749-765`).
- Machine capacity and crew availability come from the machinery and labour systems; the offer lifecycle is engine state.
