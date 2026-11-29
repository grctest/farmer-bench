# Findings and fixes — weather-livestock-sale-logistics farmer (re-run against current source)

Severity-ranked against working tree `b170effb`. Every claim is `source-verified` by direct read unless additionally labeled `runtime-probed` or `committed-artifact`. **A finding is listed as open only if it still reproduces against current source; resolved items are moved to the table at the bottom.**

**Verdict:** Weather-driven misses, discounts, forced rescheduling and sale settlement are live; forward pickup risk is now published. 3 low/medium findings remain, all in read-tool consistency and actionability; two prior high/medium items resolved.

## Open findings (3)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F1 | **MEDIUM** | Two observation projections disagree on dump share, predation band and drought factor | [source-verified] | `tools/registry/foundation.ts:518-533; engine/observe-views.ts:1972,1980,1990` |
| F2 | **LOW** | No pre-emptive reschedule action for a forecast-risky pickup | [source-verified] | `engine/livestock.ts:612-665` |
| F3 | **LOW** | Validation errors hide the failing field path on sale/adjacent tools | [source-verified] | `tools/registry/disaster-aid.ts:157-162 (adjacent pattern)` |

### F1 — MEDIUM — Two observation projections disagree on dump share, predation band and drought factor

`get_herd_status` duplicates fields that `buildObservation` derives: binary `dumpShare` (`:518-521`) vs graded (`:1972`); event-count `predationRiskBand` (`:525-530`) vs risk-based (`:1980`); regime-only `droughtForageFactor` (`:531-533`) vs `droughtActiveForState` (`:1990`). The same farm can report contradictory states to a native tool caller.

**Fix:** Make `foundation.ts` call the `observe-views.ts` helpers (or one shared projection module).

### F2 — LOW — No pre-emptive reschedule action for a forecast-risky pickup

A due processing item is only rescheduled after a miss (`:647-664`), so an agent that sees `processorPickupRisk = 'high'` cannot move it before the risk lands. No `reschedule_processing` tool exists `[source-verified]`.

**Fix:** Add `manage_scheduled action=reschedule_processing` with a bounded fee and one-move-per-item cap.

### F3 — LOW — Validation errors hide the failing field path on sale/adjacent tools

Catches such as `disaster-aid.ts:157-162` collapse `RangeError`s to generic `VALIDATION_ERROR` with only `errorMessage`; weight/channel/quantity rejections on the sale path share that pattern.

**Fix:** Echo the failing argument name in `data.field`.

## Previously reported — re-verified status

| Prior item | Current status | Evidence |
|---|---|---|
| No forward-looking pickup risk — HIGH | RESOLVED — `foundation.ts:243-262` computes risk from a `dailyWeather` forecast of the next due pickup, mirroring `livestock-health.ts` thresholds. | [source-verified] |
| `processorPickupRisk` historical, mislabeled — MEDIUM | RESOLVED — replaced by the forward signal; `pickupMisses` retained as a separate count (`foundation.ts:429`). | [source-verified] |
| Sale counterfactual present | RESOLVED — lens at `lifecycle-drivers-environmental.ts:997`, present in committed reference. | [committed-artifact] + [source-verified] |

## Working mechanics (no fix needed)

- Weather-to-miss wiring (`livestock.ts:609-639` -> `livestock-health.ts:292#processorPickupOutcome`).
- Forced misses and graded discounts (`livestock-health.ts:292-357`).
- +3-day reschedule and reduced receivable (`livestock.ts:643-664`).
- Ledger settlement of the reduced amount and `sellLivestockProduct` with catalog-controlled prices.
- Sale args expressible in generated schemas (`input-schema-fallbacks.ts`).
