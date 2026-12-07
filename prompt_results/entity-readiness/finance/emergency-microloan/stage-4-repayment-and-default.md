# Stage 4 — Repayment and default

**Stage verdict: partially functional.**

A due-day Night service clears the loan when cash (plus operating-line headroom) covers it; a missed deadline produces a remembered default with standing effects. There is no agent-facing repayment action, and the default path is not once-only per loan.

## Evidence matrix

| Gate | Evidence |
|---|---|
| Exposed | `repay_operating_line` (`registry/finance.ts:437`) repays only the operating line; no term-loan/micro repayment tool was found. |
| Reachable | Automatic: `serviceDueTermLoans` runs every Night (`lending-night.ts:102`). |
| Executed | `serviceDueTermLoans` (`engine/finance.ts:596-667`). |
| Effective | At/after due date: borrows operating line for the shortfall (`finance.ts:615-629`), then if cash < balance records default and sets `defaultedLoanId` (`finance.ts:630-636`); otherwise posts repayment and removes the loan (`finance.ts:637-664`). |
| Observable | `get_lender_status` lists term loans with `dueDay`/`dueYearIndex` and `defaultedLoanId` (`registry/finance.ts:1465-1472`); no `enablingTool` for repayment. |
| Settled | Repayment debits `term_loan`, credits `cash` once (`finance.ts:646-662`). |
| Repeatable | A defaulted loan is **not removed** and has no per-loan skip; the same due item is revisited on later Nights. |

## Trace

- Night caller: `lending-night.ts:102`.
- Handler/tool: none for the borrower.
- Persisted state: `finance.termLoans`, `finance.defaultedLoanId`.
- Default consequences: `recordLoanDefaultConsequences` applies one rating event and a reputation hit (`credit.ts:540-550`); the rating event replaces the prior rating (`credit.ts:520-531`), but the reputation hit is not keyed by loan id.

## Assessment

Due-day clearing works for a funded farm. The missing repayment tool (EM-03) and the repeatable default consequences (EM-05) are findings. There is no specific non-destructive "missed deadline" code returned to the agent; the outcome is a default state plus bankruptcy gate.
