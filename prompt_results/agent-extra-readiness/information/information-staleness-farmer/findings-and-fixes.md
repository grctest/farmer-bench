# Findings and fixes

Ranked by severity. Evidence classes: source-verified (file:line), committed-artifact, runtime-probed, historical.

## F05-01

- Severity: **Medium**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/info-state.ts:268` `adviceAlerts`; callers `src/farmbench/tools/registry/info-advice.ts:406`, `:763`; missing from `src/farmbench/engine/observe-views.ts:3406-3412`
- Why: The pre-expiry advice warning is only returned inside a `get_advice` reply. The central observation publishes imagery and consultation alerts but not advice alerts, so an agent that stops reading advice never learns its retained advice is about to expire. The warning therefore cannot protect a decision the agent makes from other tools.
- Exact fix: In the observation-tail assembly at `observe-views.ts:3406`, add `...adviceAlerts(state.extendedSystems?.infoNetwork?.adviceReads, infoDate(state.clock.yearIndex, state.clock.day))` beside the imagery and consultation spreads. Keep `enablingTool: get_advice`.
- Positive regression scenario: a state with one `AdviceRead` expiring tomorrow must produce an `AdviceAlert` in `buildObservation`; refreshing via `get_advice` clears it.
- Negative regression scenario: a state with no `adviceReads` must produce no advice alerts and must not throw.

## F05-02

- Severity: **Low**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/imagery.ts:87-92` `imageryExpiry`
- Why: When a legacy order lacks `validUntilYearIndex`, expiry is assumed to fall in `orderedYearIndex`. An order bought near day 360 with a 7–14 day revisit actually expires in the next year, so freshness and the pre-expiry alert are evaluated on the wrong date.
- Exact fix: When `validUntilYearIndex` is undefined, return `addInfoDays(infoDate(order.orderedYearIndex, order.orderedDay), IMAGERY_PRODUCTS[order.productId].revisitDays)` instead of reusing `orderedYearIndex`.
- Positive regression scenario: order on year 0 day 360 with `revisitDays` 14 → expiry year 1 day 9, alert fires on year 1 day 7.
- Negative regression scenario: an order already carrying `validUntilYearIndex` is unchanged.

## F05-03

- Severity: **Low**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/imagery.ts:349-380` `ImageryAlert`, `imageryAlerts`
- Why: The alert payload carries no `fieldId` or `productId`, and an expired reading is only `severity: 'low'`. An agent must parse the message string to call `order_imagery`, and a fully stale reading looks no more urgent than a benign notice. The filter `days < 0 || days <= IMAGERY_EXPIRY_WARNING_DAYS` is also redundant because negatives already satisfy `<= 2`.
- Exact fix: Add `readonly fieldId: string; readonly productId: ImageryProductId;` to `ImageryAlert`, populate from `order`, set `severity: days < 0 ? 'high' : 'medium'`, and reduce the filter to `days <= IMAGERY_EXPIRY_WARNING_DAYS`.
- Positive regression scenario: expired order → one alert with `severity: 'high'`, `fieldId`, `productId`, `enablingTool: order_imagery`.
- Negative regression scenario: an order expiring in 5 days → no alert.

## Counts

- Critical: 0
- High: 0
- Medium: 1 (F05-01)
- Low: 3 (F05-02, F05-03, plus the redundant-filter note folded into F05-03)
