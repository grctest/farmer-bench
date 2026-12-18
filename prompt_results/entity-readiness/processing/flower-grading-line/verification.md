# Verification record — flower grading line

## Method

- Source-first static audit. Re-derived current findings from current source and design docs; the prior report in this folder was read only as a **historical** lead and is overwritten here.
- **No tests were run** (`bun test`, check chains, CI) per the operator's hard constraint. **No live model/LLM API** was invoked. **No subagents** were spawned. No source, test, catalog, config or `lat.md/` file was modified.
- **No fixed-seed dispatcher probe was performed.** Runtime behavior was **not re-probed**; all claims are static **source-verified**, with published register/reference values labelled **committed-artifact**.

## Evidence frame (recorded, not executed)

- Seed: `3` (documented reference fallback seed). Ruleset: `standard`. Opening scenario: `standard` (`CANONICAL_OPENING_ID`). Horizon: 365 days / 1,460 ticks / 4 phases per day.
- Persona: an agent running one flower grading line profitably — build/commission, intake fresh bunches within capacity, grade to florist a/b/c/cull, cool and pack, optionally bouquet, sell at source-derived prices, pay labour/energy/packaging, book cost/NAV — never supplying a price or relabelling cull.

## Design docs read (non-test, directly under `lat.md/`)

`README.md`, `CHANGELOG.md`, and focused docs: `flowers.md`, `crop-operations.md`, `state-seams.md`, `state-model.md`, `enterprise-economics.md`, `finance.md`, `finance-night.md`, `invariants.md`, `error-model.md`, `marketing-channels.md`, `scoring.md`, `events-markets.md`, `tool-plumbing.md`, `tool-domains.md`, `tool-catalog.md`, `tools.md`, `lat.md`. (Implementation map used: `tool-catalog.md`, `tool-plumbing.md`, `tools.md`.) `plans/` and `deferred/` were not used to establish status.

## Source files inspected (exact symbols)

- `src/farmbench/engine/value-added-processing.ts` — `PROCESSING_LINES` (`:56-196`), `finishedGoodPriceCentsPerKg` (`:206`), `rawLotQuantityKg` (`:263`), `MAX_PROCESSING_LINES` (`:288`), `SHELF_LIFE_SPOILAGE_SHARE` (`:294`), `PACKAGING_COST_CENTS_PER_KG` (`:295`), `recordNightNotice` (`:348`), `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE` (`:398`), `gradedLotPriceCentsPerKg` (`:462`), `gradedLotSaleGate` (`:481`), `finishedGoodSaleGate` (`:625`), `buildProcessingLine` (`:739`), `processValueAddedBatch` (`:887`), `advanceProcessingNight` (`:1196`), `disposeExpiredFinishedGood` (`:1308`).
- `src/farmbench/engine/postharvest.ts` — `POSTHARVEST_LINES` / `flower_grading` (`:46-102`), `postharvestProduceGrade` (`:107`), `POSTHARVEST_LABOUR_CENTS_PER_MINUTE` (`:207`), `buildPostharvestLine` (`:367`), `processHarvestLot` (`:500-732`), `advancePostharvestNight` (`:739`), `disposeExpiredGradedLot` (`:798`).
- `src/farmbench/engine/flower-contract.ts` — `FLOWER_GRADES` (`:33`), `FLOWER_SALE_UNIT` (`:25`), `FLOWER_NET_WEIGHT_LB_PER_BUNCH` (`:57`), `isFlowerLot` (`:74`), `flowerBunchesToPounds` (`:87`).
- `src/farmbench/engine/flower-quality.ts` — `flowerHarvestGrade` (`:56`), `evaluateFlowerQuality` (`:85`), `NO_COOLER_*` (`:145`), `advanceFlowerQuality` (`:153`), `persistedFlowerSaleGrade` (`:235`).
- `src/farmbench/engine/grade-discounts.ts` — `GRADE_DISCOUNTS` (`:15`), `CANONICAL_GRADE_DISCOUNTS` (`:84`), `worstGrade` (`:93`).
- `src/farmbench/engine/crop-quality.ts` — harvest flower overlay (`:920-959`), `advanceStoredCropQuality` (`:1264-1363`).
- `src/farmbench/engine/market-sale-paths.ts` — `GRADE_DISCOUNTS` alias (`:367`), `settledLotPriceCents` (`:476-718`), standing/dock application (`:624-637`).
- `src/farmbench/tools/registry/market-channels.ts` — grade authorities (`:141-200`), cull gate (`:667-682`), ignored args (`:922-932`), settlement (`:1192-1244`).
- `src/farmbench/tools/registry/markets.ts` — `FINISHED_GOOD_PRICE_ARGS` (`:140`), product sale (`:155-269, 912-946`).
- `src/farmbench/tools/registry.ts` — `TOOL_REGISTRY` spread (`:163, 196`), `availableToolsForState` (`:1054-1088`).
- `src/farmbench/tools/registry/value-added-processing.ts` — `valueAddedToolEntries` (`:85-326`), cull disposal (`:39-82`).
- `src/farmbench/tools/registry/crop-animal-expansion.ts` — postharvest entries (`:70-165`).
- `src/farmbench/tools/registry/storage.ts` — `holdFlowers` (`:1758-1809`).
- `src/farmbench/engine/infrastructure-assets.ts` — cooler capital/spec/gates (`:368, 370, 435, 506, 1190`).
- `src/farmbench/engine/observe.ts` — `buildObservation` valueAdded slice (`:4664-4668`); `observe-alerts.ts` — `VALUE_ADDED_PENDING_EXPIRY_DAYS` (`:2226`), `valueAddedObservation` (`:2304-2437`), `flowerCoolerAlerts` (`:2666`).
- `src/farmbench/engine/labor-system.ts` — Night wiring (`:519-549`); `tick.ts#runTick` (`:83`).
- `src/farmbench/engine/ledger.ts#postLedgerEntry` (`:150`), `scoring.ts#computeNav` (`:1032`)/`computeDetailedNav` (`:1922`), `state/invariants.ts#assertStateInvariants` (`:127`), `state/invariants-extra.ts` value-added/postharvest checks (`:150-173, 958-1005`).
- Negative source check: `grep -rn flower_grading_line src/` → **no matches**; no `stages:` field in either line file; no bunch-denominated capacity field.

## Limits

- No 365-day run proves terminal-state reachability, second-season persistence or line-specific profitability; those are marked **Not established** / **Not verifiable** rather than passed.
- No dispatcher path was exercised; a source-derived impossibility (missing line, kg capacity) is proven, but dispatcher success is not claimed.
- Committed artifacts (reference lenses, catalog bands) are dated evidence, not proof of today's runtime behavior.
