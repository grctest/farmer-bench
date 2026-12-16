# Findings and fixes - irrigation and water rights

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## F27-01 - High - VRI-weighted delivery is charged as full ordered millimetres

- **Evidence (SV):** `src/farmbench/engine/water-rights.ts` `applyIrrigateCompletion` computes `settlement = settleVariableIrrigation(field, appliedMm)`, then `effectiveMm = weightedMm * deliveryFactor` where `weightedMm` is the acreage-weighted zone effective depth. Immediately after, `volumeMl = irrigationVolumeLitres(appliedMm, order.acres)` and `energyKwh = irrigationEnergyKwh({ mm: appliedMm, acres: order.acres, well })` charge the **full ordered** millimetres, and `rights` increments `usedMl` by that volume. With two equal zones at factor 0.5, the soil receives 0.5 x ordered water while the right and the energy bill consume 1.0 x.
- **Impact:** the precision-water lever cannot save water or pumping cost; it only redistributes it. That is materially misleading and economically punishing for the exact persona it serves. The prior-audit lead reproduces in current source.
- **Fix:** derive `pumpedMm` from the settlement (`sum(effectiveMm x acres)/order.acres`, or per-zone litres summed) and use it for `irrigationVolumeLitres`, `irrigationEnergyKwh` and the `usedMl` increment; keep `appliedMm` only for the order record. If the pump is intentionally modelled as moving full volume, then the soil should receive the full volume and VRI should be documented as redistribution-only.
- **Positive regression:** two equal zones at 0.5 and 1.5 consume the same right volume as uniform 1.0; two zones at 0.5 consume half.
- **Negative regression:** a single zone at 1.5 consumes 1.5 x volume and is clamped by the annual right.

## F27-02 - Medium - Fertigation legs can activate in different passes

- **Evidence (SV):** `schedule_fertigation` books irrigation and fertilizer orders atomically and rolls both back if fertilizer booking fails, but `lat.md/land-water.md#Farm utilities` states it "does not promise that two independently scheduled operations activate in the same pass." Activation is a separate `activate_work_order` per order.
- **Impact:** the agent can pay for fertilizer that is not applied in the same irrigation pass, weakening the pairing the tool advertises.
- **Fix:** persist a shared `fertigationPairId` on both orders and have `activateOperationWorkOrder` activate the pair together (or refuse a split activation), with rollback if either cannot bind.
- **Positive regression:** activating the irrigation leg activates the fertilizer leg in the same pass.
- **Negative regression:** if fertilizer capacity is unavailable, neither leg activates and no cash posts twice.

## F27-03 - Low - Caller growth stage may fill a missing stage authority

- **Evidence (SV):** `resolveIrrigationAuthority(field.cropStand?.stage, effectData.growthStage)` prefers persisted state but accepts the caller stage when the stand is absent, and `stageWeight` changes effective mm.
- **Impact:** on a field with no stand the stage weight is caller-influenced; low practical risk because there is no crop to benefit.
- **Fix:** default to the neutral stage when there is no stand instead of reading `effectData`.
- **Positive regression:** a bare field irrigates at the neutral weight regardless of a supplied stage.
- **Negative regression:** a standing potato field at grain fill uses the persisted 1.4 weight even if the caller says seedling.
