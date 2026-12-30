# Stage 10 — Failure modes and recovery

## Scope

Enumerate an out-of-stage pest, insufficient cash for treatment, a blocked label/PHI window, a weather-washed spray, an untreated outbreak, a caller-forged efficacy and a duplicate treatment. Verify each rejection is specific, non-destructive and recoverable without minting a lot or cash.

## Verdict: Fully functional (source-verified; recovery paths present; F-09 rain-wash gap)

## Evidence matrix

| Failure | Code / guard | Evidence class | Recoverable? |
|---|---|---|---|
| Out-of-stage pest (wheat/barley before flowering) | `pests.ts#profileForCropState` skips profiles whose `susceptibleStages` exclude the current stage; `sprayThresholdBlock` sees no guild profile and scouting `treatment.treat=false` | source-verified | yes — scout at flowering; nothing is mutated by a refused call |
| Insufficient cash for treatment | `registry-work-orders.ts:2374–2395` → `INSUFFICIENT_FUNDS` with `requiredCents`, `cashCents`, `availableCreditCents`, `enablingTool:'borrow_operating_line'` | source-verified | yes — borrow or wait; no order created |
| Blocked label / PHI window | `work-order-label-checks.ts` → `LABEL_VIOLATION`; legal-mirror codes PHI/REI/plant-back/setback refuse at booking before inventory is consumed | source-verified | yes — harvest later or wait out the interval; state unchanged |
| Buffer / drift | `application-constraints.ts#sprayDriftDecision` + `driftOffTarget` | source-verified | yes — `DRIFT_RISK_EXCEEDED` hold with `enablingTool:'get_drift_risk'` |
| Weather-washed spray | `application-constraints.ts#rainfastMet` + `checkApplicationLabel` (booking-time `RAINFAST`); post-application efficacy from `agronomy-spray-efficacy.ts#sprayEfficacyForField` | source-verified | partial — a booking made too soon after rain is refused (`rainfast_not_met`); **no post-application rain wash-out** of the deposited dose is modeled (gap, not a crash: the spray stays booked and the booking-time gate is the only rain check) |
| Untreated outbreak | `infectionPressure` persists → `crop:infection` alert at 0.5 → harvest `sample` grade + value loss; no auto-cure | source-verified | recovery is next season / spray before harvest; loss is intentional, not minted |
| Caller-forged efficacy/cost | no such arg in `spray_field` schema; `validateToolArgs` rejects unknown keys; cost from `PEST_PROFILES` (`pestTreatmentChargeCents`), efficacy from `treatmentEfficacy` | source-verified | n/a — rejected at the boundary |
| Duplicate treatment | `application-constraints.ts#DUPLICATE_SPRAY` (7-day window) at `field-work.ts:418–437` | source-verified | yes — wait out the window or rotate product |
| Same-mode resistance limit | `RESISTANCE_SPRAY_GATE` 0.9 → `RESISTANCE_LIMIT` with `enablingTool:'scout_field'` | source-verified | yes — rotate mode / mechanical pass |
| No scouting record | `sprayThresholdBlock` → `ENABLING_TOOL_REQUIRED` with `code:'SCOUT_REQUIRED'`, `freshnessDays:45`, `enablingTool:'scout_field'` | source-verified | yes — call `scout_field` |
| Stale scouting | `sprayThresholdBlock` → `ENABLING_TOOL_REQUIRED` with `scoutAgeDays`, `freshnessDays:45` | source-verified | yes — re-scout |
| Below threshold | `BELOW_ACTION_THRESHOLD` with `enablingTool:'scout_field'` | source-verified | yes — re-scout / wait |
| Bad zone | `scout_field` `ZONE_NOT_FOUND`; `spray_field` zone scope refusal | source-verified | yes |
| Duplicate beneficial release | `field-work.ts:1888` `PRECONDITION_FAILED` (`DUPLICATE_RELEASE`) | source-verified | yes |
| Incompatible beneficial | `beneficials.ts#beneficialTargetsCrop` → `INCOMPATIBLE_BENEFICIAL` before any ledger write | source-verified | yes — this also means no beneficial targets fusarium on wheat/barley |
| Caller growth stage mismatch | `registry-work-orders.ts:2053–2063` `VALIDATION_ERROR` | source-verified | yes |

## Non-destructive / no-mint review

- All refusals return `{ state, code, data }` with the incoming state unchanged (handlers build a new state only after the gate passes).
- `spray_field` refuses `DUPLICATE_SPRAY`, `LABEL_RATE_EXCEEDED`, `RESISTANCE_LIMIT`, `BELOW_ACTION_THRESHOLD` and `ENABLING_TOOL_REQUIRED` before `createSprayWorkOrder`, so no inventory, cash or work order is written.
- No failure path mints a lot or cash; the only cash moves are the treatment charge (on completion) and the beneficial purchase (before release).
- `invokeTool` commits the handler's returned state only after `validateToolArgs` and idempotency checks (`runner/dispatcher.ts#invokeTool`, 961; `#invokeToolCore`, 1124).

## Operational trace

- **Public tool/action:** `spray_field`, `scout_field`, `release_beneficials`, `get_spray_stop_status`, `borrow_operating_line`.
- **Handler / validation:** `runner/tool-validation.ts#validateToolArgs` (252) → `normalizeToolArgKeys` (registry-types.ts:354) → `invokeTool`; then `field-work.ts` guards.
- **Scheduler / Night:** refusal occurs before any work order exists, so the scheduler has nothing to activate.
- **Persisted state / invariants:** unchanged on refusal; `assertStateInvariants` still holds.
- **Observation / alert:** every refusal carries a specific code and an enabling tool; the enabled next call is documented.
- **Exact symbols:** `tools/registry/field-work-resistance.ts#sprayThresholdBlock`; `registry-work-orders.ts#createSprayWorkOrder`; `application-constraints.ts#DUPLICATE_SPRAY`.
- **Evidence class:** `source-verified`.
