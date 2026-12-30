# Stage 8 — Failure modes and recovery

## Scope

Enumerate insufficient cash, ineligible collateral, a missed notice, a covenant breach, a
caller-forged price, a duplicate settlement and a blocked sale; verify each rejection is
specific, non-destructive and recoverable without minting cash. Seed `1`, ruleset
`realism_v1`, opening `standard`, horizon 365 days. Evidence class: `source-verified` only.

## Failure-mode matrix

| Failure | Trigger | Result | State effect | Recovery / next tool |
|---|---|---|---|---|
| Draw above the line | `borrow_operating_line` with amount > ceiling | `LOAN_LIMIT_EXCEEDED` (pre-check) with `limitCents`, `outstandingCents`, `enablingTool: get_lender_status` | unchanged | repay / sell / pledge (`pledge_collateral`, `get_lender_status`) |
| Non-integer draw | amount not a safe integer | `VALIDATION_ERROR` with amount (resolved prior `OL-03`) | unchanged | supply whole cents |
| Zero / negative draw | amount = 0 / negative | `INVALID_AMOUNT` from `borrowOperatingLine` throw, caught in handler | unchanged | positive `amountCents` |
| Insufficient cash for repayment | `repay_operating_line` with no cash or no debt | `INVALID_AMOUNT` with `paidCents: 0`, `outstandingDebtCents`, generic message | unchanged | insufficiently specific — see `OL-15`; recovery is `sell_spot`/cash |
| Over-repayment | amount > debt or > cash | partial repayment capped by `min(amount, debt, cash)`; returns `OK` with `paidCents` < `requestedCents` | debt/cash move by paid | check `outstandingDebtCents` |
| Ineligible collateral | `pledge_collateral` with unresolvable id or stored grain without a receipt | `UNKNOWN_COLLATERAL` or `INELIGIBLE_COLLATERAL` with enabling tool (`record_warehouse_receipt`) | unchanged | obtain receipt / choose real asset |
| Missed review window / package | no package filed by day 30; rollover at day 275 | line freezes at `min(line, debt)`; notice `OPERATING_LINE_FROZEN`; `operating_line_pre_freeze` saved | debt kept; line reduced | file package next year / repay from sales; clean rollover restores |
| Covenant breach | `checkLenderCovenants` from day 306 | waiver 25,000¢/breach, step-up +1 pt, `lender_cure_by:<year>:313`; `COVENANT_WAIVER` notice | cash debited; markers; spread up | cure by day 313; clean night clears markers; else default |
| Covenant default | cure day passed uncured | `covenant_default:<year>`, rating down, lender reputation hit, `COVENANT_DEFAULT` notice | no forced liquidation; once per year | rating recovery at clean day 306; reputation cannot be reset directly |
| Caller-forged price | e.g. `rate: 720` on `borrow_operating_line` | schema accepts, handler ignores, **not echoed** (`OL-14`) | unchanged (but no disclosure) | should be rejected/echoed; caller cannot actually set rate |
| Forged package inputs | `file_lender_package` with `rating`/`primePct`/filing flags | schema accepts, handler ignores, not echoed (`OL-14`) | unchanged | file real evidence (lenderDocumentEvidence) |
| Duplicate settlement | repay twice; default twice | second `repay` → `INVALID_AMOUNT` paid 0; default once per `term_loan_default_settled` / `covenant_default` marker | unchanged on duplicate | none needed |
| Blocked sale of pledged lot | sale of pledged lot without release | `SALE_REQUIRES_LIEN_RELEASE`, `enablingTool: pay_off_lien` or `release_lien` | unchanged (guard before price/posting) | `pay_off_lien` → `release_lien` → sell |
| Overdraft distress | cash < 0 and debt ≥ line for 3 days | 10,000¢ fee, rating down, once per year; `OVERDRAFT_DISTRESS` notice | cash debited | pay down / sell |
| Night auto-draw | negative cash inside headroom | `borrowOperatingLine` post inside `interestAccrualNight` | cash raised, debt raised | automated; no refusal |

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | error codes in `tool-codes.ts`, `core/errors.ts` |
| Reachable | pass | all triggers reachable from tool surface |
| Executed | pass (source) | handlers return original `state` on all rejections reviewed; guard precedes settlement |
| Effective | partial | most rejections specific; repayment shortfall generic (`OL-15`); ignored caller economics (`OL-14`) |
| Observable | pass | codes + `enablingTool` on most refusals; lot status; notices |
| Settled / durable | pass | no posting on refusal; duplicate guards |
| Repeatable | pass | once-per-year markers; deterministic |

## Complete trace

| Element | Detail |
|---|---|
| Public tools | `borrow_operating_line`, `repay_operating_line`, `pledge_collateral`, `release_lien`, `pay_off_lien`, `file_lender_package`, sale outlets |
| Handlers | `financeToolEntries`, `financeCreditToolEntries`, `settlement-guard` |
| Engine guards | `lenderSaleGuard`, `lienSaleStatusForLot`, `recordLienRelease`, `checkLenderCovenants`, `applyOverdraftDistress` |
| Persisted state | markers on `programsState.applications`, `finance.*`, `ledger` |
| Invariants | `assertStateInvariants` after every effect; no state change on refusals |
| Observation | refusal codes / enabling tools; notices |
| Evidence class | `source-verified` |

## Findings

- **OL-14 (Medium)** — caller economics accepted and silently ignored by the line tools and
  `file_lender_package`.
- **OL-15 (Medium)** — `repay_operating_line` insufficient-cash refusal is not actionable.

## What this stage cannot claim

No failure sequence was executed through the dispatcher; every row is source-verified.
