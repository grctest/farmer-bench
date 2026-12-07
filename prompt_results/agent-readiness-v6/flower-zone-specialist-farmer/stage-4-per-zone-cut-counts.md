# Stage 4 — Per-zone cut counts

Fixed setup: seed 42, ruleset `realism_v1`, opening "standard diversified farm", 365 days, runtime **not re-probed**.

Goal: `harvestZone` through `planHarvestFanout`; each zone returns a positive integer count, a unique lot id, a cut number, and `fieldRollupCropId` does not collapse distinct zone stands.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | `harvest_field` zone scope (`src/farmbench/tools/registry/field-work.ts:205-264`) | source-verified |
| Reachable | Yes | `planHarvestFanout` (`src/farmbench/engine/zone-fanout.ts:276`) splits harvestable vs skipped zones | source-verified |
| Executed | Yes | `src/farmbench/engine/crop-zones.ts#harvestZone` (line 991) | source-verified |
| Effective | Yes | cut number = `flowerCycle.cutsThisYear + 1` (`crop-zones.ts:1046-1047`); rejected past `expectedCutsPerYear` (`1048-1056`) | source-verified |
| Observable/recoverable | Partially | zone alert reports `cutCount` from live inventory lots, not the persisted counter (see below) | source-verified |
| Settled/durable | Yes | non-final cut resets stand and persists `cutsThisYear + 1` (`crop-zones.ts:1181-1204`) | source-verified |
| Repeatable/economical | Yes | each cut mints a distinct lot (`crop-zones.ts:1131`, `1160`) | source-verified |

## Stage trace

- Tool/schema: `harvest_field` with zone scope.
- Registration/availability: `TOOL_REGISTRY` → `availableToolsForState`.
- Handler: field-work zone branch → `planHarvestFanout` → `harvestZone`.
- Engine mutation: mints a `ZoneCommodityLot` with `cutNumber`, appends one zone history row, resets or clears the stand.
- Scheduler/Night caller: `runScheduler`; D/E completion via the harvest completion path (`src/farmbench/engine/crop-completion-harvest.ts`).
- Persisted state/invariants: `stand.flowerCutting.cutsThisYear`; lot id `L-<field>-<zone>-<crop>-cutN` (`crop-zones.ts:1131`).
- Observation/alert: `src/farmbench/engine/zone-observability.ts#buildZoneAlerts` emits `FLOWER_CUT_STATUS` with `cutCount: lots.length` (`zone-observability.ts:611-641`).
- Ledger/NAV: lot value from `referencePrice × (1 − grade discount)` (`crop-zones.ts:1127-1130`); harvest-to-inventory.

## Findings

- **FZ-03 (Medium):** the agent-facing `cutCount` is `lots.length` over current inventory (`zone-observability.ts:611-641`), so it falls when a cut is sold and does not represent the persisted cut counter. The authoritative counter is `stand.flowerCutting.cutsThisYear`. A zone that has cut twice and sold both lots reports `0 cut(s)` even though two cuts happened. See [findings-and-fixes.md](findings-and-fixes.md).
- **FZ-05 (Low):** the lot id parser `lotZoneIdFromId` (`zone-observability.ts:535-541`) splits on the last `-`, so a crop id containing `-` (or a zone id with `-cut`) can mis-attribute provenance; the alert prefers the explicit `lot.zoneId` when present, limiting exposure.

**Result: partially functional** (settlement is complete; the reported cut count is not the persisted counter).
