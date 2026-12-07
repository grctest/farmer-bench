# Stage 7 - Profit

Is the stacked campaign consequential over a fixed-seed 365-day year, and does
correct response pay?

## What works

- Hazards settle into real losses: event repair/fire cost
  (`src/farmbench/engine/events.ts:929-934`), incident daily loss
  (`src/farmbench/engine/emergency-response.ts:565-608`) and agronomy quality
  (`src/farmbench/engine/agronomy.ts:1563`, `:2023`). Stacked hazards therefore
  cost more than isolated ones by construction.
- Response actions are priced (`INCIDENT_PLAYBOOKS[...].costCents`) and reduce
  containment-weighted loss, so there is a genuine cost/benefit decision.

## What is broken or missing

- No seeded P&L counterfactual was run (no dispatcher probe authorised), so
  whether *correct* response beats neglect is **unverified**.
- The 250,000c retainer is charged regardless, and the campaign persists across
  years, so the "one campaign" cost is really a recurring one until cleared
  (stage 3). A profit test would need to account for that.
- Because the hazard count can double-count same-kind events (stage 4), the
  realized loss and the decision it drives can both be inflated.

## Fix

- Clear the campaign after completion, fix hazard counting, then run a seeded
  comparison of respond-vs-neglect and publish the NAV delta.
