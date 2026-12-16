# Gate 5 — Persistent (sunflower_flowers)

Verdict: **Partial (source-derived; not re-probed).**

Survives:
- Cut counter and cut plan replay safely across the day-365/730 boundary (`assertFlowerCutRolloverReplay`, `src/farmbench/engine/crop-zones.ts:1110`).
- Rotation history, cull grade, demand settlement history (`flowerDemandRolloverSnapshot`, `src/farmbench/engine/flower-enterprise.ts:765`) and cooler state persist.
- Held lots keep their persisted grade and vase life.

Does not survive as required:
- `UNHARVESTED_HISTORY_MARKERS` (`src/farmbench/engine/field-history.ts:689`) has no `sunflower_flowers` entry; a missed season writes no carry-over marker.

Evidence: source-verified.
