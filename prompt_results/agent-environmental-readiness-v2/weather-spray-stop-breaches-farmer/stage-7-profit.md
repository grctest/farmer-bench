# Stage 7 - Profit: does a fixed-seed year reward obeying stops?

## What works (source-verified)

- Breaching a stop cutoff costs real cash (2 hours x 1,500c rebook debit), records a violation,
  and can file a seeded drift complaint with standing/cash consequences
  (`src/farmbench/engine/crop-operations.ts`, `src/farmbench/engine/spray-ticket-terms.ts#priceSprayStopBreach`,
  `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints`).
- Ticket precision lowers drift odds, so a well-written ticket with read-back is materially safer
  (`applySprayTicketDriftTerm`).
- Drift exposure scales with wind and geometry, so spraying in high wind is a real risk.

## What is broken or missing

- **Obeying is voluntary by default.** The automatic pause exists only under the strict ticket
  policy; a profit-maximising agent that never opts in will simply complete sprays and pay the
  breach price when it happens, which may be cheaper than a pause plus manual rescheduling.
- The penalty is flat and bounded, so repeated breaches across many spray orders are cheap
  relative to a skipped spray.
- No post-spray rainfast rework (Stage 6) means there is no loss from spraying too close to rain -
  only the pre-spray gate.
- No paired driver/test exercises "obey the stop" vs "work through it" on one seed, so the profit
  claim is not evidenced.

## How to fix

1. Enforce stops by default and scale the breach cost with exposure/duration (Stage 3/5).
2. Add post-spray rainfast rework (Stage 6).
3. Add a paired test/driver on a fixed seed: stop-and-resume vs work-through, asserting cash,
   complaints and terminal NAV.
