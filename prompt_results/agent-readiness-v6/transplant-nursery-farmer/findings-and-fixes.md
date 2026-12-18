# Findings and fixes — transplant-nursery-farmer (v6 re-audit)

All findings below are **source-verified** against the current `src/farmbench` tree. No tests were run and no dispatcher/provider probe was performed, so no finding claims a runtime outcome. Severity rubric is the prompt's. Finding IDs preserve the prior audit's vocabulary where applicable.

## Severity summary

| ID | Severity | Status | Title |
|---|---|---|---|
| `F102-03` | **Critical** | New | Batch cell cap + population floor make every transplant planting impossible on the 40-acre opening; `plant_transplants` cannot select a zone |
| `F102-02` | **Low** | Still open | Zero-health batch can be planted into a fully bound work order; night-cold factor spans only 0.9–1.0 |
| `F102-04` | **Low** | New | `raise_transplants` handler accepts a `crop` alias that the closed schema rejects |
| `F102-05` | **Low** | New | `transplantWeatherFactor` is exported but has no live caller |
| `F102-06` | **Low** | New (adjacent/generic) | `zoneStandPlanterParity` is exported but has no live caller |

No High or Medium findings are open on current source.

---

## `F102-03` — Critical — transplant establishment is impossible on the recorded opening

**What is broken (source-verified).** `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (`plant_transplants`, order 154) passes only `{fieldId, cropId, frostOverride}` plus the transplant options into `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`. Its schema admits no `zoneId`/`zones`, so `#parseZoneScope` (`src/farmbench/engine/zone-fanout.ts`) always resolves whole-field scope and `createZonedPlantingWorkOrder` books `bookedAcres = 40` on the default opening (`src/farmbench/engine/scenario.ts#buildOpeningFarm`, `acres: 40`). `#seedPopulationOutcome` then refuses when `transplantCells / (targetPlantsPerAcre × bookedAcres) < 0.2`. `MAX_TRANSPLANT_CELLS = 20_000` (`src/farmbench/engine/transplants.ts`) cannot reach 20% for **any** published crop: even pumpkin needs 42,000 cells on 40 acres (21,000 on one 20-acre zone), and dry bean needs 840,000. Every call returns `VALIDATION_ERROR {field:'transplantCells', reason:'transplantCells must provide at least 20% of target population', minimumTransplantCells}` with unchanged state — the batch is not consumed and no work order is persisted.

**Why it is Critical.** It is a core-loop blocker for the entire narrow strategy: a legal batch cannot establish any field, so stage 2 never becomes effective and stages 3–5 cannot be exercised end-to-end. The refusal is non-destructive (no state corruption/mint), which is why it is not a state-corruption finding.

**Exact fix (file/symbol).**
1. `src/farmbench/engine/transplants.ts#MAX_TRANSPLANT_CELLS` — replace the fixed `20_000` with a published, source-derived per-batch budget large enough for the hardest supported crop on a full opening field, e.g. derive from `seedPopulationBandFor`/catalog seed rates and opening acreage (`ceil(0.2 × maxTargetPlantsPerAcre × maxFieldAcres)`, at least 840,000 for dry bean on 40 ac; a generous round figure such as 1,000,000 is acceptable if published). Keep the invariant check in `src/farmbench/engine/state/invariants-extra.ts` in sync.
2. `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (order 154) — add `zoneId` and `zones` to `plant_transplants.inputSchema.properties` and forward them into the `createPlantingWorkOrder` args (`{fieldId, cropId, ...frostOverride, ...(zoneId ? {zoneId} : {}), ...(zones ? {zones} : {})}`) so `parseZoneScope` can honor an agent-selected zone. Document that `bookedAcres` then follows the zone.
3. `src/farmbench/tools/registry-work-order-planting.ts#seedPopulationOutcome` — when returning the refusal, include the actual `bookedAcres`, `targetPlantsPerAcre`, and an actionable `enablingTool: 'raise_transplants'` so the agent is told how many cells to raise rather than an unattainable minimum. (Optional hardening: allow a greenhouse/protected multiplier to be declared in the transplant preview so a smaller cell count can be justified.)

**Positive regression scenario.** On the recorded opening (F-001, 40 ac, two ~20-ac zones), raise a pumpkin batch with ≥42,000 cells (after the cap fix) or define/select a small zone with `plant_transplants` zone args; expect `plant_transplants` → `OK`, a persisted `active`/`reserved` `plant_crop` work order with `effectData.transplantBatchSnapshot`, `seedSource:'transplant_batch'`, and a stand whose population includes `transplantHealthFactor`.

