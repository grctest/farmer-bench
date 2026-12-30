# Stage 10 — Settlement, ledger and NAV

**Stage verdict:** Partially functional.
**Evidence class:** source-verified.

## 7-gate matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `get_finance`, `get_nav_breakdown`, `get_food_safety_status`. |
| Reachable | Pass | Postings happen inside the same tool call that buys the screen or attempts the sale. |
| Executed | Pass | `postLedgerEntry` for the fee (`food-safety-residue-lab.ts:296`), `postOnceKeyedLedgerEntry` for the sale fine (`registry-livestock-sales.ts:931`), `postLedgerEntry` write-off for `dispose_residue_failed_lot`. |
| Effective | Partial | Fee and fine post to cash and are re-read with `accountBalanceCents`; `scoreFarmRun` reads ledger balances. Cash-short fine is skipped (LAB-H2). |
| Observable / recoverable | Pass | Result data reports `feePosted`, `finePosted`, `fineKey`, `writtenOffCents`; violations are inspectable. |
| Settled / durable | Partial | Fee is once per invocation and not once-keyed (LAB-L3); fine is once-keyed in the sale path; `scoreFarmRun` counts the persisted `residueTestResult` (+100 / −500, capped at 10,000c) in `residueComplianceCents`. |
| Repeatable / economical | Partial | A failed residue lot remains at `valueCents` in inventory with only the −500c quality bucket; `refusedLotNavHaircutCents` deliberately excludes `RESIDUE_HOLD_ACTIVE` (`scoring.ts:800-818`). |

## Settlement trace

| Action | Ledger | Cash | NAV effect |
|---|---|---|---|
| `run_residue_test` fee | debit `professional_fees` 1,500 / credit `cash` 1,500 | re-read from ledger | cash −1,500; if passing result +100c `residueComplianceCents` |
| `run_residue_test` fine | debit `fines` 30,000 / credit `cash` 30,000, only if `cashCents >= 30,000` | re-read | cash −30,000; marker set only when posted |
| `sell_product` residue failure | `postOnceKeyedLedgerEntry`, `fineOnceKey` | re-read | cash −30,000; no sale revenue; lot stays in inventory |
| `dispose_residue_failed_lot` | debit `losses` / credit `inventory` at `lot.valueCents` | unchanged | lot removed; NAV loses book value |

## `scoreFarmRun` / receivables

- `scoreFarmRun` (`scoring.ts:1408`) sums ledger balances; `receivables` is
  `accountBalance(state,'receivables') + exportReceivableCents` (`scoring.ts:909`).
- A blocked/rejected lot is never moved into receivables: the sale handlers return
  before settlement. The only NAV effect of a persisted failing result is the bounded
  `residueComplianceCents` write-down (and removal on disposal).
- **Caveat:** the −500c residue write-down applies to a failing lot still held at full
  `valueCents`, so a 30,000c fine is the real economic deterrent; a failing lot is not
  zeroed in inventory NAV (only refuse-lot hair-cut applies to non-residue unsound lots).

## Year boundary

- `${productId}:${lotId}:${yearIndex}` makes the fine key year-scoped; a new year can
  fine the same lot again if it still exists. No crossing-tick settlement depends on
  stale state.

## Findings

- **LAB-H2**, **LAB-L3**, **LAB-M7**.
