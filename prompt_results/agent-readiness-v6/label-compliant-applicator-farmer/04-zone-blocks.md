# Stage 4 — Zone blocks

**Goal:** whole-field `standard` and zoned `realism_v1` creation/activation; target-zone validation, per-zone annual-rate state, field-stage fallback, buffer geometry, and identical legal-mirror gates at creation and activation.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Default opening field is zoned | yes | `source-verified`: `scenario.ts:708-731` always attaches `buildOpeningStripZonesForField` (2 zones) via `attachRealismZonesToField` |
| Target-zone validation | yes | `source-verified`: `resolveZoneRequest` (`registry-work-order-zones.ts:62-180`) rejects non-array/empty zones, unknown zone (`UNKNOWN_ZONE`), non-positive acres; persisted acres override caller acres |
| Per-zone annual rate read | yes | `source-verified`: `checkZoneSprayBlocks` reads `plot.sprayRateByProduct` when the zone plot's year matches | 
| Per-zone annual rate write | yes in plots, no field mirror | `source-verified`: `applySprayToZones` writes `sprayRateByProduct` (`spatial-nutrients-spray-health.ts:860-895`); field-level `sprayRateByProduct` is only written by the unzoned `applySprayWorkOrderCore` |
| Field-stage fallback | yes | `source-verified`: `stage = input.field.cropStand?.stage` for every zone (`work-order-label-checks.ts:436-439`) |
| Buffer geometry | provisional | `source-verified`: one `distanceToSensitiveM` for all zones (`work-order-label-checks.ts:429-431`); per-zone swath geometry not implemented |
| Creation legal-mirror gates | yes | `source-verified`: `createSprayWorkOrder` runs `checkZoneSprayBlocks`/`checkStandardSprayBlocks` (`registry-work-orders.ts:2295-2355`) |
| Activation legal-mirror gates | yes (same function) | `source-verified`: `activateOperationWorkOrder` re-runs `checkStandardSprayBlocks` (`registry-work-order-activation.ts:775-801`) |
| Per-zone PHI at harvest | partial | `source-verified`: zone commit writes `pesticidePhiUntilDay` (`crop-zone-commit.ts:1920-1945`); whole-field harvest uses completed work orders (`crop-completion-harvest.ts:939-968`) |
| Zoned completion settles label consequences | **NO** | `source-verified`: scheduler skips `applyCropWorkOrderCompletion` when `deGated && deZoned` (`scheduler/index.ts:2668-2706`); zoned spray commit only plots/PHI/inventory (`crop-zone-commit.ts:1886-1947`) — **F-01** |

## Complete trace

- **Public tools/actions:** `spray_field` accepts `zoneId` / `zone_id` / `zones` / `zoneIds` (`ZONE_SCOPE_PROPERTIES`, `registry/field-work.ts:204-243`). `get_zone_detail` is the discovery read named in the description.
- **Validation:** `acresForZoneCreate` → `resolveZoneRequest`. A conflicting explicit zone acreage is accepted but echoed as `ignoredArgs`; unknown id returns `UNKNOWN_ZONE` with `enablingTool: 'get_zone_detail'`.
- **Handler / engine:**
  - `createSprayWorkOrder` computes `rate * acres` only on target-zone acres (`sprayZones.acres`).
  - `checkZoneSprayBlocks` loops over `targetZoneIds`; for each zone reads `zoneSpray[zoneId]` plot, applies `applicationViolationReasons` on `protectionProductLabel(...)` with the shared weather/stage/rate and per-zone annual applied rate; filters by `isBlockingLabelReason`.
  - `checkStandardSprayBlocks` delegates to the same function with `[field.id]`, so the standard path is the same code with one synthetic zone.
- **Per-zone persisted state:** `applyZoneDECommit` spray branch calls `applySprayToZones`, which updates `sprayDamage`, `weedSeedbank`, `sprayApplications`, `sprayRateByProduct`, `resistanceByMoa`, `reiUntilTick`, `phiUntilDay`; then writes `pesticidePhiUntilDay/Year` on the zone and calls `consumeSpray`.
  - **Gap:** no `field.rei` stamp, no `plantBackAppliedDay`/`plantBackRequiredDays`, no `herbicideCarryover`, no `crop_protection` ledger entry, no drift complaint, no stop-breach pricing, no standing multiplier, no `applySprayLabelChecks` rerun. `consumeSpray` only decrements inventory and returns if inventory is short (it silently returns `state` when `remaining > 1e-7`, i.e. **a shortfall skips the whole state return** — but inventory is reserved at booking, so the normal path has enough).
- **Scheduler / Night:** `runScheduler` (Night) advances the order; per-zone `applyZoneDECommit` fires at `ZONE_COMPLETE` (`scheduler/index.ts:1170-1190`). At final completion the whole-field `applyCropWorkOrderCompletion` is deliberately skipped for zoned D/E ops (`:2668-2706`). Since the opening field always has zones, the default path is zoned.
- **Observation / alert:** zone `phiUntilDay` is in the zone plot; `get_field_status` `phiClock` (field-wide) scans completed work orders, so it still reports the last spray's PHI. `get_field_status.rei` stays `null` on zoned fields because `field.rei` is never set (F-01).
- **Ledger / NAV / invariants:** zoned spray consumes inventory value without an expense posting; the only `consumeSpray` effect is inventory reduction. No invariant checks `field.rei`, `plantBack*`, or annual rate.
- **Evidence class:** `source-verified`.

## Verdict

**Partially functional.** Creation and activation parity and per-zone validation are sound, but the default zoned completion path bypasses the settlement owner (F-01), so REI/plant-back/drift/ledger/standing consequences do not occur; per-zone buffer geometry is provisional and per-zone annual-rate state disagrees with the field-level violation scan (F-07).

