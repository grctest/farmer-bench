# Gate 3 — Progressive and bounded

**Gate verdict: Partially functional.** Nightly decay, grade ladders and cut-cycle progression are bounded and integer-safe where they settle, but the stress gradient is neutral on the default zoned path (F1), the grade's delayed-day and heat terms are inconsistently wired (F9/F19), and the per-cut thermal threshold is half the published 650 °C·d (F18).

## Trace tuple

| Field | Value |
|---|---|
| Public tool / action & schema | `harvest_field`, `manage_storage action=hold_flowers`, `end_day`/`end_phase`, `settle_florist_demand`. |
| Registration / availability | Clock tools `end_phase`(78)/`end_day`(79) phase-preview only; dispatcher owns the transition (`clock.ts#clockToolEntries`, `dispatcher.ts#invokeToolCore`). |
| Handler | `advanceStoredCropQuality` (`crop-quality.ts:1264`), `advanceFlowerQuality` (`flower-quality.ts:153`), `flowerHarvestGrade` (`:56`), `evaluateFlowerQuality` (`:85`). |
| Engine mutation | `remainingVaseLifeDays`, `turgorPct`, `damagePct`, `grade`, `quantity` (shrink), `lastFlowerDecayOrdinal`, `storageLossPct`. |
| Scheduler / Night caller | `agronomy.ts:2196` calls `advanceStoredCropQuality(state.inventory, clock, state.structures)` only at `phase==='night'`. |
| Persisted state | `storageQuality.flowerQuality`, `storageQuality.lastFlowerDecayOrdinal`, `grade`, `quantity`, `valueCents`. |
| Observation / alert | `FLOWER_EXPIRY_DEADLINE`/`FLOWER_EXPIRED` notices (`flower-enterprise.ts:1007-1018`), expiry deadline wall via `cropYearDeadline` + `recordNightNotice` mirror. |
| Recovery action | Re-cool via `manage_storage action=hold_flowers`, sell in-window, paid disposal. |
| Buyer / disposal gate | `persistedFlowerSaleGrade` floors to `cull`; cull sale/disposal only. |
| Ledger / NAV | Decay shrinks `quantity` and `valueCents` (`crop-quality.ts:1353-1356`), so NAV falls monotonically; no ledger posting until sale/disposal. |
| Evidence | **source-verified**. |

## Progression bounds (derived, not probed)

- **Nightly vase-life decay** — `decayPerDay = (1 + temperaturePenalty + humidityPenalty) × spoilage`, with `temperaturePenalty = clamp((T−4)×0.18,0,3)`, `humidityPenalty = humidity<80 ? clamp((80−RH)×0.03,0,2) : 0`, `spoilage ∈ [1,2]` (`flower-quality.ts:170-176`). No cooler stamps: `T=24`, `RH=55` → `1+3+0.75 = 4.75/day` (with spoilage 1). Cooler at 3.5 °C/92.5 %: `1+0+0 = 1/day`. Monotone: `remaining = max(0, remaining − days×decayPerDay)`; integer-safe `remainingVaseLifeDays` rounded to 0.1 (`:207`).
- **Damage/turgor** — `damagePct += days×decay×2` clamped 0–100; `turgorPct -= days×decay×3` clamped 0–100 (`:181-186`). Grade cascade: `remaining ≤ 0` or `damage ≥ 75` → `cull`; `<35 % initial` or `damage ≥45` → at least `florist_c`; `<65 %` or `damage ≥25` → at least `florist_b` (`:189-201`). Index into `FLOWER_GRADES` never moves up (only `Math.max`), so no free regrade.
- **Shrink** — `targetLoss = clamp((afterIndex−beforeIndex)×0.01,0,0.05)`, `appliedLoss = max(targetLoss, previousLoss)`, `keep=(1−applied)/(1−prev)` (`crop-quality.ts:1341-1348`); bounded ≤5 % cumulative per downgrade, quantity rounded to integer bunch count for `unit==='bunch'`.
- **Cut-cycle progression** — `cutsThisYear` starts 0 (`createFlowerCuttingState:181`), increments once per completion (`crop-completion.ts:1641`) and stops at `expectedCutsPerYear=4` via `flowerHarvestReady` (`flower-contract.ts:139`). Non-final cut resets stand to `planted` with zero GDD and quality 1 (`:1631-1643`) — a deliberate reset *within* the year, with no arbitrary reset elsewhere. Fill-cut replay is pinned by `assertFlowerCutRolloverReplay` (`crop-zones.ts:1137`).
- **Harvest grade stress** — `flowerHarvestGrade`: `stress = quality×100 − infection − hail − frost − waterStress − delayedDays×4 − heatLossPct`, thresholds 88/72/50 (`flower-quality.ts:68-79`). `evaluateFlowerQuality` computes turgor/stem/bloom/vase with clamps (20–140 cm, 20–100 %, vase ≥1) (`:104-129`).
- **Per-cut GDD** — `gddAccrued` accumulates until `gddTarget=650`, but `stageForStandGdd` marks `flowering` at `0.5×650 = 325` °C·d (`phenology.ts:662`, `:186`). This is a bound mismatch with the catalog's `to_maturity_c_days:650`/`maturity_stage:'flowering'` contract (F18, Medium).
- **Delay wiring** — whole field passes `daysDelayed = harvestDelayDays(stand, clock)` (`crop-completion.ts:1446`); zoned passes hard `0` (`crop-zone-commit.ts:1039`) so the `delayedDays×4` term never fires on the default path (F9).
- **Heat wiring** — `flowerHarvestGrade` reads `FLOWERING_HEAT_RULES[cut_flowers]` (`minimumHotDays:1`, 2–4 %/day, `flower-quality.ts:57-67`), but the only `evaluateFlowerQuality` caller (`crop-quality.ts:921`) does **not** pass `floweringHotDays`, so this explicit term is dead. Heat still reaches grade indirectly through `floweringHeatFactor → thermalQuality → cumulativeQuality` (`agronomy.ts:2020-2031`), so economic effect is retained (F19, Low).

## Per-entity verdict (gate 3)

| Entity | Progressive/bounded verdict |
|---|---|
| Crop | Heat/water/N monotone and clamped on whole-field; zoned neutral (F1); flowering at 325 not 650 °C·d (F18). |
| Stand | Counter bounded at 4; within-year reset documented; day-365 reset is by design but conflicts with contract (F13). |
| Bunch lot | Decay monotone, clamped, integer-safe; cold-chain rate wrongly applied to unassigned whole-field lots (F2). |
| Florist outlet | Once-per-day + cap bounded; cap bypassable via `sell_direct` (F17); cull leftover value not prorated (F5). |
