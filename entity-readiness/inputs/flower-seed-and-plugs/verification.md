# Verification — flower seed and plugs audit

## What was performed

1. Read the full prompt `plan-prompt/inputs-09-flower-seed-and-plugs.md`.
2. Read root `README.md`/`CHANGELOG.md` and the §1 current-map docs (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`).
3. Read focused design docs: `catalog.md`, `catalog-domains.md`, `catalog-loaders.md`, `crops.md`, `events-markets.md`, `finance.md`, `enterprise-economics.md`, `scheduler.md`, `machinery-labor.md`, `tool-domains.md`, `navigation.md`, `plan-prompts.md`. `plans/` and `deferred/` were not used for status.
4. Used direct reads and symbol/`grep` lookups rather than semantic search. A full-text grep for flower seed/plug terms in non-test `lat.md/*.md` plus root docs returned zero hits (SEED-11).
5. **SOURCE-FIRST:** findings derived from current `src/farmbench/**` before consulting any prior audit folder.
6. Traced `TOOL_REGISTRY:578` → `providerVisibleTools:736` / `exportToolSchemas:802` → `availableToolsForState:714` → `validateToolArgs:39` / `normalizeToolArgKeys:325` → `invokeTool:832` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants across all 10 stages.
7. Searched callers of every §3/§4 symbol; each is live for generic inputs but **unreachable for flower SKUs**. Specifically traced `isSeedProductId`, deposit category, `mintOrderedSeedLot`, `seedProductIdForCrop` and `seedLotsForPlantOrder` for identity gaps.
8. Wrote deliverables only to `entity-readiness/inputs/flower-seed-and-plugs/`. No source, test, catalog, config, `lat.md/` or sibling folder was modified.

## What was NOT performed (explicit)

- No dispatcher probe, seed run, `bun test`, full check chain or live provider call.
- No claim of runtime success; all statements are source-verified wiring or source-verified absence.
- Economic viability **Not verifiable**: no flower SKU price and no fixed-seed season reconciling seed expense to bunch yield.

## Evidence-class accounting

| Class | Used for |
|---|---|
| source-verified (S) | All 10 stage traces and findings SEED-01…SEED-10 |
| committed-artifact (CA) | Design-intent prose and SEED-11 |
| runtime-probed (R) | none |
| historical (H) | none used to establish status |

## Helper caller audit (live generically, no flower caller)

Live: `supplierQuotedUnitPriceCents`, `macroAdjustedUnitPriceCents`, `supplierRequiresCashOnDelivery`, `bulkDiscountCents`, `INPUT_STOCK_CAPS`, `supplierConstrainedQuantity`, `inputAvailability`, `placeInputOrder`, `inputDeliveryEtaTick`, `deliverDueInputOrders`, `mintOrderedSeedLot`, `isSeedProductId`, `cancelInputOrder`, `inputOrdersInTransitCents`, `relicenseSeedLot`, `SAVED_SEED_PRICE_SHARE`, `requireSeedInventoryForPlantOrder`, `REFUGE_ENABLING_TOOL`, `refugeOrderGate`, `seedSkuGateMet`, `seedOrderDepositCents`, `seedCostCentsPerAcre`, `cropEconomicIndicators`, `provenanceGaps`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`, `availableToolsForState`, `buildObservation`, `runTick`.

Absent for flowers: `seed-cut_flowers`, `seed-sunflower_flowers`, plug-tray SKUs, flower population/variety rows, flower seed lots, flower enabling tool, flower saved-seed/refuge programme.

## Integrity checks performed

- Catalog: `CROP_IDS:43-59` has 15 ids; product catalog has no flower seed/plug SKU (source-verified).
- Deposit classification: `isSeedProductId:453-459` recognizes `seed-*`/`*_seed` only; `seedOrderDepositCents:296-300` returns 0 for non-`seed` categories — plug classification gap (SEED-03).
- Identity: `seedLotsForPlantOrder:1260-1274` early-returns on caller `seedLotId` before the productId check (SEED-04); `seedProductIdForCrop:1255-1257` derives `seed-${cropId}` with no alias guard (SEED-06).
- Pricing/economics: `findSeedProduct:239-244` → `seed-${cropId}`; no flower product → null cost (SEED-07).
- Delivery idempotency: `deliverDueInputOrders:976` throws on a duplicate lot id; generic guard verified.
- Tool/schema/phase: registry uniqueness, schema parity, phase locks and horizon clamp checked generically; no flower path reaches them.
- Scope guardrails: fertilizer, lime, compost, biochar, biologicals, crop protection, livestock feed, orchard, greenhouse and processing excluded except where planting would need a seed lot, planter or field.

## Bottom line

Overall **Not functional**; technical support **Not functional** (input identity/population/deposit loop absent for flowers); economic viability **Not verifiable**. Findings: Critical 2 / High 4 / Medium 4 / Low 1. No dispatcher success is claimed.
