# Stage 3 — Lameness pressure

Wet months are supposed to drive footbath rotation and lameness pressure. The wet signal reaches the penalty logic, and the footbath tool mutates real state, but the two are disconnected: `herdDiscipline` passes `lastFootbathOrdinal: null` unconditionally, so every wet day penalises a ruminant regardless of footbath upkeep. This is the persona's most direct dead end.

## What works

- `weather.precipMm > 3` is passed as `wetMonth` into `programmePenalties` (`src/farmbench/engine/livestock-husbandry.ts:216`), sourced from `weatherForRunDay` → `dailyWeather` (see [[lat.md/weather#Daily weather]]). Wet regimes raise precipitation by 1.45 (`weather.ts:624-628`), so wet days are common in spring and summer.
- `programmePenalties` emits the lameness penalty for ruminants on a wet day: `healthPenaltyPerDay += 0.25` plus the notice `footbath rotation slipped in wet weather: lameness spreads` (`src/farmbench/engine/livestock-husbandry.ts:488-502`).
- `manage_livestock action=footbath` (`src/farmbench/tools/livestock/registry-livestock-parasites.ts:179-226`) charges 1000 cents, posts a `veterinary`/`cash` ledger pair, adds `+1` health, and stores `parasiteProgramme.footbathRotationId = chemical`. It reports `rotated` when the chemical changes. This is real state mutation and settlement. [[lat.md/livestock-systems#Preventive herd health]]

## What is broken or missing for an AI agent

- **The footbath tool cannot relieve the lameness penalty.** `herdDiscipline` passes `lastFootbathOrdinal: null` (`src/farmbench/engine/livestock-husbandry.ts:206`), so `daysSinceFootbath` is always `null` and the `daysSinceFootbath > FOOTBATH_INTERVAL_DAYS` branch (`:489-496`) can never be false. `footbathRotationId`, which the tool writes, is **never read** by `programmePenalties` — only by the tool's own `rotated` flag and `programme_status`. The published 21-day interval (`FOOTBATH_INTERVAL_DAYS`, `:443`) is therefore an unreachable gate.
- No timestamp is stored when the footbath action runs: `registry-livestock-parasites.ts:205-212` writes only the chemical id, not `lastFootbathYearIndex`/`lastFootbathDay`, even though the `ParasiteProgrammeInput` field `lastFootbathOrdinal` exists (`livestock-husbandry.ts:427`).
- There is no lameness alert or enabling tool in `buildObservation` (`src/farmbench/engine/observe.ts:940-969`), so the agent only sees the penalty as a nightly notice.
- Hygiene rounds do not help: `checkBarnHygiene` writes bedding/pest counters on the predation seam (`src/farmbench/engine/predation.ts:348-354`), which are read by `predationIntroductionMultiplier` for disease introduction (`livestock-tick.ts:496`), never by the footbath gate. See stage 5.

## How to fix

- Write `lastFootbathYearIndex`/`lastFootbathDay` in the `footbath` handler (`registry-livestock-parasites.ts:205-212`) alongside `footbathRotationId`.
- Compute `lastFootbathOrdinal` from those stamps in `herdDiscipline` (`livestock-husbandry.ts:205-206`) using the same `clockOrdinalOf` helper used for FEC and housing checks (`:196-214`), so a footbath within 21 days on a wet day clears the 0.25/day penalty.
- Add a `lamenessPressure` observation field with `enablingTool: 'manage_livestock'` and `{action:'footbath', herdId}`, and include the due-in-x-days count from `FOOTBATH_INTERVAL_DAYS`.
- Add a regression test: a wet-day tick after a footbath within 21 days must produce no `footbath rotation slipped` notice and a lower `healthPenaltyPerDay` than the unbathed control.

## Evidence

Source-verified: `livestock-husbandry.ts:206,216,427,443,488-502`; `registry-livestock-parasites.ts:179-226`; `weather.ts:624-628`; `observe.ts:940-969`; `predation.ts:348-354`; `livestock-tick.ts:496`. Runtime probe unavailable (no `bun` / injected EIO), see folder README.
