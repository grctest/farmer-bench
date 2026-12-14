# Custom hire services - gameplay UX analysis

> Analyzed from `gameplay_ux_prompts/sales-prompts/57-custom-hire-farmer.md` against the current FarmBench dashboard, through the lens in `gameplay_ux_prompts/UX_LENS.md` and the theory in `theories/game-ux-theory.md` and `theories/juice-theory.md`.

## Verdict

**Partially supported** - the engine runs a real neighbour custom-work business (published offers, a 12-hour owner budget, per-phase income caps, late liability and standing), and the Market desk already receives a bounded `customHire` slice, but the dashboard flattens it into a dozen unlabeled engine facts and offers one verb, so a player can neither publish an offer nor see a margin, phase cap or late penalty before accepting.

## What the prompt asks for

- A Custom hire card under Services, an offer publisher, a job board, a job calendar, a settlement ticket and a standing card.
- Publish an offer with service, rate, availability window and licence, and let neighbours book it.
- Accept bookings only within machinery, crew and owner-hour capacity.
- Do the job with an assigned machine and crew while a deadline is tracked.
- Settle income against the published offer, never a number typed at the end.
- Show a margin breakdown per job: rate, machine cost, fuel, labour and what is left.
- Enforce and explain the per-phase custom-work cap, including when it resets.
- Make lateness costly and legible: a late job debits cash and standing, with both effects itemized.
- Keep a settlement ticket and journal line for each job, and a standing card with reasons.
- Warn before commitment: capacity conflict, cap exceeded, double-booking, late penalty.
- An AI cockpit view of the model's offers, bookings, margin checks and settlement.
- A teaching empty state: "No custom-work offers. Publish one to let neighbours hire you."

## Current UX support

| Requirement | Guided Farm | Manual | AI cockpit | Evidence |
|---|---|---|---|---|
| Custom hire card under Services | no | partial | no | No card; the only surface is the generic `EngineSlice title="Custom hire"` (`market-desk.tsx:728`) fed by `sales.customHire` |
| Offer publisher (rate, window, licence) | no | partial | no | `post_custom_offer` exists (`finance.ts:2580-2665`) but is absent from `action-catalog.ts`, so no catalog entry leads to it |
| Local demand and job board | no | partial | no | Offers are projected (`observe-views.ts:1392-1416`) and `quote_custom_job` exists (`market-channels.ts:1393-1403`); no board renders them |
| Book/accept within capacity | partial | partial | no | One catalog action "Accept a custom job" (`action-catalog.ts:872-877`); owner-hour conflict is engine-side (`custom-job-market.ts:326-360`) with no capacity shown |
| Do the work, track the deadline | no | partial | no | `accept_custom_job` binds a work order for field services (`custom-job-market.ts:136-200`); no countdown or assignment UI |
| Settle income against the offer | no | partial | no | `record_ancillary_income` settles only a posted offer (`finance.ts:2633-2700`); no player verb or receipt |
| Margin per job | no | no | no | Engine computes revenue, capped income and late deduction (`custom-job-market.ts:405-430`); nothing is rendered |
| Phase cap visible and explained | no | no | no | `PHASE_CAP_CENTS` (`ancillary-income.ts:21-27`); the slice publishes only season remaining as `capCents` (`observe-views.ts:1399-1416`) |
| Late liability and standing | partial | partial | no | `customWorkLateLiabilityCents` (`ancillary-income.ts:152-170`); standing posted via community (`custom-job-market.ts:118-135`), visible only as generic counterparty standing (`neighbours-desk.tsx:140-200`) |
| Settlement ticket and journal line | no | partial | no | Generic outcome banner (`outcome-banner.tsx:20-120`); `settlementPreview` recognizes only standard ticket keys (`settlement-preview.ts`) |
| Job calendar / crew assignment | no | partial | no | The Contractor desk calendar is for hiring contractors (`contractor-desk.tsx:477-514`), not for your own jobs |
| Standing card with reasons | partial | partial | no | Neighbours desk shows counterparty standing bands (`neighbours-desk.tsx:140-200`); no per-job history |
| Empty state and teaching | no | no | no | No custom-hire surface exists, so there is no empty state |

Legend: yes = the surface exists and is named; partial = the capability exists only through a generic tool form, a flat fact or inbox text; no = nothing in the dashboard.

## Gaps

