# Stage 9 - Profit, invariants and repeatability

## Verdict: partially functional

Duty costs and rider premiums post through the balanced ledger and idempotency
stamps make repeats safe, but the under-charging and one-time rider economics are
not reconciled, and no 365-day run was executed.

## Evidence matrix

| Gate | Subject | Mechanism | Source | Evidence |
| --- | --- | --- | --- | --- |
| Settled | duty cost | `chargeWasteDuty` posts utilities debit / cash credit | `waste-system.ts:172-190` | source-verified |
| Settled | spill liability | fines debit / cash credit | `waste-system.ts:509-531` | source-verified |
| Settled | rider premium | 10 % of cap, insurance debit / cash credit | `waste-system.ts:857-865`; `registry/manure.ts:792-831` | source-verified |
| Partial | rider cover | honored in Night tick, ignored in automation inspection | `waste-system.ts:502-508`; `automation.ts:436-443` | source-verified |
| Not verified | profit | duty costs + fines vs avoided liability | n/a | not re-probed |

## Trace

- The pollution rider is a one-time premium for a persistent cap; there is no
  renewal or expiry. The cap is also never consumed - it is deducted from every
  penalty invocation - so one premium buys unbounded aggregate cover -> NEW-02
  (Medium) in the enhancement pass.
- `activate_pollution_rider` rejects a second purchase (`ALREADY_ACTIVE`) and
  requires cash >= premium.
- Economic viability is **not established**: no fixed-seed 365-day run was
  executed, and one seed would not establish entity profitability.
