# Stage 1 — Orientation

`lat.md/persistence-formats.md#Snapshot storage module` names `readWatermarks`/`writeWatermarks` as the append-cursor pair; the agent should see cursor values before committing.

**What works (`source-verified`).** `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`) exposes finance, work orders and capacity; enabling tools resolve via `src/farmbench/tools/input-schema-fallbacks.ts`. The persona can drive phases through the dispatcher.

**What is broken/missing (`source-verified`).** No cursor field exists in `Observation` (grep for `watermark|cursor` in `observe.ts` is empty) and no `get_watermark_status` tool is registered in `src/farmbench/tools/registry/**`. `readWatermarks` (`snapshot-storage.ts:111-126`) is only reachable through the store/barrel. The persona cannot verify "advanced exactly once" from inside a season. See F1.

**Fix.** Add an `integrity` observation block `{schemaVersion, postingWatermark, eventWatermark, lastCommitted}` and a read-only tool. See F1 in `findings-and-fixes.md`.
