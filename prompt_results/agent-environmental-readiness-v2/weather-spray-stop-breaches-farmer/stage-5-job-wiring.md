# Stage 5 - Job wiring: are stops enforced inside the actual spray loop?

## What works (source-verified)

- In the scheduler loop, an active spray order with a stop rule and `strictTicketPolicy === true`
  is paused before further field hours are consumed, with an emitted `STOP_RULE_BREACHED`
  effect naming `reschedule` (`src/farmbench/engine/scheduler/index.ts`, around the
  `strictStopRuleBreach` call in the active-order loop). Activation also checks the rule.
- At completion, the stop check is priced through `priceSprayStopBreach` and the rebook debit
  (`src/farmbench/engine/crop-operations.ts`), so a breach is never score-neutral.
- Label checks run before the order is created and again in work-order label checks
  (`src/farmbench/tools/work-order-label-checks.ts`), so a spray with an illegal label is refused
  earlier.

## What is broken or missing

- **Stops are opt-in.** `strictTicketPolicy` is set only when the agent passes
  `ticketPolicy: 'strict'` (or equivalent) at order creation; the default advisory policy has no
  mid-job pause at all. The persona "halts jobs before a breach" therefore requires an agent to
  choose the strict policy - otherwise it is post-hoc pricing.
- A paused order needs a manual `resume_work_order`; there is no automatic resume when the
  weather clears, and no observation of the pause reason beyond the emit.
- The breach check at completion uses the completion day's weather, not the weather during the
  hours actually sprayed, so a breach can be attributed to the wrong day.
- `crop-interventions.ts` handles the spray work-order effects, but the stop check lives in
  `crop-operations.ts` completion and the scheduler, not in the intervention path itself.

## How to fix

1. Enforce stop rules for every ticket that declares one (strict by default), or expose the
   policy choice in the orientation with its consequence.
2. Add automatic resume when the stop condition clears (or an enabling hint on the pause).
3. Record per-phase weather during the job and price the breach from the sprayed hours.
