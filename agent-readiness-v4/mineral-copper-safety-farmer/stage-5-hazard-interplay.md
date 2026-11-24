# Stage 5 — Hazard interplay (v4)

**Intended behavior (lat.md).** Dangerous rations and contaminated lots should reduce health, condition and survival before an agent feeds them (`lat.md/nutrient-herd-detail#Body condition and hazards`, `lat.md/livestock-systems.md#Disease and health`).

**Works now (v3 MC-05 closed).** The night lot loop (`src/farmbench/engine/livestock-tick.ts:895-923`) now detects `wetHolding > limit`, `moisturePct > 18`, `storageLossPct > 0.1` and sheep+`mineral-mix` copper mismatch, applies a graded `feedHazardHealthFactor` penalty, sets `hazardHealthPenalty`/`hazardMortality`, and posts a deduplicated `FEED_HAZARD_LOT` notice. These feed into health (`:1013`) and mortality (`:1035`). `assessFeedHazard` still applies an 8-point health cut for `moldRisk:'moldy'|'suspect'` (`src/farmbench/engine/livestock-ration.ts:264-288`, applied at `registry-livestock.ts:372-382,420-445`); the seed-1 probe confirmed `feedHazard('moldy grain',600)` is hazardous while a catalog SKU like `cattle-grain` reports `Unknown ingredient`.

**Broken / missing.** The feed-path copper branch still has no treatment/withdrawal consequence (MC-06), and hazard signals are not in default observation (MC-04). A stored lot's own spoilage is now read at Night but not at feed time, where `moldRisk` is still a caller flag.

**Exact fixes.** Derive `moldRisk` from persisted lot spoilage at feed time, publish hazard alerts in observation, and book copper treatment on the feed path.
