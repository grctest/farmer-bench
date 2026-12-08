# Findings and fixes

Ranked by severity. Runtime was not re-probed; findings are source-verified.

## H1 — Insurance settlement does not offset prior disaster aid

- **Severity:** High
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` (indemnity posting at 268-366); `src/farmbench/engine/disaster-aid.ts#disasterRecoveryPaidCents` (194-211)
- **Why:** The recovery cap is designed to include both aid and insurance (`disasterRecoveryPaidCents` adds `insuredRecoveryCentsForEvent`). But the cap is only consulted when aid is claimed. Aid can settle before day 365 (`disaster-aid.ts:507`), at which point `insuredRecoveryCentsForEvent` sees no settled policy (`disaster-aid.ts:173-175`) and aid pays up to the full cap. The year-end insurance settlement then pays the full indemnity without reading `disaster_recovery:` markers. Total recovery can exceed the cap.
- **Re-verified:** `insuranceSettlementNight` settles only when `clock.day === 365` and posts the full indemnity with no `disaster_recovery` read (`insurance-night.ts:131-142,268-366`); the aid marker is written at claim time (`tools/registry/disaster-aid.ts:278-284`) and the cap consults only settled policies (`disaster-aid.ts:165-211,457-469`) (source-verified). Canonical duplicate: `DA-1` in `prompt_results/testing-readiness/backdated-event-ordering-probe/findings-and-fixes.md`.
- **Exact fix:** In `insuranceSettlementNight`, before posting an indemnity, compute the prior aid for the policy's event/field/year (`disasterRecoveryPaidCents` minus the insurance component) and reduce the indemnity to `max(0, cap - priorAid)`. Persist the combined recovery under `disasterRecoveryKey` so the aid path sees it too. Alternatively, settle insurance before aid can pay and reject aid when a policy for the same event/field/year is unsettled.
- **Improved fix:** Do not compare the whole-policy indemnity with one event/field cap. A policy can cover several fields and its `claimLossDay` maps to one event, so attribute the indemnity per (event, field, year) before capping. Prefer `DA-1`'s option (a): reserve the prospective indemnity (`indemnityCentsFromPolicy`, `insurance-engine.ts:264`) at aid-decision time, then reconcile after settlement under `disasterRecoveryKey`. Reordering settlement before aid would change the Night order (settlement runs seventh, `insurance-night.ts:1-7`) and regress finance-night ordering tests, so it needs a coordinated change, not a local one.
- **Positive regression:** An aid payment of `X` for event/field/year followed by insurance settlement yields total `<= disasterRecoveryCapCents(acres)`.
- **Negative regression:** Insurance with no prior aid still pays the full computed indemnity; aid with no prior insurance still pays up to the pool and cap.

## M1 (Medium, corrected scope) — Recovery attribution ignores unsettled policies

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/disaster-aid.ts#insuredRecoveryCentsForEvent` (165-191)
- **Why:** A policy counts only when `settledYear === yearIndex`. A policy whose claim is pending (adjuster hold) contributes zero, so the ordering hole in H1 is invisible to aid. It also under-reports prior recovery in the aid status rows.
- **Correction (incomplete scope):** the status rows call `disasterRecoveryPaidCents` with `fieldId: undefined` (`disaster-aid.ts:289-294`), which reads the `disaster_recovery:...:farm:<year>` key, while a field-scoped claim writes `disaster_recovery:...:<field>:<year>` (`disaster-aid.ts:457-461`; `tools/registry/disaster-aid.ts:278-284`). So a settled field-level aid payment is also invisible to `get_disaster_aid_status`, independently of the pending-policy gap. Fix assessment: valid; `DA-1` fix option (a) already closes the pending-policy half, and the status reader should iterate the field-scoped keys (or the claim should record a farm-level rollup).
- **Exact fix:** Include an estimate for a pending policy (projected indemnity from `indemnityCentsFromPolicy`) as a committed or reserved recovery, or block aid while a policy for the same event/field/year is unsettled.
- **Positive regression:** With a pending policy, aid is capped or refused with a reason naming the pending insurance claim.
- **Negative regression:** A settled policy is still counted exactly once (no double count of estimate and settled amount).

---

## New findings (enhancement pass)

None beyond the corrected scope of M1: the recovery-stacking surface was re-read around
`disaster-aid.ts`, `insurance-night.ts` and `registry/disaster-aid.ts`, and the two existing
findings cover the observed defects.

## Enhancement pass summary

| Finding | Disposition | Evidence |
| --- | --- | --- |
| H1 | Confirmed (canonical duplicate DA-1) | `insurance-night.ts:131-142,268-366`; `disaster-aid.ts:165-211,457-469`; `registry/disaster-aid.ts:278-284` |
| M1 | Corrected (scope: status rows read the farm-level key) | `disaster-aid.ts:289-294,457-461` |
| New findings | 0 | - |

Counts: confirmed 1, corrected 1, invalidated 0, new 0. Evidence class: source-verified;
runtime not re-probed.
