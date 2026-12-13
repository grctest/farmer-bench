# Stage 1 - Identity and cap

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Identity

- Prefix `EMERG-MICRO-` (`credit.ts#EMERGENCY_MICRO_LOAN_PREFIX`); id
  `EMERG-MICRO-<year>-<day>-<sequence>` from the persisted `emergency_micro_seq` funds
  counter (`finance.ts#requestEmergencyMicro`). Because the sequence only increments, ids are
  unique across draws and seasons, including the same day after repayment (EM-04 resolved).
- The loan is a `TermLoanState` appended by `issueTermLoan`, which rejects a duplicate id.
- Cap `EMERGENCY_MICRO_LOAN_CAP_CENTS = 500_000` ($5,000); `emergencyMicroLoanDrawCents`
  returns `min(requested, cap)` and rejects non-finite/negative input.
- The tool returns `requestedCents`, `drawnCents`, `cappedCents`, `capCents`, the rate
  disclosure, the due date and the cross-year flag.

## Cap scope - EM-07

The cap is per draw. Nothing checks an outstanding micro balance or the number of active
micro loans, so an agent in distress can draw 500,000c repeatedly (each draw is a new term
loan) and the aggregate exposure is not bounded by the published cap. See
`findings-and-fixes.md`.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Prefix and cap are single-sourced | `credit.ts` constants 94, 129, 132, 135 | source-verified |
| Id uses a monotonic sequence | `finance.ts#requestEmergencyMicro` 760-775 | source-verified |
| Draw is capped | `credit.ts#emergencyMicroLoanDrawCents` | source-verified |
| No aggregate cap | no outstanding-balance check in `requestEmergencyMicro` or the tool | source-verified |

## Verdict

Partially functional: unique identity and per-draw cap work; aggregate exposure is not capped.
