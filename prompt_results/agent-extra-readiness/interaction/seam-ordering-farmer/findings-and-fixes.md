# Findings and fixes

Ranked by severity. All source-verified; no runtime probe was run (runtime not re-probed).

## SEO-H1 (High) — scheduler consumes trafficability before agronomy produces it

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/tick.ts:33-50` (`CANONICAL_SYSTEM_ORDER`); consumer `src/farmbench/engine/scheduler/index.ts:893` (`runScheduler`); producer `src/farmbench/engine/agronomy.ts:1412-1416`, `1506` (`createAgronomySystem`).
- **Why:** `scheduler` is canonical index 3 and `agronomy` index 4. Agronomy is the only per-tick writer of `field.trafficable`, and the scheduler pauses work on `!field.trafficable` (`scheduler/index.ts:886-901`, also `:1156`, `:1626`, `:1706`). The consumer therefore always reads the previous tick's value, violating the producer-before-consumer guarantee.
- **Exact fix:** Move `agronomy` before `scheduler` in `CANONICAL_SYSTEM_ORDER`, or (less invasive) extract the trafficability write into a small pre-scheduler system and register it in `systems.ts` before the scheduler. Because order is run-hash order (`lat.md/finance-night.md:3-5`), a reorder changes run identity: bump the ruleset/comparability golden and update reference hashes together.
- **Regression scenario:**
  - Positive: a field that becomes trafficable in tick t is dispatchable by the scheduler in tick t (same tick), observable via `get_field_status`.
  - Negative: a field that becomes untrafficable in tick t is not worked in tick t; the pause notice cites the same tick's reason.
- **Re-verified:** `CANONICAL_SYSTEM_ORDER` still puts `scheduler` at index 3 and `agronomy` at index 4 (`src/farmbench/engine/tick.ts:33-50`); `createStandardSystems` assembles the same order (`src/farmbench/engine/systems.ts:171-192`); agronomy is still the only per-tick writer of `field.trafficable` (`src/farmbench/engine/agronomy.ts:1412-1416, 1506`) and the scheduler still pauses on it (`src/farmbench/engine/scheduler/index.ts:893, 1156, 1626, 1706`) (source-verified).
- **Fix assessment:** needs improvement. Moving `agronomy` before `scheduler` is not a pure reorder: agronomy reads work-order state that the scheduler writes in the same tick (`weededRecently`, `fieldMoaResistance` at `src/farmbench/engine/agronomy.ts:1418, 1630, 1653`), so the reverse dependency would become stale. Prefer the less-invasive option: extract the trafficability write into a pre-scheduler system (registered before `scheduler` in `systems.ts`) while leaving the rest of agronomy after the scheduler. Keep the run-identity/golden-hash warning. Additional regression: weed seedbank and MOA resistance readouts must be unchanged after the split; machinery's frozen-ground re-check (`src/farmbench/engine/machinery-system.ts:299-307`) should also be reconciled with the canonical `trafficable` flag so a flooded field is not worked for one phase.

## SEO-M1 (Medium) — no producer/consumer dependency assertion

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/tick.ts:144-163` (`validateSystemOrder`).
- **Why:** The validator only checks that supplied systems form a strictly increasing subsequence of the canonical array (unknown/duplicate/out-of-order rejected). It does not assert that a producer precedes its consumer, and `assertSameSystemSet` runs only when the caller supplies `expected` (`tick.ts:94-96`); `facade.ts:330-332` leaves `expected` undefined when a caller passes explicit `systems`. A caller can run the scheduler without agronomy and no check complains.
- **Exact fix:** Declare a small dependency table (e.g. `scheduler` requires prior `agronomy`) and assert it in `validateSystemOrder`, or always pass `expected` from the facade regardless of whether `systems` was supplied.
- **Regression scenario:**
  - Positive: a systems list with `scheduler` but no earlier `agronomy` throws a typed `TypeError`.
  - Negative: the full standard set still validates and runs.
- **Re-verified:** `validateSystemOrder` (`src/farmbench/engine/tick.ts:144-163`) still checks only strictly increasing canonical subsequence, and `facade.ts:330-332` still leaves `expected` undefined when a caller supplies `systems` (source-verified). Fix assessment: valid as written; the dependency table is preferable to always passing `expected` because it also documents *why* the pair matters.

## SEO-L1 (Low) — design doc documents the reversed order without noting the dependency

- **Evidence class:** source-verified
- **File/symbol:** `lat.md/simulation.md:21`.
- **Why:** The doc states the order as "clock through climate, scheduler, agronomy, livestock…", which presents the consumer-before-producer order as intended and gives a reader no hint that the scheduler depends on agronomy output.
- **Exact fix:** Until the order is corrected, document the known one-tick lag and the trafficability dependency in the Tick ordering section; after the fix, update the listed order.
- **Regression scenario:**
  - Positive: the doc's described order matches `CANONICAL_SYSTEM_ORDER` and states the trafficability dependency.
  - Negative: a future reorder fails `lat check`/doc parity rather than silently diverging.
- **Re-verified:** `lat.md/simulation.md:21` still lists "clock through climate, scheduler, agronomy, livestock" with no trafficability dependency note (source-verified). Fix assessment: valid as written.

## New findings (enhancement pass)

None. The three original findings already cover the seam; no additional defect was source-verified without speculation. (The machinery wear pass re-checks only frozen ground at `src/farmbench/engine/machinery-system.ts:299-307`; this is a mitigation gap inside SEO-H1's impact rather than an independent finding, and is folded into its regression notes.)

## Enhancement pass summary

- SEO-H1: Confirmed (High retained); fix needs improvement because agronomy also consumes scheduler output.
- SEO-M1: Confirmed; fix valid as written.
- SEO-L1: Confirmed; fix valid as written.
- Counts: 3 confirmed / 0 corrected / 0 invalidated / 0 new.
- Evidence classes: 3 source-verified; 0 committed-artifact, 0 runtime-probed, 0 historical; 0 superseded, 0 needs-runtime.