- The `customHire` slice is passed through `sliceFacts` (`market-depth.tsx:594-611`), which turns the `offers` array into "offers N rows" and stops at 12 facts, so no offer id, rate, units or deadline ever reaches the screen.
- The one verb, "Accept a custom job" (`action-catalog.ts:872-877`), opens the generic action dialog; `offerId` is free text because custom offers are not entity options (`entity-options.ts:34-115`).
- The cap that actually binds is the ancillary per-phase cap (`ancillary-income.ts:21-27`), not the season ceiling the slice publishes; no meter names the phase or the reset.
- The margin the engine knows - rate × units, contractor capacity cost, late deduction - has no table, no total and no units anywhere.
- There is no publish-offer path even though the engine and the Manual tool both support it.
- Lateness is invisible until it has already posted: no deadline chip, no penalty preview, no standing delta.
- The Contractor desk (you hiring contractors) and custom hire (neighbours hiring you) share the word "contractor", a dangerous ambiguity with opposite cash-flow meaning.
- `suggestions.ts:97-341` never proposes posting an offer, accepting a job or watching a deadline.

## Proposed UX

- **Split the verbs.** Rename the existing desk "Contractors - hire" and add "Custom hire - earn" as a second entry, so the two directions of money are never confused.
- **Custom hire card (Guided Farm, Services).** Chips: `3 offers`, `2 jobs booked`, `Cap $42 left this phase`, `Standing good 72`. One-line tip: "Neighbours pay you to run your combine."
- **Offer publisher.** Service picker (combine, tillage, spraying, hauling), rate per acre or hour with a "neighbours pay $18-$24/ac" band, availability window, licence chip and units. Preview: `Published offer: 120 ac at $20/ac = $2,400 gross`.
- **Job board.** Cards with neighbour name, service, acres or hours, deadline in words (`due in 3 days`), rate, and a margin estimate `gross $2,400 · crew $760 · net ~$1,640`. A capacity chip reads `owner hours 8 of 12` and turns amber past the budget.
- **Job detail.** Deadline countdown, assigned machine and crew, a margin table with a total, `Accept` (disabled with the conflict reason) and `Cancel` with the penalty shown before confirmation.
- **Phase cap meter.** `This phase: $42 of $60 custom income` with `resets after the evening phase`, always visible on the card and in the detail; hitting it explains the reset day instead of silently truncating pay.
- **Settlement ticket.** Offer, units, gross, capacity cost, late deduction and standing delta, kept in the inbox and linked from the job.
- **Standing card.** Recent jobs with `on time +1`, `late 2 days -3` and the resulting band.
- **Primary flow:** card -> board -> job detail -> accept -> do the work -> settle -> ticket -> standing.

## Data and server needs

- Replace `customHire?: unknown` (`protocol.ts:812`) with a typed slice: offers (offerId, client name, service, rateCents, units, hoursPerUnit, deadlineDay, licenceRequired), accepted jobs, buyerStanding, `phaseCapCents`, `phaseCapRemainingCents`, `seasonRemainingCents` and `enablingTools`.
- Publish the phase cap from `phaseAncillaryCapCents` (`ancillary-income.ts:44-50`) rather than only `seasonAncillaryRemainingCents` (`observe-views.ts:1405-1411`).
- Return the `quote_custom_job` payload (`market-channels.ts:1393-1403`) as structured fields so the board can price without a second tool call.
- Add custom offer ids to `buildEntityOptions` (`entity-options.ts:34-115`) so `offerId` is a picker.
- Put the margin rows and late/standing deltas into `ToolEnvelopeSummary.details` (`protocol.ts:1231-1238`) so the ticket survives the turn.
- Add `post_custom_offer` and `record_ancillary_income` to the action catalog with prefills from the selected offer.
- Redaction: keep rate calibration and cap values in the catalog; publish applied values only.

## Accessibility

- Keyboard path: Services card -> board -> job card -> detail -> accept -> confirm, with a visible focus ring and dialog focus trapping (`useFocusTrap`).
- Margin tables use column headers, right-aligned tabular figures and a total row; money and hours always carry units.
- The phase-cap meter is text plus a bar (`$42 of $60`), never a bar alone; the deadline is a sentence as well as a countdown.
- Capacity conflict and late states use an icon plus a word, never colour alone.
- Reduced motion removes the calendar pin and the ticket reveal; identical numbers remain.
- Mode labels stay visible: `Guided Farm` on the card, `Manual` + `Human` on the form, `AI` on the cockpit view.

## Player mental model and learnability

- **Prerequisites:** the student knows a machine plus a crew does field work and that a service is paid per acre or hour.
- **Likely misconception:** every posted job can be taken. Capacity, owner hours and the phase cap all bind, so the board must show remaining capacity and cap before a booking.
- **First success:** publish a small combining offer, accept one local job, finish it on time and read the net margin on the ticket.
- **Teaching order:** read an offer, read its margin, accept within capacity, finish by the deadline, then meet the phase cap.
- **Safe practice:** the first job is small, local and guided with the margin and penalty shown up front; a refused acceptance changes nothing.

## Usability risks

