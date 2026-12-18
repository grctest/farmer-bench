# Stage 4 — Zone settlement (pivot seam)

Verdict: **Partially functional** [source-verified]. Per-zone factors are validated, applied once with a documented 0.5–1.5 cap, and consume the right's litres with state-derived energy cost; the completion path does not re-check the right's permitted acreage (SEAM-02).

Claim under test: `settleVariableIrrigation` applies per-zone factors up to the documented cap once and consumes the right's litres with state-derived energy cost.

## Evidence matrix

| Gate | Status | Evidence (source-verified) |
|---|---|---|
| Exposed | Pass | `set_variable_irrigation` (order 146, `field_work`, phase `M/A/E`, crop-animal-expansion.ts:250-290); description states "0.5–1.5, at most six zones". `irrigate_field` / `schedule_irrigation` also exposed (Stage 2). |
| Reachable | Pass | `setVariableIrrigation` (variable-irrigation.ts:136-165) requires a known field, 1–`MAX_VRI_ZONES = 6` entries, unique zone ids, finite factors in [0.5, 1.5], and each zone id present in `irrigationZoneIds(field)`. Malformed entries are refused wholesale, never partially applied. |
| Executed | Pass | `applyIrrigateCompletion` calls `settleVariableIrrigation(field, appliedMm)` (`water-rights.ts:1890`) and persists rows through `withIrrigationSettlement` (`1973-1976`); scheduler completion calls it once per completed order (`scheduler/index.ts:2689`). |
| Effective | Pass | `settleVariableIrrigation` (101-125) gives each zone `appliedMm` (pumped depth) and `effectiveMm = appliedMm × factor`, with `variableIrrigationFactor` (79-93) as the acreage-weighted legacy scalar. `applyIrrigateCompletion` weights zone `effectiveMm` by acres (1892-1904), multiplies by `deliveryFactor = stageWeight × uniformityFactor × setback.efficacyFactor` (1888-1889, 1861-1889), caps retained water at field capacity (1905-1910), and prices energy from the persisted well and `right.energyCostCentsPerKwh` with source-type fallback (1913-1932). |
| Observable / recoverable | Pass | Clogged/uniformity, capacity-clamp, over-application and caller-input notices are emitted (`water-rights.ts:1820-1836, 1994-2056`); zone `soilWaterMm` is mirrored onto `field.zones` (1977-1987) and readable via `get_field_status`/zone status. |
| Settled / durable | **Partial** | Rights `usedMl` and one `irrigationEvents` row post once (1933-1956); energy posts a single `utilities`/`cash` pair (2073-2089). But the right's **acres** are not re-checked at completion: `applyIrrigateCompletion` resolves the right (1761-1796) and never re-runs the `WATER_RIGHT_ACREAGE_EXCEEDED` test that order-time `checkIrrigationFeasibility` applies (`water-rights.ts:797-808`). SEAM-02. |
| Repeatable / economical | Pass (technical) | `setVariableIrrigation` clears stale `vriSettlement` (162), so a re-set cannot double-apply; once-keys and unique notice ids prevent duplicate postings. Economics not probed. |

## Complete trace

- **Public tool / action / schema:** `set_variable_irrigation` with `fieldId`/`field_id` and `rates: [{zoneId, factor}]` (≤6); `irrigate_field` with `fieldId`, `mm`, optional `machine_id`/`operator`.
- **Registration / availability:** orders 146 / 15.1, domain `field_work`, phase `M/A/E`, no gating predicate.
- **Handler:** `crop-animal-expansion.ts:259-288` → `setVariableIrrigation`; `field-work.ts:482-487` → `assertIrrigationOrderGates` → `createIrrigateWorkOrder`.
- **Engine mutation:** `field.variableIrrigation` on set; on completion `field.vriSettlement`, `field.zones[].soilWaterMm`, `field.soil.waterMm`, `water.rights[].usedMl`, `water.irrigationEvents[]`, notices, ledger.
- **Scheduler / Night caller:** `scheduler/index.ts:2689` completion pass → `applyCropWorkOrderCompletion` (`crop-completion.ts:1738, 1769-1770`) → `applyIrrigateCompletion`.
- **Persisted state / invariants:** zone factors bounded [0.5, 1.5] and ≤6; zone acres from `irrigationZoneIds` (managementZones or zones); water events capped at `MAX_IRRIGATION_EVENTS`; energy cost is a safe integer.
- **Observation / alert:** `fieldWaterBudget` and `waterService` (advisory) plus the writer's notices; enabling tools for blocked passes (`buy_water_right`, `repair_burst_pipe`).
- **Ledger / NAV settlement:** `costCents` debited to `utilities`, credited to `cash` once per pass; no NAV credit for the pivot (SEAM-03, Stage 5).
- **Exact source symbols:** `src/farmbench/engine/variable-irrigation.ts#settleVariableIrrigation`, `#variableIrrigationFactor`, `#withIrrigationSettlement`, `#setVariableIrrigation`, `#MAX_VRI_ZONES`; `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion`, `#irrigationEnergyCostCents`, `#irrigationEnergyKwh`; `src/farmbench/engine/scheduler/index.ts` completion pass.
- **Evidence class:** source-verified (no runtime probe).

## Stage note

The zone math and the single settlement writer are present and consistent with `lat.md/precision-agronomy.md#Variable rate`. The compliance gap is that the acreage bound is enforced only at order time; a right or field whose permitted acres changed between scheduling and completion is not re-validated when water and cash are actually written (SEAM-02).
