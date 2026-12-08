# Findings and fixes - stale-observation farmer

Ranked Critical / High / Medium / Low. Evidence class in brackets. No finding is invented; each cites a file/symbol with its live-caller chain or a source arithmetic proof.

## F-09-01 - Retained imagery orders are never pruned, so refresh dead-ends at the cap

- **Severity**: High
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/imagery.ts#orderImagery` (`:153-156`), `MAX_IMAGERY_ORDERS` (`:52`), append at `:238`
- **Re-verified**: `src/farmbench/engine/imagery.ts:52,153-156,238`; no removal path in any `.ts` file matching `imagery` (only append, reads and `assertImageryState`). A second blocked consumer is `ecosystemImageryEvidence` (`src/farmbench/engine/ecosystem-markets.ts:344-356`), which needs a current-year unexpired order for a field claim (source-verified).
- **Why**: `orderImagery` rejects a new order once `orders.length >= MAX_IMAGERY_ORDERS` (12). No code path removes expired orders (grep for `imagery` shows only append and invariant validation). After twelve lifetime purchases - roughly six months at the 14-day satellite cadence - an agent that follows `imageryAlerts` (`imagery.ts:364-379`, which always names `order_imagery`) gets `RECORD_CAP_EXCEEDED` forever. The stale-observation loop can no longer refresh, so the lens fails for the rest of the season.
- **Fix**: Before the cap check, prune orders that are fully expired and not referenced elsewhere, e.g. `const orders = (state.extendedSystems?.imagery?.orders ?? []).filter(o => imageryFresh(o, current) || imageryDaysToExpiry(o, current) >= -1);` and persist the pruned list. Alternatively raise/rotate the cap with a documented retention rule. Keep `MAX_IMAGERY_ORDERS` as the bound on *live* orders.
- **Improved fix:** The pruning direction is right, but the order id is `IMG-${fieldId}-${year}-${day}-${orders.length + 1}` (`imagery.ts:200`), so pruning *reduces* `orders.length` and the next order can reuse a suffix already held by a retained order - `assertImageryState`'s duplicate-id check (`invariants-extra.ts:1689-1690,1708`) would then reject the state. Prune first, then derive the suffix from a monotonic sequence (e.g. `max(existing suffix) + 1`, or a persisted `nextOrderSeq`), or include the expiry in the id. Also prune in the same place that enforces the cap so the two cannot diverge, and add the cross-year comparison from NEW-01 at the same time.
- **Regression scenario**:
  - Positive: with 12 expired orders, a new `order_imagery` succeeds and the oldest expired order is dropped; `assertImageryState` still passes.
  - Negative: with 12 *fresh* orders, `order_imagery` still returns `RECORD_CAP_EXCEEDED` (the cap is not silently bypassed).
  - Added: after pruning a prefix of 12 orders to 7, order again and assert all `order.id` values remain unique (guards the id-reuse regression above).

## F-09-02 (Medium -> Low) - `imageryExpiry` falls back to the order year, misdating cross-year validity

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/imagery.ts#imageryExpiry` (`:87-92`), `validUntilYearIndex?` (`:77-78`), consumers `imageryFresh` (`:95-101`), `imageryDaysToExpiry` (`:104-109`), `imageryAlerts` (`:364`)
- **Why**: `validUntilYearIndex` is optional and the fallback uses `orderedYearIndex`. For an order placed near year end whose revisit crosses into the next year, a record without the field reports an expiry in the past year, so the reading looks stale (or expires early) even though it is valid. New orders set the field (`:206`), so only persisted/legacy snapshots are affected - but they silently change the agent's staleness signal.
- **Re-verified / re-graded (Low):** the fallback code is still present (`imagery.ts:87-92`), but the described "silent misdating" population cannot exist in validated state: `assertImageryState` rejects any order with `validUntilDay < orderedDay` (`invariants-extra.ts:1695`), and snapshots re-run the invariants on load (`snapshot-storage.ts:344`), so a cross-year legacy record fails loudly with `INVALID_PERSISTED_DATA` instead of being misread. The live defect in this area is that rejection itself (NEW-01); this finding is downgraded to a latent schema-optionality hazard.
- **Fix**: Make `validUntilYearIndex` required on newly written orders and migrate old records by recomputing `imageryExpiry` from `orderedYearIndex/orderedDay + revisitDays`; or store a single absolute expiry day and derive the date. Do not fall back to the order year for a revisit that can cross it.
- **Fix assessment: Needs improvement.** The migration cannot be applied before NEW-01 is fixed, because the invariant currently rejects the very cross-year records this fix wants to preserve. Fix `assertImageryState` first, then make the field required (or drop it in favour of one absolute expiry representation).
- **Regression scenario**:
  - Positive: order on year 0 day 360 with a 14-day revisit reports expiry year 1 day 9 and stays fresh on year 0 day 365.
  - Negative: an order with a malformed expiry still fails the invariant rather than being clamped to "fresh".

