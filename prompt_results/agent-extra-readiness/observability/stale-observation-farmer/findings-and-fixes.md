# Findings and fixes - stale-observation farmer

Ranked Critical / High / Medium / Low. Evidence class in brackets. No finding is invented; each cites a file/symbol with its live-caller chain or a source arithmetic proof.

## F-09-01 - Retained imagery orders are never pruned, so refresh dead-ends at the cap

- **Severity**: High
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/imagery.ts#orderImagery` (`:153-156`), `MAX_IMAGERY_ORDERS` (`:52`), append at `:238`
- **Why**: `orderImagery` rejects a new order once `orders.length >= MAX_IMAGERY_ORDERS` (12). No code path removes expired orders (grep for `imagery` shows only append and invariant validation). After twelve lifetime purchases - roughly six months at the 14-day satellite cadence - an agent that follows `imageryAlerts` (`imagery.ts:364-379`, which always names `order_imagery`) gets `RECORD_CAP_EXCEEDED` forever. The stale-observation loop can no longer refresh, so the lens fails for the rest of the season.
- **Fix**: Before the cap check, prune orders that are fully expired and not referenced elsewhere, e.g. `const orders = (state.extendedSystems?.imagery?.orders ?? []).filter(o => imageryFresh(o, current) || imageryDaysToExpiry(o, current) >= -1);` and persist the pruned list. Alternatively raise/rotate the cap with a documented retention rule. Keep `MAX_IMAGERY_ORDERS` as the bound on *live* orders.
- **Regression scenario**:
  - Positive: with 12 expired orders, a new `order_imagery` succeeds and the oldest expired order is dropped; `assertImageryState` still passes.
  - Negative: with 12 *fresh* orders, `order_imagery` still returns `RECORD_CAP_EXCEEDED` (the cap is not silently bypassed).

## F-09-02 - `imageryExpiry` falls back to the order year, misdating cross-year validity

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/imagery.ts#imageryExpiry` (`:87-92`), `validUntilYearIndex?` (`:77-78`), consumers `imageryFresh` (`:95-101`), `imageryDaysToExpiry` (`:104-109`), `imageryAlerts` (`:364`)
- **Why**: `validUntilYearIndex` is optional and the fallback uses `orderedYearIndex`. For an order placed near year end whose revisit crosses into the next year, a record without the field reports an expiry in the past year, so the reading looks stale (or expires early) even though it is valid. New orders set the field (`:206`), so only persisted/legacy snapshots are affected - but they silently change the agent's staleness signal.
- **Fix**: Make `validUntilYearIndex` required on newly written orders and migrate old records by recomputing `imageryExpiry` from `orderedYearIndex/orderedDay + revisitDays`; or store a single absolute expiry day and derive the date. Do not fall back to the order year for a revisit that can cross it.
- **Regression scenario**:
  - Positive: order on year 0 day 360 with a 14-day revisit reports expiry year 1 day 9 and stays fresh on year 0 day 365.
  - Negative: an order with a malformed expiry still fails the invariant rather than being clamped to "fresh".

## F-09-03 - Stale readings are ranked lower than expiring readings

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/imagery.ts#imageryAlerts` (`:376`)
- **Why**: `severity: days < 0 ? 'low' : 'medium'`. A reading that is already stale (and cannot drive a prescription) is labelled less urgent than one that expires tomorrow. A text-only agent that sorts by severity can act on the wrong one.
- **Fix**: Use `days < 0 ? 'high' : 'medium'` (or at least `medium` for both, with the stale one first in ordering).
- **Regression scenario**:
  - Positive: a stale order emits `severity: 'high'` and sorts ahead of a 1-day-to-expiry order.
  - Negative: a reading 3 days from expiry still emits no alert.

## F-09-04 - Fresh readings have no apply hint; alerts only mention the refresh tool

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/imagery.ts#ImageryAlert` (`:348-356`), `imageryAlerts` (`:377`); `apply_imagery_prescription` (`registry/imagery.ts:57`)
- **Why**: Alerts and rejections name `order_imagery`, but nothing names `apply_imagery_prescription` once a fresh reading is available. The agent must discover the second half of the loop from the tool list. Not a broken reference, a discoverability gap.
- **Fix**: In `get_imagery_status`, add per-order `nextTool: 'apply_imagery_prescription'` when `fresh && !applied`, and name it in the status `enablingTool` list.
- **Regression scenario**:
  - Positive: a fresh unapplied order reports `nextTool: 'apply_imagery_prescription'`.
  - Negative: a stale order reports `nextTool: 'order_imagery'` instead.

## Verified - not a defect

- `imageryAlerts` fires *before* expiry, not only after (`imagery.ts:368`); the suspected "too late" seam is absent.
- `infoNotExpired` is inclusive and shared; `offsetInfoDays` has a live caller (`info-advice.ts:611`).
- `sensorNoiseMultiplier` reaches installed sensors and imagery confidence (`imagery.ts:171-194`).
