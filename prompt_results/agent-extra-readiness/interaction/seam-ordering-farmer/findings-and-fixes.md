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

## SEO-M1 (Medium) — no producer/consumer dependency assertion

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/tick.ts:144-163` (`validateSystemOrder`).
- **Why:** The validator only checks that supplied systems form a strictly increasing subsequence of the canonical array (unknown/duplicate/out-of-order rejected). It does not assert that a producer precedes its consumer, and `assertSameSystemSet` runs only when the caller supplies `expected` (`tick.ts:94-96`); `facade.ts:330-332` leaves `expected` undefined when a caller passes explicit `systems`. A caller can run the scheduler without agronomy and no check complains.
- **Exact fix:** Declare a small dependency table (e.g. `scheduler` requires prior `agronomy`) and assert it in `validateSystemOrder`, or always pass `expected` from the facade regardless of whether `systems` was supplied.
- **Regression scenario:**
  - Positive: a systems list with `scheduler` but no earlier `agronomy` throws a typed `TypeError`.
  - Negative: the full standard set still validates and runs.

## SEO-L1 (Low) — design doc documents the reversed order without noting the dependency

- **Evidence class:** source-verified
- **File/symbol:** `lat.md/simulation.md:21`.
- **Why:** The doc states the order as "clock through climate, scheduler, agronomy, livestock…", which presents the consumer-before-producer order as intended and gives a reader no hint that the scheduler depends on agronomy output.
- **Exact fix:** Until the order is corrected, document the known one-tick lag and the trafficability dependency in the Tick ordering section; after the fix, update the listed order.
- **Regression scenario:**
  - Positive: the doc's described order matches `CANONICAL_SYSTEM_ORDER` and states the trafficability dependency.
  - Negative: a future reorder fails `lat check`/doc parity rather than silently diverging.
