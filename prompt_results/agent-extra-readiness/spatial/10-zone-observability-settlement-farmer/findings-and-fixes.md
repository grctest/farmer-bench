# Findings and fixes — zonal crop lifecycle and exactly-once settlement

Severity order: Medium → Low (no Critical/High: no silent settlement defect was found in the shipped scheduler). Every finding cites a file/symbol pair with its live-caller chain or a `--seed 1` probe actually executed today (see [README.md](README.md)). `[SOURCE]` = direct read; `[PROBE]` = executed.

---

## F1 — Medium: mixed-field skipped-zone notice is transient tool data, not durable state

**File/symbol:** `src/farmbench/engine/zone-fanout.ts#mixedFieldNotice:101-115` produces the notice; live callers `src/farmbench/tools/registry-work-order-planting.ts:1577-1585` and `registry-work-order-harvest.ts:661-669` attach it to `data.notices` of the tool result. No write to `state.notices` exists for `MIXED_FIELD_USE_ZONE_TOOL`; `src/farmbench/engine/observe.ts#buildObservation:2449-2451` reads only `state.notices`.

**`--seed 1` probe:** harvest fanout on the seed-1 realism field produced `"skipped Z-01(ZONE_NOT_MATURE), NOPE(ZONE_NOT_FOUND); harvest fanned out per zone on heterogeneous field F-001"` in the notice object; no state mutation was involved.

**Impact:** `lat.md/engine-support.md#Zones and spatial readers:73` promises a partial pass is "never silent", but a later briefing or `get_zone_alerts` cannot recover which zones were skipped. The observability seam fails after the tool call returns.

**Fix:** post the notice into `state.notices` with day/year/phase (dedup by work-order id + verb), or persist per-zone outcome codes on the work order and surface them in `get_field_status(include_zones:true)`.

---

## F2 — Medium: `applyZoneCompletion` does not stamp the idempotency bit itself

**File/symbol:** `src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion:65-91` reads `order.committedZones?.includes(zoneId)` at `:74`, applies effects, and contains `void commitZone;` at `:89`. The live caller `src/farmbench/engine/scheduler/index.ts:970-1012` separately calls `commitZone(committed, zoneId)` at `:985`. `[PROBE]` first call committed with a `ZONE_COMPLETE` event; second call with commit bit was a strict no-op with unchanged state reference.

**Impact:** exactly-once settlement depends on the caller remembering the second step. A future tool path calling the helper directly could double-apply proportional `till`/`mulch` effects. `lat.md/engine-support.md#Zone commits and spatial health:77` overstates the helper as self-sufficient.

**Fix:** return the updated order from `applyZoneCompletion` (call `commitZone` inside) and have the scheduler consume that returned order; add a regression test that calls the helper twice without the caller stamp and asserts no double effect.

---

## F3 — Medium: per-zone crop state is absent from the base observation

**File/symbol:** `src/farmbench/engine/observe.ts#FieldObservation:702+` has `crop` but no `zones`; per-zone reads require `tools/registry/observability.ts#get_field_status:435-490` (`include_zones`, default true), `#get_zone_detail:1074`, `#get_zone_alerts:1326`. `[PROBE]` seed-1 realism field had `Z-01` with no stand; the morning briefing would show no zone slice.

**Impact:** an agent must know to call a specific tool to see zone crop state; `lat.md/spatial-realism.md#Field zones:9-13` implies zones are part of the run's visible truth.

**Fix:** add an optional `zones` slice (`id, acres, stand stage, gddAccrued/gddTarget, status`) to `FieldObservation`, canonically omitted for standard runs so hashes stay frozen.

---

## F4 — Low: planners trust caller-supplied zone ids for uniqueness

**File/symbol:** `src/farmbench/engine/zone-fanout.ts#planPlantFanout:141-187` and `#planHarvestFanout:190-245` map one outcome line per `targetIds` entry; dedup happens only in `parseZoneScope:77` via `new Set(ids)`. `[PROBE]` ids `[Z-01, NOPE]` produced two distinct lines, but a duplicated id would produce two lines for the same zone.

**Impact:** a tool caller passing `zones:['Z-01','Z-01']` gets duplicate fanout lines; downstream `plantZone`/`harvestZone` commits are protected by commit bits, but the plan itself is not.

**Fix:** dedup inside both planners (`[...new Set(targetIds)]`) or validate uniqueness and return a `VALIDATION_ERROR` line.

---

## F5 — Low: exactly-once harvest settlement not runtime-probed end-to-end

**File/symbol:** source chain exists (`zone-fanout.ts#planHarvestFanout:190` → `tools/registry-work-order-harvest.ts:593` → `crop-zone-commit.ts#harvestZone commit:375` → `scheduler/index.ts#applyZoneCompletion:980`), but the seed-1 realism field had no mature stand, so no harvest lot was created in the probe. `bun test tests/unit/engine/crop-zones.test.ts` passed 12/12 and `grid-tick-wiring.test.ts` 17/17.

**Impact:** the "every planted zone settles a harvest exactly once" claim is source-verified plus helper-level probe, not a full-season runtime proof. Labeled accordingly.

**Fix:** add a scripted realism season that plants two zones, advances to maturity, harvests, and asserts one lot per zone plus one `ZONE_COMPLETE` event each, with final NAV.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Medium | Skipped-zone notice is tool-result-only, not persisted |
| F2 | Medium | `applyZoneCompletion` relies on caller to stamp commit bit |
| F3 | Medium | `FieldObservation` has no zone slice |
| F4 | Low | Fanout planners don't dedup caller ids |
| F5 | Low | Full-season exactly-once harvest not runtime-probed |

## Blocker

None. All probes ran; no source, test, config, or doc file was modified.
