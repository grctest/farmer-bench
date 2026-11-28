# Stage 4 — Drying recovery

Design intent: drying should restore grade and therefore price.

Current source: `grainGradeAfterDrying` is defined at `engine/crop-quality.ts:1837` and called by `drying.ts:476,1294` and `tools/registry/storage.ts:717,915`. It upgrades lots graded `high moisture`; it does **not** reverse day-based `US No. 3`/`sample` grades — F17-03 (Low). Regraded lots flow through `effectiveGradeForLot` → graded quote. `grainGradeAfterStorageDays` (`crop-quality.ts:1863`) remains the authority for day-based aging.

Verdict: **works for moisture-driven downgrades only.** Fix F17-03: document the limitation in `lat.md/crops.md` and add a separate reconditioning model if aged-grade recovery is desired. [source-verified]
