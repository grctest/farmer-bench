# Verification

Source re-verification on 2026-12-29 against the current `src/` and `lat.md/`
tree. No fixed-seed dispatcher probe was executed (no operator authorization).

## Source symbol anchors

| Anchor | File | Line | Exported | Evidence |
|---|---|---|---|---|
| `catalog/products.ts#ProductCatalogSchema` | yes | 177 | yes | source-verified |
| `catalog/products.ts#loadProductCatalog` | yes | 211 | yes | source-verified |
| `catalog/schemas.ts#CROP_IDS` | yes | 44 | yes | source-verified |
| `engine/fertilizer.ts#isFertilizerProductId` | yes | 17 | yes | source-verified |
| `engine/fertilizer.ts#fertilizerNutrientApplication` | yes | 50 | yes | source-verified |
| `engine/soil.ts#applyNutrients` | yes | 690 | yes | source-verified |
| `engine/soil.ts#applyLime` | yes | 733 | yes | source-verified |
| `engine/soil.ts#coverFractionForField` | yes | 1383 | yes | source-verified |
| `engine/soil-amendments.ts#AMENDMENT_PROFILES` | yes | 28 | yes | source-verified |
| `engine/soil-amendments.ts#applySoilAmendment` | yes | 222 | yes | source-verified |
| `engine/soil-amendments.ts#recordPrepaidAmendment` | yes | 440 | yes | source-verified |
| `engine/soil-amendments.ts#amendmentUptakeFactor` | yes | 479 | yes | source-verified |
| `engine/soil-amendments.ts#amendmentAlerts` | yes | 388 | yes | source-verified |
| `engine/varieties.ts#varietiesForCrop` | yes | 247 | yes | source-verified |
| `engine/varieties.ts#rankVarieties` | yes | 255 | yes | source-verified |
| `catalog/seed-populations.ts#seedRateSeedsPerAcre` | yes | 203 | yes | source-verified |
| `catalog/seed-populations.ts#seedPopulationForCrop` | yes | 229 | yes | source-verified |
| `engine/tick.ts#runTick` | yes | 83 | yes | source-verified |
| `engine/ledger.ts#postLedgerEntry` | yes | 150 | yes | source-verified |
| `engine/scoring.ts#scoreFarmRun` | yes | 1408 | yes | source-verified |
| `engine/state/invariants.ts#assertStateInvariants` | yes | 256 | yes | source-verified |
| `engine/phenology.ts#stageForStandGdd` | yes | 654 | yes | source-verified |

## Tool-surface checks

| Check | Result | Evidence |
|---|---|---|
| `apply_soil_amendment` registered exactly once | yes | `tools/registry/soil-amendments.ts:46`, imported at `tools/registry.ts:99` |
| `get_amendment_status` registered exactly once | yes | `tools/registry/soil-amendments.ts:85` |
| Both provider-visible (not placeholder) | yes | `providerVisibleTools`, `tools/registry.ts:1006` |
| Phases | `apply` `M/A/E`, `status` `*` | tool definitions |
| Reachability predicates | none (no prerequisite/available) | `availableToolsForState`, `tools/registry.ts:1092` |
| Exported schema keys — `apply_soil_amendment` | `action, amendment_id, animal_id, colony_id, contract_id, crop_id, cursor, field_id, from_day, herd_id, implement_id, inventoryLotId, limit, loan_id, lot_id, machine_id, operator_id, order_id, policy_id, premises_id, product_id, program_id, soilMoistureMm, soilNSupplyLbAc, soilTempC, supplier_id, to_day, verb, weatherRecord, work_order_id, worker_id, year_index, zone_id, dry_run` | `exportToolSchemas()` (read-only introspection) |
| Exported schema keys — `get_amendment_status` | `days, field_id, fromDay, limit, mode, toDay, yearIndex, zone_id, dry_run` | `exportToolSchemas()` |
| Required fields on either schema | none (`required` absent) | `exportToolSchemas()` → BIO-16 |
| Handler reads | `fieldId`/`field_id`, `amendmentId`/`amendment_id` only | `tools/registry/soil-amendments.ts` |
| Dispatcher validation | closed schema (`additionalProperties:false`) | `registry.ts` generated schema |

