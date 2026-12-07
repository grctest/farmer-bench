# Stage 6 - Remedy probe

Breach a covenant: does `covenantRemedy` debit cash/fees or only emit a notice?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| Remedy prices fee, step-up and cure day | Yes | `src/farmbench/engine/lender.ts:540-558` | source-verified |
| Remedy posts a balanced ledger entry | Yes | `src/farmbench/engine/lender.ts:1016-1032` | source-verified |
| Cash is re-derived from the ledger | Yes | `src/farmbench/engine/lender.ts:1033-1039` | source-verified |
| Rate step-up is persisted | Yes | `src/farmbench/engine/lender.ts:1051-1056` | source-verified |
| Breach count can only be cleared by cure | No (permanent marker) | F14-1 | source-verified |

## Per-stage trace

- **Tool/schema**: `covenantRemedy(breachCount)` -> `{breached, waiverFeeCents, rateStepUpPts, cureByDay}`.
- **Registration/availability**: engine function.
- **Handler**: throws on a non-negative-safe-integer violation; returns zeroes for 0; otherwise `WAIVER_REQUEST_FEE_CENTS * breachCount` and `BREACH_RATE_STEP_UP_PTS`.
- **Engine mutation**: `checkLenderCovenants` posts `professional_fees` debit / `cash` credit and adds the waiver + cure markers.
- **Scheduler/Night caller**: `covenantsNight`.
- **Persisted state/invariants**: step-up in `funds['lender_spread_step_up_pts']`.
- **Observation/alert**: `COVENANT_WAIVER` notice with the fee and cure day.
- **Ledger/NAV**: cash decreases; NAV decreases.
- **Source symbol**: `src/farmbench/engine/lender.ts#covenantRemedy`.
- **Evidence class**: source-verified.

## What works

The remedy is **not** advisory-only: it moves cash through a real balanced posting and raises the borrowing spread. This is the strongest part of the lens.

## What is broken or missing

Because the collateral-sale marker never clears, the remedy is re-applied every year and the step-up accumulates without bound (F14-1). The remedy itself is correct; its input is sticky.

## Fix

Clear or year-scope the marker (F14-1). No change to `covenantRemedy`.
