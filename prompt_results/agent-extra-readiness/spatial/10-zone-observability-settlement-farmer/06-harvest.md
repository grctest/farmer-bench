# Stage 6 — Harvest

Question: driving `harvestZone` per planned zone, does each planted zone settle a harvest?

## What works (source-verified)

- `src/farmbench/engine/crop-zones.ts#harvestZone` (`:1229-1486`) validates exactly one zone
  (`zones.find(z => z.id === input.zoneId)`, `:1237`), enforces per-zone gates
  (`UNSELLABLE_CROP`, `ZONE_NOT_MATURE`, `ZONE_FAILED`, `ZONE_PHI_BLOCKED`, `:1242-1270`), grades by
  the ladder (`:1350-1383`) and mints one lot with a zone- and year-unique id
  `L-{fieldId}-{zoneId}-{cropId}-Y{yearIndex}[-cutN]` (`:1392`). It returns the updated zones with
  that zone returned to fallow (`:1476-1479`) and `zoneHistoryContributions` (`:1484`).
- Live caller: `harvestZone` ← `src/farmbench/engine/crop-zone-commit.ts:1081` inside
  `#applyZoneDECommit` harvest case (`:1006-…`), ← `src/farmbench/engine/scheduler/index.ts:1167`
  for each newly completed zone. Whole-field harvest books only `harvestable` zones
  (`registry-work-order-harvest.ts:718-722`), so skipped (immature/PHI/failed) zones are never in
  the order and never settle.
- `settleZonedHarvest` (`crop-zone-commit.ts:307`, caller `crop-zone-commit.ts:1065`) prices the same
  exposure losses as whole-field harvest before `harvestZone` mints the lot; grade, moisture and
  dockage are passed into the lot (`:1091-1112`). `lat.md/spatial-realism.md#Field zones` documents
  this one-lot-per-zone contract; the code matches.
- Committed flow evidence: `tests/unit/runner/zone-tools.test.ts:762` plants two zones (corn/soybean),
  runs orders, matures both and harvests both → two distinct `L-<field>-Z-*` lots, each sold;
  `:854` does the same through whole-field fan-out. (Read as committed artifact only; not run.)

## What is broken / missing (Medium, finding F3 shared with plant)

- `harvestZone` throws raw `TypeError` for `ZONE_NOT_FOUND`/`ZONE_NOT_MATURE`/`ZONE_FAILED`/
  `ZONE_PHI_BLOCKED`/`FLOWER_QUALITY_MISSING` (`:1238-1308`) and `ToolInputError` for
  `UNSELLABLE_CROP` (`:1243`); `classifyToolError` (`tool-codes.ts:1017-1026`) treats the
  `TypeError`s as `HARNESS_ERROR`. The planner `planHarvestFanout` returns these as data codes
  (`zone-fanout.ts:306-341`). Again, in the normal tool path the planner pre-filters, so this is a
  helper-contract inconsistency visible to a direct probe rather than a routine agent failure.
  Live chain: `harvestZone` → raw `TypeError` → `classifyToolError` → `HARNESS_ERROR`.
- `crop-zone-commit.ts:1267-1272` wraps harvest-zone exceptions in a plain `Error`, also
  harness-classified if it escapes a tick.
- The whole-field path's skip visibility is stage 3: it is only in the tool result, not persisted.

## How to fix

- Throw typed `FarmBenchError`/`ToolInputError` with the zone code from `harvestZone`, matching
  `planHarvestFanout`; convert the `crop-zone-commit.ts` `Error` wrappers to typed errors that
  preserve the cause.
- Persist the mixed-field skip notice (stage 3 fix) so a partial harvest remains observable.

## Evidence

- Source-verified caller chain `registry-work-order-harvest.ts:700/946` →
  `scheduler/index.ts:1167` → `crop-zone-commit.ts:1081` → `crop-zones.ts#harvestZone`. No runtime
  probe executed.

## Resolved since prior audit

- Prior "no committed flow test" is **partially resolved** by `zone-tools.test.ts:762/854`, but
  those tests fast-forward maturity with a helper instead of driving `advanceAllZones` through
  ticks (see findings-and-fixes F6).
