# Stage 10 — Failure modes and recovery

## Scope

Enumerate an out-of-stage pest, insufficient cash for treatment, a blocked label/PHI window, a weather-washed spray, an untreated outbreak, a caller-forged efficacy and a duplicate treatment. Verify each rejection is specific, non-destructive and recoverable without minting a lot or cash.

## Evidence matrix

| Case | Rejection / behaviour | Specific code + enabling tool | Destructive? | Recovery | Evidence |
|---|---|---|---|---|---|
| Out-of-stage pest | `pestTreatmentDecision` receives `stageSusceptible=false` (stage not in `white_mould.susceptibleStages`), returns `treat=false`; `sprayThresholdBlock` refuses with `BELOW_ACTION_THRESHOLD`; `cropWeatherStress` sets `infectionPressure=0` | `BELOW_ACTION_THRESHOLD`, `enablingTool: scout_field` | No — no state write before the refusal | Wait for `flowering`/`grain_fill`, re-scout | `pests.ts:1116`, `field-work-resistance.ts:214-228`, `crop-zones.ts:2064-2070` |
| Insufficient cash | `createSprayWorkOrder` compares `pestTreatmentChargeCents` (2,800¢/ac) with cash + available credit | `INSUFFICIENT_FUNDS`, `enablingTool: borrow_operating_line` | No — refused before booking | `borrow_operating_line` or wait for cash | `registry-work-orders.ts:2369-2390` |
| Blocked label/PHI/REI/buffer | `sprayLegalContextWithBuffer` + `checkStandardSprayBlocks`/`checkZoneSprayBlocks`; per-zone block list; non-legal cuts log violations | `LABEL_VIOLATION` with block list; `LABEL_RATE_EXCEEDED` | No — refused before creation | Wait out PHI/REI/plant-back, choose label-compliant product/rate | `registry-work-orders.ts:2296-2350`, `field-work.ts:407-413` |
| Weather-washed spray | `sprayDriftDecision` holds high-wind bookings; completed-spray rain inside `rainfastHours` reduces efficacy (captured in `sprayRainWashoffFactor` / efficacy fold) | `PRECONDITION_FAILED` / `DRIFT_RISK_EXCEEDED`, `enablingTool: get_drift_risk` | No refusal happens pre-booking; washout is a settled loss, not a rejection | Re-check `get_drift_risk`, re-apply when conditions are fit | `field-work.ts:370-393`, `crop-interventions.ts:306-322`, `crop-operations.ts:1107-1125` |
| Untreated outbreak | Persisted `infectionPressure` reaches harvest; `diseaseSeverityYieldFactor` lowers value and grade | `crop:infection:<field>` alert at ≥0.5 (`get_spray_stop_status`); harvest settles grade/value | Consequential loss is real, not a mint | Treat before harvest; scout to confirm | `observe-alerts.ts:1659-1667`, `crop-completion-harvest.ts:1255-1285` |
| Caller-forged efficacy/cost | `spray_field` schema admits no `efficacy`/`cost` keys (`additionalProperties:false`); `validateToolArgs` rejects unknown args; handler prices from profile/catalog | `VALIDATION_ERROR` / `unsupportedArgs` | No — rejected at the boundary | Pass only documented keys | `tool-validation.ts:252-330`, `input-schema-fallbacks.json` |
| Duplicate treatment | `duplicateSprayForField` sees a completed same-product pass within 7 days | `DUPLICATE_SPRAY` | No | Re-scout / wait out the window | `field-work.ts:414-433`, `application-constraints.ts:1181-1216` (F-11: completed passes only) |

## Trace

All seven uncertainty paths enter through the `spray_field` handler (`field-work.ts:348`): work-window check → drift decision → `sprayThresholdBlock` → label rate → duplicate check → `createSprayWorkOrder` (legal blocks, funds check, order creation). No refusal path writes a ledger entry or mints a lot; `invokeTool` records `stateHashBefore`/`cashBeforeCents` to prove the state was unchanged (`dispatcher.ts:1028-1046`).

## Verdict

**Functional (source-verified).** Every enumerated failure is specific, non-destructive and recoverable, and no caller economics are trusted. The only gap is that the duplicate check considers completed passes only, so two same-product bookings can coexist before completion (F-11, Low).

## Findings

- F-11 (Low): duplicate-spray protection ignores in-flight bookings.

## Loop trace (required fields)

| Element | Value | Source | Evidence |
|---|---|---|---|
| Public tool/action | `spray_field`, `scout_field`, `scout_field_visit`, `borrow_operating_line`, `get_drift_risk` | `field-work.ts:348`; `info-economy.ts:709`; finance tools | source-verified |
| Exact schema | `spray_field` fallback keys; unknown keys refused (`additionalProperties: false`) | `input-schema-fallbacks.json`; `tool-validation.ts:252-330` | source-verified |
| Registration / availability predicate | phase-gated; `availableToolsForState` | `registry.ts:1092` | source-verified |
| Handler | `spray_field` gate sequence; `invokeTool` wraps failures with cash/state-hash proof | `field-work.ts:360-440`; `dispatcher.ts:961-1040` | source-verified |
| Engine mutation | none on refusal; on success only the work order + later night charge | `registry-work-orders.ts:2001-2470`; `agronomy.ts:2419` | source-verified |
| Scheduler / Night caller | work-order completion and night charge path | `agronomy.ts:2419` | source-verified |
| Persisted state & invariants | refusal leaves state byte-identical (`stateHashBefore === stateHash`) | `dispatcher.ts:1028-1046` | source-verified |
| Observation / alert | specific rejection `code` + `enablingTool` returned in reply | `field-work-resistance.ts:118-263`; `registry-work-orders.ts:2369-2390` | source-verified |
| Ledger / NAV settlement | no ledger posting on any refusal path | `dispatcher.ts:1030-1044` | source-verified |
| Exact source symbol | `sprayThresholdBlock`, `duplicateSprayForField`, `sprayDriftDecision` | `field-work-resistance.ts:118`; `application-constraints.ts:1181`, `40` | source-verified |
| Evidence class | source-verified | — | — |
