# Findings and fixes — zonal crop lifecycle and exactly-once settlement

Severity order: Medium → Low. No Critical/High: no silent settlement defect exists in the shipped scheduler. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe executed in this re-run. `[SOURCE]` = direct read; `[RUNTIME]` = probe; `[ARTIFACT]` = checked-in file.

---

## F1 — Medium: mixed-field skipped-zone notice is transient tool data, not durable state

**File/symbol:** `src/farmbench/engine/zone-fanout.ts#mixedFieldNotice:101-115` produces `{code:'MIXED_FIELD_USE_ZONE_TOOL', message}`; live callers `src/farmbench/tools/registry-work-order-planting.ts:1581` and `src/farmbench/tools/registry-work-order-harvest.ts:664` attach it to the tool result's `data.notices`. No write to `state.notices` exists for that code (`src/farmbench/engine/zone-observability.ts:25` only maps the code for reads); `src/farmbench/engine/observe.ts#buildObservation` reads `state.notices`. `[SOURCE]`

**`--seed 1` probe [RUNTIME]:** a harvest fanout on the seed-1 realism field produced `"skipped Z-01(ZONE_NOT_MATURE); harvest fanned out per zone on heterogeneous field F-001"` in the notice object, while `run.state.notices.filter(code === 'MIXED_FIELD_USE_ZONE_TOOL').length === 0`.

**Impact:** `lat.md/engine-support.md#Zones and spatial readers` promises a partial pass is "never silent", but a later briefing or `get_zone_alerts` cannot recover which zones were skipped. The observability seam fails after the tool call returns.

**Fix:** post the notice into `state.notices` with day/year/phase (dedup by work-order id + verb), or persist per-zone outcome codes on the work order and surface them in `get_field_status(include_zones:true)`.

---

## F2 — Medium: `applyZoneCompletion` does not stamp the idempotency bit itself

**File/symbol:** `src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion:65-91` checks `order.committedZones?.includes(zoneId)` (`:74`), applies effects, and contains `void commitZone;` (`:89`). Its live caller `src/farmbench/engine/scheduler/index.ts:980-987` separately calls `commitZone(committed, zoneId)` (`:987`). `[SOURCE]`

**`--seed 1` probe [RUNTIME]:** first call (bit absent) → `{committed:true, event:'ZONE_COMPLETE'}`; second call with `committedZones:['Z-A']` → `{committed:false, event:null, state same reference}`. The helper left `order.committedZones` unchanged after its own successful call (`helperStampsBit:false`).

**Impact:** exactly-once settlement depends on the caller remembering the second step. A future tool path calling the helper directly could double-apply proportional `till`/`mulch` effects. `lat.md/engine-support.md#Zone commits and spatial health` overstates the helper as self-sufficient.

**Fix:** have `applyZoneCompletion` call `commitZone` internally and return the updated order; consume that returned order in `scheduler/index.ts`. Add a regression test calling the helper twice without a caller stamp.

---

## F3 — Medium: per-zone crop state is absent from the base observation

**File/symbol:** `src/farmbench/engine/observe.ts#FieldObservation` has `crop` but no `zones` slice. Per-zone reads require `src/farmbench/tools/registry/observability.ts#get_field_status` (`include_zones`), `#get_zone_detail`, and `#get_zone_alerts`. `[SOURCE]` `src/farmbench/engine/zone-observability.ts:143-226` builds zone lines when `field.zones` exists, but only for those dedicated tools.

**`--seed 1` probe [RUNTIME]:** the seed-1 realism field had one zone `Z-01` with no stand, so the morning briefing would show no zone slice.

**Impact:** an agent must know to call a specific tool to see zone crop state; `lat.md/spatial-realism.md#Field zones:9-13` implies zones are part of the run's visible truth.

**Fix:** add an optional `zones` slice (`id, acres, stand stage, gddAccrued/gddTarget, status`) to `FieldObservation`, canonically omitted for standard runs so hashes stay frozen.

---

## F4 — Low: planners trust caller-supplied zone ids for uniqueness

**File/symbol:** `src/farmbench/engine/zone-fanout.ts#planPlantFanout:141-187` and `#planHarvestFanout:190-245` map one outcome line per `targetIds` entry; dedup happens only in `parseZoneScope:77` via `new Set(ids)`. `[SOURCE]`

**`--seed 1` probe [RUNTIME]:** passing `['Z-01','Z-01']` to `planPlantFanout` produced two distinct `ok:true` lines for the same zone.

**Impact:** a tool caller passing duplicate ids gets a duplicated plan. Downstream commits are protected by commit bits, but the plan itself is not.

**Fix:** dedup inside both planners (`[...new Set(targetIds)]`) or emit a `VALIDATION_ERROR` line for duplicates.

---

## F5 — Low: exactly-once harvest settlement not runtime-probed end-to-end

**File/symbol:** source chain exists (`zone-fanout.ts#planHarvestFanout:190` → `tools/registry-work-order-harvest.ts:664` → `crop-zone-commit.ts#harvestZone commit:375` → `scheduler/index.ts#applyZoneCompletion:980`). `[SOURCE]` The seed-1 realism field had no mature stand (`harvestPlan: [{zoneId:'Z-01', ok:false, code:'ZONE_NOT_MATURE'}]`), so no harvest lot was created in the probe. `[RUNTIME]`

**Impact:** "every planted zone settles a harvest exactly once" is source-verified plus helper-level probe, not a full-season runtime proof. This is labeled accordingly.

**Fix:** add a scripted realism season that plants two zones, advances to maturity, harvests, and asserts one lot per zone plus one `ZONE_COMPLETE` event each, with final NAV.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | Medium | Skipped-zone notice is tool-result-only, not persisted |
| F2 | Medium | `applyZoneCompletion` relies on caller to stamp the commit bit |
| F3 | Medium | `FieldObservation` has no zone slice |
| F4 | Low | Fanout planners don't dedup caller ids |
| F5 | Low | Full-season exactly-once harvest not runtime-probed |

## Re-verified since the stale audit (do not re-report as open)

1. **PASS** — `advanceAllZones` has a live caller in `agronomy.ts:1570` for zone-planted fields; it returned a new array with one entry per input zone in the seed-1 probe. `[SOURCE][RUNTIME]`
2. **PASS** — `plantZone` / `harvestZone` are single-zone mutators; `crop-zone-commit.ts#harvestZone` is called at `:375`. `[SOURCE]`
3. **PASS** — shipped scheduler settles exactly once: `scheduler/index.ts:980-987` calls helper then `commitZone`. `[SOURCE][RUNTIME]`
4. **PASS** — `bun test tests/unit/engine/crop-zones.test.ts` → 12 pass / 0 fail. `[RUNTIME][ARTIFACT]`

## Blocker

None. No source, test, config, doc, golden artifact, or folder outside this output folder was modified.
