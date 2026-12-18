# Stage 4 — Source selection under drought

Verdict: **Fully functional** [source-verified; determinism derived from source, not probed]. `selectWaterSource` filters on volume and positive drought availability, sorts by cost → reliability desc → id, and the graded cuts are deterministic for a seeded drought severity.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `get_water_status` publishes `sources[]`, `recommendedSourceId`, `availabilityFactor`, `capacityLpm`, `requiredMl`, `recommendationBlocked`. |
| Reachable | Pass | Phase `'*'`; catalog attached via `ToolInvocationContext.catalog`. |
| Executed | Pass | `get_water_status` calls `selectWaterSource` with state-derived `requiredMl`/`requiredDailyLpm` and `droughtSeverityForState(state)`. |
| Effective | Pass | Same catalog cutoffs feed the purchase gate (`buy_water_right` rejects `SOURCE_UNAVAILABLE_DROUGHT`) and settlement (`right.sourceType`-graded availability in `wellCapacityMm`). |
| Observable/recoverable | Pass | Blocked recommendation names `enablingTool: buy_water_right` and a reason tied to severity. |
| Settled/durable | Pass | `droughtSeverityForState` derives from active events + clock; no caller key can set it (`WATER_OUTLET_OVERRIDE_KEYS`). |
| Repeatable/economical | Pass (static) | Sort is total (cost, reliability, canonical id ties). |

## Complete trace

- **Public tool/action & schema**: `get_water_status` (`action: get_status`, phase `'*'`), `buy_water_right`.
- **Registration/availability**: `tools/registry/water.ts:113-314`, `:318-517`.
- **Handler**: `get_water_status` computes crop demand from field soil deficit × stage weight (`water.ts:132-143`), `requiredMl`, `requiredDailyLpm` (`:148-151`), and calls `selectWaterSource` (`:152-160`); it maps every catalog source with `waterSourceDroughtAvailability`, `waterSourceReliableFlowLpm`, `waterSourceDailyCapacityLpm`, `waterSourceCostCents` (`:161-189`).
- **Engine mutation**: none in `get_water_status`. `buy_water_right` uses `waterSourceDailyCapacityLpm` for deliverability (`:406-424`) and rejects a zero-capacity source instead of persisting it.
- **Scheduler/Night caller**: event-driven severity via `droughtSeverityForState` (`water-rights.ts:393-402`) and `isEventActive(state.events, 'drought', ticks)`.
- **Persisted state/invariants**: `state.water.rights[].sourceType`, `state.events[]`, `state.clock.ticks`; catalog `sources[]` validated once at load (`catalog/water.ts#parseWaterCatalog`).
- **Observation/alert**: `get_water_status` block above; `recommendationBlocked.reason` is `no_catalog_source_available_under_drought` for severity ≥ 1, else `no_catalog_source_meets_required_volume`.
- **Ledger/NAV settlement**: source tariff flows onto the purchased right (`right.energyCostCentsPerKwh`, `water.ts:452-461`) and to the energy posting (stage 11).
- **Exact symbols**: `catalog/water.ts#selectWaterSource` (`:119-155`), `#waterSourceDroughtAvailability` (`:63-79`), `#waterSourceReliableFlowLpm` (`:49-57`), `#waterSourceCostCents` (`:82-92`), `#waterSourceDailyCapacityLpm` (`:101-109`); `water-rights.ts#droughtSeverityForState`; `catalog/data/water/water.json`.
- **Evidence class**: source-verified.

## Determinism (source-derived, not probed)

- Well cut `1 − 0.25·severity` (`water.ts:74`), reclaimed `1 − 0.1·severity` (`:75`), surface cutoff `0.35 + (1 − reliability)·0.5` with linear fall to zero at the cutoff (`:76-78`).
- Sort comparator (`:148-154`): `costCents(requiredMl)` ascending, then `right.reliability_pct - left.reliability_pct`, then `compareCodeUnits(left.id, right.id)`. No RNG.
- The seeded drought severity is `eventSeverityMagnitude(active)` clamped to [0,1], defaulting to 1 when a drought event is active without a parsed magnitude (`:401`).

## Notes

- `waterSourceDailyCapacityLpm` is explicitly advisory catalog math; the live pumping authority is `water-rights.ts#wellCapacityMm` (per `catalog-domains.md:41`).
- Shipped catalog has only a well and a surface row; the reclaimed branch is implemented but unreachable with the default catalog (Low note).
