# Gate 10 — Repeatable and economical

A second season reaches a terminal state without harness faults; guard paths fail safely; support-cost evidence stays separate from economic viability. Evidence class: **source-verified** plus **committed-artifact** (README/reference figures); no runtime.

## Repeatability

| Claim | Evidence |
|---|---|
| Horizon is fixed and repeatable | `DAYS_PER_CROP_YEAR` 365, `TICKS_PER_CROP_YEAR` 1,460, phases frozen (`core/calendar.ts`); season horizon `SEASON_HORIZON_DAYS` = 365 (`season/manager.ts`) |
| Terminal state is always reachable | `bankruptcyReason` returns a terminal reason from persisted counters; `isBankrupt` gates further mutation; `scoreFarmRun` always returns both bases and one of the published outcomes |
| Multi-year runs are supported | `runDispatcherNoopYears` validates a positive year count and requests `years × 1460` steps, stopping early on bankruptcy (`runner/dispatcher-scripted.ts`); scripted driver accepts `--years` |
| Determinism | seed-addressed RNG (`uniform(seed, stream, day, phase, index)`), canonical JSON hashing; no wall clock in state |
| Guard paths fail safely | spot wraps settlement in try/catch and returns `INVALID_SALE` with unchanged state (`markets-tool-sell-spot.ts:972-978`); dispatcher maps typed rejections to domain codes |

## Guard-path defect

`settle_elevator` accepts `quantityBu` from the caller and only clamps it with `Math.min(lot.quantity, value)` (`logistics.ts:1604-1607`). The provider schema declares `quantityBu: { type: 'number', minimum: 0 }` (`tools/input-schema-fallbacks.ts:1670`), so `0` and fractions such as `0.5` pass boundary validation. They then reach `sellSpotLot`, whose `assertSaleAmounts` requires a positive integer for bushel lots (`markets.ts:1140-1159`), and the escaping `RangeError` is classified by `classifyToolError` as `HARNESS_ERROR` with `harness: true` (`tools/tool-codes.ts`), failing the attempt instead of returning a validation rejection. This is F07-08.

## Support cost vs economic viability

The score breakdown keeps cost and outcome separate: `FarmScoreBreakdown` carries both `opening`/`terminal` NAV bases and `profitCents`, and the committed reference artifact reports the scripted driver as unprofitable on seeds 1–3 (README: −23,045,970 / −27,508,202 / −16,597,981 cents; `docs/reference/scripted-year-baseline.json`, committed-artifact, not re-run). Disposal and refusal costs (2,500–50,000 c per lot, 1,500 c tests, 30,000 c residue fine, 50,000 c/tick waste cap) are bounded operating costs, not score bonuses; no refusal path credits NAV.

## Economical check of the refusal surface

Repeated refusal costs nothing by itself (no posting on refusal: every handler returns the original state), so an agent cannot accumulate fees by retrying a blocked call. Costs attach only to paid actions (dry, test, dispose, fines) and to missed obligations. That is the correct separation of support cost from economic outcome.

## Verdict

Gate 10 passes except for the guard-classification defect above (F07-08). No second-season harness fault is claimed or observed; the no-op and scripted multi-year drivers exist in source, and the committed reference is unprofitable, so economic viability is not asserted.
