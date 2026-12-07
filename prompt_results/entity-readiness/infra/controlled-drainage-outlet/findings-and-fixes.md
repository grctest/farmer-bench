# Findings and fixes - controlled drainage outlet

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime **not re-probed**. Counts: **Critical 0, High 0, Medium 1, Low 3.**

---

## FD-01 - Effective mm/day ignores the outlet's age while soil flux does not

- **Severity:** Medium
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/tile-drainage.ts:8-18,185-203`, `src/farmbench/engine/agronomy-field-weather.ts:307-327`
- **Why it matters:** `effectiveDrainageCoefficientMmPerDay` calls
  `outletControlFactor(field)` without a day, so `controlledDrainageRetention`
  computes age 0 and always returns 0.35 for a controlled outlet. The soil-water
  flux and the status view pass the real `clock.day` and get 0.35..0.6. Two live
  authorities therefore disagree about how much water a controlled outlet retains,
  and the documented "retention grows as the outlet beds in" curve is dead in the
  coefficient/trafficability path.
- **Exact fix:** thread the current day into `effectiveDrainageCoefficientMmPerDay`
  (e.g. an optional `currentDay` parameter forwarded to `outletControlFactor`) and
  pass `state.clock.day` from every caller, or remove the age term from
  `controlledDrainageRetention` so one constant is used everywhere.
- **Regression scenarios:**
  - Positive: on day 20 after setting `controlled`, the coefficient, the soil flux
    and `retentionPct` all report the same retention (0.55).
  - Negative: `free` mode still reports retention 0 in every consumer.

---

## FD-02 - `outletSetDay` has no year index, so retention age is wrong across the year boundary

- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/tile-drainage.ts:42-43`, `src/farmbench/engine/water-operations.ts:703-716`
- **Why it matters:** `outletSetDay` stores a day-of-year only. After the year
  boundary `currentDay` restarts at 1, so `age = max(0, currentDay - setDay)` either
  collapses to 0 (retention 0.35) or jumps to a large value (retention 0.6),
  depending on when the outlet was set. The stage gate "surviving the year boundary"
  fails for the age curve.
- **Exact fix:** store `outletSetYearIndex` alongside `outletSetDay` and compute age
  on the (year*365 + day) ordinal, mirroring `SecurityPatrolStamp`.
- **Regression scenarios:**
  - Positive: an outlet set on day 350 retains the same computed age on day 5 of the next year.
  - Negative: a fresh set on day 1 still starts at age 0.

---

## FD-03 - Re-issuing `outlet=controlled` resets the retention age

- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/water-operations.ts:655-673`
- **Why it matters:** Every call writes `outletSetDay: state.clock.day`, even when the mode is unchanged. A repeated `controlled` call drops retention from up to 0.6 back to 0.35 (after FD-01, from whatever it was). A no-op should not change physics.
- **Exact fix:** only update `outletSetDay` when `mode` differs from the persisted `outletControl`.
- **Regression scenarios:**
  - Positive: calling `controlled` twice on consecutive days leaves retention unchanged.
  - Negative: switching `free` -> `controlled` starts a fresh age.

---

## FD-04 - Blocking mutation lives only in the tool layer

- **Severity:** Low
- **Evidence class:** source-verified
- **Where:** `src/farmbench/engine/water-operations.ts:677-700`, `src/farmbench/tools/registry/water-operations.ts:286-298`
- **Why it matters:** `setDrainageBlocked` is named like a writer but returns the input state; the actual `outletBlocked` write is a second, hand-rolled `fields.map` in the registry. Any other caller of the engine function (or a future refactor) silently gets a no-op, and the two layers can drift.
- **Exact fix:** make `setDrainageBlocked` apply `setOutletBlocked` itself and have the registry just forward its result.
- **Regression scenarios:**
  - Positive: calling `setDrainageBlocked` directly persists `outletBlocked`.
  - Negative: an unknown field still returns `UNKNOWN_FIELD` with no mutation.
