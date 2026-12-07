# Findings and fixes

Ranked findings for the layer-photoperiod egg-output lens. Counts: **0 Critical, 0 High, 3 Medium, 2 Low**.

---

## ENV75-M1 - The light programme is free, so higher photoperiod has no modelled cost

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/poultry.ts#setLayerLightProgram` at lines 395-425; `src/farmbench/tools/registry/poultry.ts` light route
- **Why:** the handler writes `photoperiodHours` and returns `costCents: 0` with no ledger posting. There is no electricity, fixture, bulb-replacement or labour charge. An agent comparing 14 h with 18 h sees the same yield multiplier (the factor clamps at 14 h) and no cost, so the lighting decision has no economic tradeoff and the "maintained versus short-day" profit lens cannot price the maintained arm.
- **Exact fix:** add a lighting energy model keyed to the persisted hours (for example kWh = fixture kW × hours × birds/housing basis) and post it to `utilities`/`cash` on each Night, or charge a one-time programme setup plus a nightly energy line. Publish the cost beside `costCents` in the tool result and in the flock status.
- **Positive regression:** setting 18 h posts a strictly larger utilities debit and lowers profit versus 14 h on the same seed.
- **Negative regression:** setting the same hours twice does not post a second setup charge, and a flock with no lighting programme posts nothing.

---

## ENV75-M2 - The light tool only edits the first laying/rearing batch

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/poultry.ts#setLayerLightProgram` at lines 413-420; `src/farmbench/engine/poultry.ts#poultryFlockObservation` at lines 831-834
- **Why:** `findIndex` returns the first batch whose phase is `laying` or `rearing`. A flock can hold up to 12 batches (`MAX_POULTRY_BATCHES`), and `layerProductionFactor` weights every laying batch. Subsequent batches keep their old photoperiod, and the status read only describes the first one, so the agent cannot see or fix the others.
- **Exact fix:** accept an optional `batchId` and apply to that batch when supplied; otherwise apply the hours to every laying/rearing batch (or return the per-batch list and require a choice). Publish one flock row per batch with its own hours and multiplier.
- **Positive regression:** a flock with two laying batches shows both at 14 h after one default light call, and a `batchId` call changes only the named batch.
- **Negative regression:** an unknown `batchId` is rejected without changing any batch.

---

## ENV75-M3 - Shell quality is a static batch stamp, not derived from feed or health

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/poultry.ts#startForcedMolt` at lines 447-452 and `#advanceLayerProgramNight` at lines 671-683; `src/farmbench/engine/species-husbandry.ts#eggChoreGrade` at lines 90-114
- **Why:** `shellQualityPct` starts at 96/100, drops 6 on molt, and rises 4 after recovery. Nothing reads ration calcium, feed sufficiency, disease or herd health into it. `layerLayMultiplier` and the egg grade both consume the stamp, so a malnourished or sick flock produces the same shell grade as a healthy one. The prompt's "shell quality from feed and health" is not implemented.
- **Exact fix:** derive an effective shell quality in the tick from the persisted batch base, herd health and ration sufficiency (calcium/phosphorus availability), clamped 0-100; keep the molt stamp as a separate penalty. Feed the same derived value to `layerLayMultiplier` and `eggChoreGrade`.
- **Positive regression:** a flock on a calcium-deficient ration or with low health grades eggs below the same flock on a complete ration.
- **Negative regression:** a healthy, fully fed flock keeps today's grade, and molt still applies its own suppression.

---

## ENV75-L1 - Flock status omits the age/clock factor and reports only one batch

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/poultry.ts#poultryFlockObservation` at lines 821-874; `#layerAgeFactor` at lines 486-504
- **Why:** `layerLayMultiplier` multiplies the light factor by `layerAgeFactor`, but the status projection publishes only photoperiod, days-to-molt and molt recovery. An agent cannot tell whether a falling multiplier is light, age or shell quality, and with multiple batches only the first is described.
- **Exact fix:** add `ageFactor`, `shellFactor`, `lightFactor`, the batch id and the derived multiplier to the observation; emit one row per active batch.
- **Positive regression:** the published factors multiply to the published `layMultiplier` for the same batch.
- **Negative regression:** a flock with no poultry cycle still reports `registered: false` and the register action.

---

## ENV75-L2 - The Night program pass does not post the egg lot; collection does

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/poultry.ts#advanceLayerProgramNight` at lines 636-720; `src/farmbench/engine/species-husbandry.ts` collect branch at lines 346-444
- **Why:** the stage asks whether `advanceLayerProgramNight` posts the egg lot once. It does not: it only advances rearing/molt state. Eggs accrue as herd `productUnits` in the livestock tick and become an inventory lot only when the agent calls `perform_species_chore action=collect_eggs` (deterministic `EGG-CHORE-*` id). Until then they are not saleable inventory.
- **Exact fix:** if Night posting is intended, move the lot mint into `advanceLayerProgramNight` using the same grade helper and deterministic id, and make the chore a read/settlement of already-posted eggs. If collection is intended to remain the writer, document `collect_eggs` as the single writer in the flock status and remove the Night-write expectation.
- **Positive regression:** a fixed seed with a laying flock either produces one egg lot per day at Night, or explicitly reports collect as the required action with the uncollected units.
- **Negative regression:** a second call in the same day does not mint a duplicate lot.
