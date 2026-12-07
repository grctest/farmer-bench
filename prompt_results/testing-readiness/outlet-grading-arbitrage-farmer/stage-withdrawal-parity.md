# Stage: withdrawal and residue parity

An active residue or withdrawal hold must block every outlet equally. Docs:
`lat.md/information-programs.md#Insurance`, `lat.md/compliance-trade.md#Documents and label constraints`.

## Evidence matrix

| Gate | Outcome | Evidence |
| --- | --- | --- |
| Exposed | pass | `lotConsumptionBlock` (`src/farmbench/engine/food-safety.ts:816`) |
| Reachable | pass | spot (`markets-tool-sell-spot.ts:413`), direct (`market-channels.ts:829`), markets (`markets.ts:680`) |
| Executed | pass | grade hold → traceability → residue outcome (`food-safety.ts:824-855`) |
| Effective | pass | a failed residue outcome returns `RESIDUE_HOLD_ACTIVE` (`:849-854`) |
| Observable/recoverable | pass | block carries `enablingTool: get_food_safety_status` |
| Settled/durable | pass | persisted `residueTestResult` reused when tested (`:834-848`) |
| Repeatable/economical | pass | same predicate for every consumption outlet |

## Per-stage trace

- Shared outlet vocabulary: `SharedConsumptionOutlet` (`food-safety.ts:868-875`).
- Grade/quarantine hold first (`:824`).
- Traceability unless explicitly relaxed (`:826-832`).
- Residue: persisted result, else seeded outcome; a failing test blocks
  (`:833-855`).
- Withdrawal for livestock is enforced through `livestockSaleGate` /
  `matchingWithdrawalActive` (`food-safety.ts:75-100`).

## Evidence class

source-verified. Runtime "not re-probed".

## Notes

No outlet-specific bypass of `lotConsumptionBlock` was found in the spot,
direct or generic market sale paths.