**Negative regression scenario.** Attempt `plant_transplants` with a 20,000-cell batch on the unchanged 40-ac whole-field path; expect `VALIDATION_ERROR` naming `minimumTransplantCells` ≥ 42,000 with state unchanged, no work order persisted, and the batch still in state. Also attempt a forged/unknown `batchId` and a batch whose `transplantCells` disagree with the snapshot; expect `UNKNOWN_ID` / `VALIDATION_ERROR` and no capacity minted.

---

## `F102-02` — Low — zero-health batch plantable; weather factor never kills

**What is broken (source-verified).** `src/farmbench/engine/transplants.ts#useTransplantBatch` checks readiness, expiry, field vacancy, and crop, but never rejects `healthPct <= 0`. `#transplantHealthPopulationFactor` returns 0 for non-finite/negative health, so a zero-health batch banks `transplantHealthPct = 0` and is consumed into a bound work order whose stand has zero population — the agent still pays the bound labour/machine slot and loses the plug cost. Separately, `#weatherFactorForNightMin` returns `0.9`, `0.95`, or `1` by night minimum (`≤0`, `≤5`, else), so `transplantWeatherFactor`/`transplantEstablishmentPreview` can discount but never kill establishment; the private helper is the live authority used by both preview and settlement. This is the item the prompt marks still open; confirmed at its current owner.

**Why Low.** Localized to a guard and a bounded factor; the frost planting gate (`#plantingFrostAssessment` → `frostStandFailed`) provides a separate cold-kill channel, so this is not a total weather-survival bypass. It is nonetheless materially misleading economics at the batch card.

**Exact fix (file/symbol).**
1. `src/farmbench/engine/transplants.ts#useTransplantBatch` — after computing `effectiveHealthFactor` (~line 475), add `if (effectiveHealthFactor <= 0) return {ok: false, code: 'TRANSPLANT_BATCH_DEAD', enablingTool: 'raise_transplants'};` and mirror the guard in `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` for `options.transplantBatchSnapshot.healthPct <= 0`.
2. `src/farmbench/engine/transplants.ts#weatherFactorForNightMin` — widen the authority so a hard frost can kill establishment using the published hardiness (e.g. accept a `cropId` and use `src/farmbench/engine/weather.ts#FROST_CROP_HARDINESS_C` with `src/farmbench/engine/timing-curves.ts#frostKillFactor`; return 0 below the crop hardiness and 0.9–1.0 above), and route both `#transplantWeatherFactor` and `#transplantEstablishmentPreview` through one exported helper so preview and hand-off never diverge. Alternatively, leave the factor advisory and state explicitly in the card's `establishmentBasis` that cold only discounts; the zero-health guard is the non-negotiable part.

**Positive regression scenario.** Drive a nursery batch's `healthPct` to 0 via `advanceTransplantNight` (sustained humidity disease pressure), then call `plant_transplants`; expect `TRANSPLANT_BATCH_DEAD` with `enablingTool:'raise_transplants'`, unchanged state, batch still present, and no work order created.

**Negative regression scenario.** With `healthPct = 100` and a seeded night minimum below the crop hardiness, the preview and the banked `transplantHealthPct` should both report a failed/zero stand (not 0.9), and a duplicated call with a consumed `batchId` must still return `UNKNOWN_ID` with no second charge.

---

## `F102-04` — Low — `crop` alias accepted by handler but rejected by schema

**What is broken (source-verified).** `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (`raise_transplants`, ~line 879) reads `stringArgAny(input, 'cropId', 'crop_id', 'crop')`, but the declared `inputSchema` lists only `cropId` and `crop_id` with `additionalProperties: false`. `src/farmbench/tools/registry.ts#canonicalizeProviderSchema` and `#aliasExpandedSchema` plus `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES` do not define `crop → cropId`, so `src/farmbench/runner/tool-validation.ts#validateToolArgs` rejects a call that uses `crop` with `VALIDATION_ERROR` before the handler runs.

