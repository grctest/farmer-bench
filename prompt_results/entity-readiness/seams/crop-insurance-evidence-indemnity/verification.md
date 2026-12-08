# Verification - crop-insurance evidence/indemnity

## Fixed setup

- Seed 42, current ruleset, opening scenario "standard diversified farm",
  horizon 365 days.
- Runtime behaviour: **not re-probed**. No public-dispatcher probe was run.

## Verified in source

- `insurance-engine.ts#cropClaimReadiness` (:864), `#claimDocumentsFiledForCrop`
  (:780), `#indemnityCents` (:254), `#indemnityCentsFromPolicy` (:264),
  `#settleDuePreventedPlanting` (:447), `#preventedPlantingClaimKey` (:438),
  `#preventedPlantingPaidKey` (:425), `#aphYieldFromHistory` (:317).
- `finance/insurance-night.ts#insuranceSettlementNight` (:131) - day-365 gate,
  fraud audit, coverage-void gate, readiness gate, single balanced posting,
  `settledYear`/`settledCents` stamps.
- `finance/lending-night.ts:126` calls `settleDuePreventedPlanting` in the
  settlement sweep.
- `tools/registry/insurance.ts` - `report_crop_loss` (:334), `claim_prevented_planting`
  (:596), + `MISSING_DOCUMENT` refusal (:512).
- `engine/state/invariants-insurance.ts:116-127` - paid-without-covered-claim check.

## Could not verify

- Whether a real seed-42 run reaches a state where both a PP payment and a
  crop-loss indemnity are payable (CIE-04 is a source-level structural gap, not
  a demonstrated payout on that seed).
- Any NAV delta or year-boundary behaviour at runtime (no probe).
- SM-03 NAV-delta mismatch caveat: not reproducible from source alone; no
  evidence of a mismatch in the insurance paths read.

## Queries used (rg patterns)

- `export function (cropClaimReadiness|claimDocumentsFiledForCrop|indemnityCents|...|aphYieldFromHistory)`
- `indemnityCentsFromPolicy|settleDuePreventedPlanting|indemnityCents\(`
- `cropClaimReadiness`, `claimDocumentsFiledForCrop`, `reportCropLossNotice`
- `insurance|margin|collateral|futures` in `state/invariants.ts`

## Evidence-class summary

- source-verified: all stage facts and all four findings.
- committed-artifact: none.
- runtime-probed: none.
- historical: the prompt's "resolved" notes for CIE-01/02/03 were treated as
  historical; the current source was re-read and agrees that evidence gates
  payment and that the payout is policy-derived.

## Enhancement pass

Re-verified from current source (seed 42 setup unchanged; runtime not
re-probed):

- CIE-04: `preventedPlantingClaimKey` (`insurance-engine.ts:438-444`),
  `settleDuePreventedPlanting` (`:447-549`), `indemnityCentsFromPolicy`
  (`:264-292`), `insurance-night.ts:268-291`; Night ordering
  `finance-system.ts:176` before `:195`.
- CIE-05: `settleDuePreventedPlanting` has no `coverageVoidForFilings` call;
  the crop-loss path does at `insurance-night.ts:277-308`; policy status is
  also ignored at settlement.
- CIE-06: `cropClaimReadiness` (`insurance-engine.ts:864-894`, override at
  `:884`); callers `insurance-night.ts:310-315`, `tools/registry/insurance.ts:543-547`.
- CIE-07: `reportCropLossNotice` (`insurance-engine.ts:799-845`, `:834`);
  `invariants-insurance.ts:116-127`; `tools/registry/insurance.ts:507-532`.
- NEW-01: per-event PP identity (`insurance-engine.ts:438-444`, `:92-100`) and
  per-claim acre caps (`tools/registry/insurance.ts:650-706`) with no cumulative
  policy-year acre tracking.

Could not verify: whether two PP events are simultaneously eligible on seed 42
(no dispatcher probe), and the dollar impact of NEW-01/CIE-04 on the opening
scenario. Source-verified facts only.

Queries/reads used: `grep` for
`settleDuePreventedPlanting|indemnityCentsFromPolicy|insuranceSettlementNight|coverageVoidForFilings`,
`export function (cropClaimReadiness|...)`,
`PREVENTED_PLANTING_EVENT_IDS|PREVENTED_PLANTING_KIND`,
`interface ProgramsState|programsState?:`; direct reads of
`insurance-engine.ts:240-340,390-549,760-935`,
`finance/insurance-night.ts:120-377`, `finance/lending-night.ts:110-159`,
`finance-system.ts:130-208`, `invariants-insurance.ts:90-129`,
`tools/registry/insurance.ts:100-219,490-799`. No bash, no test/harness/lat CLI
run.

Evidence-class summary for the enhancement pass: source-verified - all
re-verifications and NEW-01; committed-artifact - none; runtime-probed - none;
historical - the original prompt's resolved notes (unchanged).`
