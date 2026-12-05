# 96 Findings and fixes (ranked)

Resolved/partially stale — not re-reported as open: ZO-06 `flower_cull` (`markets.json:118-132`);
ZO-05 alert fields exist (`zone-observability.ts:488-490,639-641`) but see ZO-A for why they
never populate from the commit path; ZO-04 gating half is stale (ZO-D).

## ZO-A — High — Zone cut lots lose zone/cut provenance at commit; flower alert unreachable
`harvestZone` returns `zoneId`/`cutNumber` (`crop-zones.ts:1139-1144`) but the commit writer
persists a stripped lot (`crop-zone-commit.ts:449-465`); `InventoryLotState` has no such fields
(`state/storage-state.ts`). `buildZoneAlerts` primary path reads `lot.zoneId` (`:613-615`),
fallback `lotZoneIdFromId` (`:535-541`) slices before the last `-` → `Z-01-cut_flowers` for cut
lots. Result: `FLOWER_CUT_STATUS` (cutCount/grade/vase life) never fires for zoned flower cuts,
and `lotNavLines.zoneId` is null (`zone-observability.ts:275-276`). Per-zone observability —
the persona's core gate — fails after settlement.
**Fix:** add optional `zoneId`/`cutNumber` to `InventoryLotState` in
`src/farmbench/engine/state/storage-state.ts`; persist them in
`src/farmbench/engine/crop-zone-commit.ts:449-465` (spread from the `ZoneCommodityLot`);
harden `zone-observability.ts#lotZoneIdFromId` to strip a trailing `-cut<N>` before parsing.
**Regression +:** zoned cut1+c2 committed → `get_zone_alerts` shows `FLOWER_CUT_STATUS`
cutCount=2 with latest grade/vase life; lotLines carry zoneId.
**Regression −:** whole-field flower lots (no zone fields) unchanged; non-flower zone lots still parse.

## ZO-B — Medium (conditional High) — Zone lot id collides across years
`lotId` has no year/sequence (`crop-zones.ts:1114`); cutNumber resets each year
(`flowerCutCycleForYear`). If a prior-year lot remains in inventory (spoiled graded lots are
flagged, not removed — `postharvest.ts:712`), next year's cut1 reuses the id and the
duplicate-inventory invariant throws (`invariants.ts:1275-1278,1402-1406`) on a later tick.
Source-derived risk; runtime reachability not probed (depends on carried inventory).
**Fix:** include year in `harvestZone` lot id (`…-y<yearIndex>-cutN`) in
`src/farmbench/engine/crop-zones.ts:1114`, and mirror in `lotZoneIdFromId` parsing; or suffix
`-2/-3` against existing inventory like `processHarvestLot` (`postharvest.ts:539-547`).
**Regression +:** same zone cut1 in years 0 and 1 with year-0 lot unsold → two distinct lots, no invariant throw.
**Regression −:** within-year ids unchanged in shape except the added year segment (update parsers/tests).

## ZO-C — Low — `zoneStandPlanterParity` is dead code
Definition only (`crop-zones.ts:558-580`); grep across `src/` = 1 match (the definition).
Planter population/depth parity between plan and zone stand is never checked live.
**Fix:** either call it in `validateZonePlant`/`plantZone` (`crop-zones.ts:320,453`) when
expected population/depth/downforce are supplied (refuse `PLANTER_PARITY_FAILED`), or delete
it and its exports. Prefer wiring: the helper already encodes the intended tolerance (1e-6).
**Regression +:** zone plant with mismatched target population → coded refusal naming expected/actual.
**Regression −:** matching/absent expectations plant unchanged.

## ZO-D — Low — Ruleset/gating documentation drift (ZO-04 half-stale)
Prompt 96 still-open claims zone tools are `realism_v1`-gated and a recorded `standard` control
makes whole-field canonical; `lat.md/invariants.md:45` similarly says standard ruleset forbids
zones. Current source: single mode only (`README.md:13`; `run-config` always `realism_v1` per
`lat.md/architecture.md:29`), zone tools phase `*` with no availability predicate
(`advanced-systems.ts:2228-2236`). No gating defect found in source.
**Fix:** update `lat.md/invariants.md:45` wording and prompt 96 note; no engine change.
If a two-tier ruleset is ever reintroduced, gate in `availableToolsForState`
(`registry.ts:745-764`) per-tool — not present today.
**Regression +:** docs grep shows one ruleset statement. **Regression −:** n/a (docs only).
