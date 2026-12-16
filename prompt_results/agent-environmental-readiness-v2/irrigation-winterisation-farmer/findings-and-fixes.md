# Findings and fixes — irrigation winterisation

Verdict **READY-WITH-GAPS**: the burst chain is live and expensive, but the obvious pivot verb does not winterise and no lens proves the payoff.

## F1 [Medium] `servicePivot` does not winterise

- **Where:** `src/farmbench/engine/water-operations.ts#servicePivot` vs
  `src/farmbench/tools/registry/field-work.ts:493` (`winterise_irrigation`).
- **Why:** an agent can service the pivot in autumn and still be overdue; the two actions are easy to confuse.
- **Fix:** add a `winterise` action to `manage_water_ops`, or warn from `servicePivot` when the field is not winterised past day 250.
- **Evidence:** source-verified.

## F2 [Medium] No paired winterise-vs-neglect lens

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`.
- **Why:** the 6,000c vs 65,000c claim is a constant comparison, not a measured NAV delta; the prompt notes no paired priced lens.
- **Fix:** add a forced-freeze lens pair and regenerate the reference artifact.
- **Evidence:** source-verified (registry) + committed-artifact (baseline).

## F3 [Medium] Burst requires day > 280

- **Where:** `src/farmbench/engine/water-rights.ts#burstPipeOutcome` (`overdue` required) fed by `winterisationStatus`.
- **Why:** an early hard freeze cannot burst a system, so the "cold snap" stage is calendar-gated rather than temperature-gated.
- **Fix:** treat a hard freeze (`tMinC < -5`) as sufficient, or lower the deadline under a hard-freeze forecast.
- **Evidence:** source-verified.

## F4 [Low] Status omits burst/lock/cost fields

- **Where:** `src/farmbench/tools/registry/infrastructure.ts#get_winterisation_status`.
- **Fix:** publish `burstActive`, `irrigationLocked`, `burstUntilDay` and `closeOutCostCents`.
- **Evidence:** source-verified.

## F5 [Low] Flat repair cost, no origin marker

- **Where:** `BURST_PIPE_REPAIR_COST_CENTS` (`src/farmbench/engine/water-rights.ts:964`) and the synthesised-failure path in `agronomy-charges.ts`.
- **Fix:** scale by acres within a band and stamp whether the record was recorded or synthesised.
- **Evidence:** source-verified.

## Verified working

- **source-verified** the day-280 deadline and `winterisationStatus` are real and enforced at Night.
- **source-verified** `winterise_irrigation` writes a persisted year/day stamp.
- **source-verified** the burst is deterministic on `coldSnap`, posts 65,000c once, and locks irrigation until repair or 21-day expiry.
- **source-verified** `repair_burst_pipe` clears the stamp and cannot double-charge.
