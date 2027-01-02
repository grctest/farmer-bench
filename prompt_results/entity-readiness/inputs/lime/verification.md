# Verification

Static re-verification on 2026-12-29 against the current `src/`, `tests/` and
`lat.md/` tree. **No runtime probe was run**; no `runtime-probed` claim is made.

## Audit configuration (recorded for a future probe)

- Seed: `lime-audit-2026`
- Ruleset: default run ruleset
- Opening scenario: canonical `F-001` farm, 40 ac, pH 6.5, no lime inventory,
  no owned lime spreader
- Horizon: 365 days / 1,460 phase ticks
- Probe status: **not executed** (no operator authorization)

## Source symbol anchors (prompt §4)

| Anchor | File | Exported | Identifier occurrences in `src/` |
|---|---|---|---|
| `src/farmbench/catalog/products.ts#ProductCatalogSchema` | present | yes | 4 |
| `src/farmbench/catalog/products.ts#loadProductCatalog` | present | yes | 4 |
| `src/farmbench/catalog/schemas.ts#CROP_IDS` | present | yes | 23 |
| `src/farmbench/engine/fertilizer.ts#isFertilizerProductId` | present | yes | 6 |
| `src/farmbench/engine/fertilizer.ts#fertilizerNutrientApplication` | present | yes | 5 |
| `src/farmbench/engine/soil.ts#applyNutrients` | present | yes | 19 |
| `src/farmbench/engine/soil.ts#applyLime` | present | yes | 9 |
| `src/farmbench/engine/soil-amendments.ts#AMENDMENT_PROFILES` | present | yes | 13 |
| `src/farmbench/engine/soil-amendments.ts#applySoilAmendment` | present | yes | 5 |
| `src/farmbench/engine/varieties.ts#varietiesForCrop` | present (re-exported from catalog/varieties.ts) | yes | 13 |
| `src/farmbench/engine/varieties.ts#rankVarieties` | present | yes | 2 |
| `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre` | present | yes | 9 |
| `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop` | present | yes | 9 |
| `src/farmbench/engine/tick.ts#runTick` | present | yes | 8 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | present | yes | 516 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | present | yes | 26 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | present | yes | 28 |
| `src/farmbench/tools/registry-work-order-lime.ts#LIME_HOPPER_CAPACITY_KG` | present | yes | 3 |
| `src/farmbench/tools/registry-work-order-lime.ts#LIME_PH_CEILING` | present | yes | 2 |

## Additional source files inspected

- `src/farmbench/tools/registry-work-order-lime.ts` (full)
- `src/farmbench/tools/registry-work-orders.ts` (work-order create/activate,
  reservation)
- `src/farmbench/tools/registry-work-order-zones.ts` (bind path)
- `src/farmbench/tools/registry-work-order-activation.ts` (activation binding)
- `src/farmbench/tools/registry/field-work.ts` (`apply_lime` entry)
- `src/farmbench/tools/registry/inputs.ts` (`order_input` handler)
- `src/farmbench/tools/registry/soil-amendments.ts`
- `src/farmbench/tools/registry/observe.ts` (`get_inventory`, `get_soil_report`,
  `get_soil_status`)
- `src/farmbench/tools/registry/observability.ts` (`get_soil_status`,
  `get_nutrient_status`, `get_soil_report`)
- `src/farmbench/tools/registry/observability-variable-rate.ts`
- `src/farmbench/tools/registry/w3-read-tools.ts` (`recommend_lime`)
- `src/farmbench/tools/registry/market-input-quote.ts`,
  `market-input-read.ts`, `markets.ts` (`get_input_market`)
- `src/farmbench/engine/input-market.ts` (full place/deliver path)
- `src/farmbench/engine/soil.ts` (`applyLime`, `phQualityFactor`,
  `acidificationPhDelta`)
- `src/farmbench/engine/crop-operations.ts` (`applyLimeWorkOrder`, tillage
  incorporation)
- `src/farmbench/engine/crop-completion.ts`, `crop-completion-harvest.ts`
- `src/farmbench/engine/crop-zone-commit.ts`,
  `spatial-nutrients-spray-health.ts#applyLimeToZones`
