# Stage 5 — Volume, energy and stage weights

Verdict: **Fully functional** (technically). Evidence class: **source-verified**; runtime not re-probed.
Economics are reported separately in stage 12 / IEW-02.

Every formula is handler/engine-derived and changes persisted soil water, right usage and cash — not just a notice.

## Evidence matrix

| Claim | Source symbol / line | Evidence class | Result |
|---|---|---|---|
| `LITRES_PER_ACRE_MM = 4,046.8564224`; negative depth rejected | `water-rights.ts#irrigationVolumeLitres` (862–870), constant at 88 | source-verified | Pass |
| `wellCapacityMm` = 1,440 min/day × condition × source drought availability | `#wellCapacityMm` (366–384); `#droughtAvailabilityForSource` (150–159) | source-verified | Pass |
| `irrigationEnergyKwh` divides ML by efficiency clamped 0.05..1 at 1.8 kWh/ML default | `#irrigationEnergyKwh` (873–889) | source-verified | Pass |
| Tariff 11 ¢/kWh surface, 10 reclaimed, 12 else, whole safe-integer cents | `#irrigationEnergyCostCents` (892–908); settlement tariff 1920–1932 | source-verified | Pass |
| Stage weights: corn flowering 1.5, grain fill 1.25, soybean/potato grain fill 1.4, planted/emergence 0.7 | `#IRRIGATION_STAGE_WEIGHTS` (911–924), `#irrigationStageWeight` (931–941) | source-verified | Pass |
| Pumped mm → litres → usedMl; effective mm → soil water | `applyIrrigateCompletion:1814–1817, 1888–1909, 1911–1937, 1957–1993` | source-verified | Pass |
| Capacity clamp disclosed, not silent | `IRRIGATION_CAPACITY_CLAMPED` notice (1820–1841) | source-verified | Pass (RESOLVED-5) |
| Caller tariff overrides ignored | `buy_water_right.ignoredArgs` (water.ts:363–366); settlement uses `right.energyCostCentsPerKwh` | source-verified | Pass (RESOLVED-6) |

## Complete trace

- **Exposed:** no standalone "volume" or "energy" tool — both are engine authorities reached through `irrigate_field`/`schedule_irrigation` and previewed on `get_water_status.plannedMm/plannedAcres/projectedEnergyCostCents` (`water.ts:127–128, 261–307`).
- **Reachable:** `get_water_status` is phase `*`; the mutation tools are M/A/E. `plannedMm` is advisory; settlement reprices from the persisted order's `effectData.mm`.
- **Executed:** settlement computes `remainingRightMm` and `remainingCapacityMm` (with `droughtSeverityForState(state)` and `right.sourceType`), clamps `appliedMm = min(requested, remainingRight, remainingCapacity)`, then `deliveryFactor = stageWeight × uniformityFactor × setbackEfficacy`, and (per-zone or whole-field) `effectiveMm`. Volume and energy are computed from `appliedMm`, not `effectiveMm`: the pump is charged for what it moved, while the yield-relevant water is what the soil kept.
- **Effective:** `usedMl += volumeMl` on the held right, soil `waterMm = min(fieldCapacity, waterMm + effectiveMm)`, a persisted `IrrigationEventState` records `volumeMl/energyKwh/costCents/wastedWaterMm`, and a balanced `utilities`/`cash` ledger posting debits the exact whole-cent cost. `stageWeight` therefore changes persisted field water while the tariff changes cash.
- **Observable and recoverable:** `NOTICE-IRRIGATION-CAPACITY-CLAMPED`, `NOTICE-IRRIGATION-OVERAPPLICATION`, `NOTICE-PIVOT-UNIFORMITY`, `NOTICE-WATER-CALLER-INPUT-IGNORED` and `irrigation_allocation` violation record the clamp, waste, uneven delivery, ignored keys and over-allocation. `get_water_status` previews cost and capacity.
- **Settled and durable:** one ledger posting and one `cashCents` decrement on completion; `#assertWater` bounds `usedMl` and event fields. Empties at `appliedMm <= 1e-9` post no cash.
- **Repeatable and economical:** guard paths fail safely; a second pass is limited by remaining right/capacity and `pumpedTodayLitres`. Energy per season is ~831¢ (well) / ~1,219¢ (surface) — negligible; see IEW-02.

Finding raised at this stage: none technical. **IEW-02 (Low)** is the economic caveat (energy cannot drive the decision); no code fix is proposed.
