# Stage 8 — Evidence and settlement

Question: does the probe show every planted zone settling exactly once, or do mixed-field
operations skip zones silently?

## What works (static evidence; runtime probe skipped per operator)

- **Exactly once, statically:** the commit bit (`work-orders.ts#commitZone:1380-1392`) and the
  stand-state guards (`crop-zone-commit.ts:786-793`, `:1006-1029`) gate both the field-effect and
  D/E settlement; `newlyCompletedZones` (`work-orders.ts:1363-1373`) delivers each zone once per
  completion transition; `applyZoneCompletion` returns `committed:false`/no event on replay
  (`zone-commit.ts:66-68`). Each harvested zone mints one zone- and year-unique lot
  (`crop-zones.ts#harvestZone:1392`). Live chain: `scheduler/index.ts:1140-1175` →
  `applyZoneCompletion` + `applyZoneDECommit` → per-zone stand mutation/lot.
- **One step per tick:** `advanceAllZones` is mapped once per zone (`crop-zones.ts:851-871`) and
  called once per phase from `agronomy.ts:2124` with `gddScale: 0.25` (four phases = one day).
- **Skips are not silent at call time:** `planPlantFanout`/`planHarvestFanout` emit `ok:false` lines
  with codes (`zone-fanout.ts:260-264`, `:306-341`); `mixedFieldNotice` head-lines them
  (`:148-162`) and both are returned in `zoneResults`/`data.notices`
  (`registry-work-order-planting.ts:2278-2279`, `registry-work-order-harvest.ts:954/964`).
- **Per-zone state is observable after the fact** through `get_observation` FieldObservation.zones
  (`observe.ts:4418-4440`), so an agent can compare before/after stands via that read.

## What is broken / missing

- The skip notice is **not persisted** (finding F1): `data.notices` never reaches `state.notices`,
  so after the tool round the mixed-field skip cannot be recovered from `get_notices`/
  `get_observation` (`registry/observe.ts:492`, `:1488`). This is the observability finding the
  prompt asks for: a skipped zone does not settle, but neither does its skip survive in the record.
  Live chain: `mixedFieldNotice` → work-order tool `data.notices` → dead end (no `state.notices`
  writer).
- `get_zone_detail` misleads on per-zone stand stage/cells (finding F2,
  `observability.ts:1344-1345`, `:1310-1316`), weakening the "compare per-zone crop state before and
  after" step if the agent uses that read instead of `get_observation`.
- No tick-driven end-to-end probe (finding F6): the committed two-zone flow test fast-forwards
  maturity with `matureStands` (`tests/unit/runner/zone-tools.test.ts:762/854`) rather than driving
  `advanceAllZones` through real `end_phase` ticks; so the "advance exactly once per tick across the
  season" leg is verified only at unit level (`crop-zones.test.ts:80,164,472`).

## How to fix

1. Persist the skip notice with a stable id and per-zone codes (stage 3 fix).
2. Correct `get_zone_detail` to read `zone.cropStand` and real grid cell membership (stage 1 fix).
3. Add a fixed-seed `--seed 1` probe/script that drives `plant_field` per zone, `end_phase` ticks to
   maturity (`advanceAllZones`), `harvest_field` per zone, then `applyZoneCompletion` replay, and
   asserts: one active stand per zone after plant, monotonic GDD per phase, one lot per zone, one
   `ZONE_COMPLETE` event, and the skip notice present in `get_notices`. This probe was not executed
   in this run per operator instruction.

## Evidence

- File/symbol pairs with live-caller chains (source-verified); runtime behavior not re-probed.

## Resolved since prior audit

- Prior F6 partially resolved by `zone-tools.test.ts:762/854` (two-zone plant → harvest → two lots →
  sales), but tick-driven advancement remains uncovered; retained as Low.
