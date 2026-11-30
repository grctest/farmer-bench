# Stage 07 — Spatial zones and per-zone truth

**Stage verdict:** Zoned state, yield factor and NAV are live; per-zone history consistency partial (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `FIELD_ZONES_MIN/MAX`, `assertFieldZones`, `fieldZonesYieldFactor` | `engine/field-zones.ts` | source-verified |
| Zone build from samples / plan | `field-zones.ts#buildFieldZonesFromSamples`/`#buildFieldZonesFromPlan` | source-verified |
| `rollupZoneScalars`, `describeFieldZones` | `field-zones.ts` | source-verified |
| `zoneHistories` committed at zone creation | `field-zones.ts:513-523` | source-verified |
| `zoneCropValues` in NAV under `realism_v1`; null on zone-less standard | `scoring.ts:1103`; `realism/zone-nav.ts:21` | source-verified |
| `zoneBriefingAlerts` live | `observe-views.ts:2655`; `realism/zone-observation.ts:36` | source-verified |
| Per-zone store not refreshed at harvest | `crop-zone-commit.ts:375-388` | **F-04** — source-verified |

**Trace:** zone commit → `assertFieldZones` → `describeFieldZones` reader cross-check → `field.zones/zoneHistories/zoneSoils` → `agronomy.ts` per-zone stand update → `zoneCropValues` → `computeNav`; alerts via `zoneBriefingAlerts`. Standard ruleset keeps zone-less fields bit-identical.

**Findings:** [F-04](../findings-and-fixes.md), [F-06](../findings-and-fixes.md).

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `crop-zones.ts#zoneStandPlanterParity / #harvestZone`, `realism/zone-nav.ts#zoneCropValues`. No dispatcher probe, live provider, `bun test` or full suite was run.
