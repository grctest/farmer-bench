# Stage 1 — Product identity

**Stage verdict: fully functional.**

The guaranteed product loads its cap and rate from the calibrated lender set, and caller-supplied rate/cap/tenor arguments are ignored and echoed.

## Evidence matrix

| Gate | Evidence |
|---|---|
| Exposed | `request_credit` at `src/farmbench/tools/registry/finance-credit.ts:156`; all credit product ids are accepted by the handler (`REQUESTABLE_CREDIT_PRODUCTS`, `finance-credit.ts:111-119`). |
| Reachable | Phase `M/A/E`; requires a positive amount. |
| Executed | Handler `finance-credit.ts:162-563`; cap `creditProductCapCents` (`credit.ts:118-122`). |
| Effective | Caps: `government_direct = CALIBRATED_LENDERS.fsaDirectOperating.maxCents` (40,000,000), `government_direct_ownership` 60,000,000, `government_guaranteed` 255,800,000 (`credit.ts:103-115`, `calibrated-finance.ts:527-542`). Rates: direct 5.375%, ownership 6.25%, guaranteed prime+1.5 (`credit.ts:231-249`, `calibrated-finance.ts:538-542`). |
| Observable | Response reports `product`, `amountCents`, `rateBps`, `primePct`, `lagDays`, `disbursementDay/Year`, and `ignoredArgs` (`finance-credit.ts:515-541`). |
| Settled | Guarantee fee (if any) posts before scheduling (`finance-credit.ts:423-456`). |
| Repeatable | Cap and rate are pure functions of product. |

## Trace

- Public tool: `request_credit`.
- Handler: product whitelist (`finance-credit.ts:164-177`), amount validation (`:178-190`), caller rate/tenor args pushed to `ignoredArgs` (`:213-232`).
- Engine authority: `creditProductCapCents` (`credit.ts:118`), `creditRateBps` (`credit.ts:769`).
- Persisted state: `credit_<scheduledId>_rateBps` in funds (`finance-credit.ts:496-500`).
- Night caller: `settleDueCreditDisbursements` (`engine/finance.ts:733`).
- Ledger/NAV: interest and principal through the term-loan ledger.

## Assessment

No caller-controlled rate or cap reaches the decision. No defect found at this stage.
