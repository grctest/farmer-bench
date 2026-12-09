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

- **Re-verified:** `src/farmbench/engine/poultry.ts:406-425` still validates 8-18 h, writes `photoperiodHours` and returns `costCents: 0` with no ledger posting; `src/farmbench/tools/registry/poultry.ts:196-216` forwards the result without charging anything. The range is also mirrored by the persisted-state invariant at `src/farmbench/engine/state/invariants-livestock.ts:272-273`. Fix remains valid.

---

## ENV75-M2 - The light tool only edits the first laying/rearing batch

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/poultry.ts#setLayerLightProgram` at lines 413-420; `src/farmbench/engine/poultry.ts#poultryFlockObservation` at lines 831-834
- **Why:** `findIndex` returns the first batch whose phase is `laying` or `rearing`. A flock can hold up to 12 batches (`MAX_POULTRY_BATCHES`), and `layerProductionFactor` weights every laying batch. Subsequent batches keep their old photoperiod, and the status read only describes the first one, so the agent cannot see or fix the others.
- **Exact fix:** accept an optional `batchId` and apply to that batch when supplied; otherwise apply the hours to every laying/rearing batch (or return the per-batch list and require a choice). Publish one flock row per batch with its own hours and multiplier.
- **Positive regression:** a flock with two laying batches shows both at 14 h after one default light call, and a `batchId` call changes only the named batch.
- **Negative regression:** an unknown `batchId` is rejected without changing any batch.

- **Re-verified / scope corrected:** the handler limit is still live - `findIndex` over `laying`/`rearing` at `src/farmbench/engine/poultry.ts:413-420`, and `startForcedMolt` has the same first-laying-batch limit at `:439`. However, the claim that "the status read only describes the first one" is stale for the registry status: `manage_poultry action=status` now emits one row per batch (`src/farmbench/tools/registry/poultry.ts:239-251`). It remains true for `poultryFlockObservation` (`poultry.ts:831-834`). The finding is retained for the write path and the observation helper.

---

## ENV75-M3 - Shell quality is a static batch stamp, not derived from feed or health

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/poultry.ts#startForcedMolt` at lines 447-452 and `#advanceLayerProgramNight` at lines 671-683; `src/farmbench/engine/species-husbandry.ts#eggChoreGrade` at lines 90-114
- **Why:** `shellQualityPct` starts at 96/100, drops 6 on molt, and rises 4 after recovery. Nothing reads ration calcium, feed sufficiency, disease or herd health into it. `layerLayMultiplier` and the egg grade both consume the stamp, so a malnourished or sick flock produces the same shell grade as a healthy one. The prompt's "shell quality from feed and health" is not implemented.
- **Exact fix:** derive an effective shell quality in the tick from the persisted batch base, herd health and ration sufficiency (calcium/phosphorus availability), clamped 0-100; keep the molt stamp as a separate penalty. Feed the same derived value to `layerLayMultiplier` and `eggChoreGrade`.
- **Positive regression:** a flock on a calcium-deficient ration or with low health grades eggs below the same flock on a complete ration.
- **Negative regression:** a healthy, fully fed flock keeps today's grade, and molt still applies its own suppression.

- **Re-verified:** `shellQualityPct` is still written only at batch seed/placement, molt and molt recovery (`src/farmbench/engine/poultry.ts:163,370,451,678`); it is consumed by `layerLayMultiplier` (`:477`) and `eggChoreGrade` (`src/farmbench/engine/species-husbandry.ts:98-106`). No feed-sufficiency, ration-calcium or health input reaches it. Fix remains valid.

---

## ENV75-L1 - Flock status omits the age/clock factor and reports only one batch

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/poultry.ts#poultryFlockObservation` at lines 821-874; `#layerAgeFactor` at lines 486-504
- **Why:** `layerLayMultiplier` multiplies the light factor by `layerAgeFactor`, but the status projection publishes only photoperiod, days-to-molt and molt recovery. An agent cannot tell whether a falling multiplier is light, age or shell quality, and with multiple batches only the first is described.
- **Exact fix:** add `ageFactor`, `shellFactor`, `lightFactor`, the batch id and the derived multiplier to the observation; emit one row per active batch.
- **Positive regression:** the published factors multiply to the published `layMultiplier` for the same batch.
- **Negative regression:** a flock with no poultry cycle still reports `registered: false` and the register action.

