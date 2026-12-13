# Findings and fixes — controlled drainage outlet

Every finding is re-derived from current source in this run. Evidence class: **source-verified** (read from `src/`). No finding rests on a prior audit or a runtime probe.

| Id | Severity | Title | Evidence |
| --- | --- | --- | --- |
| CD-M1 | Medium | The retention ramp reaches soil water and status but not the effective drainage coefficient | source-verified |
| CD-L1 | Low | The exported `setDrainageBlocked` persists nothing | source-verified |
| CD-L2 | Low | Outlet fields are outside the drainage invariant | source-verified |

---

## CD-M1 (Medium) — The retention ramp reaches soil water and status but not the effective drainage coefficient

**Evidence.** `controlledDrainageRetention` is `min(0.6, 0.35 + min(ageDays,30)/100)` (`src/farmbench/engine/water-operations.ts:763-777`). The agronomy tick passes the current day (`src/farmbench/engine/agronomy-field-weather.ts:306-327`), and the status/observation readouts do too (`src/farmbench/tools/registry/infrastructure.ts:954-964`; `src/farmbench/engine/observe-views.ts:637-652`). `outletControlFactor` calls it as `controlledDrainageRetention(field, currentDay ?? field.outletSetDay ?? 0)` (`src/farmbench/engine/tile-drainage.ts:8-18`), and no `effectiveDrainageCoefficientMmPerDay` caller supplies a day, so the coefficient always uses age 0 → 0.35.

**Impact.** After 30 controlled days the agent sees `retentionPct: 60` and the soil threshold holds 60%, but the coefficient, trafficability gain and waterlogging relief are cut by only 35%. The advertised ramp is partially dead, and the readout disagrees with the applied coefficient.

**Fix.** Resolve retention once (with the clock) and thread it into the coefficient path, or give `effectiveDrainageCoefficientMmPerDay` an optional resolved-retention input used by its live callers. Keep the no-clock default at the current 0.35 so legacy callers are unchanged.

**Regression.** Positive: after 30 controlled days on a tiled field, the status fraction and the retention implied by the effective coefficient agree (0.60). Negative: on day 0 both read 0.35, and a free outlet reads 0 in both.

## CD-L1 (Low) — The exported `setDrainageBlocked` persists nothing

**Evidence.** `setDrainageBlocked` validates the field and returns `state` unchanged with `outletBlocked` only in the result data (`src/farmbench/engine/water-operations.ts:738-761`). The tool wrapper performs the actual write with `setOutletBlocked` (`src/farmbench/tools/registry/water-operations.ts:306-330`; `src/farmbench/engine/tile-drainage.ts:170-177`).

**Impact.** A direct engine caller (test, script or future handler) believes it blocked the outlet but nothing persisted. The public tool path is correct.

**Fix.** Have `setDrainageBlocked` perform the `setOutletBlocked` write (and keep the wrapper thin), or rename it to a validation-only helper.

**Regression.** Positive: a direct engine call persists `outletBlocked`. Negative: the tool path's result and flag are unchanged, and an unknown field still fails.

## CD-L2 (Low) — Outlet fields are outside the drainage invariant

**Evidence.** `assertDrainageState` bounds the tile design envelope and the optional `tileCondition`, `waterwayCondition`, `pondDepthMm` and `trafficabilityGain`, but does not validate `outletControl` (`free|controlled`), `outletBlocked` (boolean), `outletSetDay` (1..365) or `assetServiceFactor` (0..1) (`src/farmbench/engine/state/invariants-extra.ts:2068-2130`).

**Impact.** A corrupted or hand-edited persisted outlet state passes the invariant hub and feeds the coefficient with an arbitrary value.

**Fix.** Add those four bounds to the same validation loop.

**Regression.** Positive: an invalid mode, a day outside 1..365 or a factor outside 0..1 fails validation. Negative: a valid outlet record passes unchanged.
