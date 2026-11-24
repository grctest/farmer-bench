# Stage 4 — Growth (v4)

**Works now (engine-level).** `src/farmbench/engine/grazing.ts` implements `restPaddockGrowth`, `PARASITE_DECAY_PER_REST_DAY` and grazing-days math; `src/farmbench/engine/housing-grazing.ts` implements `pastureGrowthKgHa` and `grazingDaysAvailable`. Nightly regrowth also runs in `src/farmbench/engine/livestock.ts:340-380`.

**Still-open (PG-6 partial / PG-5).** `grazingDaysAvailable` (`housing-grazing.ts:75`) has no callers, and the stale "believed-unused dead code" header at `:2-7` remains. No rest clock, parasite decay or grazing-days-available bound is published in observation (`observe-views.ts`). The `reserveQualityReport` helper is now wired (PG-6 partial), but `reserveCoverageDays` remains dead. Source-verified, runtime not re-probed.

**Fix.** Wire `grazingDaysAvailable` into `manage_pasture status`/observation and delete the stale note; see `findings-and-fixes.md#PG-6/#PG-5`.
