# Stage 10 — Failure modes and recovery

## Scope

Out-of-stage pest, insufficient cash, blocked label/PHI window, weather-washed spray, untreated
outbreak, caller-forged efficacy and duplicate treatment. Every rejection should be specific,
non-destructive and recoverable without minting a lot or cash.

## Evidence matrix

| Failure mode | Behaviour found | Evidence | Class |
|---|---|---|---|
| Out-of-stage pest | Safe: `pestPressureComponents` zeroes a guild outside `susceptibleStages` (`agronomy.ts:1022-1030`); `pestTreatmentDecision` sets `stageSusceptible: false` → threshold 1 and `treat: false` (`pests.ts:1115-1143`). For PVY at `flowering`/`grain_fill`, no treatment is urged | source-verified |
| Insufficient cash for treatment | Safe: `createSprayWorkOrder` returns `INSUFFICIENT_FUNDS` with `requiredCents`, `cashCents`, `availableCreditCents`, `enablingTool: 'borrow_operating_line'` (`registry-work-orders.ts:2372-2386`), before `createOperationWorkOrder` | source-verified |
| Blocked label / PHI / REI / buffer | Safe: `applySprayLabelChecks` / `checkApplicationLabel` return `LABEL_VIOLATION` with reasons (`application-constraints.ts:535-680`); booking gate `sprayThresholdBlock` returns `ENABLING_TOOL_REQUIRED` + `SCOUT_REQUIRED` or `BELOW_ACTION_THRESHOLD` / `RESISTANCE_LIMIT` (`field-work-resistance.ts:118-267`) | source-verified |
| Weather-washed spray | Present: `sprayRainWashoffFactor` reduces completed-pass efficacy (`crop-operations.ts:1107-1117`) and `sprayEfficacyForField` applies it next tick (`agronomy-spray-efficacy.ts:12-36`) | source-verified |
| Untreated outbreak | Survives: pressure accrues in `pestPressureComponents` and `cropWeatherStress`; but for PVY/blackleg this accrual is never selected (stage 2/4), so an untreated "outbreak" has no state consequence | source-verified |
| Caller-forged efficacy | Safe: no tool arg feeds efficacy into `pestTreatmentDecision`/`pestSettlementEconomics`; `pestProfile` constants are used; `spray_field` rejects rate above label (`LABEL_RATE_EXCEEDED`) | source-verified |
| Duplicate treatment | Safe: `duplicateSprayForField` returns `DUPLICATE_SPRAY` (`field-work.ts:412-427`); `sprayControlRecently` suppresses recent same-guild disease pressure for 21 days (`crop-zones.ts:2114-2148`) | source-verified |
| Wrong profile charged | **FAIL** | Booking and Night charge resolve `potato_late_blight` (4,200¢/ac) even when the scouted profile is `potato_pvy` (3,800¢/ac) — `pests.ts:586-621`, `agronomy.ts:825-862` | source-verified |

## Recovery check

- Every refusal above returns a non-mutating result (returns the original `state`), with a specific
  code and an `enablingTool`; no lot or cash is minted by refusal paths.
- The one non-recoverable inconsistency is economic: the agent can pay for a PVY-targeted pass but
  the ledger books late-blight pricing and the spray has no PVY effect. Recovery would require a
  code change, not an agent action.

## Stage verdict

**Partially functional** — generic rejection/recovery gates are sound, but the entity's treatment
economics are mis-attributed and an untreated provisional outbreak is invisible to state.
