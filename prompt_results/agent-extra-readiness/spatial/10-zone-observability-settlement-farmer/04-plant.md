# Stage 4 — Plant

Question: driving `plantZone` per planned zone, is every intended zone planted exactly once?

## What works (source-verified)

- `src/farmbench/engine/crop-zones.ts#plantZone` (`:485-601`) is a single-zone mutation: it
  validates via `validateZonePlant`, then `zones.map(zone => zone.id !== input.zoneId ? zone :
  {...zone, cropStand: stand, standStatus:'active', ...})` (`:576-600`). A neighbor zone is never
  touched; `ZONE_OCCUPIED` (not whole-field `FIELD_OCCUPIED`) gates re-planting.
- Live caller (settlement path): `plantZone` ←
  `src/farmbench/engine/crop-zone-commit.ts:922` inside `#applyZoneDECommit` (`:754`), itself called
  from `src/farmbench/engine/scheduler/index.ts:1167` once per newly completed zone
  (`newlyCompletedZones` at `work-orders.ts:1363-1373`). The tool path
  (`registry-work-order-planting.ts:1946` → `planPlantFanout`) books one work order whose `zones`
  list contains only plantable ids (`:1963-1965`), so each intended zone is planted once.
- Idempotency: `#applyZoneDECommit` plant case returns state unchanged when a zone already has an
  active stand (`crop-zone-commit.ts:786-793`); the work-order commit bit
  (`work-orders.ts#commitZone:1380-1392`) prevents a second D/E call. `plantZone` also attaches
  valuation terms (`zoneValuationFor:461-477`, `:574`) so the zonal growing book is not marked at
  zero (`lat.md/spatial-realism.md#Field zones`).
- Zoned planting feeds per-zone crop state visible through `get_observation`
  (`observe.ts:4418-4440`, stage 1).

## What is broken / missing (Medium, finding F3)

- `plantZone` throws a raw `TypeError('<CODE>: <detail>')` on domain refusals
  (`crop-zones.ts:489-492`), including `ZONE_OCCUPIED`, `ZONE_NOT_FOUND`, cold/frost and seed-rate
  gates. The sibling planner `planPlantFanout` returns those same conditions as data codes
  (`zone-fanout.ts:260-264`). `src/farmbench/tools/tool-codes.ts#classifyToolError` (`:1017-1026`)
  maps an unexpected `TypeError` to `HARNESS_ERROR`/`harness:true`, while `ToolInputError`
  (`src/farmbench/core/errors.ts:142`) maps to `VALIDATION_ERROR`. A bun probe driving the named
  helper (as this prompt asks) receives a harness-classified fault for what is an agent input
  problem. Live chain: `plantZone` → `validateZonePlant` error → raw `TypeError` → (if it ever
  reaches a boundary) `classifyToolError` → `HARNESS_ERROR`.
  Caveat: in the normal tool path the fanout pre-validates, so agents do not normally hit this; the
  inconsistency is in the published helper contract, not a routine tool-path failure.
- `applyZoneDECommit` wraps any plant-zone exception in a plain `Error` with `{cause}`
  (`crop-zone-commit.ts:996-1003`), which is likewise harness-classified rather than typed.

## How to fix

- In `crop-zones.ts#plantZone`, throw `ToolInputError`/`FarmBenchError` with the zone error code
  instead of `TypeError`; keep the message shape. Mirror in `#harvestZone`,
  `#advanceAllZones` guards and `crop-zone-commit.ts` wrappers so the error taxonomy is uniform
  with `zone-fanout.ts` data codes.
- Preserve the "expected skips return early" behavior in `applyZoneDECommit` (do not convert
  planned skips into thrown errors).

## Evidence

- File/symbol pairs with live-caller chains (source-verified). No runtime probe executed.

## Resolved since prior audit

- Prior F1 is confirmed present in current source (`crop-zones.ts:489-492`), but reframed: the
  current tool path pre-validates, so the practical severity is the helper-contract mismatch, not
  a routine agent-facing harness fault as the prior report implied.
