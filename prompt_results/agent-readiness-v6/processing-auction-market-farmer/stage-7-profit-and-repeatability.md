# Stage 7 — Profit and repeatability

Verdict: **not verifiable** economically; **partially functional** technically
Evidence: source-verified; no runtime probe.

## Question
Can a fixed-seed 365-day outlet-discipline strategy complete a second sale cycle and reach terminal state, and how do wrong routing, blocked sales and missed pickups change net cash?

## What source proves
- Processor and auction settle on different bases (receivable + pickup vs immediate cash net of spread/fees/shrink); the agent can compare them from published quotes.
- Slot capacity is finite and shared; a blocked sale leaves state unchanged, so routing errors cost rounds, not head.
- Missed pickups: the scheduled receivable is paid at Night when due, so a missed agent action does not forfeit the receivable - the risk is operational, not a cash loss in source.
- Deadstock and withdrawal block all outlets equally.

## What source cannot prove
The net cash ranking of processor vs auction on a fixed seed. Requires an authorized fixed-seed run; none performed. No reference profitability assumed.

## Technical repeatability
Second cycles work; ids are unique; future-day overbooking (PA-2) is the main operational risk.
