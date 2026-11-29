# Findings and fixes — hive-water-stress forage-dearth farmer

Source-first v2 re-audit against the **current** tree. Labels: **[source-verified]** = direct current-source read; **[runtime-probed]** = Node 26 type-stripping probe on current source; **[committed-artifact]** = checked-in reference/runner config. No live provider; no source, `lat.md/`, prompt or golden changes. Every suspected gap was re-checked; items that no longer reproduce are in "Now resolved".

## Summary table

| ID | Severity | Finding | Status | Stages |
|---|---|---|---|---|
| H-01 | Medium-High | Water refill is free and lacks unique-id idempotency | OPEN | 4,5 |
| H-02 | Medium | `waterStressed` declared on ApiaryObservation but never published | OPEN | 1 |
| H-03 | Medium | Dearth floor is bloom-calendar-based, not drought-severity-based | OPEN | 1,3 |
| H-04 | Medium | No published fixed-seed counterfactual for this lens | OPEN | 5 |

## H-01 — Medium-High — Free, non-idempotent refill (OPEN)

- **Evidence [source-verified]:** `manageBeesWater` returns `costCents:0`, `freeStockChore:true`, no ledger posting, and accepts no id (`tools/livestock/registry-livestock-bees-actions.ts:395-447`).
- **Fix:** add a per-colony/day `actionId` dedupe set and post a bounded haul cost.

## H-02 — Medium — Observation flag missing (OPEN)

- **Evidence [source-verified]:** `colonyWaterObservation` declares fields on `ApiaryObservation` (`bees.ts:128-144`) but no assignment exists in `observe-views.ts`; `inspect_bees` exposes only raw `waterL` (`registry-livestock-bees.ts:117`).
- **Fix:** publish `waterL`/`waterStressed` plus `enablingTool`.

## H-03 — Medium — Dearth predicate (OPEN)

- **Evidence [source-verified]:** `bees.ts:1088-1091` uses `bloomMultiplier <= FORAGE_DEARTH_FLOOR`; drought reaches only `forageIndex` (`:1095-1103`) and `droughtDesiccationFactor` (`apiary-quality.ts:102-104`).
- **Fix:** include `droughtSeverityForState` in the dearth predicate.

## H-04 — Medium — No counterfactual (OPEN)

- **Evidence [source-verified]/[committed-artifact]:** no matching id among 134 lens ids (`lifecycle-drivers-environmental.ts:1769-1770`).
- **Fix:** paired watered-vs-dry seed-1 lens with NAV/health ordering.

## Now resolved (verified in current source)

- **"Water reserve displayed but not consumed by the Night tick":** resolved — `consumeColonyWater` is called every apiary tick (`bees.ts:1104`).
- **"Stress factor not applied":** resolved — nectar halved and health debited (`bees.ts:1108-1118,1142-1147`).
- **"No enabling water action":** resolved — `manage_bees action:water` exists and is named by alerts (`bees.ts:758`, `registry-livestock-bees.ts:131`).
- **"Water observation helper absent":** resolved as a helper (`colonyWaterObservation`), with only the publication gap remaining (H-02).

## Recommended fix order

1. H-01 (cost/idempotency), 2. H-03 (drought dearth), 3. H-04 (counterfactual), 4. H-02 (observation).
