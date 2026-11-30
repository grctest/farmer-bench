# Stage — Spatial zones and per-zone truth — CRP-ready strip 35 — Fully functional

Audited against current `src/` for entity `crp_ready_strip_35`. Evidence classes: SV=source-verified, CA=committed-artifact, RP=runtime-probed, H=historical. Runtime was not re-probed; no dispatcher path is claimed to succeed.

## Evidence matrix

| Claim | Evidence | Source symbol | Result |
|---|---|---|---|
| assertFieldZones bounds 1–6 / 0–200 / 0.01 tolerance | SV | `field-zones.ts#assertFieldZones; FIELD_ZONES_MIN/MAX; ZONE_YIELD_POTENTIAL_MIN/MAX` | PASS |
| buildFieldZonesFromSamples/FromPlan persist zones+soils+histories | SV | `field-zones.ts:314,381,484-526` | PASS |
| rollupZoneScalars + fieldZonesYieldFactor consumed | SV | `field-zones.ts:556-557; realism/zone-nav.ts:70` | PASS (FIXED) |
| zoneCropValues reaches NAV; standard bit-identical | SV | `scoring.ts:1103; realism/zone-nav.ts` | PASS (FIXED) |
| zoneBriefingAlerts under realism_v1 | SV | `observe-views.ts:2655; realism/zone-observation.ts` | PASS |

## Complete trace

- **Tool**: `get_zones` / zone commit read via describeFieldZones; realism_v1 `zoneBriefingAlerts`.
- **Schema**: samples or plan (exactly one), maxZones, zoneId/acres/yieldPotentialPct admitted by exported schema.
- **Availability**: `availableToolsForState` gates zone tools behind realism_v1; standard fields have no zone keys.
- **Handler**: Zone commit builds and asserts zones, requires the reader to agree, mirrors zone histories and writes zones/zoneSoils/zoneHistories.
- **Mutation**: Invalid count, out-of-range potential or acre mismatch throws a specific TypeError before state changes (non-destructive).
- **Night**: Zone crop stands and harvest are processed by crop-zone-commit.ts in the Night completion path.
- **State**: Zone arrays, zoneSoils and zoneHistories persist; standard absence keeps legacy hashes frozen.
- **Observation**: describeFieldZones returns zoneCount, yieldFactor, scalars and sharePct; zoneBriefingAlerts observes realism_v1.
- **Ledger**: zoneCropValues sums per-zone stands into crop assets exactly once under realism_v1.

## Open findings for this stage

- `L-04` (see `findings-and-fixes.md`)
- `L-06` (see `findings-and-fixes.md`)

## Regression scenarios

- **Positive:** a correctly formed action reaches the handler, mutates the expected state once and is observable in the next read/NAV.
- **Negative:** a forged price, wrong crop, insufficient cash, invalid zone or blocked precondition is refused with a specific non-destructive code and a disclosed enabling tool.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `crop-zones.ts#zoneStandPlanterParity / #harvestZone`, `realism/zone-nav.ts#zoneCropValues`. No dispatcher probe, live provider, `bun test` or full suite was run.
