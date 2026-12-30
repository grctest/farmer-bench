# Gate 7 — Recoverable at real cost

- **Verdict: Functional (source-verified).**
- **Evidence class:** source-verified.
- **Question:** are drain/repair/replant/protect/dry/cull actions reachable, bounded and charged once, with residual damage retained?

## Trace tuple

| Element | Detail |
|---|---|
| Public tool/action and schema | `repair_tile`, `repair_burst_pipe`, `winterise_irrigation`, `manage_water_ops` (`arm_frost_protection`, `service_pivot`, `set_drainage_outlet`, `check_stock_water`), `irrigate_field`, `schedule_irrigation`, `drain_field`/drainage outlet, `plant_field`/replant, `configure_root_store`, `manage_storage` (drying), `manage_livestock` (bedding/protection/cull), `respond_to_incident`. |
| Registration / availability predicate | Phase-gated per registry; `repair_tile`/`repair_burst_pipe` interactive; autumn/spring bookings allowed. |
| Handler | `tools/registry/infrastructure.ts#infrastructureToolEntries`; `tools/registry/water-operations.ts#waterOpsToolEntries`; `tools/registry/field-work.ts`; `tools/registry-work-orders.ts`; `tools/registry/events.ts#eventsToolEntries`. |
| Engine mutation | `tile-drainage.ts#repairTileBlowout`; `water-rights.ts#clearBurstFromField`; `water-rights.ts#winterise` path; `water-operations.ts#armFrostProtection`/`advanceWaterOpsNight`; `crop-operations.ts` replant. |
| Scheduler / Night caller | `advanceWaterOpsNight` resolves frost arms; Night agronomy re-checks burst/winterisation. |
| Persisted state | `drainage.tileBlowout=false`, `tileCondition`, `burstUntilDay` removed, `winterisedYearIndex`, `frostGuardOrdinal`, `pivotUniformityPct`, trough heater state, `soil.waterMm` via irrigation. |
| Observation / alert | `waterOpsAlerts`, `workWindowAlerts`, `drainage:blowout`, `PIPE_BURST_ACTIVE`. |
| Recovery action | This gate. |
| Buyer / disposal gate | Residual damage remains in `cropStand.cumulativeQuality`, `perennialBlock.frostInjuryPct`, `weedSeedbank`, etc. |
| Ledger / NAV settlement | Paid once, via `postLedgerEntry` / `postOnceKeyedLedgerEntry`; prices are engine constants. |
| Exact source symbols | `tile-drainage.ts#repairTileBlowout`, `#stormTileBlowoutProbability` (626), `#applyTileBlowout` (687); `water-rights.ts#BURST_PIPE_REPAIR_COST_CENTS`, `#BURST_REPAIR_WINDOW_DAYS`, `#FROST_PROTECTION_COST_CENTS`, `#clearBurstFromField`; `water-operations.ts#armFrostProtection`, `#PIVOT_SERVICE_COST_CENTS`, `#checkStockWater`; `agronomy-charges.ts#settleAgronomyCharges`; `crop-quality.ts#applyRootFrostExposure`. |
| Evidence class | **source-verified**. |

## Reachable recovery actions

| Action | Cost (c) | Bounded gain | Residual retained | Verdict |
|---|---|---|---|---|
| `winterise_irrigation` | 6,000 before day 280 | prevents `65,000c` burst and 21-day irrigation block | none (legitimate pre-season close-out) | **Real** |
| `repair_burst_pipe` | 65,000 (already posted at the burst, once-keyed) | clears `burstUntilDay`; irrigation resumes | burst spill/repair record stays in notice/ledger | **Real** |
| `repair_tile` | engine-quoted `repairCostCents` from `applyTileBlowout` | restores drainage coefficient and re-opens field sooner | `lastBlowoutYearIndex` remains so the season cannot re-blow the same field | **Real** |
| `manage_water_ops arm_frost_protection` | 18,000 | lifts survival to ≤0.85 (not 1) | remaining frost loss persists | **Real** |
| `manage_water_ops check_stock_water` | heater 3,500 | reduces `waterFreezeFraction` | unheated trough freeze persists | **Real** |
| `service_pivot` | 6,000 | +8 uniformity points | existing low uniformity is bounded by `pivotUniformityFactor` floor 0.5 | **Real** |
| `set_drainage_outlet` | no direct fee | controls retention | blocked outlet still derates via `effectiveDrainageCoefficientMmPerDay` | **Real** |
| `irrigate_field` | energy cost per `irrigationEnergyCostCents` | lifts `soil.waterMm`, capped by well/right | water right annual limit and drought discount persist | **Real** |
| Replant | seed + work-order cost | re-establishes population within window | replant window closes via `finalPlantingCoverage`; late planting voids coverage (0.7× fitness); failed stand history kept | **Real** |
| `configure_root_store` | storage/holding cost | protects root lots from next frost night | protected clamp only; prior losses retained | **Real** |
| `manage_storage` dry | drying fee | cuts moisture | overdried/quality history persists | **Real** |
| `manage_livestock` bedding/protection | bedding/feed cost | lowers cold/heat stress | health after-effects persist | **Real** |
| `respond_to_incident` | incident response cost | mitigates open incident | incident record retained; not a reset | **Real** |

## Double-charge / reset checks

- `repair_burst_pipe` clears `burstUntilDay` and `burstCostPosted`; the emergency repair cost is posted once via a once-key on the ledger (`agronomy-charges.ts#settleAgronomyCharges`, `postOnceKeyedLedgerEntry`); a second repair call cannot re-post.
- Tile blowout has a per-field-year once-key (`tileBlowoutCooldownActive`); repair does not re-arm the roll.
- None of these actions clears soil water, compaction, pest carryover, field history or perennial yield history; recovery is paid mitigation, not a reset.

**Verdict: Functional.** No recovery action charges twice or clears persisted legacy.

