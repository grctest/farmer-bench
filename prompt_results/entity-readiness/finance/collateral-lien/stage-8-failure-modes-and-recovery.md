# Stage 8 — Failure modes and recovery

## Scope

Enumerate insufficient cash, ineligible collateral, a missed notice, a covenant breach, a caller-forged price, a duplicate settlement and a blocked sale; verify each rejection is specific, non-destructive and recoverable without minting cash.

## Complete trace — failure catalog

| Failure | Code / guard | State mutation at rejection | Recovery | Evidence |
|---|---|---|---|---|
| Insufficient cash for payoff | `INSUFFICIENT_FUNDS`, `requiredCents`, `shortfallCents`, `enablingTool: sell_spot` (`finance-credit.ts:1364`) or `repay_term_loan` for a bound loan (`:1285`) | none — early return with original `state` | sell cash-producing assets, then retry `pay_off_lien` | `source-verified` |
| Ineligible / missing receipt | `INELIGIBLE_COLLATERAL` with `enablingTool: record_warehouse_receipt` (`finance-credit.ts:1000`) | none | file receipt, retry pledge | `source-verified` |
| Non-resolving asset | `UNKNOWN_COLLATERAL` (`finance-credit.ts:1018`) | none | supply a real machine/structure/lot id | `source-verified` |
| Missed notice / rollover | `OPERATING_LINE_FROZEN`; line frozen at `min(limit, debt)` (`lender.ts:1436`) | freezes limit; no crash, no fee | repay from sales; next clean rollover restores | `source-verified` |
| Covenant breach at 306 | `COVENANT_WAIVER` notice; waiver fee `25,000¢ × breach count`, one-point spread (`lender.ts:1270-1328`) | balanced post `professional_fees` / `cash`; markers set | cure within 7 days; clean check clears markers and spread | `source-verified` |
| Uncured covenant breach past 313 | `COVENANT_DEFAULT` notice; `recordLoanDefaultConsequences` | rating downgrade + lender reputation hit | clean subsequent covenant year (or next year) recovers | `source-verified` |
| Caller-forged price / value | `pledge_collateral` ignores `collateralValueCents`/`collateral_value_cents` and echoes `ignoredArgs`; `whatIf` is hypothetical-only | none | use state-derived values | `source-verified` |
| Duplicate pledge / payoff / release | `alreadyPledged: true`, `alreadyPaid: true`, idempotent marker return | none | no-op retry | `source-verified` |
| Blocked sale of pledged asset | `SALE_REQUIRES_LIEN_RELEASE`, `enablingTool` `pay_off_lien` then `release_lien` (`lender.ts:924-935`) | none (except a structure-sale refusal markers; see LIEN-07) | pay off, release, then sell | `source-verified` |
| **Term-loan refinance orphan** | `pay_off_lien` returns `PAYOFF_REQUIRED` forever for the old id (`finance-credit.ts:1328-1340`) | none | **no recovery path** | `source-verified` — **LIEN-05** |
| **Re-pledge after release** | `recordCollateralPledge` returns already-pledged, no new binding (`lender.ts:680`) | none | **no way to re-encumber the same asset** | `source-verified` — **LIEN-06** |

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Rejections are specific and named | Pass except LIEN-13 (generic `UNKNOWN_COLLATERAL` for refused lots) | `source-verified` |
| Rejections are non-destructive | Pass, except no rollback bug found | `source-verified` |
| Rejections mint no cash | Pass | `source-verified` |
| Every failure has a recovery path | **Fail — LIEN-05** (refinance orphan), **LIEN-06** (re-pledge) | `source-verified` |
| Pledged lot cannot be destroyed outside the guard | **Partial — LIEN-12** (contaminated egg disposal) | `source-verified` |
| Ignored invalid `loanId` is not reported as applied | **Fail — LIEN-11** | `source-verified` |

## Findings in this stage

- **LIEN-05 (High)** — `refinance_loan` (`finance.ts:800`) creates `<loanId>-refi-<n>` but never rewrites `collateral_secured:<collateralId>:<oldId>`. After a refinance, `pay_off_lien` sees the old id missing and no `term_loan_repaid:<oldId>` key, returns `PAYOFF_REQUIRED` pointing at `repay_term_loan`, and repaying the replacement never satisfies it. The lien can never be released and the pledged asset can never be sold.
- **LIEN-06 (Medium)** — `recordLienRelease` leaves `collateral_pledge:<id>` in place and the `lien_release:<id>` consent is permanent. A second-season pledge of the same asset is a no-op with no headroom, and `isCollateralPledged` still reports it as pledged.
- **LIEN-12 (Low)** — `disposeContaminatedEggs` (`engine/food-safety.ts:846`) has no lien check.
- **LIEN-13 (Low)** — a food-safety-refused lot produces `UNKNOWN_COLLATERAL` without the specific disposal code.
- **LIEN-11 (Low)** — the success response of `pledge_collateral` includes a `loanId` that was explicitly ignored.

