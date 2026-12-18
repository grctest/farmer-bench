# Verification and limits — flower enterprise budget (re-run)

Source snapshot: working tree at HEAD `4c62961e3` (uncommitted modifications present). Prior report in this folder was read as a historical lead only; all current findings were re-derived from `src/` and `lat.md/`.

## Checked (source)

- Design docs: `lat.md/flowers.md` (full), plus targeted greps across `enterprise-economics.md`, `finance.md`, `scoring.md`, `invariants.md`, `marketing-channels.md`, `events-markets.md`, `crop-operations.md`, `crops.md`, `machinery-labor.md`, `tool-plumbing.md`, `tool-catalog.md`, `tool-domains.md`, `README.md`, `CHANGELOG.md`. `plans/`/`deferred/` were not used for current status.
- Engine: `flower-enterprise.ts` (full), `flower-contract.ts`, `flower-quality.ts`, `grade-discounts.ts`, `market-sale-paths.ts` (`settledLotPriceCents`), `markets.ts` (`marketPriceForLot`, `DEFAULT_PRICE_PROFILES`, `sellSpotLot`), `elevator.ts` (`buildSettlementTicket`), `timing-curves.ts` (`contractSettlementMode`/`CONTRACT_FALLBACK_FACTOR`), `labor.ts` (`postFlowerCutLabour`, `settleWorkerPay`, `ownerLaborCostCents`, `assertWithholdingReconciled`), `labor-system.ts`, `equipment-acquisition.ts`, `infrastructure-assets.ts`, `infrastructure-service.ts`, `value-added-processing.ts`, `lender.ts`, `ledger.ts`, `scoring.ts`, `scoring-nav-helpers.ts`, `state/nav.ts`, `tick.ts`, `state/invariants.ts`/`invariants-extra.ts`, `observe.ts`, `observe-views.ts`, `crop-completion.ts`, `crop-zone-commit.ts`, `storage-logistics.ts`, `direct-channels.ts` (no caller).
- Catalog: `economics.ts` (full), `catalog/data/crops/cut_flowers.json`, `sunflower_flowers.json`, `products/seed.json`, `markets/markets.json`.
- Tools/registry: `tools/registry/diversification.ts`, `market-channels.ts`, `markets-tool-sell-spot.ts`, `structures.ts`, `machinery.ts`, `registry.ts` (`providerVisibleTools`, `availableToolsForState`, `exportToolSchemas`, `fallbackInputSchema`, `mutationToolArgKeys`), `runner/dispatcher.ts`, `runner/tool-validation.ts`.
- Call-site greps: `flowerDemandHeadroom`, `settleFloristDemand`, `floristDemandCapBunches`, `flowerEnterpriseBudget`, `flowerEnterpriseObservation`, `advanceFlowerEnterpriseNight`, `postFlowerCutLabour`, `postFlowerCoolerOperatingCost`, `leaseMachineCostCents`, `provenanceGaps`, `lienSaleStatusForLot`/`lienSaleGuard`.
- Committed artifacts: `docs/reference/tools/markets-17.json`, `markets-18.json` (both modified in working tree) for generated public schemas; `src/farmbench/tools/input-schema-fallbacks.json`.
- No repository file outside `prompt_results/entity-readiness/finance/flower-enterprise-budget/` was written.

## Not run (per operator constraint)

- No `bun test`, `npm test`, check chain, lint, CI or test harness.
- No live model provider / LLM API.
- No fixed-seed dispatcher probe (no explicit operator authorization); runtime behavior is **not re-probed**. Committed artifacts are dated evidence, not proof that today's source behaves identically.
- No source, test, catalog, config or `lat.md/` file was modified.

## Evidence classes

| Class | Used for |
|---|---|
| source-verified | All 11 findings and all stage traces; static call-site and literal analysis |
| committed-artifact | Generated tool schemas in `docs/reference/tools/markets-17.json` and `markets-18.json`; `input-schema-fallbacks.json` |
| runtime-probed | none |
| historical | Prior report IDs FBE-01..FBE-06 and its findings, cross-checked against current source; stale premises explicitly marked resolved in README/findings |

## Confidence

- **High** on FBE-02 (no year filter in four posting readers), FBE-03 (build capital in `coolerCostCents`), FBE-04 (`costStack` literal), FBE-05 (generated schema omits handler keys — confirmed in artifact and static generator), FBE-06 (no lien call in `settleFloristDemand`), FBE-07 (`...lot` preserves `valueCents` on partial sale), FBE-08 (year-keyed draw and yield arithmetic), FBE-09 (no `provenanceGaps` caller).
- **Medium** on FBE-01 (whether the annual cap is intended to bind every outlet; doc says daily and channel docs are ambiguous) and FBE-10 (exact NAV double-count delta would need a runtime NAV snapshot; not re-probed).
- **Low** on FBE-11 (only fires when an advice signal adds a memo suffix) and on all economic viability claims (no authorized run; one seed cannot prove profitability).

## Reproducibility note

To re-run this audit faithfully: read current source (not the prior report) first; use `grep`/direct reads for the symbols listed above; do not execute tests or a dispatcher probe; write only to this folder. The reported line numbers are from the working tree at `4c62961e3` with its uncommitted edits and may drift after source changes.
