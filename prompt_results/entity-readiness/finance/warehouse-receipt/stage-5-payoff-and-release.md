# Stage 5 — Payoff and release (warehouse receipt)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Payoff posts artifact | `pay_off_lien` posts the operating-loan principal payment and `recordLienPayoff` marker; `alreadyPaid` on replay | Pass |
| Insufficient cash | `INSUFFICIENT_FUNDS` with required/shortfall and `borrow_operating_line`; nothing posted | Pass |
| Release requires payoff | `release_lien` returns `PAYOFF_REQUIRED` with `enablingTool: pay_off_lien` | Pass |
| One release | `recordLienRelease` is idempotent; a second release keeps the same state | Pass |
| Sale without payoff posts nothing | Guard blocks before any settlement | Pass |

Trace: `src/farmbench/tools/registry/finance-credit.ts#pay_off_lien`, `#release_lien`; `src/farmbench/engine/lender.ts#recordLienPayoff`, `#recordLienRelease`. No finding.
