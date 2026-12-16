# Gate 5 — Persistent (cut_flowers)

Verdict: **Partial (source-derived; not re-probed).**

Survives:
- The cut counter and cut plan are replayed safely across the day-365/730 boundary: `assertFlowerCutRolloverReplay` (`src/farmbench/engine/crop-zones.ts:1110`) pins that a repeated harvest cannot reset cuts or cull-grade settlement keys twice.
- Rotation history, cull grade, demand settlement history and cooler state persist in field/inventory/enterprise state; the `flowerDemandRolloverSnapshot` (`src/farmbench/engine/flower-enterprise.ts:765`) carries demand history across rollover.
- Held lots keep their persisted grade and vase life.

Does not survive as required:
- `UNHARVESTED_HISTORY_MARKERS` (`src/farmbench/engine/field-history.ts:689`) has no `cut_flowers` entry; a missed season writes no carry-over marker.

Evidence: source-verified.
