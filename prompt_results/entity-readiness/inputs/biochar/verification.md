# Verification

Source re-verification on 2026-12-29 against the current `src/` and `lat.md/`
tree. No runtime probe (fixed-seed dispatcher run) was performed; every result
below is **source-verified** unless marked committed-artifact.

## 1. Prompt-cited source anchors

| Anchor | File | Symbol | Exported | Callers in `src/` | Evidence class |
|---|---|---|---|---|---|
| `catalog/products.ts#ProductCatalogSchema` | yes | yes | yes | loader/validation | source-verified |
| `catalog/products.ts#loadProductCatalog` | yes | yes (L211) | yes | `catalog/loader.ts` L277 | source-verified |
| `catalog/schemas.ts#CROP_IDS` | yes | yes | yes | catalog joins | source-verified |
| `engine/fertilizer.ts#isFertilizerProductId` | yes | yes | yes | fertilizer guards | source-verified |
| `engine/fertilizer.ts#fertilizerNutrientApplication` | yes | yes | yes | fertilizer tool | source-verified |
| `engine/soil.ts#applyNutrients` | yes | yes | yes | fertilizer/manure paths | source-verified |
| `engine/soil.ts#applyLime` | yes | yes | yes | lime work orders | source-verified |
| `engine/soil.ts#coverFractionForField` | yes | yes | yes | `runoffForField`, `agronomy-field-weather` | source-verified — **does not read amendments** (B-3) |
| `engine/soil.ts#nitrateLeachingKgHa` | yes | yes | yes | `updateSoilWithFlux`, observation | source-verified — **does not read amendments** (B-3) |
| `engine/soil-amendments.ts#AMENDMENT_PROFILES` | yes | yes (L28) | yes | `applySoilAmendment`, observation | source-verified |
| `engine/soil-amendments.ts#applySoilAmendment` | yes | yes (L222) | yes | tool + `applyFinishedCompost` | source-verified |
| `engine/soil-amendments.ts#amendmentDurationDays` | yes | yes (L179) | yes | `isActiveAmendment`, observation | source-verified |
| `engine/soil-amendments.ts#isActiveAmendment` | yes | yes (L200) | yes | factors, alerts, observation | source-verified |
| `engine/varieties.ts#varietiesForCrop` | yes | yes | yes | planting/variety tools | source-verified |
| `engine/varieties.ts#rankVarieties` | yes | yes | yes | variety ranking | source-verified |
| `catalog/seed-populations.ts#seedRateSeedsPerAcre` | yes | yes | yes | planting rate | source-verified |
| `catalog/seed-populations.ts#seedPopulationForCrop` | yes | yes | yes | planting population | source-verified |
| `engine/tick.ts#runTick` | yes | yes (L83) | yes | runner/engine | source-verified |
| `engine/ledger.ts#postLedgerEntry` | yes | yes (L150) | yes | 500+ call sites | source-verified |
| `engine/scoring.ts#scoreFarmRun` | yes | yes (L1408) | yes | `state/nav.ts` | source-verified |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes (L256) | yes | `runTick` + dispatcher | source-verified |

## 2. Prompt-cited `lat.md` / repo docs

| Reference | Resolved | Notes |
|---|---|---|
| `README.md` | yes | 365-day horizon, NAV scoring, deterministic seed |
| `CHANGELOG.md` | yes | remediation wave notes |
| `lat.md/tool-catalog.md` | yes | `soilAmendmentToolEntries` named |
| `lat.md/tool-plumbing.md` | yes | registry/validation path |
| `lat.md/tools.md` | yes | amendment tools echo unmodelled args |
| `lat.md/crops.md` | yes | "Soil amendments and biologicals" section |
| `lat.md/catalog-domains.md` | yes | product catalog categories |
| `lat.md/enterprise-economics.md` | yes | enterprise economics |
| `lat.md/land-water.md` | yes | soil state / drainage |
| `lat.md/nutrient-herd-detail.md` | yes | uptake curves |
| `lat.md/finance-night.md` | yes | purchase cost / Night |
| `lat.md/scoring.md` | yes | NAV / scoring |
| `lat.md/tool-domains.md` | yes | result codes / schema fallbacks |
| `lat.md/state-seams.md` | yes | `AmendmentRecord` seam |
| `lat.md/invariants.md` | yes | amendment invariant mention |

## 3. Chain checks (source-verified)

| Link | Evidence |
|---|---|
| `TOOL_REGISTRY` → `providerVisibleTools` → `exportToolSchemas` | `tools/registry.ts` (registries built from `soilAmendmentToolEntries`; no duplicate name — duplicate check throws) |
| `availableToolsForState` | `tools/registry.ts` L1092: phase filter + `isAgentAdmitted`; amendment tools have no `available`/`prerequisite`; admitted in `M/A/E` (status `*`) |
| `validateToolArgs` / `normalizeToolArgKeys` | `runner/tool-validation.ts`: Ajv closed schema + alias expansion + `unsupportedToolArgs`; no required keys for `apply_soil_amendment` |
| `invokeTool` → handler | `runner/dispatcher.ts`: args normalised, handler invoked, `!isKnownToolCode` → `HARNESS_ERROR` (B-1), `assertStateInvariants` on next state |
| Handler → engine mutation | `tools/registry/soil-amendments.ts` → `engine/soil-amendments.ts#applySoilAmendment` (field record + ledger) |
| Engine → tick consumer | `engine/agronomy.ts` L1879 (uptake) and L2048 (water quality) inside `createAgronomySystem` |
| Delivery scheduler | `engine/market-system.ts` L1008 → `input-market.ts#deliverDueInputOrders`; morning gate inside |
| Night / persistence | no amendment Night writer; `runTick` validates each tick; `assertStateInvariants` includes `invariants-extra.ts` L566 |
| Observation | `observe-views.ts` L7642 (`soilAmendmentAlerts`) + `observe-alerts.ts` L4093 (`amendmentProfile`) |
| Ledger / NAV | `postLedgerEntry` balanced; `scoring.ts#collectRawSums` values inventory only, not amendment records (B-4) |
| Result-code registry | `tools/tool-codes.ts` — `OUT_OF_WINDOW` and `MISSING_INVENTORY` **absent** (B-1) |

