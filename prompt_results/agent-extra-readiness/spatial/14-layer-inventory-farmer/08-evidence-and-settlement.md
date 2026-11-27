# Stage 8 — Evidence and settlement

**Verdict: FAIL.** A seeded season produces settlement evidence for quality through `gridQualityFactorFor`, but no observable evidence that the full layer inventory is live.

**Doc intent.** `lat.md/spatial-realism.md#Grid truth`: "Closed quality reaches scoring through `[[gridQualityFactorFor]]`, and `gridLiveChecksum` hashes live bytes … so a dropped zone write shows up immediately." Prompt asks whether a fixed-seed 365-day year shows all layers live or most sit at seed values.

**Source-verified chain.** `closeNightChunks` writes `qualityFields[field.id] = { qDay, qDayByZone, yearIndex, day, checksum }` (`src/farmbench/engine/spatial/grid-tick.ts:871-877`); `gridQualityFactorFor` (`:189-202`) reads `state.gridQuality?.fields[fieldId]` and returns a clamped quality factor to scoring/settlement. This is the one live settlement seam. The 1,460-tick cadence is `GRID_TICKS_PER_YEAR = TICKS_PER_CROP_YEAR` (`:112`). Nothing in that chain reads `ph`, OM, emergence, GDD, spray deposit, weed seedbank, damage or the `q*` rasters. Observability exports only the nightly `entry.checksum` + moisture (F-14-03) and, when a store is attached, layer names + dirty chunk ids.

**Runtime-probed.** Hash changes on a non-moisture layer (`4aa19dc5`→`df893379`); q-channel rasters all zero; `entry.checksum` stale after a live mutation while `gridLiveChecksum` changes. A full `--seed 1` 365-day run was **not** executed (bun absent; Node import fails on `bun:` specifiers), so no terminal hash/NAV claim is made here.

**Agent impact.** The only "all layers live" evidence would be offline inspection of typed arrays, not a tool result. An agent optimizing profit cannot verify layer health, and a replay can silently zero clean chunks even when checksums verify.

**Fix.** Emit a per-layer activity summary (ticks advanced / last written tick) into `get_grid_status` and into the reference-year artifact, then have the year-proof bench assert non-zero activity for every declared layer.
