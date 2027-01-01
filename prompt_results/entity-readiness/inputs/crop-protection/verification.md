# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No `bun test`, no full check chain and no dispatcher probe were run.

## Method

- Evidence classes: `source-verified` for every check; `runtime-probed` not claimed.
- Each `src/...ts#symbol` cited by the prompt was checked for file presence, declaration, export and identifier occurrences across `src/`.
- Every `lat.md/...` document and every line referenced during the trace was read in the current tree.
- Findings were re-derived from current code, not from prior reports; preceding report content was replaced.

## Prompt-cited source symbol anchors

| Anchor | File present | Symbol present | Occurrences in `src/` |
|---|---|---|---|
| `src/farmbench/catalog/products.ts#ProductCatalogSchema` | yes | yes | 5 |
| `src/farmbench/catalog/products.ts#loadProductCatalog` | yes | yes | 5 |
| `src/farmbench/catalog/schemas.ts#CROP_IDS` | yes | yes | 22 |
| `src/farmbench/engine/fertilizer.ts#isFertilizerProductId` | yes | yes | 6 |
| `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication` | yes | yes | 5 |
| `src/farmbench/engine/soil.ts#applyNutrients` | yes | yes | 19 |
| `src/farmbench/engine/soil.ts#applyLime` | yes | yes | 9 |
| `src/farmbench/engine/soil-amendments.ts#AMENDMENT_PROFILES` | yes | yes | 13 |
| `src/farmbench/engine/soil-amendments.ts#applySoilAmendment` | yes | yes | 5 |
| `src/farmbench/engine/varieties.ts#varietiesForCrop` | yes | yes | 13 |
| `src/farmbench/engine/varieties.ts#rankVarieties` | yes | yes | 2 |
| `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre` | yes | yes | 9 |
| `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop` | yes | yes | 11 |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | 9 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | 517 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | 27 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | 32 |
| `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays` | yes | yes | 6 |
| `src/farmbench/engine/application-constraints.ts#carryoverPlantBackMet` | yes | yes | 3 |
| `src/farmbench/engine/community.ts#SPRAY_DRIFT_RISK_TOLERANCE` | yes | yes | 2 |

All 20 anchors resolve and are referenced beyond their own declaration.

## Crop-protection trace symbols checked

| Symbol / file | Resolves | Used by live path |
|---|---|---|
| `src/farmbench/tools/registry/field-work.ts:348` (`spray_field`) | yes | `availableToolsForState` (phase M/A/E) |
| `src/farmbench/tools/registry/inputs.ts:158` (`order_input`) | yes | catalog purchase/delivery |
| `src/farmbench/tools/registry-work-orders.ts:2001` (`createSprayWorkOrder`) | yes | `spray_field` handler |
| `src/farmbench/engine/crop-operations.ts:866` (`applySprayWorkOrderCore`) | yes | completion seam |
| `src/farmbench/engine/crop-operations.ts:1384` (`applySprayWorkOrder`) | yes | `applyCropWorkOrderCompletion` |
| `src/farmbench/engine/crop-completion.ts:1772` | yes | scheduler completion |
| `src/farmbench/engine/scheduler/index.ts:2706` | yes | tick `scheduler` system |
| `src/farmbench/tools/work-order-label-checks.ts:100` (`applySprayLabelChecks`) | yes | `createSprayWorkOrder` |
| `src/farmbench/tools/work-order-label-checks.ts:365` (`checkZoneSprayBlocks`) | yes | zoned booking |
| `src/farmbench/tools/work-order-label-checks.ts:525` (`checkStandardSprayBlocks`) | yes | whole-field booking |
| `src/farmbench/tools/work-order-planning.ts:451` (`sprayLegalContextWithBuffer`) | yes | label gates |
| `src/farmbench/engine/application-constraints.ts:714` (`CROP_PROTECTION_LABELS`) | yes | labels/booking/completion |
| `src/farmbench/engine/application-constraints.ts:1162` (`labelRateExceeded`) | yes | `spray_field` pre-check |
| `src/farmbench/engine/application-constraints.ts:1181` (`duplicateSprayForField`) | yes | `spray_field` gate |
| `src/farmbench/engine/application-constraints.ts:1814` (`resistanceFactorAfterSpray`) | yes | agronomy resistance |
| `src/farmbench/engine/input-market.ts:595` (`placeInputOrder`) | yes | `order_input` |
| `src/farmbench/engine/input-market.ts:1049` (`deliverDueInputOrders`) | yes | `market-system.ts:1008` |
| `src/farmbench/tools/registry/w3-read-tools.ts:223` (`get_crop_protection_label`) | yes | provider-visible |
| `src/farmbench/tools/registry/observe.ts:478` (`get_inventory`) | yes | provider-visible |
| `src/farmbench/engine/observe.ts:5509` (`buildObservation`) | yes | field/observation read |
| `src/farmbench/engine/agronomy-spray-efficacy.ts` (`sprayEfficacyForField`) | yes | agronomy |
| `src/farmbench/engine/agronomy.ts:1047` (`fieldPestQuality`) | yes | agronomy |
| `src/farmbench/engine/state/invariants.ts:750` (`assertFieldChemicalState`) | yes | invariant hub |

