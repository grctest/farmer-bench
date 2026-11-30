# Findings and fixes — weather-livestock-sale-logistics farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence is `[source-verified]` by direct read unless labeled `[committed-artifact]`. A finding stays open only if it still reproduces in current source; closed items are moved to `## Resolved since the prior audit`.

**Verdict:** Weather-driven misses, discounts, forced rescheduling and sale settlement remain live; forward pickup risk is published. Three findings remain (1 medium, 2 low), all in read-tool consistency and actionability. Two prior high/medium items resolved.

## Open findings (3)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F1 | MEDIUM | Two observation projections disagree on dump share, predation band and drought factor | `[source-verified]` | `tools/registry/foundation.ts:518-533`; `engine/observe-views.ts:1972,1980,1990` |
| F2 | LOW | No pre-emptive reschedule action for a forecast-risky pickup | `[source-verified]` | `engine/livestock.ts` processing-item reschedule |
| F3 | LOW | Validation errors hide the failing field path on sale/adjacent tools | `[source-verified]` | `tools/registry/disaster-aid.ts:157-162` (adjacent pattern) |

### F1 — MEDIUM — Divergent observation projections

`get_herd_status` duplicates fields `buildObservation` derives: binary `dumpShare` vs graded, event-count `predationRiskBand` vs risk-based, and regime-only `droughtForageFactor` vs `droughtActiveForState`. The same farm can report contradictory states to a native tool caller.
**Fix:** make `foundation.ts` call the `observe-views.ts` helpers (or one shared projection module).
**Regression scenarios:** positive — status and observation agree for a warm tank, a low-risk herd and a declared drought; negative — the two surfaces disagree on the same state.

### F2 — LOW — No pre-emptive reschedule

A due processing item is only rescheduled after a miss, so an agent that sees `processorPickupRisk = 'high'` cannot move it before the risk lands. No `reschedule_processing` tool exists.
**Fix:** add `manage_scheduled action=reschedule_processing` with a bounded fee and one-move-per-item cap.
**Regression scenarios:** positive — the agent moves a pickup before a forecast storm and avoids the discount; negative — the only reschedule happens after the miss.

### F3 — LOW — Validation errors hide the field path

Catches such as `disaster-aid.ts:157-162` collapse `RangeError`s to generic `VALIDATION_ERROR` with only `errorMessage`; weight/channel/quantity rejections on the sale path share the pattern.
**Fix:** echo the failing argument name in `data.field`.
**Regression scenarios:** positive — a bad weight returns `data.field = 'weightLbs'`; negative — the agent gets only a generic message.

## Resolved since the prior audit

| Prior item | Current status | Closing current symbol |
|---|---|---|
| No forward-looking pickup risk — HIGH | RESOLVED `[source-verified]` | `foundation.ts:243-262` forecasts the next due pickup from `dailyWeather`, mirroring `livestock-health.ts` thresholds |
| `processorPickupRisk` historical, mislabeled — MEDIUM | RESOLVED `[source-verified]` | replaced by the forward signal; `pickupMisses` retained as a separate count (`foundation.ts:429`) |
| Sale counterfactual | RESOLVED `[committed-artifact]` + `[source-verified]` | lens at `lifecycle-drivers-environmental.ts:997` |

## Evidence chain (no fix needed)

Weather-to-miss wiring (`livestock.ts` → `livestock-health.ts#processorPickupOutcome`); forced misses and graded discounts; +3-day reschedule with reduced receivable; ledger settlement through `sellLivestockProduct` with catalog-controlled prices; sale args expressible in generated schemas (`input-schema-fallbacks.ts`). No live provider or full suite was run.