**Exact fix (file/symbol).** Either delete `'crop'` from the `stringArgAny` fallback list in `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (make handler match the schema), or add `crop: 'cropId'` to `TOOL_ARG_ALIASES` in `src/farmbench/tools/registry-types.ts` and add `crop` to the `raise_transplants.inputSchema.properties` so the alias survives canonicalization and validation. The former is the smaller, safer change.

**Positive regression scenario.** `raise_transplants` with `{fieldId, cropId:'pumpkin', cells:100}` → `OK` with `batchId` and `costCents: 1200` (100 × 12¢).

**Negative regression scenario.** `raise_transplants` with `{fieldId, crop:'pumpkin', cells:100}` → currently `VALIDATION_ERROR` (documented as such after the fix); with `{fieldId, cropId:'maize', cells:100}` → `UNKNOWN_CROP`; with an unknown key → `VALIDATION_ERROR` and unchanged state.

---

## `F102-05` — Low — `transplantWeatherFactor` has no live caller

**What is broken (source-verified).** `src/farmbench/engine/transplants.ts#transplantWeatherFactor` is exported (and described in `lat.md/crops.md`) but a repository-wide search finds only its definition. `#transplantEstablishmentPreview` calls the private `#weatherFactorForNightMin` directly using its own `nightMinC`, so the exported authority is dead while a duplicate path is live. This is helper/advertisement drift, not an economic bug today.

**Exact fix (file/symbol).** In `src/farmbench/engine/transplants.ts`, make the single exported authority live: either have `#transplantEstablishmentPreview` call `#transplantWeatherFactor(seed, day, yearIndex)` (accepting one extra weather lookup) and delete the private `#weatherFactorForNightMin` duplicate, or export `#weatherFactorForNightMin` as the authority and implement `#transplantWeatherFactor` in terms of it, with preview calling the exported helper. Keep the night-by-night forecast (`#transplantNightForecast`) on the same helper.

**Positive regression scenario.** Changing the cold-factor curve in one exported helper changes both the observation card's `expectedEstablishmentPct` and the banked `transplantHealthPct` identically.

**Negative regression scenario.** A caller invoking the exported `transplantWeatherFactor(seed, day, yearIndex)` gets the same factor the preview and hand-off bank for that seed/day (no second formula).

---

## `F102-06` — Low — `zoneStandPlanterParity` has no live caller (adjacent/generic)

**What is broken (source-verified).** `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity` is exported as the stand/planter parity authority but a repository-wide search finds only its definition. Zoned transplant settlement writes `transplantHealthFactor`/`transplantBonusPct` into work-order `effectData` (`src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries`, ~1043–1046) and zoned stand creation happens in `src/farmbench/engine/crop-zones.ts#plantZone` / `src/farmbench/engine/crop-zone-commit.ts`, but no caller verifies that the resulting zone stand's `targetPlantsPerAcre`, `planterDepthIn`, and `downForcePsi` agree with the booked work-order terms. This is a pre-existing generic issue (also reported in other v6 audits), not introduced by the transplant strategy; included because the prompt names the symbol as relevant.

**Exact fix (file/symbol).** Call `zoneStandPlanterParity` from `src/farmbench/engine/crop-zone-commit.ts` at the zoned plant settlement site (where `effectData.kind === 'plant_crop'` is applied to zone stands), passing the created stand and the order's `targetPopulationPerAcre`/`planterDepthIn`/`downForcePsi`; on `false`, either refuse with a specific `PLANTER_PARITY_MISMATCH` code or publish a bounded advisory warning in the work-order result. Preserve legacy whole-field behavior.

**Positive regression scenario.** A zoned plant order with matching stand/order planter settings completes and the parity check returns `true` with no warning.

**Negative regression scenario.** A zoned order whose `effectData.planterDepthIn` differs from the created zone stand's `planterDepthIn` is flagged/refused with a specific code and no silent stand creation.

---

## Resolved since prior audit (do not re-report)

1. **Planting hand-off live, no direct-seed substitution** — `registry-work-order-planting.ts#createPlantingWorkOrder` + `#cropAnimalExpansionToolEntries` (154): consumed batch → bound `plant_crop` work order, `seedSource:'transplant_batch'`, `seedCostCents:0`, no seed inventory charged.
2. **`replantRecommended` counts as a failed stand** — `createPlantingWorkOrder` (`failedStand = stage === 'failed' || replantRecommended === true`).
3. **`TRANSPLANT_CROPS` gained flower crops** — `cut_flowers`, `sunflower_flowers`.
4. **`F102-01` resolved** — `TransplantBatchState.healthPct`, `#advanceTransplantNight`, `#useTransplantBatch` banks `transplantHealthPct`, `#applyPlantCompletion` multiplies stand population. The stale claims in `frontend_reports/102-transplant-nursery-farmer/report.md` and `core_plans/_work/findings_index.jsonl` are **historical** only.
