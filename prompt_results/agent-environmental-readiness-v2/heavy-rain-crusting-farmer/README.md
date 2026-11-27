# Heavy-rain crusting farmer — audit index

Agentic-readiness audit through one narrow lens: heavy rain after planting crusts soil, cuts emergence, and forces replant decisions. Source-first, fixed seed `1`, public tool surface only, no live provider.

## Evidence basis

- **Source-verified**: `engine/{timing-curves,crop-zones,agronomy,weather,soil,observe-alerts,observe-views,crop-operations,phenology}.ts`, `tools/registry/observability.ts`, `tools/registry-work-order-planting.ts`, `tools/registry/work-orders.ts`, `season/manager.ts`, cited `lat.md/` docs.
- **Runtime-probed**: fixed-seed `bun -e` probes for provider tool visibility, daily rain events, `janDayOfYearFromRunDay`, and pure-function behavior. No full season run and no live provider were used; no files outside this folder were written.

## Documents

| File | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation |
| [stage-2-planting-into-a-rain-prone-window.md](stage-2-planting-into-a-rain-prone-window.md) | Planting window |
| [stage-3-heavy-rain-crusting.md](stage-3-heavy-rain-crusting.md) | Heavy-rain crusting |
| [stage-4-population-assessment.md](stage-4-population-assessment.md) | Population / replant trigger |
| [stage-5-replant-execution.md](stage-5-replant-execution.md) | Replant execution |
| [stage-6-stand-recovery-and-yield-effect.md](stage-6-stand-recovery-and-yield-effect.md) | Recovery and yield |
| [stage-7-profit.md](stage-7-profit.md) | Profit |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings |

## Verdict

**The crusting tech tree is live and consequential, but the replant action is inconsistently gated.** Seeded rain events of crusting intensity occur, the calibrated loss curve is consumed by the engine, alerts and `get_replant_advice` surface the trigger, and yield/recovery settle it at harvest. Two material gaps: the field-level `plant` tool rejects a thinned-but-alive stand with `FIELD_OCCUPIED` even though engine settlement accepts `replantRecommended`, and `get_replant_advice` feeds a raw run day into a Jan-day-of-year trigger (≈59-day offset). A full 365-day profit comparison was not run, so profitability is assessed structurally, not numerically.