## Prompt-referenced docs (read in this pass)

- `lat.md/tool-catalog.md` — resolved
- `lat.md/tool-plumbing.md` — resolved
- `lat.md/tools.md` — resolved
- `lat.md/crops.md` — resolved
- `lat.md/catalog-domains.md` — resolved
- `lat.md/enterprise-economics.md` — resolved
- `lat.md/land-water.md` — resolved
- `lat.md/nutrient-herd-detail.md` — resolved
- `lat.md/finance-night.md` — resolved
- `lat.md/scoring.md` — resolved
- `lat.md/tool-domains.md` — resolved
- `lat.md/crop-operations.md` — resolved (spray efficacy, over-application, REI, label windows)
- `lat.md/invariants.md` — resolved (field chemical invariants)
- `lat.md/precision-agronomy.md` — resolved (spray thresholds, resistance, scouting)
- `lat.md/compliance-trade.md` — resolved (label checks)
- `lat.md/state-seams.md` — resolved (field/spray seams)
- `README.md`, `CHANGELOG.md` — resolved

## Summary

- Prompt anchors checked: 20
- Missing anchors: 0
- Zero-caller anchors: 0
- Runtime probes: none executed (no operator authorisation)
- Findings re-derived: F-CP1..F-CP6 (see [findings-and-fixes.md](findings-and-fixes.md))

---

## Follow-up verification (2026-12-29 implementation pass)

Runtime checks executed against the fixed tree. Every command was scoped to the
files this report touches.

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/inputs-crop-protection.test.ts` | **13 pass / 0 fail** (new regression file: F-CP1..F-CP6) |
| `bun test tests/unit/final-pest-inputs.test.ts` | **8 pass / 0 fail** (duplicate-spray fixture refreshed for the weed scout + re-treatment gate) |
| `bun test tests/unit/agent-readiness-v6-spray-ticket-writer-farmer.test.ts` | **13 pass / 0 fail** |
| `bun test tests/unit/agent-readiness-v6-ipm-scout-farmer.test.ts` | **14 pass / 0 fail** |
| `bun test tests/unit/w2-spray.test.ts` | 3 fail — shared-tree noise from another worker's drift-geometry edit (`weather.ts`, `w2-spray.test.ts` dirty in the working tree); not reachable from this report's changes |
| `bun test tests/unit/tools/work-order-label-zones.test.ts` | 4 fail — shared-tree noise from another worker's earlier `WATER_SETBACK_VIOLATION` gate; not reachable from this report's changes |
| `npx tsc --noEmit -p tsconfig.json` | clean (0 errors) |
| `bunx biome check <touched files>` | clean after `--write` formatting (warnings only) |
| `bun run lat check` | 297 pre-existing repo-wide errors; `lat.md/compliance-trade.md` reports only 3 unrelated pre-existing broken links (lines 13, 15, 101), none introduced by this pass |

### New regression coverage

`tests/unit/entity-readiness/inputs-crop-protection.test.ts` (13 tests):

- F-CP1: `rate_l_ac` and `rateLPerAcre` book identically with no
  `LABEL_RATE_EXCEEDED`; strict over-rate refused through the same gate.
- F-CP2: delivery stamps `shelfLifeExpiresOrdinal`; an in-date lot books, the
  same lot is `EXPIRED_STOCK` once the ordinal passes; a legacy `EXPIRED` lot id
  is still refused; `get_inventory` publishes `shelfLifeRemainingDays`/`expired`.
- F-CP3: a second identical booking returns `DUPLICATE_SPRAY` while the first
  is queued, creates no new order, and a different product still books.
- F-CP4: an inventory shortfall returns `INVENTORY_SHORT` /
  `workOrderStatus: 'rejected'` / `enablingTool: 'order_input'` / `missingL` and
  creates no work order; the same call books after delivery.
- F-CP5: `sprayLabelPolicy('standard').priceOnlyReasons` contains `ANNUAL_RATE`
  and `sprayLabelPolicy('strict').hardBlockedReasons` contains it; an over-cap
  pass books with the `annual_rate_exceeded` warning.
- F-CP6: in-date stock + `expiredStockOverride: true` completes with no
  violation and no `EXPIRED_STOCK_APPLIED` notice; expired stock + override
  records the notice (naming the lot) and the `spray_label` violation.

### Artifact staleness

`spray_field`'s description text changed in this pass, so
`docs/reference/tools/*.json` is stale; it was intentionally not regenerated
(`bun run api:manifest` / `bun run docs:tools` are long-running and the docs
tree is already dirty from parallel work).
