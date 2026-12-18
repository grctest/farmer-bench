# Stage 2 — Seeded seasonal `vole` pressure

Verdict: **fully functional** (source-verified). `vole` pressure is reproducible for
a fixed seed, host-gated, seasonal and baseline-free.

## Evidence matrix

| Claim | Exact source symbol / location | Evidence class | Result |
| --- | --- | --- | --- |
| Dedicated `wildlife` RNG stream | `src/farmbench/core/rng.ts#RNG_STREAMS` includes `'wildlife'` (line 73); `uniform(seed, stream, day, phase, index)` (99–107) | source-verified | Pass |
| Pressure is seeded by seed, day, year and field | `wildlife.ts#wildlifePressure` lines 202–229: `phase = rngPhaseCoordinate(clock.yearIndex,'wildlife','field',field.id)` (208–213); `raw = uniform(seed,'wildlife',clock.day,phase,index)` (221) | source-verified | Pass |
| Uniform × triangular seasonal band, rounded 2 dp | `seasonal = Math.max(0, 1 - |clock.day - peakDay| / spreadDays)` (225); `values[id] = Math.round(raw * seasonal * 100)/100` (226). For `vole`: `1 - |day-30|/120` | source-verified | Pass |
| No out-of-season baseline | comment lines 222–224 explicitly remove the old `0.25` baseline; `Math.max(0, …)` yields exactly 0 outside the band. `wildlife.ts#wildlifeVulnerableOnDay` (486–498) gates damage on the same run-day coordinate | source-verified | Pass |
| Non-host crop genuinely absent | lines 217–219: if `profile.crops` excludes `cropId`, `values[id]=0`; `cropId = field.cropStand?.cropId ?? 'fallow'` (207) | source-verified | Pass |
| Stable draw order | `WILDLIFE_IDS` from `Object.keys(WILDLIFE_PROFILES)` (`wildlife.ts#WILDLIFE_IDS`), indexed in the draw (215) | source-verified | Pass |
| Observation noise never publishes the hidden draw | `wildlife.ts#wildlifeObservation` (232–269) derives noise from a *different* phase coordinate (`'scout'` vs `'field'`, line 245–250) and index offset `20+index` (261); all-zero draw stays exactly zero (242–244) | source-verified | Pass |
| Season geometry for `vole` (source arithmetic) | band `|day-30| < 120` → days 1–149 (days 150–365 exactly 0). At day 30 seasonal = 1; at day 121 seasonal = `1-91/120 = 0.242`; at day 149 seasonal = `1-119/120 = 0.008` → 0.01 after rounding | source-verified | Pass |

## Complete trace

- **Public tool/action and exact schema:** `scout_wildlife` (`fieldId`/`field_id`;
  `noiseMultiplier`/`noise_multiplier` advertised but echoed as ignored). The hidden
  draw itself has no public action; only its noisy observation is published.
- **Registration and availability predicate:** `wildlifeToolEntries` order 91.1,
  domain `field_work`, phase `M/A/E`; no `available` gate. `get_wildlife_status`
  (91.3) is the read surface.
- **Handler:** `registry/wildlife.ts#scout_wildlife.invoke` calls
  `wildlifeObservation(field, state.clock, seed, 1)` (lines 60–65).
- **Engine mutation:** `recordWildlifeObservation` appends a bounded noisy record
  and creates the `field.wildlife` seam (`wildlife.ts` 771–826).
- **Scheduler/Night caller:** pressure is recomputed each tick from the seed inside
  `wildlifeFieldFactor` (`agronomy.ts` line 1742), so no scheduler work order is
  needed; the agronomy system runs in `runTick` (`systems.ts#STANDARD_SYSTEM_NAMES`
  includes `agronomy`, line 138).
- **Persisted state and invariants:** hidden pressure itself is *not* persisted; it is
  re-derived from `(seed, clock, field)`. Only the noisy observation record is
  persisted (`WildlifeObservationRecord.values`), bounded to 12 and 30-day freshness,
  checked by `invariants-extra.ts` lines 584–595.
- **Observation/alert:** `wildlifeObservation` clamps noise multiplier to `[0.5,2]`
  (251–253) and result to `[0,1]` (263–266); `wildlifeAlerts` reads only observed
  values (see stage 6).
- **Ledger/NAV settlement:** none at pressure stage (no money moves on a draw).
- **Exact source symbols:** `wildlifePressure`, `wildlifeObservation`,
  `wildlifeVulnerableOnDay`, `daysPlantedFor`, `WILDLIFE_IDS`, `uniform`,
  `rngPhaseCoordinate`, `RNG_STREAMS.wildlife`.
- **Evidence class:** **source-verified**.
