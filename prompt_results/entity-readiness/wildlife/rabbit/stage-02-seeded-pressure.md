# Stage 2 — Seeded seasonal pressure

**Verdict: Partially functional.** The seeded, reproducible pressure math is live and correct; the seasonal band is emitted ~79 days past rabbit's vulnerable window (RAB-03, High).

## Evidence matrix

| Gate | Claim | Exact symbol / source | Class | Verdict |
|---|---|---|---|---|
| Exposed | `wildlifePressure` uses the dedicated `wildlife` stream | `core/rng.ts#RNG_STREAMS` includes `'wildlife'` (line 73); `wildlife.ts#wildlifePressure` (202–229) | source-verified | pass |
| Executed | Seeded uniform × `max(0, 1 − |day−60|/110)`, rounded 2 dp | `uniform(seed, 'wildlife', clock.day, phase, index)` (221); `seasonal = max(0, 1 - distance/spreadDays)` (225); `Math.round(raw*seasonal*100)/100` (226) | source-verified | pass |
| Effective | No baseline term → non-host/out-of-season species genuinely 0 | `wildlifePressure` lines 217–220 (non-host → 0) and 223–225 comment | source-verified | pass |
| Effective | `wildlifeVulnerableOnDay` gates damage on days 0–90 plus a planted stand | `wildlife.ts#wildlifeVulnerableOnDay` (486–498), `daysPlantedFor` (192–198) | source-verified | pass |
| Observable | Noisy sighting, all-zero draw stays exactly zero | `wildlife.ts#wildlifeObservation` (231–269), zero shortcut (242–244), noise clamp (251–253) | source-verified | pass |
| Repeatable | Stateless draw keyed by seed, year, day, field, index | `core/rng.ts#uniform` (99–107), `#rngPhaseCoordinate` (110–123); `wildlife.ts` phase coordinate (208–213) | source-verified | pass |
| Effective | **Band/window mismatch:** band > 0 through day 169, damage window ends day 90 | `wildlifePressure` band (225) vs `WILDLIFE_PROFILES.rabbit.vulnerableToDay = 90` (80) | source-verified (arithmetic) | **fail — RAB-03** |

## Source-derived arithmetic (fixed seed `'farmbench'`, not runtime-probed)

- Rabbit seasonal band `1 − |d−60|/110` is positive for run days `d ∈ [1, 169]` (zero from day 170). Vulnerable days are `0–90`, effectively `1–90`. Days **91–169** (79 days) therefore carry non-zero seeded/n noisy pressure that can be scouted and can raise alerts, but `wildlifeVulnerableOnDay` is false → `wildlifeFieldFactor` applies **zero** rabbit damage.
- `wildlifeObservation` adds `(raw−0.5)·0.5·clamp(noise,0.5,2)` to each non-zero species value and clamps to 0–1; the public `scout_wildlife` hardcodes `noiseMultiplier = 1` (tool line 46), so the advertised noise alias is not exercised (RAB-05).

## Complete trace

- **Public tool/action + schema:** `scout_wildlife` (`field_work`, M/A/E) — generated provider schema from `fallbackArgKeysFor('scout_wildlife')` = common keys ∪ `['noiseMultiplier','noise_multiplier']` (`input-schema-fallbacks.ts:104`), plus `fieldId`/`field_id`, plus `dry_run` (field_work is in `DRY_RUN_DOMAINS`). `get_wildlife_status` (`*`, read-only) exposes the profile band numbers.
- **Registration/availability:** single `wildlifeToolEntries` spread (`registry.ts:155`); `availableToolsForState` phase gate only; no state prerequisite — a never-scouted field still has deterministic hidden pressure, but no seam, so no damage.
- **Handler:** `scout_wildlife` calls `wildlifeObservation(field, clock, seed, 1)` (tool 60–65) then `recordWildlifeObservation` (66–71).
- **Engine mutation:** a bounded `WildlifeObservationRecord` is appended (`recordWildlifeObservation`, 771–826) only when the draw is non-zero or a seam already exists; it creates the damage seam.
- **Scheduler/Night caller:** pressure is recomputed each agronomy tick from `clock` and `field`; `community.ts#wildlifeCropDamageNightSignals` consumes fresh observations at Night.
- **Persisted state + invariants:** `field.wildlife.observations` (state/field-state.ts 349–360); `invariants-extra.ts:585–595` caps 12 records, day 1–365, values 0–1. `recordWildlifeObservation` prunes records older than 30 days (788–792).
- **Observation/alert:** `observe-alerts.ts:3931–3969` publishes the noisy estimate with age/confidence/stale and `settlementInput:false`; `wildlifeAlerts` (829–880) fires at pressure ≥ 0.3.
- **Ledger/NAV settlement:** scouting posts `crop_protection` debit / `cash` credit of `scoutingCostCents(acres)` (tool 94–106); NAV cash via `scoring.ts:307–308`.
- **Exact source symbols:** `wildlifePressure`, `wildlifeVulnerableOnDay`, `wildlifeObservation`, `daysPlantedFor`, `uniform`, `rngPhaseCoordinate`, `WILDLIFE_PROFILES.rabbit`, `RNG_STREAMS`.

## Findings

- **RAB-03 (High)** — 79-day band/window mismatch. Exact fix and regressions in `findings-and-fixes.md`.

## Resolved since prior audit

The historical report marked this stage "pass" on `max(0, 1 − |day−60|/110)` and "zero outside 0–90 through `wildlifeVulnerableOnDay`". Both statements remain true at source, but they describe **two different clocks over different ranges**; the current audit adds the previously unrecorded 91–169 exposure gap as an open finding rather than inheriting the pass.