## 4. Registry schema probes (source-derived, not runtime probes)

Materialised with `bun -e` from `TOOL_REGISTRY` (no run state, no dispatcher):

- `apply_soil_amendment`: generated closed schema, **no `required`**, properties
  include `field_id`, `amendment_id`, `inventoryLotId`, plus paging/zone and
  generic keys (B-7).
- `get_amendment_status`: generated read schema with `field_id`, `days`, `mode`,
  `limit`, `fromDay`, `toDay`, `yearIndex`, `zone_id`.
- `validateToolArgs(apply_soil_amendment, {fieldId, amendmentId})` → `{ok:true}`;
  adding `inventoryLotId`/`from_day`/`zone_id` also validates (`unsupportedArgs: []`),
  confirming silent acceptance.

## 5. `lat.md` documentation drift found

- `lat.md/crops.md` ("Soil amendments and biologicals") says
  `amendmentWaterFactor` "prices water holding" — in code it is a crop-quality
  multiplier, not a soil-water change (B-3).
- `lat.md/tools.md` claims the amendment tools echo any supplied-but-unmodelled
  argument; the `apply_soil_amendment` handler echoes only four soil/weather
  groups and silently drops paging/zone keys and `inventoryLotId` (B-7).

## 6. Summary

- Prompt anchors checked: 21; missing: 0.
- Unregistered result codes: 2 (`OUT_OF_WINDOW`, `MISSING_INVENTORY`).
- Runtime probes: none.
- Findings: 1 Critical, 3 High, 4 Medium, 2 Low.

## 7. Post-implementation verification (2027-01-01)

The audit above is the pre-implementation baseline; this section records the
commands run against the fixed working tree, with their results.

| Command | Result |
|---|---|
| `bun test tests/unit/engine/soil-amendments.test.ts` | 21 pass / 0 fail (8 original + 13 new biochar readiness regressions) |
| `bun test tests/unit/engine/enh-input-market-honesty.test.ts` | 12 pass / 1 fail — the amended "amendment tools reject unmodelled soil, weather and paging arguments" passes; the remaining `manage_sprayer` echo failure comes from an unrelated concurrent worker change |
| `bun test tests/unit/engine/wave-e-agent-readiness.test.ts` | 6 pass / 0 fail |
| `bun test tests/unit/tools/registry-inventory.test.ts` | 9 pass / 0 fail |
| `bun test tests/unit/tools/wave-c-regenerative.test.ts` | biochar case passes; 2 unrelated failures (gridRef invariant / timeout) from concurrent grid work |
| `bun test tests/unit/tools/reference-drift.test.ts` | blocked by an unrelated TDZ in `src/farmbench/engine/water-rights.ts` (concurrent worker) |
| `bunx tsc --noEmit` | no errors in any touched file |
| `bunx biome check --write <touched files>` | formatting applied; only pre-existing `noShadow` warnings |

### New regression coverage

`tests/unit/engine/soil-amendments.test.ts` now exercises, end to end:

- B-1: flowering field through the dispatcher → `OUT_OF_WINDOW`, status
  `rejected`, zero harness faults, no record written.
- B-2: 30-acre lot on a 40-acre field charges cash for 10 acres only and
  removes the lot; an exact 40-acre lot leaves cash untouched; `requireInventory`
  with a short lot returns `MISSING_INVENTORY`.
- B-3: amended soil `waterMm`/`fieldCapacityMm` are unchanged and the profile
  publishes `waterEffect: 'crop_quality'`.
- B-4: the 730-day record carries `costCents` and a cost split (within horizon
  vs second-year carry-over).
- B-5: six expired records are pruned and the next application succeeds.
- B-6: a changed catalog row prices both the charge and the observation profile.
- B-7: `inventoryLotId` selects the named lot; undeclared keys are rejected with
  `VALIDATION_ERROR` (`enh-input-market-honesty.test.ts`).
- B-8: observation and `get_amendment_status` publish the window and
  enabling tool (`order_input` when no covering lot exists).
- B-9: same-day repeat returns `idempotent: true` with the existing record id.
- B-10: invariants reject `durationDays: NaN` and a mismatched `untilYearIndex`.
- `bun test tests/unit/final-pest-inputs.test.ts` → 6 pass / 2 fail (both
  pre-existing/unrelated: stale `apply_amendment` alert-name expectation and a
  concurrent spray `ENABLING_TOOL_REQUIRED` change); the catalog-price-authority
  test was updated to assert via `amendmentPriceCentsPerAcre`.
- `lat check` → 297 pre-existing repo-wide errors; none introduced in the
  amendment sections of `lat.md/crops.md` or `lat.md/tools.md`.
