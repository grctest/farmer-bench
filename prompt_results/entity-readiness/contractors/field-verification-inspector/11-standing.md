# 11 — Standing and reputation

**Stage verdict: Pass (standing-neutral on pass).** Passing verification moves no standing or reputation band; it has no reputation import or writer. The only standing-adjacent effect is the clean-audit credit (unreachable, FVI-01). A failed `spray_card` check reduces a neighbour's standing by 5 and increments complaints; a failed check never improves anyone's standing.

## Evidence matrix

| Gate | Result | Evidence (source symbol) | Class |
|---|---|---|---|
| Exposed | Pass | `verify_field` check kinds; output reasons | source-verified |
| Reachable | Pass | Standard run has neighbours; spray card card uses neighbour list | source-verified |
| Executed | Pass | `verify_field` handler spray_card branch; no reputation calls in `verification.ts` | source-verified (no runtime probe) |
| Effective | Pass | `spray_card` issue decreases one neighbour's standing by 5 and increments `complaints`; pass is neutral | source-verified |
| Observable and recoverable | Partial | Neighbour standing visible via community observation; failure consequence is a notice; no dedicated report | source-verified |
| Settled and durable | Pass | Persisted in `neighbours` array; survives tick | source-verified |
| Repeatable and economical | Partial | Repeated failing spray_card checks can repeatedly reduce the same neighbour's standing (floor 0) and increment complaints; no per-order guard | source-verified |

## Trace

- **Pass side.** `verificationFieldsFor` and `cleanAuditCreditCents` do not read `state.reputation` or neighbour standing and write none. `verify_field` PASS only records the outcome (plus verify order) and makes no standing change; the clean-audit credit is the only economic effect. This confirms "standing-neutral on the pass side".
- **Fail side.** In the `spray_card` branch of the `verify_field` handler, when `outcome.finding === 'ISSUE_FOUND'`, it picks the first beekeeper, else town, else first neighbour, and sets `standing: Math.max(0, standing - 5)`, `complaints + 1`, `lastInteractionYearIndex/Day`. That is a live caller (the `verify_field` handler).
- **Other standing/reputation.** No path writes `state.reputation` for verification; no `REPUTATION_TRUSTED_MIN_SCORE` use in verification (the constant belongs to contractor counterparties; not this service). Buyer reputation cannot override a check or mint the credit.
- **Findings.** FVI-01 (credit unreachable), FVI-08 (repeated failure charges/effects).
- **Runtime status.** Not re-probed.
