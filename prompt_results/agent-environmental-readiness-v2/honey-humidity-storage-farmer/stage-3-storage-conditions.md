# Stage 3 — Storage conditions (honey-humidity-storage farmer)

**Purpose.** Does warm/humid storage downgrade and cool storage crystallize honey?

## What works

`dryStorageSuitability` (`apiary-quality.ts:206-261`) adds loss for temp >30 °C, humidity >65% and moisture >18.6%, scaled by √days, and derives `gradeAfterDays` (A/B/C/processing). Its `projected = honeyGrade({..., crystallized: tempC < 10 && days > 90})` makes cool long storage crystallize. `apiaryStorageQuality` (`:299-352`) combines suitability with `honeyGrade` (including `smokeTaintPct`) and returns the worse grade plus price multiplier. Runtime probe: 32 °C/85%/19% moisture ×180 d → `processing`; 8 °C/50%/17% ×180 d → `B` (crystallized downgrade). The `manageBeesStorage` action (`tools/livestock/registry-livestock-bees-storage.ts:17-130`) is routed (`registry-livestock-bees.ts:144-145`), mutates `storedGrade`/`storageLossPct`, revalues `honey_extracted` lots by grade multiplier, and posts carryover cost. `runtime-probed` + `source-verified`; `lat.md/enterprise-economics.md#Apiary quality`.

## What is broken / missing

**OPEN F35-02 (LOW, partially resolved) — one climate overwrites every colony and caller args override weather truth.** `manageBeesStorage` seeds defaults from the first honey-bearing colony (`registry-livestock-bees-storage.ts:22-39`) but then maps the chosen `tempC/humidityPct/days` over **every** colony (`:57-64`). Caller-supplied args still override the weather-derived state values, so one climate can be broadcast to a whole apiary and can undo the nightly weather roll until the next tick overwrites it. The prior claim "defaults always overwrite with 20/55/180" is resolved — per-state defaults are now used when no arg is passed. `source-verified`.

Minor nuance: `dryStorageSuitability` returns crystallized in `gradeAfterDays` but does not list `crystallized` in its `issues` array (`apiary-quality.ts:227-260`); the downgrade is visible in grade, not in the issue text.

## How to fix

- Store per-colony conditions: apply args only to the targeted colony (or require `colonyId`), and leave others on their weather-derived values.
- Treat `advanceHoneyStorage` output as authoritative between explicit storage decisions; bound or reject caller `days` values that jump the rolling climate.
- Include `crystallized` in `dryStorageSuitability.issues` when `tempC < 10 && days > 90`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **functional with documented gaps** against current source: Humid→processing, cool→crystallized/B. Works; one-climate overwrite. Governing symbols re-verified in `src/`: `colonyWaterHaulCostCents`, `DROUGHT_DEARTH_SEVERITY`, `driftExposureForPlacement`. Leading caveat: [Medium] the food-safety read still uses stale moisture/purity field names and storage broadcasts one climate to all colonies.