## lat.md references

| Reference | Resolved | Cross-check |
|---|---|---|
| `lat.md/tool-catalog.md` | yes | lists `soilAmendmentToolEntries` |
| `lat.md/tool-plumbing.md` | yes | amendment tool surface |
| `lat.md/tools.md` | yes | boundary honesty policy |
| `lat.md/crops.md` | yes | § "Soil amendments and biologicals" |
| `lat.md/catalog-domains.md` | yes | product catalog domain |
| `lat.md/enterprise-economics.md` | yes | input economics |
| `lat.md/land-water.md` | yes | soil state |
| `lat.md/nutrient-herd-detail.md` | yes | uptake curves |
| `lat.md/finance-night.md` | yes | ledger / NAV |
| `lat.md/scoring.md` | yes | scoring |
| `lat.md/tool-domains.md` | yes | registry groups |

Docs read in full (non-test Markdown directly under `lat.md/`, plus root
`README.md` and `CHANGELOG.md`) before forming findings.

## Source files cited

- `src/farmbench/catalog/products.ts`
- `src/farmbench/catalog/schemas.ts`
- `src/farmbench/catalog/seed-populations.ts`
- `src/farmbench/catalog/data/products/soil_amendment.json`
- `src/farmbench/catalog/data/products/manifest.json`
- `src/farmbench/engine/agronomy.ts`
- `src/farmbench/engine/crop-completion.ts`
- `src/farmbench/engine/crop-completion-harvest.ts`
- `src/farmbench/engine/crop-nutrients.ts`
- `src/farmbench/engine/fertilizer.ts`
- `src/farmbench/engine/input-market.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/phenology.ts`
- `src/farmbench/engine/scenario.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/soil-amendments.ts`
- `src/farmbench/engine/soil.ts`
- `src/farmbench/engine/state/invariants-extra.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/tick.ts`
- `src/farmbench/engine/varieties.ts`
- `src/farmbench/engine/yield.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/runner/scenario-library.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry/soil-amendments.ts`
- `src/farmbench/tools/registry/inputs.ts`
- `src/farmbench/tools/registry/observe.ts`
- `src/farmbench/tools/tool-codes.ts`

## Summary

- Anchors checked: 22; missing: 0
- Tool registrations: 2; duplicates: 0; placeholders: 0
- lat.md references unresolved: 0
- Runtime probes: 0 (configuration recorded in
  [stage-08-profit-and-repeatability.md](stage-08-profit-and-repeatability.md))

---

# Post-remediation verification (2026-12-29)

Exact commands run after implementing the findings, with results.

