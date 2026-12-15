# Custom hire services - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/57-custom-hire-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

Partially supported - a custom-hire offer board, a side-income card, quote and accept actions and a real engine settlement with phase caps and late liability exist, but the board shows only an id, rate and units, there is no job detail, no phase-cap meter, no standing card and no margin shown before accepting.

## What the prompt asks for

- A service business loop: publish offers, browse and book jobs, do the work, settle income.
- A "Custom hire" card under Services with local demand, an offer publisher, a job board, a job calendar, a settlement ticket and a standing card.
- Margin per job - rate, machine cost, fuel, labour and what is left - visible before accepting.
- Phase caps enforced visibly ("$4,200 of $6,000 settled this phase") with the reset day.
- Lateness and standing as real consequences: a late job costs money and reputation, shown before it happens.
- Settlement tied to a published offer, never an amount typed at the end.
- Booking with capacity conflicts flagged per row ("double-booked on day 221").
- Rate bounded by a neighbour band shown as a hint, with the band's source.
- An in-dialog receipt reconciling gross, costs, net, standing delta and the phase cap after.
- Manual Services > Custom hire and Finance > Ancillary income; an AI cockpit custom-hire view.
- Keyboard-complete, axe-clean, 360 px no-overflow, margins as a table with a total, tabular money and acreage.

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Custom-hire card with offers | partial | partial | no | Market desk board (`market-depth.tsx:620-683`); People desk side-income card (`people-desk.tsx:800-900`) |
| Local demand ("2 neighbours need combining") | no | no | no | Offers are synthesised per neighbour (`custom-job-market.ts:222-258`) but the view keeps only id, rate, units and a licence flag (`observation.ts:1827-1855`) |
| Publish an offer | no | partial | no | `post_custom_offer` exists (`finance.ts:2693-2745`) but has no catalog entry, so it is a specialist tool at best; no neighbour-band hint |
| Job board with farmer, service, acres, date, distance, margin | no | no | no | The board row shows `offerId`, rate and units only (`market-depth.tsx:646-665`) |
| Booking form with machine and crew conflicts | no | partial | no | `accept_custom_job` fields are only optional `hours`, `completed`, `daysLate` (`action-fields.ts:332`, `985-988`); the contractor booking wizard covers hiring contractors, not this (`contractor-booking-wizard.tsx:29-251`) |
| Phase cap meter | no | no | no | Phase caps exist in the engine (`ancillary-income.ts:12-45`, `custom-job-market.ts:392-413`) but only the season cap is projected (`observe-views.ts:1837`, `protocol.ts:1425`) |
| Margin breakdown before accepting | no | partial | no | The engine returns gross, capped and net after settlement (`custom-job-market.ts:530-545`); nothing previews them |
| Standing card with trend and reasons | partial | partial | no | Standing is one number in the board header (`market-depth.tsx:632-637`); reasons are posted by the engine (`custom-job-market.ts:113-133`) |
| Late liability shown before it happens | no | partial | no | Late liability is computed in settlement (`custom-job-market.ts:405-420`); the deadline is dropped from the view |
| Settlement receipt | partial | partial | no | Generic receipt shows up to four cents lines (`action-dialog.tsx:929-959`); no standing delta or phase cap after |
| Standing / cap reset explanation | no | no | no | No reset day anywhere |
| AI cockpit custom-hire view | no | no | no | The cockpit shows a job log and timeline only (`AIScreen.tsx:790-880`) |

Legend: yes = the mode supports it today; partial = a raw readout or one leg exists; no = nothing renders it. Guided Farm = `/game`, Manual = `/play`, AI cockpit = `/ai`.

## Gaps

