# 05 — Booking, lead time and capacity

Verdict: **Partially functional**. Enrollment/renewal/claim are idempotent and a policy must be active for the loss day; the hold is counted in integer days; there is no invented capacity limit and duplicate notices/appeals cannot double-file or double-pay. The gap is the schema boundary: `enroll_insurance` requires `crop` unconditionally, so the documented `action=cancel`/`action=renew` call (which only needs `policyId`) is rejected by `validateToolArgs`.

## Evidence matrix

| Check | Symbol / file | Result | Evidence |
|---|---|---|---|
| Duplicate crop enrollment refused | `enroll_insurance` `cropYearPolicies` check (`registry/insurance.ts:415-433`) | `ALREADY_FILED` | source-verified |
| Duplicate policy id refused | same (`:455-464`) | `ALREADY_FILED` | source-verified |
| Duplicate claim refused | `policy.claimYearIndex === yearIndex` (`:610`); notice id dedupe (`:735`) | `ALREADY_FILED` | source-verified |
| Duplicate prevented planting refused | `claimKey`/scheduled id check (`:1000-1010`) | `ALREADY_FILED` | source-verified |
| Duplicate non-crop enrollment refused | `enroll_non_crop_policy` (`:1522`) | `ALREADY_FILED` | source-verified |
| Duplicate non-crop claim refused | `nonCropSettledClaimKey` (`:1760`) | `ALREADY_FILED` / `CLAIM_DENIED` | source-verified |
| Duplicate appeal refused | `insuranceAppealAlreadyGranted` (`insurance-engine.ts:1052`) | `APPEAL_DENIED` `already_appealed` | source-verified |
| Active policy required for loss claim | `cropPolicyCoversDay` (`insurance-engine.ts:240`); handler lapsed/cancelled checks (`registry/insurance.ts:590-608`) | `PRECONDITION_FAILED` | source-verified |
| Renewal effective day | `enroll_insurance action=renew` sets `coverageStartDay = currentDay`, requires `day ≤ salesClosingDay` (`:352-399`) | earlier losses not covered | source-verified |
| Hold counted by integer days | `adjusterHoldUntilDay = reportedDay + CROP_ADJUSTER_HOLD_DAYS` (`insurance-engine.ts:1188`); `cropClaimReadiness` `day < hold` | integer day comparison; `runTick` increments day | source-verified |
| Hold max bound | `assertInsuranceState` (`invariants-insurance.ts:87-98`) | hold ≤ 372 | source-verified |
| No capacity limit | no `available` predicate, no capacity/queue state in the insurance tools or engine | none invented | source-verified |
| Cancel/renew call valid at boundary | `REQUIRED_TOOL_ARGS.enroll_insurance = [['crop']]` (`tools/registry.ts:597`) | `{action:'cancel',policyId}` → VALIDATION_ERROR (`must have required property 'crop'`) | source-verified (handler/schema inspection, M-1) |
| Prevented-planting acreage ceiling | `claim_prevented_planting` `maxClaimAcres` (`registry/insurance.ts:962-980`) | min(filed, insured, farm, field authority) | source-verified |
| Prevented-planting cumulative pool | `preventedPlantingCumulativeKey`/`PolicyAcresKey` | blocks over-claiming | source-verified |
| Settlement day after planting window | `settlementDay = min(365, max(day+1, finalPlantingRunDay+1))` (`:1045-1055`) | not on filing day | source-verified |
| Year-2 renewal path | `enroll_insurance action=renew` (year 1) then `report_crop_loss` | `assertInsuranceState` fails after a paid year-0 settlement (C-1) | source-verified + handler-level corroboration |

## Trace

- **Tool/action & schema.** `enroll_insurance` (M/A/E) — three branches (cancel / renew / enroll). `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`, and the three non-crop mutations (M/A/E).
- **Registration/availability.** No predicate; available in all interactive phases. The schema boundary is generated from `REQUIRED_TOOL_ARGS`/`CONDITIONAL_REQUIRED_TOOL_ARGS` (`registry.ts:505-660`).
- **Handler → engine.** Growth of policy/claim state is idempotent via explicit id/year guards and persisted markers (`pp_claim:`, `pp_acres:`, `pp_policy:`, `pp_claimed:`, `noncrop_claim_settled:`).
- **Scheduler/Night.** `settleDuePreventedPlanting` settles at most once per claim identity (`pp_paid:` marker + `paidClaimKeys`), and re-reads the persisted policy/acreage at settlement.
- **Observation/alert.** `holdActive`/`holdCleared` from `get_insurance_status`; no separate booking/lead-time surface exists.
- **Ledger/NAV.** No posting at filing; premium on day 168; indemnity at day 365/prevented-planting due day.
- **Invariants.** `assertInsuranceState` validates claim days/hold bounds and paid-claim coupling.

## Notes and gaps

- **M-1 (Medium):** the description of `enroll_insurance` says "Pass action=cancel with policyId" and "action=renew", but the generated `allOf` requires `crop` unconditionally. A provider that obeys the description gets `VALIDATION_ERROR` (confirmed by `validateToolArgs`). The handler ignores `crop` for cancel/renew, so requiring it is pure friction.
- The 7-day hold is an integer-day clock, but it can only affect the single day-365 settlement (a claim reported before day 358 clears automatically). There is no intermediate adjuster step.
- `renew_non_crop_policy` appends a new `noncrop_reenroll:` marker per call (no duplicate guard), though the latest day wins so the state effect is idempotent.
