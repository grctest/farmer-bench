# Findings and fixes

Audit of `prompts/extra-prompts/spatial/10-zone-observability-settlement-farmer.md` under `realism_v1`, seed 1. Re-derived from current source and fixed-seed probes on 2026-12-29.

Evidence classes: `runtime-probed` (seed-1 probes in `probes/`), `source-verified` (current-tree caller chains), `lat-doc` (contract from `lat.md/`). No engine source, tests, catalogs, config or `lat.md` files were modified.

## F-01 — High — All-ineligible whole-field plant still books an order and charges seed

- **Where:** `src/farmbench/tools/registry-work-order-planting.ts#createZonedPlantingWorkOrder`, line 2036: `const bookedIds = plantable.length > 0 ? plantable : scope.zoneIds;`
- **Live caller chain:** public `plant_field` → `createPlantWorkOrder` → `createZonedPlantingWorkOrder` → `createOperationWorkOrder` → seed inventory consumption and ledger post (`consumeSeedInventoryForPlantOrder`, seed expense).
- **Observed (probe-05, seed 1):** with both zones already carrying corn, `plant_field` returns `OK`; `zoneResults` shows both `ZONE_OCCUPIED`; a work order is booked for `Z-01` and `Z-02`; the probe seed lot drops from `2,680,000` to `1,340,000` at booking; after the order completes, the seed stays deducted and neither zone changes. The lapsed cost is the full 40-acre seed charge.
- **Impact:** an agent can lose a full seed bill and machine time to an order that cannot do anything, while the UI/response still says `OK`. It violates the "skipped zones are skipped" semantics of mixed-field fanout.
- **Fix:** in `createZonedPlantingWorkOrder`, when `plantable.length === 0` on a whole-field request, return a refusal (`FIELD_OCCUPIED` / `NO_ELIGIBLE_ZONES`) with `zoneResults` and the `MIXED_FIELD_USE_ZONE_TOOL` notice instead of calling `createOperationWorkOrder`; do not consume seed. Keep partial booking only when at least one zone is plantable. Add a regression test mirroring `probes/probe-05-empty-eligibility.seed1.ts`.
- **Evidence:** `probes/probe-05-empty-eligibility.seed1.ts` → `.out`. Source: `crop-zones.ts#validateZonePlant` returns `ZONE_OCCUPIED`; `crop-zone-commit.ts#applyZoneDECommit` returns unchanged for an active stand.

## F-02 — Medium — All-ineligible whole-field harvest still books an active order

- **Where:** `src/farmbench/tools/registry-work-order-harvest.ts#createZonedHarvestWorkOrder`, line 606: `const bookedIds = harvestable.length > 0 ? harvestable : scope.zoneIds;`
- **Live caller chain:** public `harvest_field` → `createHarvestWorkOrder` → `createZonedHarvestWorkOrder` → `createOperationWorkOrder`.
- **Observed (probe-05, seed 1):** on a fully fallow two-zone field, `harvest_field` returns `OK`; `zoneResults` shows both `ZONE_NOT_MATURE`; an `active` order is booked for both zones; no lot can ever be minted (commit skips non-ready zones).
- **Impact:** books and runs a no-op harvest pass; consumes operator/machine hours and field time, and leaves an active order the agent must cancel/pause.
- **Fix:** same guard as F-01 — when `harvestable.length === 0`, return a refusal (e.g. `NO_CROP` / `ZONE_NOT_MATURE`) with outcomes and the notice, and do not book. Keep partial booking when some zone is harvestable.
- **Evidence:** `probes/probe-05-empty-eligibility.seed1.ts` → `.out`. Source: `crop-zones.ts#planHarvestFanout` line 269; `crop-zone-commit.ts#applyZoneDECommit` harvest branch returns unchanged for non-ready zones.

## F-03 — Medium — Skipped-zone notice is only in the response, not persisted to state or order

