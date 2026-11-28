# Stage 7 — Regrade opportunity

Design intent: drying or storage regrading must change the realized price of a sellable lot.

Current source: `grainGradeAfterDrying` is defined at `engine/crop-quality.ts:1837` and called by `drying.ts:476,1294` and `tools/registry/storage.ts:717,915` (the public `store_grain` tool at `storage.ts:1538` handles `dry`/`dry_batch`). Nightly storage aging writes `lot.grade` via `advanceStoredCropQuality` (`crop-quality.ts:1005`, called `agronomy.ts:1599`) and `ageStoredGrainGradesNight` (`market-system.ts:101`, called `:474`). A changed `lot.grade` feeds `effectiveGradeForLot` (`drying.ts:803-831`) → `settledLotPriceCents` → price.

Verdict: **works** — grade improvement changes the haircut and cash. Caveat: `grainGradeAfterDrying` only upgrades `high moisture` lots, so day-based aging grades are not reversed (tracked in audit 17). [source-verified]
