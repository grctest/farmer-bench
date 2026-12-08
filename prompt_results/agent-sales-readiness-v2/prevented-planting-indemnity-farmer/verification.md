# Verification

## Fixed evidence setup

- Seed: `1` (persona example). Current ruleset. Opening scenario: "standard diversified farm".
  Horizon: 365 days.
- No harness run, no `bun test`, no live model provider and no lat CLI (not installed). Runtime
  behaviour is **not re-probed**; every claim below is **source-verified** by reading current source.

## What was verified

- `claim_prevented_planting` handler validation and scheduling:
  `src/farmbench/tools/registry/insurance.ts:596-748`.
- Claim identity, paid marker and settlement/dedupe:
  `src/farmbench/engine/insurance-engine.ts:398-550`.
- Night caller for prevented-planting settlement:
  `src/farmbench/engine/finance/lending-night.ts:126`.
- RMA profile, deadlines, timeliness and helpers:
  `src/farmbench/engine/calibrated-finance.ts:134-276`.
- Premium split and billing: `src/farmbench/engine/insurance.ts:22`,
  `src/farmbench/engine/insurance-engine.ts:358`,
  `src/farmbench/engine/finance/insurance-night.ts:56-128`.
- Absence of callers for `aphYieldFromHistory` and `insurancePremium` (exports only).

## What could not be verified

- End-to-end dispatcher behaviour on seed 1 (no probe authorized): whether a real event is active
  on the same day as a filed acreage report, and the actual cash amount.
- Whether `get_insurance_status` surfaces every field named in stage 1 (the observation builder was
  read only where cited).

## Queries used

- `grep` over `src/farmbench` for `settleDuePreventedPlanting`, `aphYieldFromHistory`,
  `preventedPlantingClaimKey`, `insurancePremium`, `RMA_CROP_PROFILES`.
- Direct reads of the files cited in each stage document.

## Evidence-class summary

| Class | Count |
| --- | --- |
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

## Enhancement pass

Re-verified every finding against the current tree (`src/farmbench`), no runtime probe (no
dispatcher probe authorized; seed not re-probed, so the original seed-1 setup note is kept as
historical context only).

What was re-verified (source-verified):

- `claim_prevented_planting` handler (`tools/registry/insurance.ts:602-746`): no crop-stand,
  harvest-log, timeliness or coverage-void gate; per-event claim key; `subsidyPct: 0.48` at
  `:306`; `finalPlantingDay` echoed at `:738`.
- Settlement and dedupe (`engine/insurance-engine.ts:398-550`): `preventedPlantingDedupeKey`,
  `preventedPlantingPaidKey`, `preventedPlantingClaimKey` (event-scoped), unconditional
  `amountCents` posting, persisted paid marker.
- Helper authority: `aphYieldFromHistory` (`insurance-engine.ts:317`) has no caller;
  `insurancePremium` (`engine/insurance.ts:22`) is only re-exported (`public/engine.ts:568`,
  `public/engine-finance.ts:86`); `insuranceSubsidyCents` (`insurance-engine.ts:358`) is used by
  `finance/insurance-night.ts:75` and `finance/obligations-night.ts:159`.
- Night callers: `settleDuePreventedPlanting` from `finance/lending-night.ts:126`; premium billing
  and year-end settlement in `finance/insurance-night.ts`.
- Deadlines: `RMA_DEADLINES` (`calibrated-finance.ts:216-225`), `rmaClaimTimeliness`
  (`:259-276`) used only by `reportCropLossNotice` (`insurance-engine.ts:827`).

What could not be verified:

- Runtime cash amounts and whether a real event is active on the same day as a filed acreage
  report on a fixed seed (no probe authorized).
- Exact intended direction of the final-planting-day gate (source proves it is absent, not
  which bound it should be).

Queries used: `grep` for `aphYieldFromHistory`, `insurancePremium`, `insuranceSubsidyCents`,
`preventedPlantingClaimKey`, `settleDuePreventedPlanting`, `rmaClaimTimeliness`,
`finalPlantingDay`, `dec10CutoffDay`, `prevented|PREVENTED|pp_claim|pp_paid`,
`COMPLIANCE_FILING_REQUIREMENTS|prevented_planting_notice`, `missedOutcome`; direct reads of
`tools/registry/insurance.ts`, `engine/insurance-engine.ts`, `engine/insurance.ts`,
`engine/calibrated-finance.ts`, `engine/finance/insurance-night.ts`,
`engine/finance/obligations-night.ts`, `engine/compliance-system.ts`, `engine/compliance.ts`,
`engine/state/invariants-insurance.ts`, and `lat.md/enterprise-economics.md`,
`lat.md/information-programs.md`, `lat.md/finance-night.md`, `lat.md/compliance-trade.md`.

Enhancement evidence classes: source-verified 9 (6 original + 3 new); committed-artifact 0;
runtime-probed 0; historical 0. Dispositions: confirmed 6, corrected 0, invalidated 0,
superseded 0, needs-runtime 0, new 3.