- **Where:** `src/farmbench/engine/zone-fanout.ts#mixedFieldNotice` (line 148); response-only insertion in `src/farmbench/tools/registry-work-order-planting.ts` (line 2297) and `src/farmbench/tools/registry-work-order-harvest.ts` (line 815).
- **Live caller chain:** `plant_field` / `harvest_field` → fanout helpers → response `data.notices`; no write to `state.notices` and no outcome field on `WorkOrderState` (grep found no `zoneOutcomes`/notice persistence on orders).
- **Observed (probe-02, seed 1):** the booking response contains the notice and `zoneResults`; immediately afterwards `state.notices` contains no `MIXED_FIELD_USE_ZONE_TOOL`, `get_notices` does not return it, and the booked order only lists the eligible zone. Documented contract says skipped zones are "head-lined in the `MIXED_FIELD_USE_ZONE_TOOL` notice" (and the fanout header says "notice on the booked order").
- **Impact:** after the immediate tool result leaves the agent's context, the agent cannot find which zones were skipped or why; it may re-attempt or mis-plan.
- **Fix:** append the notice to `state.notices` (stable id, day/year/phase, `code: 'MIXED_FIELD_USE_ZONE_TOOL'`, `message`, `enablingTool: 'get_zone_detail'`) through the effects/ledger-safe path, and/or persist `zoneOutcomes` on `WorkOrderState` so `get_work_orders` exposes them. Add a probe that books a mixed field then reads `get_notices`/`get_work_orders`.
- **Evidence:** `probes/probe-02-fanout-mixed-notice.seed1.ts` → `.out` (`mixedNoticePersistedInState: false`, `mixedNoticeVisibleFromGetNotices: false`).

## F-04 — Medium — Per-zone crop progress and stand state are not exposed before acting

- **Where:** `src/farmbench/tools/registry/observability.ts#get_field_status` zone mapping (around line 562) and `get_zone_detail` return object (around line 1465). Zone rows expose only `zoneId`, `acres`, `cropId`, `stage`, `yieldPotentialPct` (status) and no GDD, stand status, quality or planting date.
- **Observed (probe-01, seed 1):** `getFieldStatus.zones[*].keys` = `acres, cropId, stage, yieldPotentialPct, zoneId`; `getZoneDetail` keys include `stage`, `yieldPotentialPct`, `progress` (empty), but no `gdd`, `standStatus`, `cumulativeQuality`, `plantingDay`.
- **Impact:** the agent cannot see how close a zone is to harvest or whether it failed; `get_zone_detail` does not expose the state `isZoneHarvestReady` uses. The only feedback is a failed booking detail.
- **Fix:** add `gddAccrued`, `gddTarget`, `standStatus`, `cumulativeQuality`, `plantingDay`, `plantingYear` to both zone reads, derived from `zone.cropStand` / `zone.standStatus` exactly as the engine stores them.
- **Evidence:** `probes/probe-01-orientation.seed1.ts` → `.out`.

## F-05 — Low — `get_field_status` advertises `include_zones` but its schema rejects the flag

- **Where:** description at `src/farmbench/tools/registry/observability.ts` line 509 says `include_zones adds zone rows`; handler reads `input['include_zones'] !== false` at line 529; published input schema has `additionalProperties: false` without `include_zones`.
- **Observed (probe-01, seed 1):** `get_field_status` with `include_zones: true` returns `VALIDATION_ERROR` (`must NOT have additional properties`); without the flag it returns `OK` with zone rows (zones are on by default).
- **Impact:** an agent following the description gets a validation rejection; the flag is dead in practice.
- **Fix:** add `include_zones: { type: 'boolean' }` to the schema (and maybe `fieldIds` camelCase alias) or remove it from the description and avoid branching on an unreachable key.
- **Evidence:** `probes/probe-01-orientation.seed1.ts` → `.out`.

## Verified without findings

- `planPlantFanout` / `planHarvestFanout` cover all requested zones with no duplicates (`zone-fanout.ts#planPlantFanout`/`#planHarvestFanout`, probe-02).
- `plantZone`, `advanceAllZones`, `harvestZone`, `applyZoneCompletion` all have live callers: `crop-zone-commit.ts` (plant/harvest), `agronomy.ts:2156` (advance), `scheduler/index.ts:1162` (completion), `registry-work-order-planting.ts:2007` and `registry-work-order-harvest.ts:585` (fanout).
- Per-zone commit is idempotent through `committedZones`; re-commit and repeated harvest produce no extra lots (probe-04).