## F-09-03 - Stale readings are ranked lower than expiring readings

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/imagery.ts#imageryAlerts` (`:376`)
- **Re-verified**: `src/farmbench/engine/imagery.ts:376` is exactly `severity: days < 0 ? ('low' as const) : ('medium' as const)` (source-verified). The alert predicate at `:368` also admits `days === 0` (expires today) as "expiring".
- **Why**: `severity: days < 0 ? 'low' : 'medium'`. A reading that is already stale (and cannot drive a prescription) is labelled less urgent than one that expires tomorrow. A text-only agent that sorts by severity can act on the wrong one.
- **Fix**: Use `days < 0 ? 'high' : 'medium'` (or at least `medium` for both, with the stale one first in ordering).
- **Regression scenario**:
  - Positive: a stale order emits `severity: 'high'` and sorts ahead of a 1-day-to-expiry order.
  - Negative: a reading 3 days from expiry still emits no alert.

## F-09-04 - Fresh readings have no apply hint; alerts only mention the refresh tool

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/imagery.ts#ImageryAlert` (`:348-356`), `imageryAlerts` (`:377`); `apply_imagery_prescription` (`registry/imagery.ts:57`)
- **Re-verified**: `src/farmbench/engine/imagery.ts:354,377` and `src/farmbench/tools/registry/imagery.ts:57,98`; a grep for `apply_imagery_prescription` finds only its own registry definition, so no alert, rejection or status field ever names the apply tool (source-verified). The companion surface defect - the handler discarding engine failure data - is NEW-02.
- **Why**: Alerts and rejections name `order_imagery`, but nothing names `apply_imagery_prescription` once a fresh reading is available. The agent must discover the second half of the loop from the tool list. Not a broken reference, a discoverability gap.
- **Fix**: In `get_imagery_status`, add per-order `nextTool: 'apply_imagery_prescription'` when `fresh && !applied`, and name it in the status `enablingTool` list.
- **Regression scenario**:
  - Positive: a fresh unapplied order reports `nextTool: 'apply_imagery_prescription'`.
  - Negative: a stale order reports `nextTool: 'order_imagery'` instead.

## Verified - not a defect

- `imageryAlerts` fires *before* expiry, not only after (`imagery.ts:368`); the suspected "too late" seam is absent.
- `infoNotExpired` is inclusive and shared; `offsetInfoDays` has a live caller (`info-advice.ts:611`).
- `sensorNoiseMultiplier` reaches installed sensors and imagery confidence (`imagery.ts:171-194`).

## New findings (enhancement pass)

### NEW-01 - Year-end imagery orders are rejected by `assertImageryState` after the expiry wraps

- **Severity**: Medium (High if the season routinely ends with active refresh pressure - the rejection is deterministic, but it is a clean rejection, not corruption)
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/engine/imagery.ts#orderImagery` (`:195-206`), `src/farmbench/engine/state/invariants-extra.ts#assertImageryState` (`:1695`), enforcement `src/farmbench/runner/dispatcher.ts` (`:1518-1534`), snapshot load `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` (`:343-349`)
- **Why**: `addInfoDays` wraps into the next year (`info-state.ts:307-316`), so an order placed within `revisitDays` of day 365 stores e.g. `orderedDay = 360`, `validUntilDay = 9`, `validUntilYearIndex = 1`. `assertImageryState` compares only day-of-year: `order.validUntilDay < order.orderedDay` (`invariants-extra.ts:1695`) throws. The dispatcher catches it and returns `VALIDATION_ERROR` with `reason: 'INVARIANT_VIOLATION'` (`dispatcher.ts:1518-1534`), so `order_imagery` is impossible for the last 7-14 days of every crop year (window depends on the product) and the error blames the agent's call. A persisted cross-year order (legacy or written by another path) fails to load as `INVALID_PERSISTED_DATA` (`snapshot-storage.ts:343-349`). Same root cause as `information-staleness-farmer#NEW-01` (Medium); this report is the second independent reproduction.
- **Fix**: In `assertImageryState`, compare absolute days, `(order.validUntilYearIndex ?? order.orderedYearIndex) * 365 + order.validUntilDay >= order.orderedYearIndex * 365 + order.orderedDay`, keep the `validUntilDay` 1..365 bound, and validate `validUntilYearIndex >= orderedYearIndex` when present. Do not weaken the duplicate-id or value-band checks.
- **Regression scenario**:
  - Positive: an order on year 0 day 360 with a 14-day revisit passes the invariant, reports expiry year 1 day 9, and stays fresh through year 0 day 365.
  - Negative: an order whose absolute expiry precedes its order date (or `validUntilDay > 365`) is still rejected.

