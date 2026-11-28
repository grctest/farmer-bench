# Findings and fixes — weather-livestock-sale-logistics farmer (re-run)

Severity-ranked, current source at commit `b22a8a34`. Claims are `source-verified` by direct read; the committed counterfactual is additionally `committed-artifact`. **No runtime probe re-executed**; no live model provider invoked.

## Open findings (3)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F1 | **MEDIUM** | Two observation projections disagree on dump share, predation band and drought factor | `source-verified` | `tools/registry/foundation.ts:518-533` vs `engine/observe-views.ts:2241,2249,2260` |
| F2 | LOW | No pre-emptive reschedule action for a forecast-risky pickup | `source-verified` | `engine/livestock.ts:616-668` |
| F3 | LOW | Validation errors hide the failing field path on sale/adjacent tools | `source-verified` | `tools/registry/disaster-aid.ts:157-162` (adjacent pattern) |

### F1 — MEDIUM — divergent observation projections

`get_herd_status` duplicates fields that `buildObservation` derives:

- `dumpShare` binary (`foundation.ts:518-521`) vs graded (`observe-views.ts:2241`).
- `predationRiskBand` event-count (`foundation.ts:525-530`) vs `nightlyRiskPct` (`observe-views.ts:2249-2254`).
- `droughtForageFactor` regime-only (`foundation.ts:531-533`) vs `droughtActiveForState` (`observe-views.ts:2260`).

**Fix:** make `foundation.ts` call the `observe-views.ts` helpers (or a shared projection module) so all read tools report one state.

### F2 — LOW — no pre-emptive reschedule

A due processing item can only be moved after a miss (`livestock.ts:647-664`), so an agent that sees `processorPickupRisk = 'high'` cannot act on it.
**Fix:** add `manage_scheduled action=reschedule_processing` with a bounded fee and one-move-per-item cap.

### F3 — LOW — opaque validation on sale/adjacent tools

Catches such as `disaster-aid.ts:157-162` collapse `RangeError`s to generic `VALIDATION_ERROR` with only `errorMessage`. Weight/channel/quantity rejections on the sale path suffer the same pattern.
**Fix:** echo the failing argument name in `data.field`.

## Previously reported, now fixed

| Prior finding | Current status | Evidence |
|---|---|---|
| No forward-looking pickup risk — HIGH | **RESOLVED.** `foundation.ts:243-262` computes risk from `dailyWeather` forecast of the next due pickup, mirroring `livestock-health.ts:309-320` thresholds. | `source-verified` |
| `processorPickupRisk` historical, mislabeled — MEDIUM | **RESOLVED.** Replaced by the forward signal; `pickupMisses` kept as a separate count (`foundation.ts:429`). | `source-verified` |

## Working mechanics (no fix needed)

Weather→miss wiring (`livestock.ts:609,631-639` → `livestock-health.ts#processorPickupOutcome`); forced misses and graded discounts (`livestock-health.ts:309-357`); +3-day reschedule and reduced receivable (`livestock.ts:643-664`); ledger settlement of reduced amount (`market-system.ts`); `sellLivestockProduct` exposed with catalog-controlled prices (`registry-livestock-sales.ts:356`, `markets.ts:773`); sale args expressible in generated schemas (`input-schema-fallbacks.ts:655-697,881-896`).