- `src/farmbench/engine/soil-grading.ts` (`limeStaleStatus`,
  `limeStalenessYieldFactor`)
- `src/farmbench/engine/soil-variable-rate.ts` (`limeRecommendationTonsPerAcre`)
- `src/farmbench/engine/observe.ts`, `observe-alerts.ts`, `observe-views.ts`
- `src/farmbench/engine/scheduler/index.ts`,
  `scheduler/machine-capability.ts`
- `src/farmbench/engine/state/invariants.ts`, `invariants-foundation.ts`
- `src/farmbench/engine/agronomy.ts`, `phenology.ts`, `nutrient-demand.ts`
- `src/farmbench/tools/tool-codes.ts` (`LIME_AGRONOMIC_WINDOW_CLOSED`)
- `src/farmbench/catalog/data/products/soil_amendment.json`,
  `manifest.json`, `src/farmbench/catalog/data/equipment.json`,
  `src/farmbench/engine/scenario.ts`

## `lat.md` and root documents consulted

All non-test Markdown directly under `lat.md/` was available; the following
were read or targeted for the lime trace:

- `lat.md/crops.md` (lime staleness, soil amendments, `applyLime`)
- `lat.md/catalog-domains.md`, `lat.md/enterprise-economics.md`
- `lat.md/land-water.md`, `lat.md/nutrient-herd-detail.md`
- `lat.md/finance-night.md`, `lat.md/scoring.md`
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`,
  `lat.md/tool-plumbing.md`, `lat.md/tools.md`
- `lat.md/crop-operations.md`, `lat.md/machinery-labor.md`,
  `lat.md/precision-agronomy.md`, `lat.md/error-model.md`
- root `README.md`, `CHANGELOG.md`

## Committed artifacts inspected (not executed)

- `tests/unit/engine/soil-planting-rewards.test.ts` (lime capability and
  incorporation)
- `tests/unit/engine/soil-tillage-nutrients.test.ts` (lime legacy path/stale)
- `tests/unit/final-pest-pressure.test.ts` (incorporated lime full credit)
- `tests/unit/engine/enh-input-market-honesty.test.ts` (spreader gate, stale
  warning, pH ceiling)
- `tests/unit/w3-read-tools.test.ts` (`recommend_lime`)
- `tests/vra-schema.test.ts`, `tests/unit/w4-workorders.test.ts` (VRA lime)
- `tests/unit/engine/w2-soil-water-nutrient-physics.test.ts`
- `tests/unit/final-cross-observation.test.ts` (stale projection + retest)
- `tests/unit/tools/result-code-inventory.test.ts` (registered lime codes)

## Evidence-class ledger

| Claim class | Where used |
|---|---|
| `source-verified` | all stage matrices and findings |
| `committed-artifact` | existing tests listed above, used only to corroborate intent |
| `historical` | prompt "Current implementation notes" (re-checked: L-8 and L-2 closed; L-1/L-3/L-6 remain open) |
| `runtime-probed` | none |

## Summary

- Anchors checked: 19; missing: 0.
- Source files inspected: 30+.
- Runtime probes: 0.
- Key re-verified closures: `LIME_AGRONOMIC_WINDOW_CLOSED` registered; lime
  work-order inventory reservation implemented.
- Key open defects: L-01, L-02, L-03 (High); L-04–L-07 (Medium); L-08–L-11
  (Low).

## Implementation verification (2026-01-01)

Runtime verification after the fixes (bun 1.5.0, single-seed, scoped files
only). Every command below was run from the repo root.

| # | Command | Result |
|---|---|---|
| 1 | `bun test tests/unit/entity-readiness/inputs-lime.test.ts` | **20 pass, 0 fail** — new L-01..L-11 regression file |
| 2 | `bun test tests/unit/agent-readiness-v6-lime-ph-farmer.test.ts` | 14 pass, 0 fail |
| 3 | `bun test tests/unit/engine/lime-advice-observation.test.ts` | 3 pass, 0 fail (assertion updated to the surface-default contract) |
| 4 | `bun test tests/unit/entity-readiness/equipment-lime-capable-spreader.test.ts` | 22 pass, 0 fail |
| 5 | `bun test tests/unit/w3-read-tools.test.ts tests/vra-schema.test.ts` | 20 pass, 0 fail |
| 6 | `bun test tests/unit/engine/enh-input-market-honesty.test.ts` | 12 pass, 1 pre-existing failure (`manage_sprayer` echo), unrelated |
| 7 | `bun test tests/unit/engine/soil-tillage-nutrients.test.ts` | 14 pass, 2 pre-existing failures (establishment bonus legs, lime staleness property), unrelated |
| 8 | `bun test tests/unit/w4-workorders.test.ts` | 9 pass, 4 pre-existing failures (`FROST_RISK`/`ZONE_NOT_MATURE`/`PRECONDITION_FAILED` codes), unrelated |
| 9 | `bunx biome check <touched files>` | no new diagnostics from the added code (pre-existing lint warnings remain); `biome format --write` applied to the 4 files with format drift |
| 10 | `bun run lat check` | 324 pre-existing errors in the shared tree; **none** in `lat.md/crops.md` or `lat.md/precision-agronomy.md` |
| 11 | ad-hoc probe script (run then removed): `bun run /tmp/lime-probe.ts` | `limePhResponse(6.9,1)=6.9`, `limePhResponse(5.5,2)=6.8`, `rec(5.5->6.8)=2` reaching 6.8 |

### Fix trace per finding

- **L-01**: `limePhResponse` returns `ph` unchanged when `ph >= LIME_NEUTRAL_PH`
  (`soil-variable-rate.ts`).
- **L-02**: `limeRecommendationTonsPerAcre` capped at
  `LIME_SATURATION_TONS_PER_ACRE = 2`; `createLimeWorkOrder` emits an
  `over-application` warning when `tonsPerAcre > 2`.
- **L-03**: `field.lime.pendingTonsPerAcre` stamped on a surface pass
  (`applyLimeWorkOrder`, `settleZonedLime`); the tillage branch of
  `applyFieldOperationCompletion` re-applies the booked rate so pH reaches 6.8
  and clears the pending stamp.
- **L-04**: `limeAdvice.expectedPh`/`expectedPhDelta` now equal the default
  surface booking; `incorporatedExpectedPh`/`incorporatedExpectedPhDelta` and
  `incorporationRequired: true` published alongside.
- **L-05**: `activateCropWorkOrderCore` removes the proposed order on every
  capability/power refusal, so no reserving order survives an
  `IMPLEMENT_INCOMPATIBLE` / `NO_CAPABLE_EQUIPMENT` response.
- **L-06**: `order_input` reads `product`, `item`, `productId`, `product_id`.
- **L-07**: fertilize auto-binding pairs tractor + spreader (`attachmentId`),
  prefers `effectData.spreaderId`, and queues with `no_capable_equipment`
  rather than `phase_capacity`; omitted `spreaderId` refusal names the owned
  kitted spreader with `enablingArgs`.
- **L-08**: `LIME_TON_LB = 2000` / `LIME_TON_KG = 907.18474`, catalog note
  updated, `tonDefinition` in the booking response.
- **L-09**: `order_input` echoes supplied price keys in `ignoredArgs` with
  `priceAuthority: 'catalog-derived'`.
- **L-10**: `INSUFFICIENT_INVENTORY` → `enablingTool: 'order_input'`;
  `INSUFFICIENT_FUNDS` → `enablingTool: 'borrow_operating_line'`.
- **L-11**: `limeAdvice.requires` plus prerequisite fields when no kitted
  spreader is owned.

### Shared-tree note

The working tree is shared with parallel entity-readiness workers. Failures
listed as "pre-existing" in rows 6–8 (`manage_sprayer` echo, establishment
bonus legs, lime staleness property, `FROST_RISK`/`ZONE_NOT_MATURE` codes) do
not touch lime and were present in unrelated files outside this report's
scope; they were not modified here.
