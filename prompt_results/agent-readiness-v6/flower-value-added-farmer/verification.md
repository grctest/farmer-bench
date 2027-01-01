# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree.

Audit record: seed `1` (not executed) · ruleset `realism_v1` · opening `standard` · active domains
`farm`, `livestock`, `machinery`, `storage` · horizon 365 d × 4 phases · evidence class `source-verified` only ·
**no runtime probe run** (no operator authorization; no `bun test`, no fixed-seed dispatcher call).

## Checks performed

| Check | Result | Evidence class |
|---|---|---|
| Source symbol anchors in this report (50) | 50 present in current `src/` | `source-verified` |
| Source files cited (22) | 22 present | `source-verified` |
| `lat.md` documents read | 16 present, all referenced sections resolve | `source-verified` |
| Provider-schema parity for the value-added tools | `process_value_added_batch` (`lineId`, `lotId`, `packaged`), `dispose_expired_finished_good` (`lotId`), `build_processing_line` (`kind`, `lineKind`) all admitted | `source-verified` |
| Zero-caller symbol anchors | 1 (`src/farmbench/engine/state/nav.ts#detailedNavSync`) | `source-verified` |
| Resolved items re-checked | VA-05, AUD-03, AUD-02 are resolved in current source | `source-verified` |
| Runtime behaviour (dispatcher, Night, sale) | **Not re-probed** | — |

## Source symbol anchors

| Anchor | Present | Exported | Evidence |
|---|---|---|---|
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | yes | `source-verified` |
| `src/farmbench/tools/registry.ts#providerVisibleTools` | yes | yes | `source-verified` |
| `src/farmbench/tools/registry.ts#availableToolsForState` | yes | yes | `source-verified` |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes | `source-verified` |
| `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | `source-verified` |
| `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | yes | yes | `source-verified` |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | `source-verified` |
| `src/farmbench/engine/postharvest.ts#buildPostharvestLine` | yes | yes | `source-verified` |
| `src/farmbench/engine/postharvest.ts#processHarvestLot` | yes | yes | `source-verified` |
| `src/farmbench/engine/postharvest.ts#lotQuantityKg` | yes | yes | `source-verified` |
| `src/farmbench/engine/postharvest.ts#POSTHARVEST_GRADED_SHELF_LIFE_DAYS` | yes | yes | `source-verified` |
| `src/farmbench/engine/postharvest.ts#advancePostharvestNight` | yes | yes | `source-verified` |
| `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` | yes | yes | `source-verified` |
| `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` | yes | yes | `source-verified` |
| `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` | yes | yes | `source-verified` |
| `src/farmbench/engine/value-added-processing.ts#buildProcessingLine` | yes | yes | `source-verified` |
| `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` | yes | yes | `source-verified` |
| `src/farmbench/engine/value-added-processing.ts#rawInputProductId` | yes | yes | `source-verified` |
| `src/farmbench/engine/value-added-processing.ts#rawLotQuantityKg` | yes | yes | `source-verified` |
| `src/farmbench/engine/value-added-processing.ts#MAX_PROCESSING_BATCHES` | yes | yes | `source-verified` |
| `src/farmbench/engine/value-added-processing.ts#VALUE_ADDED_LABOUR_CENTS_PER_MINUTE` | yes | yes | `source-verified` |
| `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries` | yes | yes | `source-verified` |
| `src/farmbench/engine/value-added-processing.ts#advanceProcessingNight` | yes | yes | `source-verified` |
| `src/farmbench/engine/value-added-processing.ts#SHELF_LIFE_SPOILAGE_SHARE` | yes | yes | `source-verified` |
| `src/farmbench/engine/value-added-processing.ts#GRADED_LOT_ID_SUFFIX` | yes | yes | `source-verified` |
| `src/farmbench/engine/observe-alerts.ts#valueAddedAlerts` | yes | yes | `source-verified` |
| `src/farmbench/engine/observe-alerts.ts#postharvestAlerts` | yes | yes | `source-verified` |
| `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate` | yes | yes | `source-verified` |
| `src/farmbench/engine/value-added-processing.ts#finishedGoodPriceCentsPerKg` | yes | yes | `source-verified` |
| `src/farmbench/tools/registry/markets.ts#marketsToolEntries` | yes | yes | `source-verified` |
| `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` | yes | yes | `source-verified` |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | `source-verified` |
| `src/farmbench/engine/food-safety.ts#finishedGoodSaleBlock` | yes | yes | `source-verified` |
| `src/farmbench/engine/food-safety.ts#traceabilityComplete` | yes | yes | `source-verified` |
| `src/farmbench/engine/chain-audit.ts#recordChainAudit` | yes | yes | `source-verified` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | `source-verified` |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | `source-verified` |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | `source-verified` |
| `src/farmbench/engine/state/nav.ts#detailedNavSync` | yes | yes | `source-verified` (zero production callers) |
| `src/farmbench/engine/state/invariants-extra.ts#assertValueAddedState` | yes | yes | `source-verified` |
| `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots` | yes | yes | `source-verified` |
| `src/farmbench/engine/state/invariants-extra.ts#assertCertifications` | yes | yes | `source-verified` |
| `src/farmbench/engine/value-added-processing.ts#FinishedGoodSaleBlockWithSpoilage` | yes | yes | `source-verified` |
| `src/farmbench/engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS` | yes | yes | `source-verified` |
| `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` | yes | yes | `source-verified` |
| `src/farmbench/engine/flower-contract.ts#flowerHarvestReady` | yes | yes | `source-verified` |
| `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` | yes | yes | `source-verified` |
| `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate` | yes | yes | `source-verified` |
| `src/farmbench/tools/registry/quotes.ts#getLotProvenance` | yes | local const | `source-verified` |
| `src/farmbench/tools/registry/markets-specialty.ts#sample_lot` | yes | registry entry | `source-verified` |

