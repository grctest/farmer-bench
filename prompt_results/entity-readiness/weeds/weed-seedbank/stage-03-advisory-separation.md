# Stage 3 — Advisory separation

**Question.** Is `projectWeedSeedbank` a multi-season advisory wrapper whose only callers are status/advisory readers (`observe-alerts.ts`, `tools/registry/observability.ts`), never settlement?

**Gate verdict: Pass** (source-verified). The projection is advisory and is explicitly excluded from settlement. It is not credited as settlement anywhere.

## Evidence matrix

| Gate | Evidence | Source | Evidence class |
| --- | --- | --- | --- |
| `projectWeedSeedbank` is a projection wrapper | Loops `seasons`, applying `escapesPerSeason` escape events (`escaped: true, controlled: false`) and `controlsPerSeason` control events (`escaped: false, controlled: true`) through `advanceWeedSeedbank`, returning rounded end-of-season values. Pure function, no state write. | `src/farmbench/engine/soil.ts:1287–1332` | source-verified |
| Only read by status/advisory readers | Callers: `weedRiskView` (observability.ts:497), `weedManagementAlerts` (observe-alerts.ts:2876), field observation view (observe-views.ts:5512), plus the authority map declaration. No engine tick, work-order completion, ledger or scoring caller. | `src/farmbench/tools/registry/observability.ts:497`; `src/farmbench/engine/observe-alerts.ts:2876`; `src/farmbench/engine/observe-views.ts:5512` | source-verified |
| Explicitly advisory in the public surface | `weedRiskView` returns `advisory: true` and its description says "weedRisk is advisory only … never a settlement". Observation `weed_projection` ids are tagged advisory. | `src/farmbench/tools/registry/observability.ts:441–503, 516`; `src/farmbench/engine/observe-alerts.ts:2855–2925` | source-verified |
| Settlement excludes projections | `settlementBasis` lists `weed_projection` ids as excluded from settlement and asserts no projection is a persisted deadline. | `src/farmbench/engine/observe.ts:3972, 5940` | source-verified |
| No projection feeds cash/NAV/score | No ledger, scoring or work-order path reads `projectWeedSeedbank`; only the persisted `field.weedSeedbank` feeds the yield term (`soilMemoryYieldFactor`). | `src/farmbench/engine/yield.ts:384–393`; `src/farmbench/engine/agronomy.ts:1869` | source-verified |
| Projection assumptions | `weedRiskView` and observation pass `seasons: 3, escapesPerSeason: 1, controlsPerSeason: 0`; `weedManagementAlerts` calls `projectWeedSeedbank({ initial, seasons: 1 })`, which defaults to `escapesPerSeason: 1, controlsPerSeason: 1`. | `src/farmbench/tools/registry/observability.ts:497`; `src/farmbench/engine/observe-views.ts:5512`; `src/farmbench/engine/observe-alerts.ts:2876` | source-verified |

## Trace

| Layer | Trace | Symbol / file | Evidence class |
| --- | --- | --- | --- |
| Public tool / action | `get_field_status` (observe, `*`) and the field observation view; alert emitted via `weed_projection` (advisory) | `src/farmbench/tools/registry/observability.ts:441–503`; `src/farmbench/engine/observe-alerts.ts:2876` | source-verified |
| Registration / availability | Part of the two reader tools only. | `src/farmbench/tools/registry.ts` | source-verified |
| Handler | Computes the projection inline from the persisted `seedbank`; no input argument can override it. | `src/farmbench/tools/registry/observability.ts:441–503` | source-verified |
| Engine mutation | None — pure function. | `src/farmbench/engine/soil.ts:1287` | source-verified |
| Scheduler / Night caller | None. | — | source-verified |
| Persisted state / invariants | Nothing persisted. | `src/farmbench/engine/observe.ts:5940` | source-verified |
| Observation / alert | `weedRisk.projection`, field observation `weedRisk.projection`, `weed_projection` advisory alert. | `src/farmbench/engine/observe-views.ts:5470–5595`; `src/farmbench/engine/observe-alerts.ts:2855–2925` | source-verified |
| Ledger / NAV settlement | None; explicitly excluded in `settlementBasis`. | `src/farmbench/engine/observe.ts:3972, 5940` | source-verified |

## Findings in this stage

- **WD-06 (Low, advisory consistency)** — `weedManagementAlerts` projects one season with the default `controlsPerSeason: 1`, while `weedRiskView` and the observation view project three seasons with `controlsPerSeason: 0`. Same field, same moment, different next-season numbers. It stays advisory (so not a settlement defect), but it is a material agent-friction inconsistency.
- Documentation correction (recorded in [verification.md](verification.md#6-documentation-correction)): the brief places this reader on `get_storage_status`; current source reads it on `get_field_status`, `observe-alerts.ts` and `observe-views.ts`. `get_storage_status` has no weed view.
