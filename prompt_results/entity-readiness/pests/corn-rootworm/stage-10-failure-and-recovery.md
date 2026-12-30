# Stage 10 — Failure modes and recovery

## Scope

Enumerate out-of-stage pest, insufficient cash, blocked label/PHI window, weather-washed spray, untreated outbreak, caller-forged efficacy and duplicate treatment; verify each rejection is specific, non-destructive and recoverable.

## Evidence matrix

| Case | Behaviour | Code / recovery | Evidence |
|---|---|---|---|
| Out-of-stage pest | `pestPressureComponents` zeroes a guild outside `susceptibleStages`; scout reads 0; spray refused by `sprayThresholdBlock` (`BELOW_ACTION_THRESHOLD`, `enablingTool: scout_field`) | non-destructive; wait for stage window | `agronomy.ts:1008-1015`; `field-work-resistance.ts:104-130, 191-213` | `source-verified` |
| Insufficient cash | `spray_field` pre-checks `cash + availableCredit >= requiredCents`; returns `INSUFFICIENT_FUNDS` with `requiredCents`, `cashCents`, `availableCreditCents`, `enablingTool: borrow_operating_line`; ledger untouched | recover via borrow/sell | `registry-work-orders.ts:2370-2385` | `source-verified` |
| Label / PHI / REI / buffer | `applySprayLabelChecks` blocks invalid application (`LABEL_VIOLATION` in strict; standard logs violation plus efficacy cut); harvest refuses/degrades a PHI-violated lot (`phiViolated` -> grade `sample`) | specific, non-destructive | `registry-work-orders.ts:2300-2345`; `crop-completion-harvest.ts:960-970, 1530-1540` | `source-verified` |
| Weather-washed spray | `sprayRainWashoffFactor` reduces post-application efficacy inside the label `rainfastHours`; booking also checks `rainfastMet` | reduced efficacy, no state corruption | `crop-operations.ts:1107-1116`; `crop-interventions.ts:308-319`; `application-constraints.ts:292-300, 557-560` | `source-verified` |
| Untreated outbreak | pressure/quality accumulate; `fieldPestQuality` floors at `1 - maxYieldLossPct`; yields and test weight drop | recover by treatment next window | `agronomy.ts:1047-1135`; `pests.ts:287-293` | `source-verified` |
| Caller-forged efficacy/cost | no efficacy/cost argument; profile `treatmentCostCentsPerAcre`/`treatmentEfficacy` read from `PEST_PROFILES`; `growthStageAtApplication` must match state stage | state-derived | `input-schema-fallbacks.json`; `registry-work-orders.ts:2048-2066`; `pests.ts:852-880` | `source-verified` |
| Duplicate treatment | `duplicateSprayForField` inside 7 days returns `DUPLICATE_SPRAY` with `enablingTool: spray_field` | specific, retry after window | `field-work.ts:420-434`; `application-constraints.ts:1157-1210` | `source-verified` |
| Resistance limit | `sprayThresholdBlock` returns `RESISTANCE_LIMIT` when same-mode resistance ≥ 0.9 | rotate mode | `field-work-resistance.ts:227-235` | `source-verified` |
| No fresh scout | `ENABLING_TOOL_REQUIRED` with `code: SCOUT_REQUIRED`, `enablingTool: scout_field`, `freshnessDays: 45` | re-scout | `field-work-resistance.ts:150-187` | `source-verified` |

## Trace

All refusals return `{ state, code, data }` from the handler before any ledger posting or inventory change (the spray handler's pre-checks precede `createSprayWorkOrder`; `createSprayWorkOrder` mutates only after validation). `ledgerRecordsWeedOrder` dedupes completion charges so a retry cannot double-pay.

## Verdict

**Functional (source-verified).** Every enumerated rejection is specific and non-destructive with a named recovery path.

## Findings

- None open in this stage.
