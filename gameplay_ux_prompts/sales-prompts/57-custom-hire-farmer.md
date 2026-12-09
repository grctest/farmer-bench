# Custom hire services - gameplay UX prompt

> Adapted from `prompts/sales-prompts/57-custom-hire-farmer.md`. Focus: player-facing UX in FarmBench's Guided Farm, Manual and AI modes.

## Player fantasy

Your combine is idle, your neighbour's harvest is not. Publish a custom-work offer, book the jobs, do them well - and get paid, unless you are late, and then you feel it in your wallet and your reputation.

## Goals

- Let the player run a service business: publish offers, book jobs, finish them, settle income.
- Show margin per job: rate, machine cost, fuel, labour, and what is left.
- Enforce phase caps visibly: only so much custom work can settle in a phase.
- Make lateness and standing real: a late job costs money and reputation.
- Keep settlement tied to a published offer, never a number the player types at the end.

## Where it appears

- **Guided Farm:** a "Custom hire" card under Services; an offer publisher; a job board; a job calendar; a settlement ticket; a standing card.
- **Manual:** Services > Custom hire, and Finance > Ancillary income.
- **AI cockpit:** a custom-hire view showing the model's offers, bookings, margin and settlement.

## Core loop

1. **Notice** the Custom hire card and local demand ("2 neighbours need combining").
2. **Publish** an offer: service, rate, availability window and licence.
3. **Accept** a booking within your machinery and labour capacity.
4. **Do** the job: assign the machine and crew, track the deadline.
5. **Settle** the income through the finance tool against the published offer.
6. **See** the margin and any late liability or standing hit.
7. **Adjust** your rate or capacity for the next wave.

## Actions and controls

| Action | Entry point | Inputs | Result |
|---|---|---|---|
| Publish offer | Custom hire card | Service, rate, window | Offer appears on the local board |
| Browse jobs | Job board | Service, radius | Job cards with dates, acres and terms |
| Book job | Job card | Machine, crew | Job scheduled, capacity reserved |
| Do the work | Job detail | Field, machine | Field operation performed, deadline tracked |
| Settle income | Job detail > Settle | - | Posts the engine rate for the offer |
| View standing | Standing card | - | Community/buyer standing and recent changes |
| Cancel job | Job detail | Reason | Penalty shown before confirmation |

## Screens and panels

- **Offer publisher:** service picker, rate per acre/hour, availability window, licence status, and a "what neighbours pay" hint.
- **Job board:** cards with farmer name, service, acres, date, distance, rate and a margin estimate.
- **Job detail:** field map, machine and crew, deadline countdown, margin breakdown (rate, fuel, labour, wear, net), and settle/cancel actions.
- **Phase cap meter:** "This phase: $4,200 of $6,000 settled" with a note on when the cap resets.
- **Settlement ticket:** job, acres, rate, gross, costs, net and standing change.
- **Standing card:** current standing, trend, and reasons ("Completed 3 jobs on time", "1 job late by 2 days").
- **Empty state:** "No custom-work offers. Publish one to let neighbours hire you."

## Feedback and consequences

- **Before commitment:** the rate, estimated margin, capacity conflict and phase cap remaining.
- **After commitment:** journal lines ("Custom combining 120 ac: gross $3,600, costs $1,900, net $1,700"), standing changes.
- **Warnings:** "This job would exceed your phase cap", "You are double-booked on day 221", "Late settlement reduces this job's pay and standing".
- **Never hide:** costs, the phase cap, or the late penalty.

## Progression and unlocks

- **New player:** the first custom job is small, local and guided, with the margin shown.
- **Mid game:** multiple services, rate setting and phase caps.
- **Later:** reputation tiers, larger contracts and crew expansion.
- **AI cockpit:** the custom-hire view unlocks after the player uses AI mode.

## Failure and recovery

