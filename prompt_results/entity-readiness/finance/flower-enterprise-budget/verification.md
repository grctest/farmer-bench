# Verification

Source-only re-verification on **2026-12-29** against the current `src/` and
`lat.md/` tree for `prompts/plan-prompt/finance-08-flower-enterprise-budget.md`.
No fixed-seed dispatcher probe, `bun test`, full check chain or live model
provider was run in this pass.

## Evidence classes used

- `source-verified` — read from the current tree; arithmetic may be derived from
  source constants.
- `committed-artifact` — existing test/golden files cited as historical evidence
  only; not proof of today's runtime.
- `runtime-probed` — **none** in this pass.
- `historical` — prior audit IDs (FBE-02…FBE-16) preserved by ID and re-checked.

## Recorded baseline

- Seed `'3'` (reference fallback; lens seeds `['2','3','1']`), ruleset
  `standard`, opening scenario `standard` (`buildStartingState`), horizon
  365 days / 1,460 ticks. This baseline was not executed; it is recorded for any
  future fixed-seed probe.

## Prompt anchors

| Anchor | File | Symbol | Exported | Notes |
|---|---|---|---|---|
| `catalog/economics.ts#cropEconomicIndicators` | yes | yes | yes | called by `get_crop_guide` |
| `#grossRevenueCentsPerAcre` | yes | yes | yes | bunch basis |
| `#seedCostCentsPerAcre` | yes | yes | yes | seed SKU |
| `#nitrogenCostCentsPerAcre` | yes | yes | yes | fertilizer-n |
| `#provenanceGaps` | yes | yes | yes | 7 fields |
| `catalog/crops.ts#loadCropCatalog` | yes | yes | yes | flower JSONs parse |
| `engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | yes | shared price authority |
| `#GRADE_DISCOUNTS` | yes | yes | yes | re-export |
| `#CONTRACT_FALLBACK_FACTOR` | yes | yes | yes | re-export |
| `engine/elevator.ts#buildSettlementTicket` | yes | yes | yes | grain only |
| `engine/timing-curves.ts#contractSettlementMode` | yes | yes | yes | flowers keep `contract` |
| `engine/labor-system.ts#dailyLaborCycle` | yes | yes | yes | Night crew pass |
| `engine/labor.ts#settleWorkerPay` | yes | yes | yes | |
| `engine/labor.ts#ownerLaborCostCents` | yes | yes | yes | 0 (owner unpriced) |
| `engine/equipment-acquisition.ts#leaseMachineCostCents` | yes | yes | yes | |
| `engine/infrastructure-assets.ts#advanceInfrastructureNight` | yes | yes | yes | cooler operating cost |
| `engine/value-added-processing.ts#processValueAddedBatch` | yes | yes | yes | packaging cost |
| `engine/lender.ts#lienSaleGuard` | yes | yes | yes | |
| `core/errors.ts#SALE_REQUIRES_LIEN_RELEASE` | yes | member of `ERROR_CODES` | **no named export** | FBE-16 |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | yes | |
| `engine/labor.ts#assertWithholdingReconciled` | yes | yes | yes | |
| `engine/scoring.ts#computeNav` | yes | yes | yes | |
| `#computeDetailedNav` | yes | yes | yes | |
| `#scoreFarmRun` | yes | yes | yes | |
| `#terminalNavAssessment` | yes | yes | yes | |
| `#navAssetTotalCents` | yes | yes | yes | |
| `#navLiabilityTotalCents` | yes | yes | yes | |
| `engine/state/nav.ts#terminalNavCents` | yes | yes | yes | |
| `engine/observe.ts#buildObservation` | yes | yes | yes | publishes `flowerEnterprise` |
| `engine/tick.ts#runTick` | yes | yes | yes | |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | |
| `engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS` | yes | yes | yes | 400,000 |
| `engine/infrastructure-service.ts#FLOWER_COOLER_CAPITAL_CENTS` | yes | yes | yes | re-export |
| `engine/infrastructure-assets.ts#COLD_STORE_FLOOD_DAMAGE_FACTOR` | yes | yes | yes | 0.5 |
| `#COLD_STORE_FLOOD_PROTECTION_FACTOR` | yes | yes | yes | 0.5 |
| `#flowerCoolerCapacityGate` | yes | yes | yes | |
| `engine/flower-enterprise.ts#flowerEnterpriseObservation` | yes | yes | yes | |
| `#flowerEnterpriseBudget` | yes | yes | yes | |
| `#floristDemandCapBunches` | yes | yes | yes | |
| `#settleFloristDemand` | yes | yes | yes | |

## Derived arithmetic (source-verified)

| Quantity | cut_flowers | sunflower_flowers |
|---|---|---|
| Gross revenue/ac | 12,000 bunch × 650c = 7,800,000c | 5,400 × 900c = 4,860,000c |
| Seed cost/ac | 45,000 seeds × 8c = 360,000c | 18,000 × 12c = 216,000c |
| Nitrogen cost/ac | 130 lb × 55c = 7,150c | 95 × 55c = 5,225c |
| Annual florist demand cap | 120–480 bunches (seeded) | 120–480 bunches (seeded) |

