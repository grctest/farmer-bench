# Verification — crop-insurance evidence → indemnity

## Frame

Seed **7**, ruleset `standard`, active crop policy with filed acreage and proof-of-loss, horizon to the day-365 settlement. Source-only: no `bun test`, check chain, dispatcher probe or live provider. Runtime **not re-probed**; economics **not verifiable**.

## Evidence classes

| Class | Instances |
|---|---|
| source-verified | All stage matrices, findings and symbol citations |
| committed-artifact | `lat.md/enterprise-economics.md`, `lat.md/information-programs.md`, `lat.md/compliance-trade.md`, `lat.md/finance-night.md`, `lat.md/invariants.md`, README, CHANGELOG |
| runtime-probed | None |
| historical | Prior reports — used only to frame probe candidates |

## Source symbols read

`insurance-engine.ts` (`claimDocumentsFiledForCrop`, `reportCropLossNotice`, `cropClaimReadiness`, `indemnityCents`, `preventedPlantingClaimKey`, `settleDuePreventedPlanting`, `aphYieldFromHistory`, `insuranceSubsidyCents`), `tools/registry/insurance.ts:360-419`, `engine/finance/insurance-night.ts:200-289`, `engine/state/invariants-insurance.ts:98`, `engine/scoring.ts#computeNav`, `engine/finance-system.ts:130-150`.

## Gap re-verification summary

| Prompt stage | Current source | Disposition |
|---|---|---|
| Policy authority | APH/coverage/price from policy state | **resolved** |
| Evidence | helper live in tool; authority trusts boolean | **open CIE-01/CIE-02** |
| Readiness | specific denials live; flag input | partial |
| Payment | day-365 once, state-derived in Night | **resolved** (CIE-03 helper purity) |
| Dedupe | per-event key + removal + invariant | **resolved** |

No source, test, config, `lat.md`, prompt, golden or reference artifact was modified.

## Renewal verification

Renewed 2026-11-30. Evidence used (source reads only):

- `engine/insurance-engine.ts#indemnityCentsFromPolicy`, `engine/finance/insurance-night.ts`, `engine/events.ts#activeHazardCount/#compoundLossFactor`, `engine/credit.ts#lenderStandingTermFactor`, `engine/scoring.ts#computeNav`
- direct reads of the current named symbols in `src/farmbench` (files listed below); caller searches confirming each named authority has a live production caller; checks of the exported tool schema / `fallbackArgKeysFor` where an argument-exposure gap is claimed.
- Result: 2 resolved finding group(s), 2 still open (CLN-01, SM-03).
- No runtime provider, `bun test`, full check chain or fixed-seed dispatcher was run; no PASS is an observed runtime outcome.