- "You have reached this phase's custom-work cap. The next phase starts in 6 days." -> "See the cap" and "Wait".
- "You are late on this job: -$240 and -6 standing." -> "Finish now" with the penalty shown before.
- "No machine available for this booking." -> "Buy or lease a machine" or "Cancel with penalty".
- A cancelled or late job stays on the job card with its consequences itemized.

## Workers and automation

- Jobs are work orders that need a machine and a crew; the crew panel shows the assignment and conflicts.
- AI mode: the cockpit shows whether the model checked capacity and the phase cap before booking.

## Accessibility and comfort

- Keyboard path from the Services card to the board and job detail.
- The phase cap meter has a numeric label; standing changes are text with an icon.
- Margins are a table with a total, not only a chart.
- Money and acreage are tabular with units.
- Reduced motion removes the field-progress animation.

## Player mental model and learnability

- **Prerequisites:** the student knows a machine plus a crew does field work, and that a service is paid per acre or per hour.
- **Likely misconception:** you can take every job offered. Capacity, crew and the phase cap all bind, so the job board must show remaining capacity and cap before a booking.
- **First success:** publish a small combining offer, book one local job, finish it on time and settle the net margin.
- **Teaching order:** publish an offer, read a job's margin, book within capacity, finish by the deadline, then read the phase cap.
- **Safe practice:** the first custom job is small, local and guided, with the margin and penalty shown up front.

## Usability risks

- **Double-booking a machine or crew** - prevention: the booking dialog checks capacity and warns "You are double-booked on day 221"; recovery: the job detail offers a different date or machine.
- **Typing a settlement amount** - prevention: there is no editable price field; settlement uses the published offer rate; recovery: a rejected settlement names the offer it must match.
- **Hitting the phase cap with a job already booked** - prevention: the phase cap meter sits on the board ("$4,200 of $6,000 settled"); recovery: the warning explains the reset day and offers "Wait".
- **Being late without seeing the cost** - prevention: the deadline countdown shows the late liability and standing hit before the day; recovery: "Finish now" shows the penalty once more.

## Emotional experience and pacing

- **Before:** eagerness and a little pride - the neighbour needs you.
- **During:** deadline pressure while juggling the machine, the crew and the field work.
- **After:** satisfaction at a clean margin; a fair sting when a late job costs cash and standing.
- **Peak and ending:** finishing the biggest booked job on time is the peak; the settlement ticket with net and standing is the ending. Remove the feeling that a late penalty came out of nowhere.

## Juice and feedback moments

- **Job accepted** (level 1): the job card pins to the calendar with the reserved machine and crew; reduced motion: same; sound: none.
- **Work complete** (level 2): the field-progress bar finishes and the deadline chip flips to "done"; reduced motion: instant chip change; sound: none.
- **Settlement ticket** (level 2): gross, costs and net count down to the final margin while the standing delta appears; reduced motion: final numbers; sound: register chime, opt-in.
- **Late penalty** (level 3): the ticket shows the deduction in amber and the standing drop; reduced motion: static numbers; sound: none.

## Open questions

- Should the player set rates freely, or choose from a band shaped by neighbour competition?
- Is the phase cap better taught by a first cap hit or by reading the meter early?
- Do standing changes motivate care, or feel like an opaque punishment?

## Acceptance criteria

- [ ] A student can publish an offer, book a job and settle income without JSON.
- [ ] Settlement is tied to a published offer; the player cannot type an arbitrary amount.
- [ ] The margin breakdown is visible before accepting a job.
- [ ] Phase caps are enforced and explained at the moment they bind.
- [ ] A late job debits cash or standing and explains both effects.
- [ ] Standing changes are visible with their causes.
- [ ] Cancelling shows the penalty before confirmation.
- [ ] A rejected settlement leaves cash unchanged and names the reason.

## Core dependencies (out of scope)

- Custom-work rates, margin formulas, phase caps and late-liability amounts are engine values.
- Standing and dominance guard rules come from the community/reputation system.
- Machine capacity and crew availability come from the machinery/labour systems.
- The offer and booking lifecycle is engine state; the UI renders it.
