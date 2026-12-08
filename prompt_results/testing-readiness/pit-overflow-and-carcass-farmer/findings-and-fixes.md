# Findings and fixes

Ranked by severity. Fixed setup: seed 42, current ruleset, opening scenario
"standard diversified farm", horizon 365 days. Runtime not re-probed.

---

## F1 (High) Overdue-disposal compounding settles once per death, never nightly

- Id: F1
- Severity: High
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` (1675-1795),
  settlement guard at 1687-1702 and 1766-1775.
- Why: The docstring and the prompt promise a nightly charge that grows
  geometrically with days late. The single-writer set
  `disposalCompoundedMovementIds` is populated after the first late night and is
  never cleared, so `keys.every((key) => settled.has(key))` is true on every
  later night and the herd is skipped. A carcass left 10 days past the deadline
  is charged only for its first late night (1,500c), not the escalating series
  up to the 30,000c cap. The outbreak draw and neighbour complaint also stop
  after night one.
- Exact fix: make idempotence per (death key, clock day) instead of per death,
  e.g. store keys as `${key}@${clock.yearIndex}-${clock.day}` or keep a
  `lastCompoundedOrdinal` map; keep a separate permanent set only for the
  one-time notice. Alternatively drop the persisted key guard and rely on the
  Night pass running once per day plus the notice dedupe. Do not change
  `disposalCompoundCharge`.
- Positive regression: herd with one undisposed death, deadline passed; run
  three consecutive Nights. Expected charges 1,500c, 2,250c, 3,375c (each
  clamped to cash) and increasing outbreak probability. Negative regression:
  re-running the same Night twice must not double-post for that day.
- Re-verified: `advanceDisposalCompounding` (`livestock-husbandry.ts:1675-1795`)
  still skips at `:1702` once `keys.every((key) => settled.has(key))`, and the
  keys are added at `:1766`; `disposalCompoundCharge` (`:1645-1662`) is
  unchanged (source-verified).

---

## F2 (Medium -> Low) Manure overflow fine is once per episode, not per overflow night

- Id: F2
- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight`
  (558-700), marks posted at 590-616 and cleared at 617-622.
- Why: The prompt asks for an overflow charge "exactly once per trigger, not
  indefinitely" (prompt 25 §3.2), so the one-shot episode is not by itself a
  defect and the 90%-freeboard re-arm is deliberate hysteresis. The residual gap
  is that a facility held permanently full pays one flat fine while clamp loss
  keeps discarding mass from the herd pool every night. Once a facility reaches
  capacity, the first night with clamp loss posts `overflowFineCents` and
  records the facility in `manureOverflowMarks`; later nights keep clamping but
  post no further fine.
- Exact fix: key the overflow charge per facility and day (e.g. include
  `clock.yearIndex`/`clock.day` in the mark, or post the fine whenever
  `clampLossKg > 0` while deduping only the notice by `facility.id + day`).
  Keep the notice once per episode if desired, but keep the cash charge
  recurring.
- Positive regression: full pit plus a herd generating manure for 10 Nights
  accrues more than one overflow fine. Negative regression: a facility that
  drains below freeboard and refills is charged again, and a single night never
  double-posts.

---

## F3 (Low) Overflow marks are not validated against facilities

- Id: F3
- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/state/invariants-extra.ts#assertManureStorageState`
  (1139-1238); marks live at `src/farmbench/engine/manure-storage.ts:56`.
- Why: `manureOverflowMarks` is persisted state that suppresses fines, but no
  invariant checks that each mark names an existing facility. A stale or forged
  mark for a future facility id would suppress that facility's first overflow
  charge. Facility removal paths are also not required to clear marks.
- Exact fix: in `assertManureStorageState`, require
  `new Set(marks).size === marks.length` and `facilityIds.has(mark)` for every
  mark, throwing on a stale mark. Clear marks when a facility is removed.
- Positive regression: state with a mark for a non-existent facility fails
  closed. Negative regression: a mark for a live, full facility validates.
- Re-verified: `assertManureStorageState` (`invariants-extra.ts:1139-1238`)
  still never reads `manureOverflowMarks` (`manure-storage.ts:56`), and there is
  no facility-removal path that would need to clear marks (source-verified).

---

## Summary

Critical 0 · High 1 · Medium 0 · Low 2.

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| F1 | Confirmed (High) |
| F2 | Corrected (Medium -> Low; prompt asks once per trigger) |
| F3 | Confirmed (Low) |

Counts: 2 confirmed / 1 corrected / 0 invalidated / 0 new.
