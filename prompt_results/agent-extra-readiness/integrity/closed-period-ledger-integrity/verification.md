# Verification - closed-period ledger integrity (re-run)

Source-only re-run. No dispatcher probe, season, or live provider was run; runtime not
re-probed. Evidence classes: source-verified (file:line) and committed-artifact (tests).

## Verified

| Claim | Evidence |
|---|---|
| Posting rejects a closed ledger | `src/farmbench/engine/ledger.ts:160-164`; `tests/unit/engine/ledger.test.ts:57-66` |
| Posting validates entries and asserts balance | `ledger.ts:254-255`, `604-623` |
| `assertLedgerBalanced` has live callers | `ledger.ts:255`; `engine/state/invariants.ts:1138`; `runner/scripted.ts:1380` |
| Trial balance feeds agent-visible tools | `tools/registry/finance-tax.ts:428`, `455` |
| `closePeriod` books balanced closing entries | `ledger.ts:545-600`; `tests/property/engine/ledger.test.ts:100-140` |
| `closePeriod` no-entry path skips the balance assert | `ledger.ts:580-582` |
| `close_period` clears the closed flag | `tools/registry/finance-tax.ts:396-401` |
| `get_balance_sheet` closed flag is the cleared boolean | `finance-tax.ts:450-455` |
| `onceKey` check precedes the closed check | `ledger.ts:154-164` |
| No tool-level close test | grep `close_period` in `tests/` finds no invoke test |

## Not verified

- No runtime probe of `close_period` followed by a posting: forbidden by the re-run rules.
  Fixed setup if run later: seed 1, invoke `close_period`, then `sell_crop` or `end_phase` at the
  same tick and inspect `get_balance_sheet`.
- The fixed-seed season balance claim is taken from source and property tests, not from a new
  season run.

## Queries used

- `grep -n "assertLedgerBalanced|trialBalanceCents" src/farmbench/engine/ledger.ts`
- `grep -rn "assertLedgerBalanced" src/farmbench --include=*.ts`
- `grep -rn "trialBalanceCents" src/farmbench --include=*.ts`
- `grep -n "close_period" -A 50 src/farmbench/tools/registry/finance-tax.ts`
- `grep -n "onceKey|ledger.closed" src/farmbench/engine/ledger.ts`
- reads of `ledger.ts`, `finance-tax.ts` (close/balance sheet), `invariants.ts` (assertLedger),
  `ledger.test.ts`, `tests/property/engine/ledger.test.ts`.
