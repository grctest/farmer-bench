# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree, for
`prompts/plan-prompt/processing-07-flower-grading-line.md`. No runtime probe was run.
Evidence classes: `source-verified` and `source-derived arithmetic` for everything below;
one `committed-artifact` test is named. No `runtime-probed` claim is made. No committed
artifact was used to prove current runtime behaviour.

## Method

1. Read the required design docs (`lat.md/flowers.md`, `crop-operations.md`, `crops.md`,
   `weather.md`, `enterprise-economics.md`, `finance.md`, `state-seams.md`,
   `state-model.md`, `scheduler.md`, `machinery-labor.md`, `marketing-channels.md`,
   `events-markets.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md`,
   `tool-plumbing.md`, `tools.md`, `lat.md`) plus root `README.md` and `CHANGELOG.md`.
2. Traced the public surface from `TOOL_REGISTRY` / `valueAddedToolEntries` /
   `cropAnimalExpansionToolEntries` / `marketChannelsToolEntries` /
   `marketsToolEntries` → `providerVisibleTools` → `exportToolSchemas` →
   `availableToolsForState` → `invokeTool` → engine mutation
   (`buildPostharvestLine`, `processHarvestLot`, `buildProcessingLine`,
   `processValueAddedBatch`, `advanceStoredCropQuality`, `advancePostharvestNight`,
   `advanceProcessingNight`, `disposeExpiredGradedLot`) → Night callers
   (`agronomy.ts`, `labor-system.ts`) → observation (`buildObservation`,
   `valueAddedObservation`, `valueAddedAlerts`, `flowerCooler`) → ledger/NAV
   (`postLedgerEntry`, `computeNav`, `computeDetailedNav`) → invariants
   (`assertStateInvariants`, `assertValueAddedState`).
3. Checked success/refusal paths, schema filtering (`REJECTED_PRICE_ARG_KEYS`), duplicate
   registrations and caller-controlled economics.
4. Re-derived the flower bench economics arithmetically from published constants
   (stage 12). This proves the bench is loss-making; it does not prove any dispatcher path
   succeeds.

## Fixed-seed probe

| Item | Value |
|---|---|
| Probe executed | **No** — no explicit operator authorization supplied |
| Proposed seed | `farmbench-seed-flower-line-001` |
| Ruleset | `realism_v1` (the only published ruleset) |
| Opening scenario | `reference` / standard tier |
| Horizon | 365 days (yearIndex 0→1, 1,460 ticks) |

Runtime behaviour is **not re-probed**. Every outcome statement is source-verified or
source-derived arithmetic.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Notes |
|---|---|---|---|---|
| `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` | yes | yes | yes | no `flower_grading_line` entry |
| `src/farmbench/engine/value-added-processing.ts#buildProcessingLine` | yes | yes | yes | generic |
| `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` | yes | yes | yes | refuses cull via `UNSOUND_LOT_GRADES` |
| `src/farmbench/engine/value-added-processing.ts#advanceProcessingNight` | yes | yes | yes | live Night caller `labor-system.ts:565` |
| `src/farmbench/engine/value-added-processing.ts#finishedGoodPriceCentsPerKg` | yes | yes | yes | engine register |
| `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate` | yes | yes | yes | |
| `src/farmbench/engine/value-added-processing.ts#gradedLotSaleGate` | yes | yes | yes | |
| `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES` | yes | yes | yes | `flower_grading` present |
| `src/farmbench/engine/postharvest.ts#processHarvestLot` | yes | yes | yes | no cull guard |
| `src/farmbench/engine/postharvest.ts#advancePostharvestNight` | yes | yes | yes | flat 7-day clock |
| `src/farmbench/engine/postharvest.ts#disposeExpiredGradedLot` | yes | yes | yes | |
| `src/farmbench/engine/flower-contract.ts#FLOWER_GRADES` | yes | yes | yes | ordered ladder |
| `src/farmbench/engine/flower-contract.ts#FLOWER_SALE_UNIT` | yes | yes | yes | `bunch` |
| `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade` | yes | yes | yes | state-derived |
| `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality` | yes | yes | yes | |
| `src/farmbench/engine/flower-quality.ts#persistedFlowerSaleGrade` | yes | yes | yes | worst-of authority |
| `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` | yes | yes | yes | live Night caller `agronomy.ts:2401` |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | yes | |
| `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS` | yes | yes | yes | re-export of canonical table |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | |
| `src/farmbench/engine/scoring.ts#computeDetailedNav` | yes | yes | yes | |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | |
| `src/farmbench/engine/state/invariants-extra.ts#assertValueAddedState` | yes | yes | yes | |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | |
| `src/farmbench/engine/observe-alerts.ts#valueAddedObservation` | yes | yes | yes | |
| `src/farmbench/engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS` | yes | yes | yes | |
| `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS` | yes | yes | yes | |
| `src/farmbench/engine/infrastructure-assets.ts#flowerLotCoolingGate` | yes | yes | yes | |
| `src/farmbench/tools/registry.ts#availableToolsForState` | yes | yes | yes | |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | |
| `src/farmbench/tools/registry/market-channels.ts#sell_direct` | yes | yes | n/a | tool entry in `marketChannelsToolEntries` |
| `src/farmbench/tools/registry/markets.ts#sell_product` | yes | yes | n/a | tool entry in `marketsToolEntries` |

`sell_direct` and `sell_product` are tool entries inside the exported
`marketChannelsToolEntries` / `marketsToolEntries` arrays, not standalone exported
functions; they are reachable through `TOOL_REGISTRY` and the schema exporter.

