# Stage 4: Borrowing base

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `request_credit`, `borrow_operating_line`, `repay_operating_line` | `src/farmbench/tools/registry/finance-credit.ts`; `src/farmbench/engine/finance.ts:274` |
| Reachable | Approved product / existing line | `src/farmbench/engine/credit.ts#creditDecision` (`:384`), `#creditProductAvailable` |
| Executed | Draw posts to the operating line | `finance.ts:274-300` |
| Effective | **Draw checks the line limit and pledge headroom, not the rating** | `finance.ts:282-289` |
| Observable | `get_credit_status` reports headroom | `finance-credit.ts` |
| Settled | Balanced draw ledger entry | `finance.ts:296-300` |
| Repeatable | Interest later prices the rating spread | `credit.ts#creditRateBps` (`:892`) |

## Trace and notes

- **F-02 (Medium):** `borrowOperatingLine` sizes the draw from `operatingLineCents + pledgedCollateralHeadroomCents` (`finance.ts:282-289`) and never reads `creditRatingFromApplications`. A defaulted/downgraded borrower can still draw, with the downgrade appearing only in later interest. The prompt's F2.
- **F-03 (Medium):** `lenderStandingBand` returns `STRONG` for A/B and `STABLE` for both C and D (`lender.ts:1242-1256`), so a `D` rating gets the same band as `C`. The prompt's F3 (the caveat says C/D vs A/B; source shows C and D collapse together).
- Pledge value does raise headroom (stage 1), so the pledge and the rating are not symmetric inputs: one sizes the draw, the other does not.

Findings: F-02, F-03.
