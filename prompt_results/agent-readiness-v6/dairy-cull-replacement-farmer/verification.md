# Verification — dairy-cull and replacement farmer

## Evidence classes used

- **source-verified**: read directly from current `src/` on 2026-11-29 (HEAD `b170effb`); all stage claims use this class.
- **committed-artifact**: lens `45-cull-cow-sale-farmer` in `docs/reference/scripted-year-baseline.json#lensCounterfactuals`; dated evidence.
- **historical**: prior DC-02 used as a lead and explicitly resolved/downgraded.
- **runtime-probed**: none. No operator authorization; no `bun test`, check chain, CLI, provider or probe. Runtime behavior **not re-probed**.

## Run parameters (for any future authorized probe)

Seed `--seed 1`; ruleset `standard` default (`realism_v1` adds cohort/individual detail); opening: default benchmark dairy opening; horizon 365 days. No probe executed.

## Dispatcher / shared-infrastructure chain (source-verified)

`TOOL_REGISTRY:579` → `providerVisibleTools:741` / `exportToolSchemas:807` → `availableToolsForState:715` → `validateToolArgs` `runner/tool-validation.ts:43` / `normalizeToolArgKeys` `tools/registry-types.ts:357` → `invokeTool` `runner/dispatcher.ts:901` → handler → engine → `buildObservation:2702` → `postLedgerEntry:141` → `scoreFarmRun:968` → `assertStateInvariants:115`.

## Symbols directly confirmed present

`livestockToolEntries:81`, `animalCareToolEntries:1897`, `marketsToolEntries:223`, `manageLivestockDepth:163`, `buyLivestock:1404`, `sellLivestockProduct:357`, `cullQuoteForHerd:2079`; `cullValueCents:82`, `defaultCullPriceCentsPerHead:140`, `DEFAULT_CULL_WEIGHT_KG:108` (`livestock-breeding.ts`), `cullClassForHerd:1380` (`livestock-cohorts.ts`), `cullPriceCurve:1228` (`livestock-ration.ts`), `shouldDryOff:539`, `purchaseLactationDay:214`; `livestockSaleGate` (`livestock-sale-gate.ts`), `arrivalStandstill:1266`, `checkLivestockSaleAllowed:92`, `saleGateForHerd` (`livestock-cohorts.ts`); `auctionFeeSchedule:335`, `AUCTION_BID_SPREAD_FRACTION:36`, `processorDeliverySlots:601`, `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD:45`, `processorPickupFromSale:283` (`livestock-processing.ts`); `HOUSING_KINDS:34`, `HOUSING_FULL:70`, `checkHousingCapacity:500`; `replacementRate:361`, `replacementTargetForHerd:611` (`livestock-genetics.ts`); `SalesCullObservation` (`observe.ts`).

## Repo-wide caller searches performed

`replacementTargetForHerd` → `registry-livestock-depth.ts:719`, `foundation.ts:324` (resolves prior no-caller). `lactating`/`lactationDay` → `registry-livestock-sales.ts:1563-1566` with fixed price at `:1570-1571` (grounds DC-01). `settleDueProcessing` → `market-system.ts:324` (live Night caller).

## Limits

No claims about unread regions. No horizon-impossibility arithmetic needed. No runtime success claimed.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: tools/livestock/registry-livestock-sales.ts:1563-1576 caller lactating/lactationDay; catalog fixed heifer price unchanged. New/relevant symbols: `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`, `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`.
Changed files: `src/farmbench/engine/dairy-operations.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/tools/livestock/registry-livestock-depth.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
