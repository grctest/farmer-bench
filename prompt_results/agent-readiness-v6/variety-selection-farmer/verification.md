# Verification — variety-selection farmer

## What was done

- Read the prompt in full and adopted its persona, gates and scope guardrails.
- Read all non-test `lat.md/*.md` design docs relevant to the lens (with emphasis on
  `enterprise-economics.md`, `crops.md`, `machinery-labor.md`, `compliance-trade.md`,
  `marketing-channels.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `tool-domains.md`,
  `lat.md`, `provenance-integrity.md`) plus root `README.md` and `CHANGELOG.md`. Excluded
  `lat.md/tests/**`, `lat.md/.cache/**`, `plans/` and `deferred/`.
- Worked **source-first**: formed findings from current code before looking for prior reports.
  No `agent-readiness*/`, `code-quality*/` or sales/environmental audit was consulted to
  establish status. The only prior lead was the prompt's own "Current implementation notes",
  treated as historical.
- Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` →
  `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` →
  handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants for
  all seven stages.
- Searched for live callers of every named helper in the prompt; recorded which helpers are
  advisory-only vs settlement authorities.
- Checked duplicate registrations for all 13 persona-critical tool names (exactly one each),
  phase locks, night mutation block, aliases and required-argument alternatives.
- Wrote all deliverables to `prompt_results/agent-readiness-v6/variety-selection-farmer/` only.

## What was NOT done (operator constraints)

- **No tests or test commands.** `bun test`, `npm test`, the full check chain, CI checks and
  any test harness were not run. No regression scenario in findings-and-fixes.md was executed;
  each is a proposal only.
- **No fixed-seed dispatcher probe.** The optional public-dispatcher probe was skipped.
  Runtime behavior was **not re-probed**. No claim of a successful dispatcher path, terminal
  state, clean outcome or seed-1 profitability is made.
- **No live model provider / LLM API** was invoked.
- **No subagents** were spawned or delegated to; all work was done in this session.
- **No source, test, catalog, configuration or `lat.md/` file was modified.** All fixes are
  proposals with exact file/symbol targets.

## Evidence classes actually used

| Class | Used? | Notes |
|---|---|---|
| source-verified | yes | All material claims in the seven stage docs and findings. |
| committed-artifact | yes | `lat.md/*` design docs, `README.md`, `CHANGELOG.md`, catalog JSON price/premium rows; dated evidence, not proof of current runtime. |
| runtime-probed | **no** | No dispatcher probe, no seeded run, no tests. |
| historical | yes | Prompt's VS-01/VS-02 notes; no on-disk prior report existed. |

## Source files and symbols re-derived (non-exhaustive)

- Registry/plumbing: `src/farmbench/tools/registry.ts#TOOL_REGISTRY/#providerVisibleTools/#
  availableToolsForState/#exportToolSchemas/#REQUIRED_TOOL_ARGS`, `src/farmbench/runner/
  dispatcher.ts#invokeToolCore`, `input-schema-fallbacks.ts#fallbackArgKeysFor`,
  `registry-types.ts#normalizeToolArgKeys`, `tool-codes.ts`.
- Orientation/ranking: `tools/registry/observe.ts#observeToolEntries` (get_variety_ranking,
  get_market_offers, get_soil_report), `tools/registry/observability.ts#getFieldStatus`,
  `engine/varieties.ts#rankVarieties/#rankVarietiesCanonical/#varietiesForCrop`,
  `catalog/varieties.ts#rankCatalogVarieties/#varietyOrderAvailability`.
- Ordering: `tools/registry/inputs.ts#inputsToolEntries`, `engine/input-market.ts#placeInputOrder/#
  seedOrderDepositCents/#seedOrderRefugeCheck/#refugeOrderGate/#supplierOrderFill/#
  deliverDueInputOrders/#cancelInputOrder/#requireSeedInventoryForPlantOrder/#
  consumeSeedInventoryForPlantOrder`, `catalog/varieties.ts#seedProductIdForVariety`,
  `specialty-contracts.ts#seedOrderCancellationFeeCents`.
- Planting: `tools/registry/field-work.ts#fieldWorkToolEntries`,
  `tools/registry-work-order-planting.ts#createPlantingWorkOrder`,
  `tools/registry-work-orders.ts#maybeActivateCropWorkOrder/#activateCropWorkOrderCore`,
  `tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder`,
  `engine/crop-completion.ts#applyCropWorkOrderCompletion/#applyPlantCompletion/#
  resolveVarietyTraits`.
- Stewardship: `engine/specialty-contracts.ts#refugeComplianceMet/#cleanoutHoursRequired/#
  stewardshipAudit/#seedSkuGateMet/#isApprovedSeedSku`,
  `tools/registry/markets-specialty.ts#specialtyMarketToolEntries` (file_specialty_document,
  record_isolation, sample_lot, settle_specialty_contract), `engine/input-market.ts#
  relicenseSeedLot`.
- Soil/yield/settlement: `engine/soil-grading.ts#soilClassYieldMultiplier/#
  compactionUplift/#compactionYieldFactor/#limeStaleStatus/#limeStalenessYieldFactor/#
  stoneDamageProbability/#soilGradingQualityFactor`, `engine/yield.ts#yieldPotential/#
  soilMemoryYieldFactor`, `engine/crop-completion-harvest.ts` L918-952,
  `engine/observe-alerts.ts#fieldDecisionProjection/#noticeEnablingTool`,
  `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#computeNav`,
  `engine/state/invariants.ts#assertStateInvariants`.
- Catalog rows: `catalog/data/products/seed.json` (1-cent-per-unit seed SKUs),
  `catalog/data/varieties/varieties.json` (premium/maturity/yield rows).

## Verification of specific prompt checks

| Prompt check | Result |
|---|---|
| Duplicate registrations / placeholder shadowing for persona tools | none found (source-verified) |
| Schema admits handler aliases/required alternatives | yes for all persona tools (source-verified) |
| Phase/domain/availability prerequisites | all present and satisfied at opening (source-verified) |
| Night mutation block for `plant_field` | confirmed in dispatcher (`PHASE_NOT_ALLOWED`) (source-verified) |
| Seed charged only on a bound order; queued orders keep seed | confirmed (source-verified) |
| Variety identity and class-scaled yield persisted into stand | confirmed (source-verified) |
| Soil class applied once (no harvest double-count) | confirmed; `soilClass: undefined` at harvest grading (source-verified) |
| Caller-trusted refuge/cleanout/variety/market claims | rejected/echoed; gates state-derived (source-verified) |
| Seed units vs inventory units | `/ac` normalization on both sides (source-verified) |
| Duplicate order/lot/prescription ids | derived from posting count / deterministic keys; no collision found statically (source-verified) |
| Short-fill, strike, rejected-order rollback | specific codes, no state change on refusal (source-verified) |
| Year-boundary variety availability / deep-compaction carry | 365 wrap and absolute-ordinal carry (source-verified) |
| Recovery via `cancel_input_order` / `relicense_seed` | confirmed (source-verified) |
| Fixed-seed 365-day run reaches terminal state | **not verified** (probe skipped) |
| Persona profitability | **not verified** (no runtime probe; source arithmetic only) |

## Residual uncertainty

- Runtime-only behaviors (dispatcher admission under a specific seed, actual supplier strike
  draws, short fills, scheduler queue activation, harvest/sale settlement and terminal NAV) were
  not exercised. They are reported as static traces, not results.
- Committed artifacts (CHANGELOG, `lat.md`, catalog JSON) are dated evidence; where they support
  a claim, the claim is labeled committed-artifact and is not treated as proof that today's
  dispatcher path succeeds.
- VS-03's numeric impact is source arithmetic (premium × 1-cent unit rounding). Its realized
  cash impact on a full season would require a runtime probe, which was not authorized.
