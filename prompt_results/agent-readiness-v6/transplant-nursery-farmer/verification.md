# Verification — transplant nursery (102)

## Method (no shell, no tests run)

- Read prompt 102 in full; §1 lat files actually read: `lat.md/crops.md`
  (Crop development, Greenhouse climate and IPM incl. transplant paragraphs
  lines 73,125-127), `enterprise-economics.md` (Varieties and soil grading),
  `tools.md`, `tool-catalog.md`, `tool-plumbing.md`, plus root
  `README.md`/`CHANGELOG.md`. Prompt-named `plan-prompts.md` /
  `agent-readiness.md` / `remediation-state.md` do not exist under `lat.md/`
  (S-01). `lat_locate` returned no matches in this session; heading grep +
  direct reads were used.
- Traced: `TOOL_REGISTRY` → `cropAnimalExpansionToolEntries`
  (`raise_transplants`/`plant_transplants`) →
  `raiseTransplants`/`useTransplantBatch`/`transplantWeatherFactor`/
  `transplantAlerts` (`transplants.ts`) → `createPlantingWorkOrder`
  transplant branch (`registry-work-order-planting.ts`) → frost gate
  (`water-rights.ts#frostPlantingGate`) → `applyPlantCompletion`
  (`crop-completion.ts`) → Night `advanceTransplantNight`
  (`labor-system.ts:842`) → observation (`observe-views.ts:4055-4084`,
  `greenhouse.ts:226-244`) → scheduler marker clearing
  (`scheduler/index.ts:150`).
- Symbol existence + callers grep-verified for every §4 symbol:
  `TRANSPLANT_CROPS`, `raiseTransplants`, `useTransplantBatch`,
  `transplantWeatherFactor`, `transplantAlerts`,
  `cropAnimalExpansionToolEntries`, `createPlantingWorkOrder`,
  `advanceTransplantNight`, `clearTransplantFieldMarkers`,
  `frostStandFailed` (writer only — no consumer), `replantRecommended`.

## Evidence classes

- **source-verified:** all stage matrices, including the dead-roll finding
  (absence of consumer grep-verified across `src/farmbench/engine`).
- **committed-artifact:** `tests/harvest-context.test.ts:252` and
  `tests/unit/v6-domain-night.test.ts:294` exercise `transplantWeatherFactor`
  only as a bonus multiplier — consistent with F102-01's "cosmetic" reading.
- **historical:** prompt §Current notes (hand-off live — confirmed;
  F102-01 health-field claim — contradicted by current source, narrowed).
- **runtime-probed:** none. Bonus/cost arithmetic is source-derived
  (profile table + caps in `yield.ts:495-515`); no season was played.

## Limitations

1. Whether dispatcher context always supplies a seed (frost-gate forecast
   authority, `registry-work-order-planting.ts:1321-1324`) was traced in
   source but not runtime-probed; with no seed the gate defaults forecast to
   5 °C and does not gate. Flagged here rather than ranked, as public
   dispatcher sessions bind a run seed by construction (lat.md/tools.md).
2. Target-seeds-per-acre values per crop live in catalog data; economics are
   given as formulas/bounds, not per-crop profit claims.
3. Writes confined to `prompt_results/agent-readiness-v6/transplant-nursery-farmer/`.
   No source/tests/catalogs/`lat.md/`/prompts modified.
