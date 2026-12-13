# Findings and fixes

Ranked Critical / High / Medium / Low. Each finding is source-verified with a
live-caller chain; no runtime probe was run in this pass (batch rules), so
runtime behavior is **not re-probed**.

No Critical findings.

## ST-01 - High - Expired imagery orders are never pruned, so the 12-order cap permanently disables the refresh tool every imagery alert names

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/imagery.ts#MAX_IMAGERY_ORDERS` = 12 (51-52);
  `orderImagery` refuses at `orders.length >= MAX_IMAGERY_ORDERS` with
  `RECORD_CAP_EXCEEDED` (153-156) and appends (236-239); nothing in `src/`
  filters or retires `extendedSystems.imagery.orders`
  (`applyImageryPrescription` does not remove, 264-346). The alert source is
  `imageryAlerts` (364-379), which names `order_imagery` as `enablingTool`
  (354, 377); it is aggregated into the observation at
  `src/farmbench/engine/observe-views.ts:4404`.
- **Why:** after 12 purchases the agent gets `RECORD_CAP_EXCEEDED` forever while
  the alert keeps telling it to re-order. A 14-day satellite cadence hits the
  cap around day 169 of a 365-day season, a 7-day drone cadence around day 85.
  The docs say "only twelve orders are retained"
  (`lat.md/crops.md#Precision imagery and decision support`), implying
  eviction that does not exist.
- **Exact fix:** in `orderImagery`, prune expired orders (or evict the oldest)
  before the cap check, mirroring `recordAdviceRead`
  (`src/farmbench/engine/info-state.ts:229-237`); optionally keep a bounded
  history. Add a test that the 13th order succeeds after expiry.
- **Positive regression scenario:** with 12 expired orders, a new order is accepted and the alerts point to a working tool.
- **Negative regression scenario:** 12 fresh orders still return
  `RECORD_CAP_EXCEEDED`, and `apply_imagery_prescription` still refuses stale
  orders.

## ST-02 - Low - `get_advice`'s `alerts` field omits already-expired retained reads

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/info-advice.ts:406` and `:764` return
  `adviceAlerts(info.adviceReads, current)`, and
  `src/farmbench/engine/info-state.ts#adviceAlerts` (268-292) starts from
  `activeAdviceReads`, so expired reads are filtered out. The observation has a
  separate expired-read alert: `src/farmbench/engine/observe-alerts.ts:2823-2843`.
- **Why:** the same retained read is reported as expired by `get_observation` but
  invisible in `get_advice`'s own alert list, even though `get_advice` is the
  refresh tool. `staleRead` only reports it when the agent already knows the id.
- **Exact fix:** include one alert per retained-but-expired read in the
  `get_advice` response (reuse the `observe-alerts.ts` message), or expose the
  observation's alert list beside the read.
- **Positive regression scenario:** after a read expires, `get_advice {}` lists
  an expired alert with `enablingTool: 'get_advice'` and the read id.
- **Negative regression scenario:** fresh reads still produce no expiry alert.

## ST-03 - Low - Imagery alert severity is inverted: stale is `low`, expiring is `medium`

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/imagery.ts#imageryAlerts` (369-379):
  `severity: days < 0 ? 'low' : 'medium'`.
- **Why:** an already-expired reading blocks `apply_imagery_prescription`
  (`PRECONDITION_FAILED`, 274-283) while an expiring one is still usable; the
  more urgent state is ranked lower.
- **Exact fix:** return `high` for `days < 0`, `medium` for `0..2` (or a graded
  scale), consistent with the advice alert which uses `high` at `daysToExpiry <= 1`
  (`src/farmbench/engine/observe-alerts.ts:2847-2849`).
- **Positive regression scenario:** stale imagery ranks above expiring imagery in the alert list.
- **Negative regression scenario:** the alert ids, enabling tool and day counts stay unchanged.

## ST-04 - Low - `get_imagery_status.stale` counts expiring readings as stale

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/imagery.ts:97`:
  `stale: imageryAlerts(state).length`; `imageryAlerts` includes `days <= 2`.
- **Why:** an agent reading `stale` believes two-day-warning readings are
  already unusable, when `imageryFresh` still accepts them.
- **Exact fix:** report `stale` as orders with `daysToExpiry < 0` and a separate
  `expiringSoon` count for `0..2`.
- **Positive regression scenario:** a reading expiring tomorrow counts as expiring, not stale.
- **Negative regression scenario:** an expired reading still counts as stale and still alerts.

## Notes (not findings)

- `offsetInfoDays` has exactly one caller (the provisional label day,
  info-advice.ts:612). Live but narrow.
- Imagery estimates are drawn on the seeded `imagery` stream; with the published
  run seed the noise is recomputable and two of the three truth inputs
  (`cumulativeQuality`, `nitrateNitrogenKgHa`) are not in the public field view,
  so the "hidden truth" is reconstructible. That is a truth-concealment issue
  shared with the honest-advice audit's AD-01, outside this staleness lens.
- The 365-day A/B evidence run was not performed: **not re-probed**.