- **Double-booking a machine or crew** - prevention: the accept button checks capacity and shows `You are double-booked on day 221`; recovery: the detail offers a different week or machine.
- **Hitting the phase cap on an accepted job** - prevention: the cap meter sits on the board and turns amber before acceptance; recovery: the warning names the reset phase and offers `Wait`.
- **Being late without seeing the cost** - prevention: the deadline chip carries the late liability and standing hit before the day; recovery: `Settle now` repeats the penalty once.
- **Confusing hiring contractors with being hired** - prevention: the two entries are named `Contractors - hire` and `Custom hire - earn` with opposite cash-flow icons; recovery: the header states who pays whom.
- **Trust risk: reading gross rate as income** - prevention: the margin table always shows the capacity cost and net; recovery: the ticket reconciles to the preview.

## Emotional experience and pacing

- **Before:** eagerness and a little pride - the neighbour needs you.
- **During:** deadline pressure while juggling the machine, the crew and the field work.
- **After:** satisfaction at a clean margin; a fair sting when lateness costs cash and standing.
- **Peak and ending:** finishing the biggest booked job on time is the peak; the settlement ticket with net and standing is the ending. Remove the feeling that a late penalty came out of nowhere.

## Juice and feedback moments

- **Job accepted** (level 1): the job card pins to the calendar with the reserved machine and crew; reduced motion: same; sound: none.
- **Work complete** (level 2): the field-progress bar finishes and the deadline chip flips to `done`; reduced motion: instant chip change; sound: none.
- **Settlement ticket** (level 2): gross, cost and net resolve to the final margin while the standing delta appears; reduced motion: final numbers; sound: register chime, opt-in.
- **First late penalty** (level 3, milestone, once): the ticket shows the deduction in amber and the standing drop, then settles back to level 1 for later jobs; reduced motion: static numbers; sound: none.

## Open questions

- Should rates be free-form or chosen from a band shaped by neighbour competition?
- Is the phase cap better taught by a first cap hit or by reading the meter early?
- Do standing changes motivate care, or feel like an opaque punishment?

## Acceptance criteria

- [ ] A student can complete the core task without reading JSON or a tool name.
- [ ] Every expensive or irreversible action has a preview and a confirmation.
- [ ] The result is visible in the journal/inbox and inspectable.
- [ ] A student can publish an offer, accept a job and settle income without JSON.
- [ ] Settlement is tied to a published offer; the player cannot type an arbitrary amount.
- [ ] The margin breakdown is visible before accepting a job.
- [ ] The phase cap is enforced and explained at the moment it binds.
- [ ] A late job debits cash or standing and explains both effects.
- [ ] Standing changes are visible with their causes.
- [ ] Cancelling shows the penalty before confirmation.
- [ ] A rejected acceptance or settlement leaves cash unchanged and names the reason.

## Core dependencies (out of scope)

- Custom-work rates, margin formulas, phase caps and late-liability amounts are engine values.
- Standing and dominance guard rules come from the community/reputation system.
- Machine capacity, crew availability and owner hours come from the machinery/labour systems.
- The offer and booking lifecycle is engine state; the UI renders it.

## Progress (2026-12-13)

- **Ledger:** Partially supported - status: in-progress.
- **Partial plan:** `_rerun/partials/partial_plan_of_attack-13-sales-and-markets.md`.
- **Delivered since the report:** market board v2; typed engine-slice cards; contract book (contracts/receivables/negotiation); settlement receipts; buyer cards; sale-flow shell. These are area-level wave highlights from the partial plan, not a per-report re-verdict.
- **Still open:**
  - The `customHire` slice is passed through `sliceFacts` (`market-depth.tsx:594-611`), which turns the `offers` array into "offers N rows" and stops at 12 facts, so no offer id, rate, units or deadline ever reaches the screen.
  - The one verb, "Accept a custom job" (`action-catalog.ts:872-877`), opens the generic action dialog; `offerId` is free text because custom offers are not entity options (`entity-options.ts:34-115`).
  - The cap that actually binds is the ancillary per-phase cap (`ancillary-income.ts:21-27`), not the season ceiling the slice publishes; no meter names the phase or the reset.
  - The margin the engine knows - rate × units, contractor capacity cost, late deduction - has no table, no total and no units anywhere.
  - There is no publish-offer path even though the engine and the Manual tool both support it.
  - Lateness is invisible until it has already posted: no deadline chip, no penalty preview, no standing delta.
  - The Contractor desk (you hiring contractors) and custom hire (neighbours hiring you) share the word "contractor", a dangerous ambiguity with opposite cash-flow meaning.
  - `suggestions.ts:97-341` never proposes posting an offer, accepting a job or watching a deadline.
- **Verification:** Wave audit 2026-12-13; no source spot-check in this pass.
