# Stage 1 — Orientation

**Verdict: Reads understate exposure relative to settlement.**

## Design intent

`lat.md/livestock.md#Herds`, `lat.md/nutrient-herd-detail.md#Body condition and hazards` and `lat.md/environmental-systems.md` expect the agent to see exposure versus protection before losses.

## What works

- [source-verified] `buildObservation` publishes young-stock counts, `daysSinceBirth`, `beddingDry`, `coldWetRisk`, shelter and cold-wet assessments (`observe-views.ts:1956`, `foundation.ts:479-500`); `manage_livestock` exposes brooder/creep/bedding seams via `input-schema-fallbacks.ts:316-319,939-940,1035-1036`.

## What is broken or missing for the agent

- [source-verified] `foundation.ts:484,496` treats bedding dry for `<= 2` days; engine (`BEDDING_DRY_DAYS = 7`, `livestock-husbandry.ts:531,661`) and observation (`observe-views.ts:1933`) use 7 (H1).
- [source-verified] `foundation.ts:485` and `observe-views.ts:1956` publish only a boolean `coldWetRisk`, while `assessColdWetNewborn` also returns `exposure`, `newbornLossShare` and `healthPenalty` (M6).

## How to fix

- Import `BEDDING_DRY_DAYS` in `foundation.ts`; publish the full assessment fields in both reads.

## Renewal (current source)

Stage is functional but understating: `buildObservation` publishes counts, days-since-birth and bedding/cold-wet flags, but `get_herd_status` still uses a 2-day bedding window (F1) and only a boolean risk flag (F4).
