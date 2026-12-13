# Stage 5 - Booking, lead time and capacity

Verdict: **Partially functional.** Repeat tests on the same lot do not double-charge, but idempotency ignores the test kind.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Repeat test on a tested lot returns the persisted result | `food-safety-residue-lab.ts:109-127` (`alreadyTested: true`, `feeCents: 0`) | source-verified |
| Persisted result is per lot only | `ResidueTestResult` has no test kind (`food-safety.ts:166-172`) | source-verified |
| A different test kind is therefore masked | LAB-05 | source-verified |
| Withdrawal is measured in integer ticks | `herdWithdrawalActive` compares ticks | source-verified |
| No invented lab capacity | tool has no capacity/slot predicate; phase only | source-verified |
| Fee is a rule constant | `RESIDUE_TEST_FEE_CENTS:188` | source-verified |
| Sample id is optional and defaulted | `:101` (`${testKind}:${lotId}`) | source-verified |

## Trace

`run_residue_test` -> lot lookup -> required product -> persisted check -> outcome -> persist -> fee.

## Notes

- The synchronous design means there is no queue or lead time; `cancel_residue_test` has nothing to cancel (LAB-04).