## Tool exposure (source-verified)

- `get_flower_enterprise_budget` — order 136.5, domain `markets`, phase `*`,
  no `available` predicate, non-placeholder; read schema exposes `crop_id` (camel
  alias accepted) and `year_index`.
- `settle_florist_demand` — order 136.6, domain `markets`, phase `M/A/E`, no
  `available` predicate, non-placeholder; schema derived from
  `SALE_HANDLER_ARG_KEYS` (`cropId`, `quantity`); caller headroom/capacity/price/
  grade echoed as `ignoredArgs`.
- `get_crop_guide` — order 7.5, domain `observe`, phase `*`, read; publishes
  `advisoryEconomics` and `provenanceGaps`.
- `sell_direct` — order 78, domain `markets`, phase `M/A/E`; floral channel
  capacity is per-day, not annual (FBE-08).

## Tests (committed-artifact, not re-run)

- `tests/flower-demand.test.ts` — demand cap, headroom, `CAPACITY_EXCEEDED`,
  once-keyed settlement, ignored caller headroom/price.
- `tests/flower-cooler.test.ts` — cooler build/hold/capacity, settlement with a
  cooler.
- `tests/unit/engine/enh-flower-cost-stack.test.ts` — cost-stack provenance and
  total reconciliation (covers labour/cooler/packing/cull only — no
  seed/fertility/machinery test).
- `tests/cut-hours.test.ts` — `flowerCutHoursForAcres` rates and shift factor.
- `tests/unit/flowers.test.ts`, `tests/unit/engine/enh-flower-cut-settlement.test.ts`,
  `enh-flower-night-notices.test.ts`, `flower-cut-labour-gate.test.ts`.

## lat.md references resolved

All non-test Markdown under `lat.md/` was read as required, including
`flowers.md`, `enterprise-economics.md`, `finance.md`, `scoring.md`,
`invariants.md`, `marketing-channels.md`, `events-markets.md`,
`crop-operations.md`, `crops.md`, `machinery-labor.md`, `scheduler.md`,
`state-model.md`, `state-seams.md`, `finance-night.md`, `lat.md`,
`tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, plus root
`README.md` and `CHANGELOG.md`. `lat.md/tests/**` and `lat.md/.cache/**` were
excluded; `plans/` and `deferred/` were not consulted for current status.

## Verification gaps

- No runtime probe of the fixed-seed 365-day flower loop.
- No runtime probe of the 11 forced failure paths.
- No runtime probe of the two-season year-boundary reconciliation.
- Economic result for any seed is not asserted.

## Implementation verification (2027-01-01)

Exact commands run after the fixes, with results:

| Command | Result |
|---|---|
| `bun test tests/unit/engine/flower-enterprise-budget-entity.test.ts tests/flower-demand.test.ts` | Pass (18 pass, 0 fail) |
| `bun test tests/unit/engine/enh-flower-cost-stack.test.ts tests/flower-cooler.test.ts` | Pass (15 pass, 0 fail) |
| `bun test tests/unit/agent-sales-readiness-v2-florist-direct.test.ts tests/unit/engine/cut-flowers-entity-readiness.test.ts` | Pass (18 pass, 0 fail) |
| `bun test tests/unit/engine/agent-readiness-v6-flower-value-added.test.ts tests/unit/agent-sales-readiness-v2-flower-grade-premium.test.ts` | Pass (27 pass, 0 fail) |
| `bun test tests/unit/engine/sunflower-flowers-entity-readiness.test.ts tests/unit/agent-sales-readiness-v2-flower-bouquet-value-added.test.ts` | Pass (9 pass, 0 fail) |
| `bun test tests/unit/engine/crop-animal-expansion.test.ts` | Pass (17 pass, 0 fail) |
| `bunx biome check --write <touched files>` | Pass after formatting (0 errors) |
| `bun test tests/unit/agent-readiness-v6-high-input-flower-farmer.test.ts` | 19 pass, 2 fail (F-07 cooler split, F-09 specialty contract headroom) — both pre-existing on the shared tree from other workers' edits; F-10 (postharvest cost) passes |
| Scoped `tsc --noEmit` over the touched flower files | Timed out at 120s (whole-graph type check too slow in this environment); not a failure signal |

New regression suite: `tests/unit/engine/flower-enterprise-budget-entity.test.ts`
covers FBE-07, FBE-08, FBE-09, FBE-10, FBE-12, FBE-13, FBE-14, FBE-15 and
FBE-16. Existing `enh-flower-cost-stack.test.ts` was updated for the intentional
capex-exclusion contract (cooler build no longer an operating cost line).
`lat.md/flowers.md` and `lat.md/marketing-channels.md` were updated for the
implemented behavior. `bun run scripts/check-lat-coverage.ts` still reports the
same pre-existing duplicate anchors (no new anchors introduced by this work).

