# Stage 7 — Blowout, blowout repair and waterway

**Stage verdict: Partially functional (source-verified).** The blowout roll,
degradation, repair and waterway sediment are live; the readout omits age.

## Trace

| Gate | Item | Evidence |
|---|---|---|
| Seeded roll | at Night only, `uniform(seed, 'weather', yearIndex*365+day, 'tile-blowout:'+fieldId, 0)` compared against `blowoutProbabilityForField(..., storm: true)` | `agronomy-field-weather.ts:164-239` |
| Storm gate | `stormTileBlowoutProbability` returns 0 unless rain ≥25 mm or wind ≥15 m/s; otherwise base × (1 + 1.4×stormIntensity), capped 0.95 | `tile-drainage.ts:613-672` |
| Base probability | `tileBlowoutProbability` uses rain, slope, condition penalty, age penalty (≤0.35), blocked outlet (+0.08), controlled outlet (+0.08×retention); capped 0.9 | `tile-drainage.ts:559-610`, `agronomy-field-weather.ts:69-96` |
| Cooldown | at most one roll per field per crop year: `tileBlowoutCooldownActive` skips when `lastBlowoutYearIndex === yearIndex`; `stampTileBlowoutSeason` writes the key; repair leaves it in place | `tile-drainage.ts:712-735`, `agronomy-field-weather.ts:170-236` |
| Degrade | `applyTileBlowout` sets `tileBlowout: true`, clears `outletBlocked`, cuts `tileCondition` ×0.6 and `waterwayCondition` ×0.7; returns `repairCostCents` | `tile-drainage.ts:686-709` |
| Repair price | `tileBlowoutRepairCostCents` = `round(acres × installCostCentsPerAcre × 0.08)` (8% of install) | `tile-drainage.ts:674-684` |
| Repair edge | `repair_tile` (order 60.02, phase `M/A/E`) refuses when `tileBlowout !== true` with `NO_BLOWOUT`, refuses insufficient cash with `INSUFFICIENT_CASH` + `borrow_operating_line`, posts `structures`/`cash`, clears the flag, restores condition ≥0.9 and waterway ≥0.9, deletes `tileBlowoutDetail` | `infrastructure.ts:1149-1246`, `tile-drainage.ts:737-750` |
| Observation | `TILE_BLOWOUT` notice (`enablingTool: repair_tile`), `observe-alerts` blowout alert, `get_drainage_status`/`get_drainage_risk` state, `get_field_status.tileBlowout`/`tileBlowoutDetail` | `agronomy-field-weather.ts:220-236`, `observe-alerts.ts:1475-1484`, `observe-views.ts:5648-5653` |
| Recovery | `repair_tile` posts once and resets; repair does not re-arm the season roll | `infrastructure.ts:1160-1246` |
| Waterway conveyance | `waterwayConveyanceShare = min(1, waterwayFraction × 8 × condition)` | `tile-drainage.ts:438-445` |
| Waterway sediment | `waterwaySedimentLossKgHa` = `min(5,000, rain × slope × 2 × (1 − fraction × condition))`; routed via `waterwaySedimentLossForField` from the live agronomy soil-loss path | `tile-drainage.ts:772-813`, `agronomy.ts:1549-1556` |

## Findings

- **F-06 (Low)** — `get_drainage_status` calls `stormTileBlowoutProbability`
  without `yearsSinceInstall`, so the readout omits the age penalty the live
  roll uses; `get_drainage_risk` uses the (age-aware) base probability instead,
  so the two read-outs also differ in basis.
