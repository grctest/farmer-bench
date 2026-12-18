# Verification record: crop insurance evidence → indemnity

## What was checked and how

- Method: source-first static audit of the current tree. Read the required design docs first (`lat.md/*.md` excluding `tests/` and `.cache/`, focused on `enterprise-economics#Upkeep, insurance, and lending`, `compliance-trade#Documents and label constraints`, `information-programs#Insurance`, `finance-night#Insurance and payroll`, plus `tool-catalog.md`/`tool-plumbing.md`/`tools.md`, root `README.md` and `CHANGELOG.md`), then traced `TOOL_REGISTRY` → handler → engine mutation → Night settlement → observation → ledger/scoring → invariants.
- No `bun test`, no check chain, no CI command, no live model provider and no dispatcher probe were run. Runtime behavior was **not re-probed**. Source code, tests, catalogs, config and `lat.md` were not modified.
- Evidence frame recorded (not executed): seed 1, `standard` ruleset, default opening scenario, 365-day horizon. No profitability assumption is made for seed 1 or any reference artifact.
- Labels: **source-verified** for every current statement; **historical** only for the prior audit read as a lead. No **runtime-probed** or **committed-artifact** claim is made. Committed artifacts are dated evidence, not proof of today's source.

## Source files inspected

- `src/farmbench/engine/insurance-engine.ts` — `cropPolicyActiveFor:36`, `cropPolicyCoversDay:238`, `indemnityCents:361`, `indemnityCentsFromPolicy:371`, `preventedPlantingCents:407`, `aphYieldFromHistory:430`, `harvestYieldsBefore:476`, `preventedPlantingDedupeKey:538`, `preventedPlantingPaidKey:560`, `preventedPlantingClaimKey:574`, `preventedPlantingAcresKey:586`, `preventedPlantingCumulativeKey:597`, `preventedPlantingPolicyAcresKey:614`, `preventedPlantingAcresBlock:628`, `settleDuePreventedPlanting:654`, `insuranceAppealDecision:803`, `INSURANCE_ADJUSTER_SERVICE:71`, `proofOfLossCrop:1032`, `claimDocumentsFiledForCrop:1049`, `reportCropLossNotice:1068`, `cropClaimReadiness:1133`, `coverageVoidForFilings:1181`.
- `src/farmbench/engine/finance/insurance-night.ts` — `insuranceBillingNight:63`, `insuranceSettlementNight:178` (planted-acre base `:202-217`, fraud `:218-308`, cancelled `:309-316`, indemnity `:317`, coverage void `:326-358`, readiness `:359-388`, recovery cap `:389-417`, posting `:418-444`).
- `src/farmbench/engine/finance/lending-night.ts` — `settlementSweepsNight:106`, PP call `:113`; `src/farmbench/engine/finance-system.ts` — composer wiring `:162,164,183`.
- `src/farmbench/tools/registry/insurance.ts` — `insuranceToolEntries:173`, `enroll_insurance:177`, `report_crop_loss:415`, `claim_prevented_planting:689`, `appeal_insurance_denial:944`; `tools/registry/observe.ts` — `get_insurance_status:1192`; `tools/registry.ts:62,174`.
- Evidence writers: `src/farmbench/tools/registry/programs.ts` (`unbackedCropProofs:474`, `apply_grant:506`, `close_program_documents:1842`, persist `:1986-1990`); `src/farmbench/tools/registry/finance.ts` (`file_acreage_report:1931`); `src/farmbench/engine/programs.ts` (`PROGRAM_DOC_FILED_PREFIX:317`, `programDocFiledKey:813`, `filedAcreageFor:1101`); `src/farmbench/engine/compliance.ts` (`complianceFiledDay:201`).
- Observability/invariants/scoring: `src/farmbench/tools/registry/observe.ts:1198-1257`, `src/farmbench/engine/state/invariants-insurance.ts:109-119`, `src/farmbench/engine/scoring.ts:839`.
- New/renamed symbols noted by the prompt: `src/farmbench/engine/events.ts#activeHazardCount:1397` and `#compoundLossFactor:1428` — inspected; neither is called by the insurance claim/settlement paths (they feed `agronomy.ts:1620` and event/observe surfaces), so they do not change this seam's findings.

## Caller verification (no dead helper promoted to an implemented seam)

- `reportCropLossNotice` — one live caller: `report_crop_loss` (`tools/registry/insurance.ts:620`).
- `claimDocumentsFiledForCrop` — live callers: `report_crop_loss:601`, `appeal_insurance_denial:1017`, `insuranceSettlementNight:363`.
- `cropClaimReadiness` — live callers: `report_crop_loss:637`, `insuranceSettlementNight:359`.
- `indemnityCentsFromPolicy` — live callers: `insuranceSettlementNight:317`, `deniedIndemnityForPolicy:937`.
- `settleDuePreventedPlanting` — one live caller: `settlementSweepsNight` (`lending-night.ts:113`), itself wired at `finance-system.ts:183`.
- Only writer of `kind: PREVENTED_PLANTING_KIND` is `claim_prevented_planting` (`tools/registry/insurance.ts:889-902`), which is why F-04 is not reachable.

## Resolved-since-prior-audit re-check

- CIE-03: `indemnityCentsFromPolicy` at `insurance-engine.ts:371-404`, called at `insurance-night.ts:317` — confirmed resolved.
- CIE-01/02: `claimDocumentsFiledForCrop:1049-1065`, `MISSING_DOCUMENT` at `tools/registry/insurance.ts:609`, invariant at `invariants-insurance.ts:109-119` — confirmed resolved.
- Day-365 single posting with `settledYear`/`settledCents` stamps — confirmed at `insurance-night.ts:187-200,418-444`; NAV reads cash at `scoring.ts:839`.
- Prompt caveats F1/F2 — re-derived and still open (reported as F-01/F-02 in `findings-and-fixes.md`).

## Limits

- A source-only audit can establish the F-01 impossibility/over-payment and the F-02 missing gate by arithmetic, but it cannot prove that any dispatcher path succeeds at runtime or that a particular seed reaches the defect.
- No 365-day run proves end-to-end reachability of PP events, durability across the year boundary, or the economics of the seam.
- The PP ↔ crop-loss interaction was derived from current source, not exercised; the work-order absence (F-05) and `MISSING_DOCUMENT` disclosure (F-06) are source observations about tool/handler shape, not run outcomes.
