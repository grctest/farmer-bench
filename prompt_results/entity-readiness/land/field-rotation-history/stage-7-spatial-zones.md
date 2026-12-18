# Stage 7 — Spatial zones and per-zone truth (field history)

**Verdict: Partially functional** [source-verified]. Zones, bounds, builders, per-zone history, yield factor and NAV are committed to state; `zoneBriefingAlerts` and `zonedRotationPenaltyFactor` are live symbols. But per-zone crop history is **not disclosed** by any observation surface — FH-C. Runtime not re-probed.

## Gate classification

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `get_zone_detail` and zone-aware work-order tools exposed; `zoneBriefingAlerts` live. |
| Reachable | Pass | Zone ids discovered via `get_zone_detail`; `createFieldZones` under `realism_v1`. |
| Executed | Pass | `assertFieldZones`, `createFieldZones`, `fieldZonesYieldFactor`, `zoneHistories` writes live. |
| Effective | Pass | Zone penalty reaches stand quality (FH-A is a magnitude defect, not absence); zone NAV via `zoneCropValues`. |
| Observable/recoverable | **Fail (FH-C)** | `zoneBriefingAlerts` emits only completion/stress/pen-health/withdrawal/flower alerts; `get_zone_detail` omits history; only merged field history is published. |
| Settled/durable | Pass | Zone series capped/ordered/deduped by invariant; `standard` keys absent → no-op. |
| Repeatable/economical | Pass (technical) | Deterministic builders; economics not probed. |

## Evidence matrix

| Claim | Source symbol | Class | Notes |
|---|---|---|---|
| 1–6 zones, 0–200 potential, 0.01 acre tolerance | `field-zones.ts#FIELD_ZONES_MIN:31`, `#FIELD_ZONES_MAX:34`, `#ZONE_YIELD_POTENTIAL_MIN:36`, `#ZONE_ACRES_TOLERANCE:41`, `assertFieldZones:73` | source-verified | Consumed by `advanced-systems.ts:2457-2512`, `registry-work-order-harvest.ts:743` |
| Builders live | `field-zones.ts#buildFieldZonesFromSamples`, `#buildFieldZonesFromPlan`, `#createFieldZones:492` | source-verified | `createFieldZones` is atomic writer for zones/zoneSoils/zoneHistories |
| Rollup and yield factor live | `field-zones.ts#rollupZoneScalars`, `#fieldZonesYieldFactor:175`, `:554` | source-verified | Zone quality factored into zone planning |
| Zone histories committed | `field-history.ts#withFieldZoneHistories:593-622`, `field-state.ts:143-145` | source-verified | Atomic with field merge refresh |
| Zone NAV | `realism/zone-nav.ts#zoneCropValues:17`; `scoring.ts#computeNav` delegates | source-verified | Null on zone-less standard fields → bit-identical |
| `zoneBriefingAlerts` live but no history disclosure | `realism/zone-observation.ts:45-69` → `zone-observability.ts#buildZoneAlerts:559-617`; caller `observe-views.ts:5034` | source-verified | **FH-C** |
| Absent zone keys bit-identical under `standard` | `field-history.ts:544` (zoned factor returns 1), `:597` (mirror is no-op); `zone-nav.ts:31` (null) | source-verified | Guards verified as code paths |

## Complete trace

- **Public tool/action & schema:** `get_zone_detail` (`zoneId` required, `fieldId` optional, paging ≤ 25); `manage_zones`/`build_field_zones` tools; `get_zone_alerts` (same `buildZoneAlerts` source).
- **Registration & availability predicate:** `advanced-systems.ts` zone tools gated by `realism_v1`; `observability.ts` read tools phase `'*'`.
- **Handler:** `createFieldZones` writes zones/zoneSoils/zoneHistories atomically (`field-zones.ts:492-521`); zoned harvest commits via `crop-zone-commit.ts`.
- **Engine mutation:** `FieldState.zones`, `zoneSoils`, `zoneSpray`, `zoneHistories`, `zoneApplicationLogs`.
- **Scheduler/Night caller:** `spatial/grid-tick.ts` ticks zone soil/stand truth; `scoring.ts#computeNav` values zone stands; `observe-views.ts:5034` builds alerts.
- **Persisted state & invariants:** `assertFieldZones` at build; `assertHistoryAndGradedLots` zone-series loop (`:2349-2374`); FH-B cross-consistency gap.
- **Observation/alert:** `zoneBriefingAlerts` (FH-C); `get_zone_detail` zone rows.
- **Ledger/NAV settlement:** `zoneCropValues` growing/perennial buckets; zone yield potential embedded at planting (no double application, `zone-nav.ts:66-68`).
- **Exact source symbols:** `field-zones.ts#assertFieldZones`, `#createFieldZones`, `#fieldZonesYieldFactor`; `field-history.ts#withFieldZoneHistories`, `#zonedRotationPenaltyFactor`; `realism/zone-observation.ts#zoneBriefingAlerts`; `realism/zone-nav.ts#zoneCropValues`.
