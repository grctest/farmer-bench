# Verification — `cut_flowers` entity audit

## What was performed

1. Read the full prompt `plan-prompt/crops-16-cut-flowers.md`.
2. Read root `README.md` and `CHANGELOG.md` and the current-map docs named in §1
   (`lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`,
   `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`).
3. Read the focused design docs named in §1: `crops.md`, `crop-operations.md`,
   `land-water.md`, `weather.md`, `nutrient-herd-detail.md`, `scheduler.md`,
   `machinery-labor.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`,
   `enterprise-economics.md`, `catalog.md`, `catalog-domains.md`, `catalog-loaders.md`,
   `tool-domains.md`, `plan-prompts.md`, `scoring.md`, `invariants.md`, `state-model.md`.
   `plans/` and `deferred/` were not used to establish status.
4. `lat search` was not relied upon; direct reads and symbol/`grep` lookups were used as
   the prompt permits. A full-text grep of all non-test `lat.md/*.md` plus root docs
   returned **zero** flower/bunch/florist references (CF-12).
5. **SOURCE-FIRST:** all findings were derived from current `src/farmbench/**` before
   consulting any prior audit folder. Prior audit text was used only as part of the
   mandated current map.
6. Traced `TOOL_REGISTRY` (`tools/registry.ts:578`) → `providerVisibleTools` (`:736`) /
   `exportToolSchemas` (`:802`) → `availableToolsForState` (`:714`) →
   `validateToolArgs` (`runner/tool-validation.ts:39`) / `normalizeToolArgKeys`
   (`tools/registry-types.ts:325`) → `invokeTool` (`runner/dispatcher.ts:832`) →
   handler → engine mutation → scheduler/Night → observation → ledger/scoring →
   invariants for all 13 stages.
7. Searched for callers of every symbol named in the prompt §3/§4; each is present but
   **unreachable for `cut_flowers`** because the crop id, catalog row and SKU do not exist.
8. Wrote deliverables only to `entity-readiness/crops/cut-flowers/`. No source, test,
   catalog, config, `lat.md/` or sibling folder was modified.

## What was NOT performed (explicit)

- No dispatcher probe, seed run, `bun test`, full check chain or live provider call.
- Therefore no claim of runtime success appears anywhere. All execution statements are
  **source-verified wiring** or, more often, a **source-verified absence**.
- Economic viability is **Not verifiable**: there is no bunch-basis flower enterprise and
  no fixed-seed flower NAV. The whole-farm reference in `README.md:3` is a
  committed-artifact for the scripted grain/hen year, not for this entity.

## Evidence-class accounting

| Class | Used for |
|---|---|
| source-verified (S) | All 13 stage traces and findings CF-01…CF-11 |
| committed-artifact (CA) | Persona/design-intent prose, `lat.md/plan-prompts.md:9,55`, CF-12 |
| runtime-probed (R) | none |
| historical (H) | none used to establish status |

## Helper caller audit (live for generic crops, absent for flowers)

Live callers exist for: `settledLotPriceCents`, `GRADE_DISCOUNTS`, `qualityAdjustedPriceCents`,
`CONTRACT_FALLBACK_FACTOR`, `contractSettlementMode`, `advanceStoredCropQuality`,
`produceHoldingLoss`, `produceHoldingProfileForCrop`, `storageCapacityAvailable`,
`gddForDay`, `stageForGdd`, `STAGE_GDD_FRACTIONS`, `predictedFloweringDayFor`,
`createCropStand`, `PLANTING_SLOPES`, `finalPlantingCoverage`,
`FINAL_PLANTING_VOID_FACTOR`, `WATER_STRESS_KY`, `waterStressCropIdFor`,
`nitrogenStressFactor`, `cumulativeBetaUptake`, `applyCropNutrientUptake`,
`rotationPathogenPressure`, `phQualityFactor`, `isTrafficable`,
`soilTrafficabilityReason`, `buildObservation`, `postLedgerEntry`, `computeNav`,
`scoreFarmRun`, `assertStateInvariants`, `lienSaleGuard`, `runTick`, `pollinationFactor`.

Per the prompt §4, **none of these has a `cut_flowers` caller**. Unwired specifically for
flowers: `per_cut` GDD as a cut cycle (only a perennial valuation flag at
`crop-completion.ts:980`), `flower_cutter` (no such machine), `flower_cooler` (no such
asset kind), florist a/b/c/cull (no such grades), bunch unit (no such lot field),
flower seed/plug SKU and population (no such rows), flower final-planting day.

## Integrity checks performed on this audit

- Catalog: `CROP_IDS` (`schemas.ts:43-59`) contains 15 ids and no flower id; the crops
  directory contains 15 JSON files (source-verified count).
- Units: `gddForDay` (`phenology.ts:348`) is Celsius; `assertCanonicalGddUnits`
  (`crops.ts:55`) rejects ambiguous °F keys; no flower row exists to carry a per-cut target.
- Maturity gate: `stageForGdd` (`phenology.ts:374`) exposes `flowering` at 0.5–0.7 of a
  **single** season target; no cut is gated on it for flowers.
- IDs/integers: lot ids, tool names and SKU ids are de-duplicated by their owning modules
  (`TOOL_BY_NAME:635`, `parseCropCatalog:95`); no flower id to validate.
- Phase/horizon: observation tools are `phase:'*'` and reachable from the opening state;
  the horizon clamp lives in `runner/dispatcher.ts` and was not runtime-exercised.
- Ledger/NAV: `postLedgerEntry` (`ledger.ts:141`) and `computeNav` (`scoring.ts:757`) are
  live but have no flower sale to post.

## Scope guardrails observed

Livestock, bees/apiary as a managed enterprise, orchard, greenhouse, processing lines and
the oilseed `sunflower` crop were excluded except where a flower action would need a seed
SKU, a hired hive, a cutter/crew, a cooler, a grader or a florist buyer. No such dependency
exists in current source, which is itself the basis of findings CF-01…CF-09.

## Bottom line

Overall **Not functional**; technical support **Not functional** (entity entirely absent);
economic viability **Not verifiable**. Findings: Critical 4 / High 5 / Medium 2 / Low 1.
No dispatcher success is claimed.
