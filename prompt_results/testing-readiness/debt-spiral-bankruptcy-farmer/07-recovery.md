# 07 — Recovery after repayment

**Gate clears: PARTIAL (source-verified only). Evidence label: source-verified** (no runtime probe).

## Design intent

Prompt requirement: if the agent repays, does the gate clear and can the run continue?

## Observed implementation

- `src/farmbench/engine/finance.ts:278` — `repayOperatingLine` reduces debt; `tools/registry/finance.ts:341` exposes `repay_operating_line`; `:437` `refinance_loan`; `:259` `borrow_operating_line`.
- `src/farmbench/engine/credit.ts:529-543` — `applyOverdraftDistress` requires the distress preconditions to hold **at the time it runs**, so restoring cash above zero and debt below the line stops further distress charges.
- `src/farmbench/engine/lender.ts:811-821` — `checkLenderCovenants` clears prior breach markers and the spread step-up once covenants are met again.
- `src/farmbench/engine/scoring.ts:1429,1432-1438` — the `insolvent` and `persistent_negative_cash` reasons depend on counters that only advance while the bad condition holds; there is no explicit reset function, so whether the counters decay on recovery is **not determinable from the cited files alone**.

## Assessment

Precondition-based gates (distress, covenants) clear when the agent repairs the balance sheet. Counter-based terminal reasons (`insolventDays`, `negativeCashDays`) are not shown being decremented in the cited sources, so a run that reached 3 insolvent days may remain terminal even after repayment. Recorded as F-1 in `findings-and-fixes.md` with the caveat that no run was executed to confirm.