## Source files cited

- `src/farmbench/engine/value-added-processing.ts` — present
- `src/farmbench/engine/postharvest.ts` — present
- `src/farmbench/engine/flower-contract.ts` — present
- `src/farmbench/engine/flower-quality.ts` — present
- `src/farmbench/engine/flower-enterprise.ts` — present
- `src/farmbench/engine/crop-quality.ts` — present
- `src/farmbench/engine/infrastructure-assets.ts` — present
- `src/farmbench/engine/market-sale-paths.ts` — present
- `src/farmbench/engine/grade-discounts.ts` — present
- `src/farmbench/engine/ledger.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/agronomy.ts` — present
- `src/farmbench/engine/labor-system.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/state/invariants-extra.ts` — present
- `src/farmbench/engine/state/invariants-sensing-marketing-water.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/tools/registry/value-added-processing.ts` — present
- `src/farmbench/tools/registry/crop-animal-expansion.ts` — present
- `src/farmbench/tools/registry/market-channels.ts` — present
- `src/farmbench/tools/registry/markets.ts` — present
- `src/farmbench/tools/registry/storage.ts` — present
- `src/farmbench/tools/registry/structures.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present
- `src/farmbench/catalog/data/markets/markets.json` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/flowers.md` | yes |
| `lat.md/crop-operations.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/enterprise-economics.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/state-seams.md` | yes |
| `lat.md/state-model.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/machinery-labor.md` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/lat.md` | yes |

## Committed artifacts referenced

- `tests/unit/engine/enh-bouquet-grade.test.ts` — pins florist-grade pricing on a
  `processed_bouquet` lot through `sell_direct` (dated committed evidence, not proof of
  current runtime).

## Summary

- Anchors checked: 33
- Missing anchors: 0
- Zero-caller anchors: 0 (Night callers exist for lot decay, graded expiry and batch
  expiry)
- lat.md references unresolved: 0
- Runtime probes: 0
- Findings: 1 Critical (FG-01), 4 High (FG-02..FG-05), 4 Medium (FG-06..FG-09), 1 Low (FG-10)
- Overall verdict: **Partially functional** (source-verified only)

## Post-implementation verification (2027-01-02)

Commands run after the fixes (all from repo root):

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/processing-flower-grading-line.test.ts` | 10 pass, 0 fail (FG-01..FG-10 regression tests) |
| `bun test tests/unit/engine/value-added-processing.test.ts` | 10 pass, 0 fail |
| `bun test tests/unit/processing-fixes-idempotence.test.ts` | 8 pass, 0 fail |
| `bun test tests/unit/entity-readiness/processing-cheese-line.test.ts` | 9 pass, 0 fail |
| `bun test tests/flower-cooler.test.ts` | 17 pass, 0 fail |
| `bun test tests/unit/agent-sales-readiness-v2-florist-direct.test.ts` | 5 pass, 0 fail |
| `bun test tests/unit/agent-sales-readiness-v2-flower-grade-premium.test.ts` | 10 pass, 0 fail |
| `bun test tests/unit/agent-sales-readiness-v2-flower-holiday-demand.test.ts` | 6 pass, 0 fail |
| `bun test tests/flower-demand.test.ts` | 5 pass, 0 fail |
| `bun test tests/unit/engine/flower-enterprise-budget-entity.test.ts` | 13 pass, 0 fail |
| `bun test tests/unit/engine/cut-flowers-entity-readiness.test.ts` | 13 pass, 0 fail |
| `bun test tests/unit/engine/enh-flower-cost-stack.test.ts` | 4 pass, 0 fail |
| `bun test tests/unit/engine/enh-bouquet-grade.test.ts` | 2 pass, 0 fail |
| `bun test tests/unit/agent-readiness-v6-mixed-flower-oilseed-farmer.test.ts` | 11 pass, 0 fail |
| `bun test tests/unit/agent-sales-readiness-v2-flower-bouquet-value-added.test.ts` | 4 pass, 0 fail |
| `bun test tests/unit/agent-sales-readiness-v2-flower-cull-compost-farmer.test.ts` | 13 pass, 0 fail |
| `bunx biome check <13 touched files>` | 0 errors, 17 pre-existing `noShadow` warnings |
| `bunx tsc --noEmit -p tsconfig.json` (filtered to touched files) | no diagnostics in touched files |

Shared-tree failures observed without relation to this report (see
`findings-and-fixes.md` § Shared-tree blockers):

- `tests/unit/agent-readiness-v6-flower-zone-specialist.test.ts` — module cycle
  (`Cannot access 'observeToolEntries' before initialization`).
- `tests/unit/v6-minimum-input-flower-farmer.test.ts` — same module cycle.
- `tests/unit/v6-flower-farmer.test.ts` — concurrent removal of
  `gradedLotPriceCentsPerKg` from `value-added-processing.ts`.
- `tests/unit/engine/graded-lot-expiry.test.ts` — `NO_CONTRACT` / `UNIT_MISMATCH` from
  concurrent market-sale changes.
- `tests/unit/engine/agent-readiness-v6-flower-value-added.test.ts` VA-16 — double florist
  grade haircut from a concurrent processing-path change.
- `tests/unit/tools/registry-inventory.test.ts` — canonical tool union behind
  `settle_negotiated_input`.
- `tests/unit/engine/sunflower-oil-buyer.test.ts`, `tests/unit/engine/enh-price-authority.test.ts`
  — unrelated concurrent market-channel/price failures.

No fixed-seed 365-day dispatcher probe was run at implementation time either; the fix
evidence is targeted unit/engine tests only.