### NEW-02 - `apply_imagery_prescription` drops the engine's enabling tool, reason and args on every failure

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/registry/imagery.ts` (`:63-69`); engine data at `src/farmbench/engine/imagery.ts` (`:275-283`, `:292-303`); data pass-through `src/farmbench/runner/dispatcher.ts` (`:968-975`, `:1538`)
- **Why**: The engine returns `PRECONDITION_FAILED` with `enablingTool: 'order_imagery'` and a reason, and `NO_MANAGEMENT_ZONES` with `enablingTool: 'soil_test'` plus `args: { samplingMode: 'precision_grid' }`. The registry handler discards `result.data` and returns only `{ orderId }`, so the public tool surface never delivers the recovery hint the engine computed. This contradicts stage-5's engine-level "Pass" rows: the values exist in `imagery.ts`, but not in what the agent receives.
- **Fix**: Spread the engine data into the failure payload, `data: { orderId, ...(result.data ?? {}) }`, or return a typed failure envelope that preserves `enablingTool`, `args` and `reason`. Add a registry test asserting the stale-order and no-zone rejections expose those fields.
- **Regression scenario**:
  - Positive: applying an expired order returns `PRECONDITION_FAILED` with `enablingTool: 'order_imagery'`; applying on a zone-less field returns `enablingTool: 'soil_test'` and `args.samplingMode: 'precision_grid'`.
  - Negative: an unknown order id still returns `UNKNOWN_ID` with `orderId` and no invented enabling tool.

### NEW-03 - `get_imagery_status.stale` counts expiring readings as stale

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/tools/registry/imagery.ts` (`:97`), `src/farmbench/engine/imagery.ts#imageryAlerts` (`:367-368`)
- **Why**: `stale: imageryAlerts(state).length` reuses an alert list that fires at `days <= IMAGERY_EXPIRY_WARNING_DAYS` (2), including readings that are still fresh (`days` 2, 1 or 0). An agent reading `stale: 1` can wrongly conclude a reading is unusable, while an actually-stale reading is indistinguishable from one expiring tomorrow.
- **Fix**: Count only expired orders for `stale`, and expose the warning band separately, e.g. `stale: orders.filter(o => imageryDaysToExpiry(o, today) < 0).length` plus `expiringSoon: imageryAlerts(state).filter(a => a.daysToExpiry >= 0).length`.
- **Regression scenario**:
  - Positive: one order expiring tomorrow reports `stale: 0`, `expiringSoon: 1`; one expired order reports `stale: 1`.
  - Negative: with no orders both counts are 0 and the payload is otherwise unchanged.

## Enhancement pass summary

| Finding | Original | Disposition |
| --- | --- | --- |
| F-09-01 | High | Confirmed (scope extended: ecosystem evidence consumer); fix improved (id reuse after pruning) |
| F-09-02 | Medium | Corrected -> Low (unreachable misdating; invariant rejects the record) |
| F-09-03 | Low | Confirmed |
| F-09-04 | Low | Confirmed |
| NEW-01 | - | New, Medium (canonical duplicate of information-staleness-farmer#NEW-01) |
| NEW-02 | - | New, Medium |
| NEW-03 | - | New, Low |

Counts: 3 confirmed / 1 corrected / 0 invalidated / 3 new. Runtime not re-probed (source audit only; no dispatcher probe authorized).
