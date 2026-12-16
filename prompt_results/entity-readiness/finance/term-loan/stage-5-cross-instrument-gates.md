# Stage 5 — Cross-instrument gates (term loan)

Verdict: **Fully functional** for lien/covenant gates; **Partially functional** for covenant accounting of term debt. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Lien sale gate | `src/farmbench/engine/lender.ts#lienSaleGuard` shared at 17 non-test outlets; `SALE_REQUIRES_LIEN_RELEASE` | Pass |
| Covenants | `#checkLenderCovenants` from day 306 evaluates seven tests with `COVENANT_THRESHOLDS` | Pass |
| Pending pledge binds on disbursement | `settleDueCreditDisbursements` converts `COLLATERAL_PLEDGE_PENDING_PREFIX` into a real pledge | Pass |
| New term debt marked for `no_new_debt` | `request_credit` and `issueTermLoan` never write `new_debt_without_consent` or `lender_consent:new_debt` | **Gap (TERM-A)** |
| Collateral sale without consent | Marker written by sale paths (`leases.ts`, `logistics.ts`, `machinery.ts`, `markets-specialty.ts`) | Pass |

Finding **TERM-A** (Medium): the `no_new_debt` covenant reads a marker that only manual `borrow_operating_line` writes; a term loan (or an auto-draw servicing it) adds debt without any covenant record. Fix: one `recordNewDebt(state, {consented})` helper used by every debt-creation path, then a positive test (unconsented term debt → breach) and a negative test (consented/approved lender product → no breach).
