# 05 — Nightly decay and grade/spoilage

**Verdict:** Partially functional (source-verified): the Night caller is live and drives grade, but an unheld lot is decayed with the cooler setpoint.

## Evidence matrix

| Gate | Detail | Symbol / file | Class |
|---|---|---|---|
| Night caller | agronomy Night pass calls `advanceStoredCropQuality(state.inventory, clock, state.structures, state)` when `clock.phase === 'night'` | `agronomy.ts:2399-2407`; system order `agronomy` in `tick.ts` | source-verified |
| Flower branch | lots with `storageQuality.handlingClass === 'ornamental'` decay by vase life only (no US-grade, no grain rot); processed flower goods excluded | `crop-quality.ts#advanceStoredCropQuality` (1331-1430) | source-verified |
| Inputs | days since `lastFlowerDecayOrdinal` (idempotent, persisted), holding mode from the linked cooler's serviceability, temperature/RH from the linked cooler (not the lot stamp), `spoilageFactor` from `failedStorageSpoilageFactor` | `crop-quality.ts` (1350-1405) | source-verified |
| Decay curve | `advanceFlowerQuality`: `vaseLife -= days*decayPerDay`, turgor −3×/d, damage +2×/d, downgrade at 65 %/35 % of initial vase life or 25 %/45 % damage, cull at 0 vase life or 75 % damage | `flower-quality.ts#advanceFlowerQuality` (276-324) | source-verified |
| Grade write | grade is written onto `lot.grade` and `storageQuality.flowerQuality`; bunch quantity/value haircut up to 5 % per downgrade step | `crop-quality.ts` (1400-1425) | source-verified |
| Failed cooler | `flowerCoolingGate` fails on `asset.failed` or `condition <= 20`; then `holdingMode: 'no_cooler'` (24 °C) **and** `failedStorageSpoilageFactor` 1.25 | `crop-quality.ts` (1365-1398), `infrastructure-assets.ts#failedStorageSpoilageFactor` (1387) | source-verified |
| No cross-reuse | flower lots never hit the volatile shrink loop (unit is `bunch`), never get `coStoredMateRiskIndexes`, never get silo heating | `market-system.ts` (628-640) | source-verified |
| Invariant | per-lot `lastFlowerDecayOrdinal` prevents a double decay in one tick/second call | `crop-quality.ts` (1347-1351) | source-verified |

## Trace

- **Exposed:** no direct tool; the agent observes grade/vase life via `get_storage_status` and `observation.flowerCooler`.
- **Reachable:** runs every Night for every flower lot.
- **Executed:** pure mapping over `state.inventory`; result committed by the agronomy system.
- **Effective:** a cool humid hold preserves `florist_a` (1.0/day, 7-day vase life), while a no-cooler/24 °C hold decays ≈4.75/day → cull in ~1.5 nights; a failed cooler multiplies by 1.25.
- **Observable:** `remainingVaseLifeDays`, `turgorPct`, `damagePct`, `grade` on the lot; `flowerDecayProfile` helper for the prediction.
- **Settled:** no cash directly; the grade reaches price at sale (06).
- **Repeatable:** the days delta uses persisted `lastFlowerDecayOrdinal`, so replaying a tick is idempotent; multi-night gaps step proportionally.

## Gaps

- **FC-H2 (High):** when a lot is not held (`storageStructureId` undefined) the code still passes `quality.holdingTempC` (stamped 3.5 °C at harvest) into `advanceFlowerQuality`, so `flowerDecayParameters` selects `mode: 'cooler'`. An uncooled lot therefore decays at the chilled rate.
- `advanceStoredCropQuality` also writes `storedYearIndex` at harvest (via `harvestQualityOverlay`), so decay begins the day the lot is cut even if it is never cooled.