## Source files cited

`src/farmbench/engine/chain-audit.ts`, `food-safety.ts`, `ledger.ts`, `market-sale-paths.ts`,
`observe-alerts.ts`, `observe.ts`, `postharvest.ts`, `scoring.ts`, `storage-logistics.ts`,
`value-added-processing.ts`, `flower-contract.ts`, `flower-quality.ts`, `flower-enterprise.ts`,
`crop-completion.ts`, `crop-zones.ts`, `infrastructure-assets.ts`, `profit-opportunities.ts`,
`direct-channels.ts`, `grade-discounts.ts`, `state/nav.ts`, `state/invariants-extra.ts`,
`state/invariants.ts`; `src/farmbench/tools/registry.ts`,
`src/farmbench/tools/registry/value-added-processing.ts`, `crop-animal-expansion.ts`,
`markets.ts`, `market-channels.ts`, `markets-specialty.ts`, `quotes.ts`,
`field-work.ts`, `structures.ts`, `profit-levers.ts`, `finance.ts`, `observe.ts`;
`src/farmbench/tools/input-schema-fallbacks.ts` + `.json`, `src/farmbench/tools/registry-types.ts`,
`src/farmbench/tools/settlement-guard.ts`; `src/farmbench/runner/tool-validation.ts`,
`src/farmbench/runner/dispatcher.ts`; `src/farmbench/catalog/data/markets/markets.json`.

## `lat.md` references resolved

`flowers.md`, `crop-operations.md`, `marketing-channels.md`, `enterprise-economics.md`,
`compliance-trade.md`, `crops.md`, `finance.md`, `finance-night.md`, `tool-catalog.md`,
`tool-plumbing.md`, `tool-domains.md`, `invariants.md`, `scoring.md`, `validity.md`, `tools.md`,
`lat.md`, `state-model.md`, `architecture.md` — all present and read from the current tree.

## Evidence-class statement

- Every statement in the stage documents, README and findings is **source-verified** against the
  current tree.
- No **runtime-probed** claim is made; the committed test files (e.g.
  `tests/unit/engine/enh-bouquet-grade.test.ts`, `tests/unit/engine/enh-flower-cost-stack.test.ts`,
  `tests/unit/engine/enh-flower-night-notices.test.ts`) are noted as **committed-artifact** leads
  only and were not executed.
- Prior audit text and the "current implementation notes" are **historical** leads; where they
  disagree with source (the AUD-02 "still open" note), source wins.

## Post-remediation verification (2026-12-31)

Targeted runtime checks executed after implementing the fixes. No full-suite, directory-wide,
build, or 365-day probe was run.

| Command | Result | Evidence |
|---|---|---|
| `bun test tests/unit/engine/agent-readiness-v6-flower-value-added.test.ts` | **17 pass, 0 fail** (11.7 s) | New regression suite covers VA-11, VA-04, VA-06, VA-12, VA-13, VA-14, VA-15, VA-16, VA-17, F-01 |
| `bun test tests/shelf-life-schema.test.ts tests/unit/engine/enh-bouquet-grade.test.ts` | **5 pass, 0 fail** (7.1 s) | Existing packaging-schema and bouquet-grade contracts still hold |
| `bunx biome check <17 touched files>` | **0 errors, 25 warnings** | Warnings are pre-existing shadow/non-null diagnostics |
| `bunx lat check` | No errors in edited `lat.md/crop-operations.md` or `lat.md/marketing-channels.md` sections | Repo-wide pre-existing lat errors remain; our edits introduced none |

Regression tests added: `tests/unit/engine/agent-readiness-v6-flower-value-added.test.ts`.

Golden/reference artifacts: adding `packaged` observation fields and the `processed_goods`
catalog section may make catalog-hash or reference docs stale; per task instructions they were
not regenerated. Documented as stale rather than refreshed.

### Supplementary existing-test observations

- `bun test tests/unit/engine/value-added-processing.test.ts tests/unit/engine/enh-price-authority.test.ts`
  — 10 pass, 3 fail. The failures pre-date this remediation: the tree has no `DUPLICATE_BATCH`
  guard (two tests expect it) and `assertValueAddedState` does not reject an unowned
  `batch.lineId` (pre-existing).
- `bun test tests/unit/tools/wave-a-value-added.test.ts tests/unit/engine/enh-flower-cost-stack.test.ts`
  — 4 pass, 2 fail. Both failures pre-date this remediation: the `sell_direct` cheese test expects
  no direct-channel premium (the channel applies its published 5% standing-scaled premium), and
  the `sell_product` test passes `priceCents` before it was made schema-admissible. The schema
  parity defect was fixed here; the premium expectation is a pre-existing test-contract mismatch.
