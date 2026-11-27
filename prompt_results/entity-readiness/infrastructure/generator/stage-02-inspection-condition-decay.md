# Stage 02 — Inspection and condition decay — generator

**Verdict: Pass (source-verified).**

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Inspection risk formula is exact | source-verified | infrastructure-assets.ts:424-427 |
| Seeded `machinery` stream `infrastructure:<id>` | source-verified | infrastructure-assets.ts:428-434 |
| Failed draw sets failed stamps, not condition penalty | source-verified | infrastructure-assets.ts:436-447 |
| Passed draw updates lastInspected stamps | source-verified | infrastructure-assets.ts:437-439 |
| Overdue clock does not reset at year boundary | source-verified | infrastructure-service.ts:89-101 `infrastructureOverdueDays` |
| Seed required at tool boundary | source-verified | infrastructure.ts:199-205 |

## Trace

- **Public tool:** `inspect_infrastructure_asset`, domain `operations`, action `inspect_infrastructure`, phase `M/A/E` (infrastructure.ts:187-226). Requires `context.seed`; otherwise `VALIDATION_ERROR` (:199-205).
- **Handler:** reads `assetId`, calls `inspectInfrastructureAsset(state, assetId, context.seed)` (:207-211); returns `INSPECTION_DEFECT` on a failed draw (:214).
- **Engine mutation:** `inspectInfrastructureAsset` (infrastructure-assets.ts:410-461) computes `overdue = infrastructureOverdueDays(state, existing)`, `risk = min(0.95, ((100-condition)/100)*0.3 + overdue*0.002)`, draws `uniform(seed,'machinery',clock.day,'infrastructure:'+assetId,0)`, and on `draw < risk` sets `failed/failedYearIndex/failedDay` only; it always stamps `lastInspectedYearIndex/lastInspectedDay`. `applyInfrastructureServiceDerates` is re-run (:451).
- **Night caller:** condition loss is deliberately applied at Night, not at inspection (`advanceInfrastructureNight`, :1425).
- **Year boundary:** `infrastructureOverdueDays` uses `lastInspectedYearIndex ?? registeredYearIndex ?? clock.yearIndex-1`, so a never-inspected asset accumulates years from its registration stamp (infrastructure-service.ts:93-100). The prior year-boundary reset defect is gone in current source.
- **Observation:** the tool returns `{asset, failed}`; the status tool recomputes `overdueDays` from the same helper (infrastructure.ts:347).

No runtime probe was run; risk arithmetic is source-derived only.
