# Stage 4 — Timing (nitrogen-MRTN steward farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Partially functional.**

Fall-anhydrous blocks, wet-spring retention, split-N efficacy, incorporation and top-dress cutoffs are source-present; nitrate-credit decay is not wired (V29-01).

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| Fall anhydrous | `nutrient-timing.ts#fallAnhydrousAllowed:19` | source-verified |
| Wet-spring retention | `nutrient-timing.ts#wetSpringRetention:32/#wetSpringRetentionFromHistory:88` | source-verified |
| Nitrate-credit decay | `nutrient-timing.ts#nitrateCreditDecay:126` (no caller) | source-verified |
| Split-N efficacy | `nutrient-timing.ts#splitNitrogenEfficacy:206` | source-verified |
| Uptake demand | `nutrient-demand.ts#cropUptakeShapes/#cumulativeBetaUptake/#betaUptakePeak` | source-verified |
| Revalidation on activation | `registry-work-order-activation.ts#activateOperationWorkOrder` | source-verified |

## Complete trace

- **Public tool/action & schema:** timing is expressed as accepted arguments on `fertilise_field` (M/A/E); rejected orders do not mutate soil/inventory.
- **Registration & availability:** `field-work.ts#fieldWorkToolEntries`, M/A/E.
- **Handler:** timing helpers are consumed by the fertilizer work-order builder (`registry-work-orders.ts:1113`) and recommendation math; queued orders revalidate when activated.
- **Engine mutation:** persisted application records carry timing at completion; no soil mutation on rejection.
- **Scheduler/Night caller:** completion/night apply retained N; `wetSpringRetentionFromHistory` has a live recommendation caller.
- **Persisted state/invariants:** application records persist; mass balance checked.
- **Observation/alert:** timing blocks surfaced in status/observations.
- **Ledger/NAV settlement:** cost posts on execution only.
- **Exact source symbols:** `nutrient-timing.ts#fallAnhydrousAllowed/#wetSpringRetention/#nitrateCreditDecay/#splitNitrogenEfficacy`, `registry-work-orders.ts`.

**Finding:** V29-01 (Medium) — decay helper advertised but never invoked; nitrate credit does not decay with elapsed time in the live path.