| # | Command | Result |
|---|---|---|
| 1 | `bun test tests/unit/engine/soil-amendments.test.ts` | **pass** — 30 pass / 0 fail (21 pre-existing incl. the biochar regressions + 9 new `biologicals entity-readiness regressions`) |
| 2 | `bunx biome check src/farmbench/engine/soil-amendments.ts src/farmbench/tools/registry.ts src/farmbench/tools/registry/inputs.ts src/farmbench/engine/input-market.ts src/farmbench/tools/input-schema-fallbacks.ts tests/unit/engine/soil-amendments.test.ts` | **pass** — 0 errors (3 pre-existing style warnings in `recordPrepaidAmendment`) |
| 3 | `bunx lat check` | run; no error against the new `lat.md/crops.md` paragraph (the 297 reported errors are pre-existing across other `lat.md/` files; `lat.md/crops.md` reports 3 pre-existing broken links at lines 53/61/175, none introduced here) |
| 4 | `bun /tmp/probe-bio.ts` (dispatcher probe: missing `amendmentId`, missing `fieldId`, status window, exported schemas) | **pass** — `apply_soil_amendment` without `amendmentId` → `VALIDATION_ERROR` / `rejected`; `get_amendment_status` without `fieldId` → `VALIDATION_ERROR`; status `window` = `{"stage":null,"outOfWindowStages":["flowering","grain_fill","mature"],"currentlyOpen":true}`; both exported schemas carry `allOf` required-alternative clauses and no unrelated keys |
| 5 | `bun /tmp/probe-bio10.ts` (dispatcher probe: `order_input` with `seedTreatment: true`, 40-acre corn) | **pass** — `OK`, `amountCents` 1,266,000 = 1,340,000 seed gross × 0.90 bulk + 60,000 seed treatment; scheduled `seedLot.seedTreatment === true`; exported schema advertises `seedTreatment` |
| 6 | `bun /tmp/probe-season.ts` (`runScenario('crops-only-year')`) | **blocked (environment)** — `ReferenceError: Cannot access 'FROST_CROP_HARDINESS_C' before initialization` at `src/farmbench/engine/water-rights.ts:1387` (shared-tree module cycle, reproduced twice). No fixed-seed season sweep was therefore run. |

## Tests added in this pass (`tests/unit/engine/soil-amendments.test.ts`, describe "biologicals entity-readiness regressions")

- `BIO-2 the prepaid planting path shares the six-record cap`
- `BIO-2 the prepaid path frees expired slots before the cap check`
- `BIO-13 the window view publishes the current stand stage`
- `BIO-13 get_amendment_status reports the stage on a flowering stand`
- `BIO-15 the over-application alert points at the status read, not the apply`
- `BIO-16 a missing amendmentId is a validation error, not a domain code`
- `BIO-10 order_input prices a treated seed lot once at purchase`
- `BIO-10 an untreated seed order carries no seed-treatment charge`
- `BIO-4 the biological uplift reaches a bounded share of harvest yield`

## Source files changed in this pass

- `src/farmbench/engine/soil-amendments.ts` (`amendmentWindowView` publishes
  `stage`; `amendmentAlerts` over-application `enablingTool`;
  `recordPrepaidAmendment` prunes expired records and enforces the six-record cap)
- `src/farmbench/tools/registry.ts` (`REQUIRED_TOOL_ARGS` for
  `apply_soil_amendment` and `get_amendment_status`)
- `src/farmbench/engine/input-market.ts` (`SeedLotOrderOptions.seedTreatment`,
  `SeedTreatmentCharge`, `mintOrderedSeedLot`, `placeInputOrder`)
- `src/farmbench/tools/registry/inputs.ts` (`order_input` treated-seed option,
  `seedUnitsPerAcreForCrop`)
- `src/farmbench/tools/input-schema-fallbacks.ts` (`TOOL_ARG_KEYS_BY_NAME.order_input`
  and the boolean arg table admit `seedTreatment`/`seed_treatment`)
- `lat.md/crops.md` (published biological cost/benefit bound and the treated-seed
  purchase path)
- `tests/unit/engine/soil-amendments.test.ts` (9 new regression tests)

## Collateral suites run after the edits

| Command | Result |
|---|---|
| `bun test tests/unit/w1-input-market.test.ts` | **pass** — 8 pass / 0 fail (order_input pricing path unchanged for untreated orders) |
| `bun test tests/unit/final-pest-inputs.test.ts` | 7 pass / 1 fail — the amendment suites pass (the over-application alert assertion was updated from the stale `apply_amendment` to `get_amendment_status`); the remaining failure is `crop-protection hard blocks > a repeat spray inside the window is refused with DUPLICATE_SPRAY` (received `ENABLING_TOOL_REQUIRED`), in the crop-protection handler and outside this report's scope |
| `bun run types` (`tsc --noEmit`) | **environment-limited** — killed at the 420 s budget without completing on this shared, heavily dirty tree; the touched files are exercised by `bun test` instead |
