# Findings and fixes

Ranked by severity. Evidence classes: source-verified (file:line), committed-artifact, runtime-probed, historical.

## F05-01

- Severity: **Medium**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/info-state.ts:268` `adviceAlerts`; callers `src/farmbench/tools/registry/info-advice.ts:406`, `:763`; missing from `src/farmbench/engine/observe-views.ts:3406-3412`
- Why: The pre-expiry advice warning is only returned inside a `get_advice` reply. The central observation publishes imagery and consultation alerts but not advice alerts, so an agent that stops reading advice never learns its retained advice is about to expire. The warning therefore cannot protect a decision the agent makes from other tools.
- Re-verified: `adviceAlerts` has exactly two callers, both in `info-advice.ts` (`:406`, `:763`); `observe-views.ts:3406` spreads `imageryAlerts` and `:3412` spreads `consultationAlerts` with no advice spread (source-verified).
- Improved fix: In the observation-tail assembly at `observe-views.ts:3406`, add the advice alerts beside the imagery and consultation spreads. Do not spread `AdviceAlert` directly: `AlertObservation` requires `kind` (`observe.ts:1412-1414`) and `AdviceAlert` has none (`info-state.ts:257-266`), so map each to `{ ...alert, kind: 'event' }`. Also consider surfacing already-expired reads: `adviceAlerts` filters through `activeAdviceReads` (`info-state.ts:273`), so an expired advice read disappears silently instead of being flagged as expired (imagery keeps `days < 0` alerts).
- Positive regression scenario: a state with one `AdviceRead` expiring tomorrow must produce an `AdviceAlert` with `kind: 'event'` in `buildObservation`; refreshing via `get_advice` clears it.
- Negative regression scenario: a state with no `adviceReads` must produce no advice alerts and must not throw.

## F05-02

- Severity: **Low**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/imagery.ts:87-92` `imageryExpiry`
- Why: When a legacy order lacks `validUntilYearIndex`, expiry is assumed to fall in `orderedYearIndex`. An order bought near day 360 with a 7–14 day revisit actually expires in the next year, so freshness and the pre-expiry alert are evaluated on the wrong date.
- Re-verified: `imageryExpiry` still returns `infoDate(order.validUntilYearIndex ?? order.orderedYearIndex, order.validUntilDay)` (`imagery.ts:87-92`); new orders always carry the year (`:195-206`) (source-verified). The fix is valid, but see NEW-01: `assertImageryState` (`invariants-extra.ts:1695`) assumes no year wrap, so the wrap case must be fixed in both places.
- Exact fix: When `validUntilYearIndex` is undefined, return `addInfoDays(infoDate(order.orderedYearIndex, order.orderedDay), IMAGERY_PRODUCTS[order.productId].revisitDays)` instead of reusing `orderedYearIndex`.
- Positive regression scenario: order on year 0 day 360 with `revisitDays` 14 → expiry year 1 day 9, alert fires on year 1 day 7.
- Negative regression scenario: an order already carrying `validUntilYearIndex` is unchanged.

## F05-03

