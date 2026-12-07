# Stage 8 - Evidence and settlement

Does a fixed-seed year plus `tests/unit/engine/ledger.test.ts` show balance and immutability holding in cash and state, or is the guarantee cosmetic?

## Evidence matrix

| Gate | Status | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Yes | source-verified | ledger + tool surface |
| Reachable | Yes | source-verified | season |
| Executed | Not re-probed | - | no dispatcher probe authorized |
| Effective | Balance yes, immutability no | source-verified | tool resets flag |
| Settled/durable | Balance yes | source-verified | persisted ledger revalidated |

## Stage trace

- Tests: `tests/unit/engine/ledger.test.ts:57-66` (closed guard on helper), `:68` (unbalanced/unknown/repeated/non-positive), `:23,54` (balance); `tests/property/engine/ledger.test.ts` (randomized balance).
- Integration: `invariants.ts:1130` asserts balance on validated state; many engine tests call `assertLedgerBalanced`.
- Source symbol: `src/farmbench/engine/ledger.ts`.
- Evidence class: source-verified + committed-artifact.

## Assessment

Balance is real and well tested. Closed-period immutability is cosmetic across the tool surface: the one unit test that proves the guard never exercises the tool that clears it. Verdict: Partially functional. Cash stays consistent because each posting balances; what fails is period isolation. Runtime not re-probed.
