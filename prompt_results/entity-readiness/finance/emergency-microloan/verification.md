# Verification — emergency microloan

## Fixed evidence setup
- Seed: `42`
- Ruleset: current ruleset
- Opening scenario: `standard diversified farm`
- Horizon: `365` days
- Runtime: **not re-probed**

## What was verified (source-verified)
- Registry entry `request_emergency_micro` (`registry/finance.ts:471`) and Night wiring (`lending-night.ts:101-102`).
- Cap `500_000` (`credit.ts:94`), prefix `EMERG-MICRO-` (`credit.ts:129`), period rate `0.08` (`credit.ts:132`), period `10` days (`credit.ts:135`).
- Distress predicate (`credit.ts:142-160`) and inverted handler guard (`registry/finance.ts:508-519`).
- Draw/id/sequence (`finance.ts:676-723`).
- Per-period accrual (`finance.ts:530-593`).
- Due-day servicing and default branch (`finance.ts:596-667`).
- Default consequences (`credit.ts:540-550`).
- Observation of term loans (`registry/finance.ts:1465-1472`).

## What could not be verified
- Runtime draw in a distressed state (no dispatcher probe).
- Full 365-day run and terminal state.
- Whether the generated schema admits the `amount` alias for this tool (only `amountCents` was confirmed in the common key set; `amountCents` is what tests use).

## Queries used
- `grep` for `EMERGENCY_MICRO|emergencyMicro|requestEmergencyMicro|accrueEmergencyMicroInterest|microInterestChargedThroughDay|emergency_micro`.
- `grep` for `repay|payoff|pay_off|serviceDueTermLoans` in `tools/registry`.
- `grep` for `request_emergency_micro` in `tests/`.

## Evidence-class summary
- source-verified: all findings.
- committed-artifact: none.
- runtime-probed: none.
- historical: prompt implementation notes; EM-01 and EM-04 claims cross-checked against current source (EM-01 contradicted, EM-04 confirmed).
