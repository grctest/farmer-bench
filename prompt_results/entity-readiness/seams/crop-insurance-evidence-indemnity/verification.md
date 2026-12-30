# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No runtime probe was run; no test suite or provider was invoked. Fixed scenario recorded for any future probe: seed `farmbench-cie-01`, ruleset `realism_v1`, opening `standard` (zoned), horizon 365 days.

## Source symbol anchors

| Anchor | File present | Declared | Exported | Identifier occurrences in `src/` | Class |
|---|---|---|---|---|---|
| `src/farmbench/engine/insurance-engine.ts#cropClaimReadiness` | yes | line 1211 | yes | 5 | source-verified |
| `src/farmbench/engine/insurance-engine.ts#claimDocumentsFiledForCrop` | yes | line 1107 | yes | 6 | source-verified |
| `src/farmbench/engine/insurance-engine.ts#indemnityCents` | yes | line 366 | yes | 21 | source-verified |
| `src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting` | yes | line 682 | yes | 3 | source-verified |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | line 1141 | yes | 43 | source-verified |
| `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy` | yes | line 376 | yes | 5 | source-verified |
| `src/farmbench/engine/events.ts#compoundLossFactor` | yes | line 1428 | yes | 3 | source-verified |
| `src/farmbench/engine/events.ts#activeHazardCount` | yes | line 1397 | yes | 9 | source-verified |
| `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` | yes | line 180 | yes | 3 | source-verified |
| `src/farmbench/engine/insurance-engine.ts#preventedPlantingAcresBlock` | yes | line 656 | yes | 4 | source-verified |
| `src/farmbench/engine/insurance-engine.ts#preventedPlantingClaimKey` | yes | line 583 | yes | 5 | source-verified |
| `src/farmbench/engine/insurance-engine.ts#coverageVoidForFilings` | yes | line 1259 | yes | 4 | source-verified |

## Source files cited by the prompt

- `src/farmbench/engine/credit.ts` — present
- `src/farmbench/engine/crop-zones.ts` — present
- `src/farmbench/engine/events.ts` — present
- `src/farmbench/engine/finance/insurance-night.ts` — present
- `src/farmbench/engine/insurance-engine.ts` — present
- `src/farmbench/engine/lender.ts` — present
- `src/farmbench/engine/market-system.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/strip-trials.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` | yes |
| `lat.md/compliance-trade.md#Documents and label constraints` | yes |
| `lat.md/information-programs.md#Insurance` | yes |
| `lat.md/finance-night.md#Insurance and payroll` | yes |

## Re-verification of the prompt's open caveats

| Check | Method | Result | Class |
|---|---|---|---|
| CIE-03 resolved (persisted-policy indemnity) | Read `indemnityCentsFromPolicy` (`insurance-engine.ts:376`) and its call in `insuranceSettlementNight` (`insurance-night.ts:353`) | Confirmed resolved | source-verified |
| CIE-01/02 resolved (state-derived evidence + invariant) | Read `claimDocumentsFiledForCrop` (`:1107`), `report_crop_loss` `MISSING_DOCUMENT` branch (`insurance.ts:748-767`), `assertInsuranceState` (`invariants-insurance.ts:113-119`) | Confirmed resolved | source-verified |
| F1 open (no shared claim identity; PP acres in base/fraud test) | Read `preventedPlantingClaimKey` (`:583`), `indemnityCentsFromPolicy` (`:376`), `insuranceSettlementNight` (`:180`); check the encumbrance gate call sites in `registry-work-order-planting.ts:737` and `registry-work-order-harvest.ts:221` | **Still open** — no shared crop-loss/PP identity; zoned paths skip the gate; PP acres remain in `policy.insuredAcres` and the fraud test (CIE-04) | source-verified |
| F2 open (PP settlement skips coverage void/status) | Read `settleDuePreventedPlanting` (`:682-855`) against `coverageVoidForFilings` (`:1259`) and `cropPolicyCoversDay` (`:240`) | **Still open** — no coverage-void/status check in the PP sweep (CIE-05) | source-verified |
| Day-365 single indemnity | Read `insuranceSettlementNight` `settledYear`/`settledCents` writes (`:353-457`) and `settledCropYears` | Confirmed | source-verified |

## Summary

- Anchors checked: 12; missing: 0; zero-caller: 0; unexported: 0
- lat.md references unresolved: 0
- Findings: 5 (1 Critical, 1 High, 1 Medium, 2 Low)
- Runtime probes: none (`runtime-probed` claims: 0); economic result not re-probed