- **Re-verified / corrected:** `poultryFlockObservation` (`src/farmbench/engine/poultry.ts:821-874`) still omits the age factor and reads one batch. The status route now emits one row per batch with `photoperiodHours`, `shellQualityPct` and `layMultiplier` (`src/farmbench/tools/registry/poultry.ts:239-251`), but it calls `layerLayMultiplier(batch)` with no clock (`:249`), so the age factor is 1 in the published value, and it does not apply the molt `0.15` override that `layerProductionFactor` applies (`poultry.ts:507-535`). The published multiplier and the applied multiplier therefore still disagree for aged or molting batches. Severity stays Low; the fix should make the published value use the same inputs as the tick.

---

## ENV75-L2 - The Night program pass does not post the egg lot; collection does

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/poultry.ts#advanceLayerProgramNight` at lines 636-720; `src/farmbench/engine/species-husbandry.ts` collect branch at lines 346-444
- **Why:** the stage asks whether `advanceLayerProgramNight` posts the egg lot once. It does not: it only advances rearing/molt state. Eggs accrue as herd `productUnits` in the livestock tick and become an inventory lot only when the agent calls `perform_species_chore action=collect_eggs` (deterministic `EGG-CHORE-*` id). Until then they are not saleable inventory.
- **Exact fix:** if Night posting is intended, move the lot mint into `advanceLayerProgramNight` using the same grade helper and deterministic id, and make the chore a read/settlement of already-posted eggs. If collection is intended to remain the writer, document `collect_eggs` as the single writer in the flock status and remove the Night-write expectation.
- **Positive regression:** a fixed seed with a laying flock either produces one egg lot per day at Night, or explicitly reports collect as the required action with the uncollected units.
- **Negative regression:** a second call in the same day does not mint a duplicate lot.

- **Re-verified:** `advanceLayerProgramNight` (`src/farmbench/engine/poultry.ts:636-720`) still only advances rearing/molt state and writes no inventory lot; the egg lot is minted by the `collect_eggs` chore as `EGG-CHORE-<herd>-<year>-<day>` (`src/farmbench/engine/species-husbandry.ts:346-444`, id at `:415`). Fix options remain valid.

## Enhancement pass summary

| Finding | Disposition | Evidence |
|---|---|---|
| ENV75-M1 light programme free | Confirmed | `poultry.ts:406-425`; `registry/poultry.ts:196-216` |
| ENV75-M2 first-batch only | Corrected (scope; Medium kept) | `poultry.ts:413-420,439,831-834`; `registry/poultry.ts:239-251` |
| ENV75-M3 static shell quality | Confirmed | `poultry.ts:163,370,451,678`; `species-husbandry.ts:98-106` |
| ENV75-L1 status factors | Corrected (partially stale; Low kept) | `registry/poultry.ts:249`; `poultry.ts:821-874` |
| ENV75-L2 Night does not post egg lot | Confirmed | `poultry.ts:636-720`; `species-husbandry.ts:346-444` |

Counts: confirmed 3, corrected 2, invalidated 0, superseded 0, needs-runtime 0, new 0. All claims are source-verified; no runtime was probed.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| ENV75-M1 light programme free | Medium | OPEN | No register fix; `poultry.ts:406-425` still returns `costCents: 0` with no ledger posting. |
| ENV75-M2 first-batch only | Medium | DUPLICATE prompt_results/entity-readiness/animals/layer-hen/findings-and-fixes.md#NEW-02 | Same `findIndex` first `laying`/`rearing` limit at `poultry.ts:413-420`; canonical layer-hen NEW-02. |
| ENV75-M3 static shell quality | Medium | OPEN | `shellQualityPct` only written at `poultry.ts:163,370,451,678`; no feed/health input. |
| ENV75-L1 status factors | Low | OPEN | `registry/poultry.ts:249` publishes `layerLayMultiplier(batch)` without clock or molt override; `poultryFlockObservation` omits the age factor. |
| ENV75-L2 Night does not post egg lot | Low | BY-DESIGN lat.md/livestock-systems.md:151 | Design states `collect_eggs` books the nightly accrual and never mints units; Night owns accrual, collection owns the lot (`species-husbandry.ts:346-444`). |
<!-- closure-pass:end -->
