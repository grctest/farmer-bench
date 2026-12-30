# Stage 5 — Repeatability and invariants

## What the design requires

Repeat corn → soybean → corn twice; missing or out-of-order history fails
non-destructively and invariants hold at every hand-off. Source: prompt §3.5.

## Stage verdict

**Partially functional (source-verified, not runtime-probed).** The history
store is bounded and ordered, and invalid `rotationAcceptance` input throws
before any mutation. But the two-cycle path is **not exercised by any committed
end-to-end test**, and the default zoned mode drops the continuous-corn ceiling
(F-01) and hides the per-zone nutrient hand-off (F-04), so a repeat cycle would
not demonstrate the advertised economics. Zoned repeat-cut history can violate a
structural invariant (F-09).

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `withFieldHistory` keeps the newest 4 rows in insertion order | source-verified | `src/farmbench/engine/field-history.ts#withFieldHistory` L24-57 |
| Invariant rejects >4 rows, duplicate/out-of-order years, non-finite yield | source-verified | `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots` L2619-2670 |
| `rotationAcceptance` throws `RangeError` for non-integer/negative `currentYearIndex` | source-verified | `field-history.ts` L160-162 |
| `hasHistoryRecordForCropYear` dedupes repeat calls per `(cropId, yearIndex)` | source-verified | `field-history.ts` L60-72, `withFieldHistoryOncePerCropYear` L92 |
| Soybean credit does not stack on consecutive soybean | source-verified | `crop-completion-harvest.ts` L918-921; `crop-zone-commit.ts` L866-868 |
| A second harvest completion is guarded by stand/zone clearing (throws) | source-verified | `crop-completion-harvest.ts` L666-680; committed test `crops-soybean.test.ts` L201-203 |
| Zone history bounded to 4 and de-duplicated on merge | source-verified | `crop-zones.ts` L1640; `field-history.ts#withFieldZoneHistories` L624-655 |
| `appendZoneHistory` does not dedupe by `(cropId, yearIndex)` | source-verified | `crop-zones.ts` L1631-1648 |
| No end-to-end corn→soybean→corn→soybean test in `tests/` | committed-artifact (absence) | `tests/` search for the seam returns helper-level tests only (`tests/field-history.test.ts`, `tests/unit/w2-soil-timing.test.ts`, `tests/unit/entity-readiness/crops-soybean.test.ts`) |

## Complete trace (repeatability of the hand-off)

| Element | Reality | Source symbol |
|---|---|---|
| Public tool / action | `plant_field` → `harvest_field` repeated across 4 crop years; `end_phase`/`end_day` advance the clock | `field-work.ts`, `clock.ts` |
| Schema / registration | closed schemas; phase `*`; no prerequisite | `field-work.ts` |
| Handler | plant/harvest work orders, executed by the scheduler | `registry-work-order-planting.ts`, `registry-work-order-harvest.ts` |
| Engine mutation | each harvest writes a history row at `completedClock.yearIndex` and settles nutrients; next planting reads the prior history | `crop-completion-harvest.ts`; `plantingRotationQuality` |
| Scheduler / Night caller | scheduler D/E completion for both whole-field and zoned orders | `scheduler/index.ts` L2660-2691 |
| Persisted state / invariants | history ≤4 rows; yearIndex ordered; soil pools non-negative; `assertStateInvariants` runs on save/night | `invariants.ts`; `invariants-extra.ts#assertHistoryAndGradedLots` |
| Observation / alert | `get_field_status` shows last 4 history rows; no "next rotation" or penalty projection | `observability.ts` L1159 |
| Ledger / NAV | each cycle posts seed expense and harvest revenue; rotation effects flow into lot quantity and NAV | `registry-work-order-planting.ts`; `crop-completion-harvest.ts` |
| Evidence class | source-verified; committed-artifact (absence of an end-to-end test) | |

## Why the cycle is not fully repeatable

1. **Default-mode ceiling drop (F-01):** in the zoned settle path, the second,
   third and fourth consecutive corn years receive no 5/10/15% yield-ceiling
   penalty at harvest, so a repeated corn cycle is not priced as designed.
2. **Hidden per-zone nutrient state (F04):** the hand-off lands in
   `zoneSoils`, but the observable nutrient read (`get_nutrient_status`) reads
   `field.soil`; the agent cannot see that the legume credit landed.
3. **Missing end-to-end test:** no test drives two full corn→soybean cycles
   through the scheduler; existing tests build synthetic mature stands and call
   completion helpers directly (and use whole-field orders on zoned state).
4. **Non-destructive failure:** invalid history input throws `RangeError`
   before mutation; the duplicate harvest replay throws, matching the committed
   test. This gate is healthy.

