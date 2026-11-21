# Stage 5 — Claims

Do crop, non-crop, appeal and disaster claims actually pay, with reachable result codes?

## Intended behavior

`lat.md/information-programs#Information, programs, and insurance#Insurance` specifies a 72-hour crop-loss notice, a provisional adjuster hold and document completion (`reportCropLossNotice` / `cropClaimReadiness`), a 60-day appeal window whose outcomes are `not_denied`, `late`, `insufficient_evidence`, `accepted` (`insuranceAppealDecision`), prevented-planting cover (`preventedPlantingCentsForCrop`), and non-crop coinsurance/notice payouts. `lat.md/error-model#Error model#Tool result codes` requires `CLAIM_LATE`, `INSURANCE_CLAIM_FILED`, `INSURANCE_CLAIM_LATE`, `INSURANCE_CLAIM_BLOCKED` and program codes to be first-class. `lat.md/information-programs#…#Programs` covers `DISASTER_PREREQUISITE_MISSING`.

## What works now

- **Crop loss notice** is state-bound and both timing outcomes are reachable on seed 1. In a fresh run with `POL-1` enrolled: `report_crop_loss { lossDay: 350, reportedDay: 356, documentsComplete: true }` → `CLAIM_LATE` with `timelinessReason: 'after_dec10_hard_cutoff'`, `dec10CutoffDay: 344`, `noticeMet: false`; `report_crop_loss { lossDay: 60, reportedDay: 61, documentsComplete: true }` → `OK` with `noticeMet: true`, `noticeDays: 3`, `adjusterHoldUntilDay: 68`, `adjusterHoldDays: 7`, `timelinessReason: 'timely'`. `reportCropLossNotice` now calls `rmaClaimTimeliness` (`src/farmbench/engine/insurance-engine.ts:551-594`, `:576`), closing v1/v2 RF-5.
- **Appeal** is bound to a recorded denial (RF-1 FIXED): `appeal_insurance_denial { policyId: 'POL-1', deniedCents: 50000000, ... }` → `APPEAL_DENIED`, `reason: 'no_denial'`, no cash. The handler resolves `findInsuranceClaimDenial` and lists caller amount/date/evidence args as ignored (`src/farmbench/tools/registry/insurance.ts:362-485`).
- **Prevented planting** is gated (RF-2 FIXED): with a filed acreage report but no active eligible event, `claim_prevented_planting { policyId: 'POL-1', eventId: 'flood', acres: 20 }` → `UNLINKED_EVENT` with the allowed event list; without a report it returns `ACREAGE_REPORT_MISSING`. Acres are capped to filed/insured acres and the amount is helper-derived (`registry/insurance.ts:246-356`).
- **Non-crop claim** is no longer a money faucet (RF-17 FIXED). With a 100¢ policy, `claim_non_crop_loss { lossCents: 50000000 }` → `INVALID_AMOUNT`; with a 2,000,000¢ policy whose `policyId` matches no asset, a valid 5,000¢ hint → `NO_LOSS_RECORD`. `resolveNonCropLoss` requires documented evidence and clamps the hint (`src/farmbench/engine/non-crop-insurance.ts:482-509`); `claimPayoutCents` caps recovery at `min(carried, sumInsured)` (`:118-141`).
- **Disaster grants** fire the prerequisite gate: `apply_grant { programId: 'feed_disaster' }` → `DISASTER_PREREQUISITE_MISSING` with `paymentCents: 0` (`src/farmbench/tools/registry/programs.ts:194-290`). Zero-rate livestock/bee programmes now return a distinct `RATES_PENDING` code (v1/v2 RF-14 FIXED, `:268-289`).
- **Status semantics**: `toolStatusForCode` maps `CLAIM_LATE`, `APPEAL_DENIED`, `CLAIM_DENIED`, `DISASTER_PREREQUISITE_MISSING`, `NO_LOSS_RECORD`, `INVALID_AMOUNT`, etc. to `rejected` via `DOMAIN_REJECTION_CODES` (`src/farmbench/tools/registry-types.ts#toolStatusForCode`, `src/farmbench/tools/tool-codes.ts:416-454`); v1/v2 RF-11 is closed.

## What is broken / still missing now

- Disaster-grant prerequisites remain undiscoverable (RF-9, still-open partial): the probe's `DISASTER_PREREQUISITE_MISSING` data had `missingDocuments: []` and no `enablingTool`, and `apply_grant`'s description (`registry/programs.ts:198-199`) does not mention the acreage-report / active-insurance prerequisites. `filedDocuments` is absent from the `apply_grant` per-tool fallback keys.
- Non-crop loss evidence is non-obvious (NEW RF-19): no ambient asset matched the probe's `policyId`, so a policy was enrollable but unpayable; `incidentId` is absent from the `claim_non_crop_loss` fallback keys.
- The two disaster-aid paths remain divergent (RF-13, still-open partial): `apply_grant` uses `evaluateExtendedProgram` (acreage report + insurance, no event) while `claim_disaster_aid` uses `evaluateDisasterAid` (active eligible event, documents, no insurance requirement); both draw on the same `feed_disaster` / `grazing_disaster` pool keys (`src/farmbench/tools/registry/disaster-aid.ts:56-60`). The prior "event must be active at the current tick" defect is fixed — linkage is checked at the loss day (`src/farmbench/engine/disaster-aid.ts:93-102`) — but the policy split remains.

## Exact fixes

- In `src/farmbench/tools/registry/programs.ts#apply_grant`, add `enablingTool` hints to `DISASTER_PREREQUISITE_MISSING` / `MISSING_DOCUMENT` data and state the acreage-report + insurance prerequisites in the tool description.
- Regenerate `src/farmbench/tools/input-schema-fallbacks.json` so `apply_grant` includes `filedDocuments`, `practiceStarted`, `approved`, `conservationCompliant`, and `claim_non_crop_loss` includes `incidentId`.
- In `src/farmbench/tools/registry/insurance.ts#enroll_non_crop_policy`, validate the asset link so claims cannot be permanently unpayable (RF-19).
- Unify the disaster paths in `src/farmbench/engine/programs.ts#evaluateExtendedProgram` and `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid` behind one eligibility policy and one pool with per-event dedupe (RF-13).
