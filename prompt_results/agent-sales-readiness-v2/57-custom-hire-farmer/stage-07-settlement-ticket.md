# Stage 7 - Settlement ticket

Call `record_ancillary_income`; confirm the engine-derived quote is authoritative and a
caller-supplied price/units are rejected.

## Gate verdict

**Partially functional.** Caller price/units are ignored once an offer is posted, but the offer
itself was caller-authored and the other economic inputs (costs, lateness, completion) are accepted
from the caller.

## Evidence matrix

| Trace item | Finding | Source symbol | Evidence |
|---|---|---|---|
| Registration | one entry, domain finance, phase M/A/E | `src/farmbench/tools/registry/finance.ts:2380-2388` | source-verified |
| Rate/units | taken from posted offer | `finance.ts:2494-2495` | source-verified |
| Caller rate/units | echoed in `ignoredArgs` | `finance.ts:2481-2483`, `:2667` | source-verified |
| Costs | caller `fuelCents`/`laborCents`/`wearCents`/`travelCents` | `finance.ts:2591-2607` | source-verified |
| Owner hours | caller `ownerHours` or `units+offFarmHours` | `finance.ts:2540-2552` | source-verified |
| Work evidence | completed machine-bound harvest order | `finance.ts:2509-2521`, `:178-206` | source-verified |
| Idempotency | day-scoped once-key | `finance.ts:2526-2539` | source-verified |
| Posting | balanced entries with once-key | `finance.ts:2671-2750` | source-verified |

## What works

- `rateCents`/`units` supplied by the caller cannot override the posted offer.
- The ledger posting is balanced and deduplicated within the same day/order key.

## What is broken

- The economic inputs that matter most (costs, late days, completion, owner hours) are caller
  values (F57-03, F57-10).
- The once-key is day-scoped (F57-01).

## Fix

Derive every economic input from persisted work-order, machine and clock state; key idempotency on
work evidence.
