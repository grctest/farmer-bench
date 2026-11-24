# Stage 2 — Triggering (v4)

**Intended behavior (lat.md).** Dangerous rations and contaminated lots should fire an observable trigger before health is cut (`lat.md/livestock-systems.md#Disease and health`).

**Works now (v3 FH-2 largely closed).** The night lot loop (`src/farmbench/engine/livestock-tick.ts:895-923`) now triggers on `probe.hazardous` **or** wet holding beyond limit, moisture >18%, spoilage >0.1 or sheep+`mineral-mix` copper mismatch. It applies `feedHazardHealthFactor` (`:905-908`) and posts a deduplicated `FEED_HAZARD_LOT` notice (`:912-923`). The pure `feedHazardTrigger` (`src/farmbench/engine/livestock-depth.ts:82-127`) remains available for explicit screening.

**Broken / missing.** The pure `feedHazard` table still recognizes only four legacy ingredient strings (`nitrate-rich forage`, `moldy grain`, `whole cottonseed`, `urea`); a seed-1 probe of a catalog SKU (`cattle-grain`) returned `Unknown ingredient`. The 730-day zero-notice result was **not re-probed** in v4. The notice is also not surfaced as an observation alert (FH-1 residual).

**Exact fixes.** Key the pure helper off product ids and lot quality flags, and surface the `FEED_HAZARD_LOT` notice through observation.
