# Stage 2 — Capital (credit, collateral, liens)

**Verdict:** Fully functional. Underwriting, caps, processing lag, Night disbursement, interest, debt sync and collateral/lien sale guards are live with state-derived ratings.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Credit decision/rate | `src/farmbench/engine/credit.ts#creditDecision:215`, `#creditRateBps:677` | source-verified | pass |
| Term/operating/micro products | `src/farmbench/engine/finance.ts#issueTermLoan:370`, `#borrowOperatingLine:232`; registry `finance-credit.ts` | source-verified | pass |
| Debt service | `finance.ts#serviceDueTermLoans:543`; `finance/lending-night.ts#interestAccrualNight:64` | source-verified | pass |
| Collateral/liens/covenants | `src/farmbench/engine/lender.ts#borrowingBaseFromState:169`, `#lienSaleGuard:661`, `#checkLenderCovenants:795` | source-verified | pass |

## Complete trace

- **Exposed:** request/borrow/pledge/release/file-package tools registered once; schemas admit term products and collateral ids, not caller ratings or prices.
- **Reachable:** requires eligibility, borrowing base, no active default; denial fallback published.
- **Executed:** request → scheduled disbursement in Night → debt/interest sync; `creditDecision` ignores caller rating.
- **Effective:** caps, lag and covenants are engine-owned; lien sale guard blocks collateral sale until release; recovery path named.
- **Observable/recoverable:** `get_credit_status`/`get_lender_status` disclose headroom/covenants; denial codes specific.
- **Settled/durable:** debt/cash post once; invariants hold across ticks/year.
- **Repeatable/economical:** a second loan cycle works; bankruptcy/recovery is not runtime-probed.
- No open finding in this stage.
