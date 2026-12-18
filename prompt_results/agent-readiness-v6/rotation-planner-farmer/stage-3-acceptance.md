# Stage 3 — Acceptance (rotationAcceptance / yearsSinceHistoryCrop per field and zone)

**Stage verdict: Partial.** `rotationAcceptance` and `yearsSinceHistoryCrop` are live and correctly compute interval shortfall, consecutive seasons and a floored penalty factor; field history cannot be caller-forged. But the plant gate refuses a tight rotation **only** under an explicit `strict` policy — the default is advisory — so the advertised "acceptance" never blocks the rotation architect's tight sequences. Open High finding RP-01 (prior R-01). Zone-level acceptance is advisory-only (`rotationPenaltyForZone` has no caller, RP-07).

## Evidence matrix

| Gate | Public tool/action + schema | Registration / availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state & invariants | Observation / alert | Ledger/NAV settlement | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `plant_field` / zoned plant (`rotationPolicy` or global `strict`/`strictPolicy`); no read-only tool exposes `rotationAcceptance` | `createPlantingWorkOrder`, `createZonedPlantingWorkOrder` in `TOOL_REGISTRY`, `field_work` domain | `registry-work-order-planting.ts:1509–1536` | `rotationAcceptance` result → either `ROTATION_REJECTED` or a `seedQuality` multiplier | Work order dispatched by `runScheduler` | `field.fieldHistory` bounded/authoritative, written only by harvest/cover/flower completion | `rotation_interval_short:` warning (`collectPlantingWarnings`, 367–383); no alert from `buildZoneAlerts` | No cash on acceptance itself; seed expense posted on binding | `field-history.ts#rotationAcceptance` (149), `#yearsSinceHistoryCrop` (110); `registry-work-orders.ts#strictPolicyFromInput` (127) | source-verified |
| Reachable | `strictPolicyFromInput(input,'rotationPolicy')` returns `'strict'` only when caller supplies `strict`/`strictPolicy=true` or `rotationPolicy:'strict'`; **default `'advisory'`** | — | `if (rotationPolicy === 'strict')` guards the only refusal (1513) | — | — | — | Advisory warning always emitted when interval short | — | `registry-work-orders.ts#strictPolicyFromInput` (142) | source-verified |
| Executed | `rotationAcceptance` returns `accepted:true` with `penaltyFactor` (floor 0.7); only with `policy:'strict'` and a reason does it return `accepted:false`, `code:'ROTATION_REJECTED'`, `enablingTool:'plant_field'`, `advice` | — | Whole-field plant at 1513–1536; zoned plant uses the same helper for quality but **no** strict verdict (2112) | Rejected branch returns unchanged state; accepted branch stamps `seedQuality` into `WorkOrderEffectData` (1570, 2123) | Scheduler consumes effects on completion | — | Rejection is non-destructive and names the enabling tool | — | `field-history.ts#rotationAcceptance` (193–209), `registry-work-order-planting.ts` (1514, 2112) | source-verified |
| Effective | Penalty factor changes `seedQuality` → `yieldPotential` → `biologicalYield`; acceptance flag only changes the strict gate | — | `plantingRotationQuality` (1537, 2112) | Zoned path uses `zonedRotationPenaltyFactor`, field path uses `rotationAcceptance × legume credit` | — | — | — | Price/quality effect only through yield; no direct cash gate | `field-history.ts#plantingRotationQuality` (638) | source-verified |
| Recoverable | Rejection code specific, non-destructive, `advice` + `enablingTool` supplied | — | — | — | — | — | `ROTATION_REJECTED` includes reasons/years/interval | — | `field-history.ts:202–209` | source-verified |

## Complete trace

1. **Acceptance computation.** `rotationAcceptance` (`field-history.ts:149`) validates a non-negative integer year, derives `requiredIntervalYears` from `ROTATION_INTERVAL_YEARS` (fallback 0), computes `yearsSince` via `yearsSinceHistoryCrop` and a consecutive-season count over the bounded history, builds reasons, and returns `penaltyFactor = max(0.7, 1 − intervalPenalty − consecutivePenalty)` with `intervalPenalty ≤ 0.12` and `consecutivePenalty ≤ 0.15`. **PASS.**
2. **No forgery.** `fieldHistory` is engine state written only by completion paths (`withFieldHistory`, `withFieldHistoryOncePerCropYear`, `withFieldAndZoneHistory` dead, `withHarvestHistoryOncePerCropYear`). No tool accepts a history array; `yearsSinceHistoryCrop`/`rotationAcceptance` are exported as pure functions via `public/engine.ts` but that is not a tool surface. **PASS.**
3. **Live consumer.** The whole-field planting handler computes `rotationPolicy = strictPolicyFromInput(input,'rotationPolicy')` and, only when strict, calls `rotationAcceptance({..., policy:'strict'})` and refuses with `ROTATION_REJECTED` (reasons, yearsSince, requiredIntervalYears, enablingTool, advice) at `registry-work-order-planting.ts:1513–1536`. The zoned handler calls `plantingRotationQuality` at 2112 but **never** runs the strict verdict — so even under `strict` a zoned tight planting is not refused. **PARTIAL.**
4. **Default advisory (RP-01 / R-01 still open).** `strictPolicyFromInput` returns `'advisory'` unless a caller opts in (`registry-work-orders.ts:142`), and `rotationAcceptance` itself returns `accepted:true` for `policy !== 'strict'` (`field-history.ts:201`). Therefore, by default back-to-back potato or continuous corn is warned and *priced*, never refused. For a persona whose discipline is sequence, the advertised gate is inert without an explicit opt-in that the tool schema does not advertise as a required/default behavior. **FAIL — RP-01 (High).**
5. **Zone acceptance advisory-only (RP-07).** `rotationPenaltyForZone` (`crop-zones.ts:1509`) delegates to `rotationAcceptance` but has **no live caller** (grep across `src`: definition only). `rotationPenaltyForFieldZone`/`rotationPenaltyForZoneHistory` are consumed only through `zonedRotationPenaltyFactor`, which prices quality but never refuses. **PARTIAL — RP-07 (Low).**
6. **Settlement.** Acceptance itself posts nothing; seed expense posts when a work order first binds (`scheduler/index.ts#runScheduler`) and quality flows to yield. Rejection returns unchanged state, so it is non-destructive and retryable. **PASS (recoverable).**

## Finding references

- RP-01 (High, prior R-01) — rotation acceptance refuses only under explicit strict policy; default advisory. **Confirmed still open at current owner `field-history.ts#rotationAcceptance` and `registry-work-order-planting.ts:1509–1536`.**
- RP-07 (Low) — `rotationPenaltyForZone` dead helper (R-05 residual).

## Resolved since prior audit (checked here, not re-opened)

- **R-02 (resolved):** the live harvest call now passes `{ fieldHistory, cropId }` into `harvestedYield` — verified at `crop-completion-harvest.ts:824–829` (`{ fieldHistory: field.fieldHistory, cropId: crop.id }`). Source-verified on current source; historical claim used only as a lead.

## Limits

Runtime not re-probed. No seed/ruleset/opening scenario consumed.
