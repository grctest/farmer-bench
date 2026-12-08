# Stage 1 — Product identity

**Stage verdict: fully functional.**

The guaranteed product loads its cap from the calibrated lender set (its rate is prime + rating spread, less the guarantee discount), and caller-supplied rate/cap/tenor arguments are ignored and echoed.

## Evidence matrix

| Gate | Evidence |
|---|---|
| Exposed | `request_credit` at `src/farmbench/tools/registry/finance-credit.ts:156`; all credit product ids are accepted by the handler (`REQUESTABLE_CREDIT_PRODUCTS`, `finance-credit.ts:111-119`). |
| Reachable | Phase `M/A/E`; requires a positive amount. |
| Executed | Handler `finance-credit.ts:162-563`; cap `creditProductCapCents` (`credit.ts:118-122`). |
| Effective | Caps: `government_direct = CALIBRATED_LENDERS.fsaDirectOperating.maxCents` (40,000,000), `government_direct_ownership` 60,000,000, `government_guaranteed` request cap 255,800,000 (`credit.ts:103-115`, `calibrated-finance.ts:527-542`) - but guaranteed disbursement is clamped to `COMMERCIAL_CREDIT_MAX_CENTS` (100,000,000) at `finance-credit.ts:405-408` (NEW-03). Rates: direct 5.375%, ownership 6.25%; guaranteed is prime + rating spread less the coverage discount (`credit.ts:248`, `lender.ts:1206-1233`), and `fsaGuaranteed.primeSpreadPct` (1.5) is not applied (NEW-03). |
| Observable | Response reports `product`, `amountCents`, `rateBps`, `primePct`, `lagDays`, `disbursementDay/Year`, and `ignoredArgs` (`finance-credit.ts:515-541`). |
| Settled | Guarantee fee (if any) posts before scheduling (`finance-credit.ts:423-456`). |
| Repeatable | Cap and rate are pure functions of product (the guaranteed rate also depends on rating and guarantee coverage). |

## Trace

- Public tool: `request_credit`.
- Handler: product whitelist (`finance-credit.ts:164-177`), amount validation (`:178-190`), caller rate/tenor args pushed to `ignoredArgs` (`:213-232`).
- Engine authority: `creditProductCapCents` (`credit.ts:118`), `creditRateBps` (`credit.ts:769`).
- Persisted state: `credit_<scheduledId>_rateBps` in funds (`finance-credit.ts:496-500`).
- Night caller: `settleDueCreditDisbursements` (`engine/finance.ts:733`).
- Ledger/NAV: interest and principal through the term-loan ledger.

## Assessment

No caller-controlled rate or cap reaches the decision. One non-caller defect remains at this stage: the guaranteed rate and effective cap differ from the calibrated terms (NEW-03, Low).
