# Stage 13 - Invariants, guard paths and 365-day durability

Verdict: **Functional.** A dedicated insurance invariant validates claim state, and all guard paths fail closed without minting.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Insurance invariant is wired into the hub | `state/invariants.ts:100` imports `assertInsuranceState` from `invariants-insurance.ts` | source-verified |
| Policy ids unique and non-empty | `invariants-insurance.ts:22-36` | source-verified |
| Premium is a non-negative whole cent amount | `:37-43` | source-verified |
| Coverage dates ordered and not future | `:44-60` | source-verified |
| Claim clock complete and ordered (loss <= report) | `:74-104` | source-verified |
| Adjuster hold bounded by report day and 372 | `:105-117` | source-verified |
| A paid settled claim requires timely, documented notice | `:118-140` | source-verified |
| Wrong-phase paths fail safely | credit/insurance tools are `phase: 'M/A/E'`; `get_*` are `*`; dispatcher phase gate | source-verified |
| Late/blocked/insufficient-evidence paths do not post indemnity | `cropClaimReadiness` blocks; appeal returns `APPEAL_DENIED` | source-verified |
| Claim state persists across `runTick` and year boundary | policy fields and year-stamped funds keys are ordinary state | source-verified |
| 365-day run with insurance reaches terminal state | not run in this audit | not re-probed |

## Trace

`runTick` -> Night insurance billing/settlement -> invariant gate -> snapshot. Report handler -> invariant after the mutation.

## Notes

- The invariant explicitly allows a hold up to 372, which is consistent with INS-05 (a hold can outlive the season).
- No money mint was found in the settlement paths: each payment has a persisted once key, except the indemnity-calculation overpayment in INS-01 (an over-pay, not a duplicate post).
