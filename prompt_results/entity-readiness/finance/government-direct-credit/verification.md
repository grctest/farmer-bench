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
