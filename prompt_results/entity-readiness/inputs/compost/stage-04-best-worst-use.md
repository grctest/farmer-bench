# Stage 4 — Best and worst use (`compost`)

Result: **partially functional** (mechanics source-live; out-of-window rejection misclassified as F-01).
Evidence class: **source-verified**; runtime behavior **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | pass (see F-02) | Same tool surface as stage 3. |
| Reachable | pass | Bare field or pre-`flowering` stage admits application; late stages reject. |
| Executed | pass (but F-01) | `amendmentApplicationInWindow` gates on `AMENDMENT_OUT_OF_WINDOW_STAGES`; rejection code unregistered. |
| Effective | pass | In-window → record + effects; third active same-id → 900¢/ac waste penalty; expiry ends contribution. |
| Observable | partial | Over-application/expiry alerts live; window itself not disclosed (F-03). |
| Settled/durable | pass | Penalty posted once to fertilizer/cash or inventory; no mint. |
| Repeatable/economical | pass (mechanics) | Idempotent same-stamp repeat; economics not evidenced. |

## Complete trace

- **Public tool/action + schema:** `apply_soil_amendment` (stage 3 schema, including F-02).
- **Registration / availability:** `soilAmendmentToolEntries` order 24.95, phase `M/A/E`.
- **Handler:** `soilAmendmentToolEntries[0].invoke` → `applySoilAmendment`.
- **Engine mutation / decision points (`engine/soil-amendments.ts`):**
  - `amendmentApplicationInWindow(field)` (lines 108–111): in-window when
    `field.cropStand?.stage === undefined` or stage ∉ `['flowering','grain_fill','mature']`
    (`AMENDMENT_OUT_OF_WINDOW_STAGES`, line 102).
  - correct timing (bare/`vegetative`/early) → 365-day active record with ×1.04 uptake, +0.08 water,
    18 kg/ha N; effects computed per active record in
    `#amendmentUptakeFactor/#amendmentWaterFactor/#amendmentNitrogenCredit`.
  - over-application: `MAX_ACTIVE_AMENDMENTS_PER_ID = 2`; a third simultaneously active `compost`
    record charges `max(1, round(acres × 900))` (900¢/ac) and is flagged by `amendmentAlerts` with
    `enablingTool: 'apply_soil_amendment'`.
  - stale/expired: `isActiveAmendment` returns false after the authored end ordinal, so no further
    uptake/water/N contribution; `amendmentAlerts` reports remaining ≤30 days.
- **Scheduler/Night caller:** none for application; agronomy tick consumes effects (stage 3).
- **Persisted state / invariants:** record carries `durationDays`, `untilYearIndex`,
  optional `overApplicationPenaltyCents`; invariants cap/pool checks as stage 3.
- **Observation/alert:** `amendmentAlerts` → `observe-views.ts#soilAmendmentAlerts` → `buildObservation`.
  **F-03:** the allowed window and current stage are not published by `get_amendment_status`.
- **Ledger/NAV settlement:** base cost 4,200¢/ac + optional 900¢/ac; posted once per non-idempotent call.
- **Exact symbols:** `engine/soil-amendments.ts#AMENDMENT_OUT_OF_WINDOW_STAGES/#amendmentApplicationInWindow/#isActiveAmendment/#amendmentAlerts/#AMENDMENT_OVER_APPLICATION_PENALTY_CENTS_PER_ACRE/#MAX_ACTIVE_AMENDMENTS_PER_ID`.

## Good vs bad outcome (source-derived)

- **Good:** apply to bare ground or pre-reproductive stage at the whole-field acre rate → full 365-day
  effect; quality and soil N rise relative to an untreated field (mechanism live). Positive delta magnitude
  is **not** quantified without a runtime lens (stage 8).
- **Bad (out-of-window):** `flowering`/`grain_fill`/`mature` → engine returns `OUT_OF_WINDOW`; the
  dispatcher reclassifies it as `HARNESS_ERROR` (F-01), which is both materially misleading and attempt-
  poisoning rather than a retryable "wait until next stage" rejection.
- **Bad (over-application):** third active same-id application is still *accepted* but charged the
  900¢/ac waste penalty and surfaced by an alert — documented "waste" outcome is present and observable.
- **Bad (stale):** expired records contribute nothing; they are not pruned (F-04), but neither do they
  keep producing an effect.

No documented "burn" or "leaching" penalty specific to compost over-application was found; N applied by
the amendment is subject to the generic `soil.ts#nitrateLeachingKgHa` loss path, which is the current
nutrient-loss authority (committed design note). This is a scope statement, not a defect.

See [findings-and-fixes.md](findings-and-fixes.md) for F-01/F-03 fixes and regressions.