- The offer view throws away what makes a job a job: `service`, `neighbourName` and `deadlineDay` exist on the engine offer (`custom-job-market.ts:222-258`) but `customHireView` keeps only `offerId`, `rateCents`, `units`, `licenceRequired` and `enablingTool` (`observation.ts:1827-1855`).
- No phase-cap meter: the per-phase caps (morning $60, afternoon $90, evening $45, night $30) are applied at settlement (`ancillary-income.ts:17-33`) but never published to the client; the board shows the season cap instead (`observe-views.ts:1837`), and the protocol comment calls it "remaining ancillary cap" without saying which (`protocol.ts:1425`).
- Late liability is invisible until after the fact: the engine shrinks revenue by the late amount and a 25% no-complete penalty (`custom-job-market.ts:405-420`), and the standing hit is at least the days late, plus 2 when the job is not completed (`custom-job-market.ts:406-409`), but no countdown or warning shows the deadline.
- Capacity is invisible: owner hours are derived from units × hours-per-unit and checked against a fixed budget (`custom-job-market.ts:209-214`, `383-392`), so a refused booking reads `CAPACITY_EXCEEDED` with numbers only in details.
- Standing has no history: one number, no trend, no reasons, no per-delivery outcomes, even though the engine posts standing with reasons (`custom-job-market.ts:113-133`).
- No margin preview: rate × units is visible, but the phase cap truncation, the season cap and the liability are not folded into an estimated net before acceptance.
- `post_custom_offer` and `record_ancillary_income` have no curated fields in the catalog; `quote-job` and `accept-job` expose `offerId` as a raw argument with no option list.
- The settlement receipt does not reconcile to a cap meter or a standing card because neither exists; the cap after and the standing delta are not in the result details.
- The board's "Post an offer" and "Record the job" buttons open specialist dialogs rather than a bounded offer publisher.
- No AI cockpit view of offers, bookings, margin or settlement.

## Proposed UX

- **Custom hire card** in the Market desk (one card, not a new tab) with three facts in the header: standing band, phase cap remaining with its reset day and season cap remaining. The card shows neighbour offers as named rows - "Hansen Farms · combining · 12 ac · due day 221 · $48/ac · est. net $410" - and a `Quote` verb per row.
- **Offer row detail**: service, client name, units and acres, distance band, deadline with days left, rate, owner hours, the licence chip, and an estimated margin table (rate × units, fuel, labour, wear, net) with a total. The estimate is labelled "estimate until settlement".
- **Booking flow**: `Book` opens a Review step showing rate, margin estimate, owner hours versus the remaining owner-hour budget, phase cap remaining, season cap remaining and the late liability if the deadline is missed; Confirm dispatches `accept_custom_job`.
- **Phase cap meter** on the card: "This phase: $42 of $90 settled" with the reset note ("resets at the next phase"), not a bare bar.
- **Standing card** below: current band and score, a trend arrow, and the last few entries with their reason ("completed on time", "late by 2 days").
- **Settlement receipt**: gross, capped amount, liability, net as money lines, then the standing delta and the phase cap after, with `View job` and `Book another`.
- **Publish offer sheet**: service select, rate in $/acre bounded to the neighbour band with the band's source line, units bounded by available equipment and crew, availability window defaulted to the next open days, licence status as a read-only chip.
- **Cancel job**: penalty preview (the engine's late and incomplete treatment) before confirmation.
- **Empty state**: "No custom-work offers today. Publish one to let neighbours hire your idle combine and crew."
- Primary flow: Market -> Custom hire card -> quote -> Review -> Confirm -> receipt -> standing and cap update -> next offer.

## Data and server needs

- Project the full offer: `service`, `neighbourName`/`clientId`, `units`, `hoursPerUnit`, `deadlineDay`, `deadlineYearIndex` and `source` (`custom-job-market.ts:222-258`).
- Publish the phase cap remaining for the current phase and the season cap remaining as separate typed fields (`ancillary-income.ts:12-45`), and fix the ambiguous `capCents` comment (`protocol.ts:1425`).
- Project standing history entries (delta, reason, day) from the standing postings (`custom-job-market.ts:113-133`).
- Return the cap after and standing delta in the `accept_custom_job` result details so the receipt can reconcile (`custom-job-market.ts:530-545`).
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

- Should the player set rates freely, or choose from a band shaped by neighbour competition? The engine currently synthesises neighbour rates (`custom-job-market.ts:222-258`).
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

- Custom-work rates, late-liability amounts, hours per unit and standing hits are engine values (`custom-job-market.ts:405-420`).
- Phase and season ancillary caps are engine rules (`ancillary-income.ts:12-45`).
- Standing and dominance rules come from the community/reputation system (`custom-job-market.ts:113-133`).
- Machine capacity and crew availability come from the machinery and labour systems; the offer lifecycle is engine state.