- Severity: **Low**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/imagery.ts:349-380` `ImageryAlert`, `imageryAlerts`
- Why: The alert payload carries no `fieldId` or `productId`, and an expired reading is only `severity: 'low'`. An agent must parse the message string to call `order_imagery`, and a fully stale reading looks no more urgent than a benign notice. The filter `days < 0 || days <= IMAGERY_EXPIRY_WARNING_DAYS` is also redundant because negatives already satisfy `<= 2`.
- Re-verified: `ImageryAlert` (`imagery.ts:349-356`) has only id/kind/message/severity/enablingTool/daysToExpiry; `severity` is `low` for `days < 0` and `medium` otherwise (`:376`); the filter at `:368` is redundant as described (source-verified). The severity union already permits `high` (`:353`), so the fix is valid as written.
- Exact fix: Add `readonly fieldId: string; readonly productId: ImageryProductId;` to `ImageryAlert`, populate from `order`, set `severity: days < 0 ? 'high' : 'medium'`, and reduce the filter to `days <= IMAGERY_EXPIRY_WARNING_DAYS`.
- Positive regression scenario: expired order → one alert with `severity: 'high'`, `fieldId`, `productId`, `enablingTool: order_imagery`.
- Negative regression scenario: an order expiring in 5 days → no alert.

## Counts

- Critical: 0
- High: 0
- Medium: 2 (F05-01, NEW-01)
- Low: 2 (F05-02, F05-03)

Correction: the original counts line claimed `Low: 3` while listing F05-02, F05-03 "plus the redundant-filter note folded into F05-03" - a folded note is not a separate finding. The original tally is 1 Medium + 2 Low; this pass adds NEW-01 (Medium).

## New findings (enhancement pass)

## NEW-01 - Medium - Year-end imagery purchase is rejected by its own invariant

- Severity: **Medium**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/imagery.ts:195-206` `orderImagery`; `src/farmbench/engine/state/invariants-extra.ts:1688-1697` `assertImageryState`; enforcement `src/farmbench/runner/dispatcher.ts:1518-1534`
- Why: `orderImagery` computes expiry with `addInfoDays`, which wraps into the next year, so an order placed within `revisitDays` of day 365 stores `validUntilDay` (e.g. 9) smaller than `orderedDay` (e.g. 360). `assertImageryState` rejects exactly that (`order.validUntilDay < order.orderedDay`, `invariants-extra.ts:1695`), and the dispatcher runs invariants after every tool call and converts the failure into a `VALIDATION_ERROR` with `INVARIANT_VIOLATION`. The purchase is therefore impossible in the last 7-14 days of every crop year (window depends on product), and the error blames the agent's call rather than the wrap.
- Exact fix: Compare absolute days in `assertImageryState` using `validUntilYearIndex ?? orderedYearIndex` (year*365 + day >= ordered year*365 + ordered day) and keep the `validUntilDay <= 365` bound. No change is needed in `orderImagery`, which already stores the correct year-aware expiry.
- Positive regression scenario: buying satellite NDVI on day 360 succeeds, persists `validUntilYearIndex: year+1, validUntilDay: 9`, and passes the invariant.
- Negative regression scenario: a mid-year order (ordered day 100, expiry day 114) is still accepted, and a genuinely corrupt order with expiry before purchase is still rejected.

## Enhancement pass summary

- F05-01 - confirmed; fix improved (kind mapping for `AlertObservation`; expired reads noted).
- F05-02 - confirmed; fix valid, with the invariant follow-up in NEW-01.
- F05-03 - confirmed; fix valid.
- Counts - corrected (1 Medium + 2 Low originally, not 3 Low).
- NEW-01 - added (Medium, source-verified).
- README verdict changed Fully functional -> Partially functional because of NEW-01.
- Runtime: not re-probed; no dispatcher probe was authorized.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F05-01 | Medium | OPEN | `adviceAlerts` still has only two callers, `tools/registry/info-advice.ts:406,763`; the observation alert list (`engine/observe-views.ts:3392-3434`) still spreads imagery and consultation alerts but not advice. |
| F05-02 | Low | OPEN | `engine/imagery.ts:87-92` still falls back to `orderedYearIndex` when `validUntilYearIndex` is absent. |
| F05-03 | Low | OPEN | `ImageryAlert` (`engine/imagery.ts:349-356`) still lacks `fieldId`/`productId`, expired readings are still `severity: 'low'` (`:376`), and the filter at `:368` is still redundant. |
| NEW-01 | Medium | OPEN | `engine/state/invariants-extra.ts:1695` still compares day-of-year only (`validUntilDay < orderedDay`), so a year-wrapped order from `imagery.ts:195-206` is still rejected. |
<!-- closure-pass:end -->
