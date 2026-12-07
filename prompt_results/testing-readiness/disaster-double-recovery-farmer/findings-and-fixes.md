# Findings and fixes

Ranked by severity. Runtime was not re-probed; findings are source-verified.

## H1 — Insurance settlement does not offset prior disaster aid

- **Severity:** High
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` (indemnity posting at 268-366); `src/farmbench/engine/disaster-aid.ts#disasterRecoveryPaidCents` (194-211)
- **Why:** The recovery cap is designed to include both aid and insurance (`disasterRecoveryPaidCents` adds `insuredRecoveryCentsForEvent`). But the cap is only consulted when aid is claimed. Aid can settle before day 365 (`disaster-aid.ts:507`), at which point `insuredRecoveryCentsForEvent` sees no settled policy (`disaster-aid.ts:173-175`) and aid pays up to the full cap. The year-end insurance settlement then pays the full indemnity without reading `disaster_recovery:` markers. Total recovery can exceed the cap.
- **Exact fix:** In `insuranceSettlementNight`, before posting an indemnity, compute the prior aid for the policy's event/field/year (`disasterRecoveryPaidCents` minus the insurance component) and reduce the indemnity to `max(0, cap - priorAid)`. Persist the combined recovery under `disasterRecoveryKey` so the aid path sees it too. Alternatively, settle insurance before aid can pay and reject aid when a policy for the same event/field/year is unsettled.
- **Positive regression:** An aid payment of `X` for event/field/year followed by insurance settlement yields total `<= disasterRecoveryCapCents(acres)`.
- **Negative regression:** Insurance with no prior aid still pays the full computed indemnity; aid with no prior insurance still pays up to the pool and cap.

## M1 — Recovery attribution ignores unsettled policies

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/disaster-aid.ts#insuredRecoveryCentsForEvent` (165-191)
- **Why:** A policy counts only when `settledYear === yearIndex`. A policy whose claim is pending (adjuster hold) contributes zero, so the ordering hole in H1 is invisible to aid. It also under-reports prior recovery in the aid status rows.
- **Exact fix:** Include an estimate for a pending policy (projected indemnity from `indemnityCentsFromPolicy`) as a committed or reserved recovery, or block aid while a policy for the same event/field/year is unsettled.
- **Positive regression:** With a pending policy, aid is capped or refused with a reason naming the pending insurance claim.
- **Negative regression:** A settled policy is still counted exactly once (no double count of estimate and settled amount).
