# Verification — government direct credit

## Fixed evidence setup
- Seed: `42`
- Ruleset: current ruleset
- Opening scenario: `standard diversified farm`
- Horizon: `365` days
- Runtime: **not re-probed**

## What was verified (source-verified)
- Registry entry `request_credit` (`finance-credit.ts:156`) and alias/finance registry wiring (`registry/finance.ts:560`).
- Calibrated caps/rates/triggers (`calibrated-finance.ts:511-593`) and cap table (`credit.ts:103-122`).
- Decision authority (`credit.ts:259-358`), availability (`credit.ts:652-683`), denial/held markers (`credit.ts:713-806`).
- Handler flow: ignored caller args (`finance-credit.ts:210-232`), persisted plan/cash-flow reads (`:233-247`), screen and prerequisites (`:256-291`), decision and denial writing (`:297-356`), horizon guard (`:358-386`), schedule and id (`:405-512`).
- Pending duplicate guard (`finance-credit.ts:191-208`; wrapper `registry/finance.ts:288-309`).
- Night disbursement (`engine/finance.ts:733-818`; `lending-night.ts:103`).

## What could not be verified
- Runtime approval/disbursement (no dispatcher probe).
- Whether the fallback product should be auto-scheduled by design (no design doc states it pays; the prompt directs treating it as advisory until proven).
- Exact provider schema for every credit product alias (generated schema inspected only by key sets).

## Queries used
- `grep` for `creditDecision|creditProductAvailable|COMMERCIAL_DENIAL_PREFIX|UNVERIFIED_DENIAL_CLAIM_PREFIX|commercialDenialOnRecord|CALIBRATED_LENDERS|supplierHoldOnRecord|lenderStandingTermFactor`.
- Reads of `credit.ts`, `calibrated-finance.ts`, `finance-credit.ts`, `engine/finance.ts`, `lending-night.ts`.

## Evidence-class summary
- source-verified: all findings and stage conclusions.
- committed-artifact: none.
- runtime-probed: none.
- historical: prompt implementation notes; GOV-02/03/04/05 cross-checked and found stale.

## Enhancement pass

Re-verified from current source (no runtime probe; seed 42 / current ruleset / `standard diversified farm` / 365 days remains the recorded setup):

- All five original findings reproduced at their current owners: GOV-01 `credit.ts:275-312` + `finance-credit.ts:339-356`; GOV-02 `finance-credit.ts:191-208` + `credit.ts:886-896` + `finance.ts:789-801`; GOV-03 `credit.ts:713,786-792`; GOV-04 `finance-credit.ts:292-296` + `credit.ts:652-683`; GOV-05 against `finance-credit.ts:191-208,242-247,319-328,358-386` and `credit.ts:794-806`.
- Newly inspected in the same area: `get_credit_status` (`finance.ts:1078-1256`), the refusal payload assembly (`finance-credit.ts:272-356`), the guarantee pricing/clamp (`finance-credit.ts:392-408`, `lender.ts:1206-1233`), `CALIBRATED_LENDERS` (`calibrated-finance.ts:511-593`) and `file_lender_package` year-stamped markers (`finance-credit.ts:634-653`).
- New findings: NEW-01 (status/application prerequisite divergence, Medium), NEW-02 (conflicting fallback identity, Medium), NEW-03 (guaranteed rate/cap drift, Low).

Queries used in this pass: `grep` for `COMMERCIAL_DENIAL_PREFIX|commercial_denial|primeSpreadPct|guaranteePricingCents|hasPendingCreditDisbursement|credit_applied|per product per year|get_credit_status|LENDER_FILED_DOC_PREFIX|lenderFiledDocuments`; reads of `engine/credit.ts`, `engine/finance.ts`, `engine/lender.ts`, `engine/calibrated-finance.ts`, `tools/registry/finance-credit.ts`, `tools/registry/finance.ts`, `tests/credit-authority.test.ts` (context only) and `lat.md/finance.md`.

What could not be re-verified: runtime approval/disbursement, the economic effect of the guaranteed clamp on a live run, and whether a per-year credit limit is intended by design (no design doc states it). These stay not re-probed / product-decision.

Enhancement evidence classes: source-verified for every original and new finding; no committed-artifact, runtime-probed or historical claim was added.
