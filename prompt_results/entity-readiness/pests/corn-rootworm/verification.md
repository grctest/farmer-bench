# Verification — `corn_rootworm` (Corn rootworm)

Persona (analytical): seed 1001, ruleset `standard`, canonical `buildStartingState` opening, 365-day horizon + source-arithmetic second year. **source-verified** = direct read of current `src/` (HEAD `b170effb`, `agronomy.ts` mtime 2026-11-28 18:50); **committed-artifact** = dated `lat.md/`/`CHANGELOG.md`/prior-pack claim; **runtime-probed = none**.

## Symbol check table

| Check | Current source symbol | Evidence class | Result |
|---|---|---|---|
| profile and host/stage gate | `pests.ts#PEST_PROFILES:98-254` (rootworm `:99-112`); `#profileForCropState:264-311` | source-verified | PASS |
| degree-day / wetness math | `pests.ts#pestDegreeDaysForDay:445`, `#leafWetnessHours:473-498` | source-verified | PASS (advisory) |
| live pressure to persisted state | `pests.ts#advancePestPressure`; `agronomy.ts:493-554,557-633` | source-verified | PASS |
| threshold and treatment gates | `pests.ts#economicThresholdPressure`; `wildlife.ts:318`; `field-work.ts#spray_field:181` | source-verified | PASS |
| profile cost posts to cash | `pests.ts:108` vs `field-work.ts:181` | source-verified | OPEN — V-02 |
| loss reaches lot | `crop-completion-harvest.ts:1037-1048,1072-1079` | source-verified | OPEN — V-05 |
| advisory helpers correctly labelled | `pests.ts:543,682`; `lat.md/precision-agronomy.md` | committed-artifact | PARTIAL — V-01/V-03 |
| dispatcher / profitability | not run | not re-probed | Not verifiable |

## Evidence classes

- **source-verified** — direct read of the named current `src/farmbench` file; derived arithmetic labelled, never a runtime claim.
- **committed-artifact** — dated design/prior-pack statement; corroborates intent or a fix, not today's dispatcher behaviour.
- **runtime-probed** — none; no dispatcher, test suite, check chain or model provider was run.

## Key re-verification results

- V-01 reproduced: four helpers have live callers (`pests.ts:423-442,389`; `crop-completion-harvest.ts:1075`; `observe-views.ts:2693`; `agronomy.ts:332-338`; `wildlife.ts:318`); only degree-day helpers caller-free.
- V-02 (`pests.ts:108` vs `field-work.ts:181`), V-03 (`agronomy.ts:493-554` ignores band), V-04 (`pests.ts:343,392`; `crop-completion-harvest.ts:1078`), V-05 (`agronomy.ts:596-633`; `crop-completion-harvest.ts:1037-1048`) all reproduce.
- Newly fixed: pressure guild/stage awareness at `agronomy.ts:536-553`; settlement callers named in V-01 resolution; beneficial/wildlife live paths.

## Non-claims

No PASS is an observed runtime outcome. No profitability figure, yield saving, lot id or cash posting is claimed from a probe.

## Renewal verification

Renewed 2026-11-30. Evidence used (source reads only):

- `engine/pests.ts#PEST_PROFILES/#profileForCropState/#pestAdvisoryPressure/#pestCropValueCentsPerAcre/#pestSettledValueFactor/#pestSettlementEconomics/#pestObservationAlerts`, `engine/crop-completion-harvest.ts:1078-1115`, `engine/agronomy.ts#fieldMoaResistance/#pestPressureComponents`, `engine/application-constraints.ts#sprayDriftDecision`, `engine/beneficials.ts#MIN_SUPPRESSION`
- direct reads of the current named symbols in `src/farmbench` (files listed below); caller searches confirming each named authority has a live production caller; checks of the exported tool schema / `fallbackArgKeysFor` where an argument-exposure gap is claimed.
- Result: 3 resolved finding group(s), 1 still open (V-03/F03).
- No runtime provider, `bun test`, full check chain or fixed-seed dispatcher was run; no PASS is an observed runtime outcome.
