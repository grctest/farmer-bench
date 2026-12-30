# Stage 1 — Orientation

**Goal:** before feeding, the agent can see the active feed lot, ration components,
reserve quality, moisture, wet-holding clock, mycotoxin index and spoilage warnings
through the public tool surface.

**Evidence class:** `source-verified`. No runtime probe was executed.

## Public surface traced

| Tool | Registry symbol | Phase | Availability predicate | Read-only |
|---|---|---|---|---|
| `get_observation` | `src/farmbench/tools/registry/observe.ts#observeToolEntries` → `src/farmbench/engine/observe.ts#buildObservation` | `*` | always | yes |
| `get_herd_status` | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` | `*` | always | yes |
| `get_welfare_report` | `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` | `*` | always | yes |
| `get_storage_status` | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` (order 1.4) | `*` | always | yes |
| `manage_livestock action=inspect` | `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` (order 81) | `M/A/E` | `state.livestock.length > 0` (`livestockToolEntries`) | yes (inspect) |

Availability: `manage_livestock` is hidden until `hasDomain(state,'livestock')`
(`src/farmbench/tools/registry.ts#availableToolsForState`); `get_*` reads are un-gated.
`get_storage_status` is excluded from dry-run wrapping.

## What is actually visible

- **Active feed lot / ration components / feed quality.**
  `get_herd_status` publishes `feedQuality`
  (`src/farmbench/tools/registry/foundation.ts`, `feedQuality: herd.feedQuality ?? …`)
  and `herdRationStatus.fedComponents` (from `herd.feedLot?.components`). It does **not**
  publish the raw `feedLot` object (feedLotId, rationId, phase, last ration-change day).
  `manage_livestock action=inspect` returns the whole `HerdState` (including `feedLot`,
  `feedQuality`, `feedReserveKg`, `feedReserveValueCents`), so the active lot id and
  component list are reachable through that action. `HerdDetailView`
  (`src/farmbench/engine/observe.ts#HerdDetailView`) is a `Pick` of `HerdObservation`
  and does **not** include `feedLot`/`feedQuality`.
- **Reserve quality.** `get_herd_status` calls
  `src/farmbench/engine/livestock-reserves.ts#reserveQualityReport` and publishes
  `feedQuality`, `reserves.feedQuality`, `usableFeedKg`, `feedDaysRemaining` and
  `alerts` ("low feed quality", "frozen water", "under one day cover"). The
  `reserveQualityReport` alert for low feed quality uses
  `feedQualityFromValue(feedReserveValueCents / feedReserveKg)` — the same share the
  tick consumes (`usableReserve`).
- **Moisture / wet-holding / mycotoxin / spoilage.** `get_storage_status` calls
  `src/farmbench/engine/drying.ts#preSaleStorageRiskView` (per lot) and publishes
  `moisturePct`, `wetHoldingHours`, `wetHoldingLimitHours`, `mycotoxinRiskIndex`,
  `siloHeatingRisk`, `nextDaySpoilagePct`, `sampleGradeSuspected`, `status`
  (`dry_safe|wet_holding|wet_limit_exceeded|heating|unknown`) and aeration
  `equilibriumMoisturePct`. `grainStorageRiskReadout` uses the same
  `mycotoxinRiskContextForLot` (catalog profile + field DON + aeration equilibrium)
  the sale-grade gate reads.
- **Observation lot slice.** `src/farmbench/engine/observe-views-slices.ts` projects the
  same `grainStorageRiskReadout` values (`wetHoldingHours`, `mycotoxinRiskIndex`,
  `sampleGradeSuspected`, `siloHeatingRisk`, `siloHeatingThresholds`, `enablingTool`) into
  each lot in `get_observation`.
- **Quarantined lots.** `buildObservation` builds `feedHazard`
  (`{ quarantinedLotIds, alerts, enablingTool }`) from `lot.quarantined === true` and
  emits a high-severity alert naming
  `manage_livestock action=manage_feed_safety`.

## Gaps found

- The active lot's ingredient-level hazard is **not** surfaced as an alert or status:
  `FEED_HAZARD_LOT` has no alert projection (F4) and the probe that would create it
  never fires on a real catalog SKU (F5).
- `get_herd_status` does not echo `feedLot` (including the `moldRisk`/assay decision or
  the last ration change), so the agent must call `inspect` to correlate the active lot.

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| `get_storage_status` exists, read-only, phase `*` | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` (order 1.4) | source-verified | pass |
| Storage risk readout is the shared lot truth | `src/farmbench/engine/drying.ts#preSaleStorageRiskView`, `#grainStorageRiskReadout`, `#mycotoxinRiskContextForLot` | source-verified | pass |
| `get_herd_status` exposes feed quality | `src/farmbench/tools/registry/foundation.ts` (`feedQuality`, `reserves` via `reserveQualityReport`) | source-verified | pass |
| `get_herd_status` does not expose raw `feedLot` | same file (no `feedLot` field) | source-verified | partial |
| Observation surfaces quarantined feed lots | `src/farmbench/engine/observe.ts#buildObservation` (`feedHazard`) | source-verified | pass |
| Observation surfaces grain risk per lot | `src/farmbench/engine/observe-views-slices.ts` | source-verified | pass |
| `manage_livestock action=inspect` reachable with livestock | `registry-livestock.ts#manageLivestock`; `livestockToolEntries` `available: state=>state.livestock.length>0` | source-verified | pass |

## Gate verdict

**Exposed:** pass (all five reads registered once, correct phase/domain).
**Reachable:** pass for the orientation reads; `manage_livestock` gated on livestock
ownership, which is the expected opening-state prerequisite.

