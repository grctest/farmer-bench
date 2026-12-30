# Stage 10 — Failure modes and recovery

**Status: Partially functional (source-verified).** Rejections are specific and non-destructive;
the weather-washed spray does not actually weaken pest control (F-03).

| Failure mode | Code / gate | Non-destructive? | Recovery path | Class |
|---|---|---|---|---|
| Out-of-stage aphid | `profileForCropState` excludes out-of-stage; scout `treat=false`; spray → `BELOW_ACTION_THRESHOLD` (`field-work-resistance.ts:103-122`) | yes (no state change) | scout in the next window | source-verified |
| Insufficient cash | `createSprayWorkOrder` `INSUFFICIENT_FUNDS` (checks cash + operating line); `releaseBeneficials` `INSUFFICIENT_FUNDS` | yes | `borrow_operating_line`, `sell_grain` | source-verified |
| Blocked label / PHI / REI / buffer | `LABEL_VIOLATION` (`BLOCKING_LABEL_REASONS`: PHI, REI, PLANT_BACK, BUFFER, CROP_UNLABELED); otherwise logged violation and priced | yes | wait/rotate product/choose another field | source-verified |
| Weather-washed spray | `sprayRainWashoffFactor` only feeds resistance/seedbank — **no efficacy gate** | n/a | re-spray (but reset still full) | **gap** (F-03) |
| Untreated outbreak | `fieldPestQuality` floor (`pest_outbreak` → 0.55) and quality integral | yes | scout + spray | source-verified |
| Caller-forged efficacy | no `efficacy`/`cost` argument; profile is the sole authority | yes | n/a | source-verified |
| Duplicate treatment | `DUPLICATE_SPRAY` (same product, same day) / `DUPLICATE_RELEASE`; no re-charge via `weedChargeOrderTag` | yes | pick a different product (resistance rotation) | source-verified |
| No fresh scouting | `ENABLING_TOOL_REQUIRED` with `code: 'SCOUT_REQUIRED'`, `enablingTool: 'scout_field'` | yes | `scout_field` | source-verified |
| Resistance gate | `RESISTANCE_LIMIT` at 0.9 | yes | rotate mode of action / mechanical pass | source-verified |

## Trace

- **Handler:** `createSprayWorkOrder` (`registry-work-orders.ts:2001`), `sprayThresholdBlock`
  (`field-work-resistance.ts:130`), `createSprayWorkOrder` in `field-work.ts:348`,
  `releaseBeneficials` (`beneficials.ts:132`).
- **Ledger:** no posting on rejection (cash before = after in `invokeTool` failure receipt).
- **Observation:** each refusal carries `enablingTool`/`enablingTools` and the reason.
- **Invariants:** rejected calls leave no mutated state.

## Assessment

All rejection paths are specific, non-destructive and recoverable. The only elasticity is the
weather-wash: a rain-washed spray is effectively not washed off for aphid suppression (F-03).
