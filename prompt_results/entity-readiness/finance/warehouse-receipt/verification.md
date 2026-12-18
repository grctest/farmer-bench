# Verification and limits — warehouse receipt (source-only re-audit)

## Persona / evidence record

- Fixed seed `1`, `standard` ruleset, standard opening scenario, horizon 365 days (1 crop year, 4 phases/day). No dispatcher probe, no model-provider call, no `bun test` or check chain (operator forbade tests).
- All material claims are **source-verified**. Historical labels apply only to the prompt's WR-01..WR-04 notes and the prior report folder, cross-checked against today's `src/`. No **committed-artifact** or **runtime-probed** claim is made.

## Docs read (design intent)

`lat.md/finance.md`, `lat.md/enterprise-economics.md#Upkeep, insurance, and lending`, `lat.md/marketing-channels.md#Forward contracts and collections`, `lat.md/scoring.md#NAV and outcomes`, `lat.md/invariants.md#Invariant hub`, plus implementation-map docs `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and root `README.md`; targeted `grep` across all non-test `lat.md/*.md` for receipt/collateral/lien/pledge/payoff anchors. `CHANGELOG.md` searched for warehouse-receipt entries (none). `lat.md/tests/**`, `lat.md/.cache/**`, `plans/` and `deferred/` were not used to establish status.

## Source files re-derived

- `src/farmbench/engine/lender.ts` (full): `WAREHOUSE_RECEIPT_PREFIX`, `warehouseReceiptKey`, `hasWarehouseReceipt`, `recordWarehouseReceipt`, `eligibleCollateralFromState`, `ADVANCE_RATE_PCT`, `borrowingBaseFromState`, `eligibleCollateralCents`, `collateralAdvanceCents`, `COLLATERAL_PLEDGE_PREFIX`, `recordCollateralPledge`, `pendingPledgeFor`, `hasLienPayoff`, `recordLienPayoff`, `resolveCollateralValueCents`, `deriveCollateralFunds`, `recordLienRelease`, `hasLienRelease`, `lienSaleGuard`, `lienSaleDecision`, `lienSaleStatusForLot`, `fishLienSaleGuard`, `pledgedSaleAllowed`, `checkLenderCovenants`, `rolloverOperatingLine`.
- `src/farmbench/tools/registry/finance-credit.ts` (full): `record_warehouse_receipt`, `pledge_collateral`, `record_collateral_pledge`, `pay_off_lien`, `release_lien`, `record_lien_release`, `creditAliasInvoke`, `get_lender_status` counterpart in `finance.ts`.
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (full), `src/farmbench/tools/registry/markets.ts` (guard sites 208/764/1006, `sellFinishedGoodLot`, `sell_forage`, `sell_product`), `src/farmbench/tools/registry/market-channels.ts` (715/766/818/1010, `pledgedLotRefusal`), `src/farmbench/engine/marketing-contracts.ts` (1187, 1443–1447).
- `src/farmbench/engine/markets.ts#sellSpotLot`, `src/farmbench/engine/scoring.ts#collectRawSums/computeNav`, `src/farmbench/engine/observe.ts#LenderObservation/lenderObservation/buildObservation`, `src/farmbench/engine/credit.ts#COLLATERAL_ADVANCE_PCT/pledgedCollateralValueCents/pledgedCollateralHeadroomCents`, `src/farmbench/engine/fuel-pricing.ts#fuelLotCollateralValueCents/fuelLotOutletGate`, `src/farmbench/engine/finance.ts#issueCreditDisbursement` (pending pledge conversion).
- Plumbing: `src/farmbench/tools/registry.ts` (`TOOL_REGISTRY`, `TOOL_BY_NAME`, `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState`, `fallbackInputSchema`, `mutationToolArgKeys`, `validationSchemaFor`, `VALIDATION_ARG_KEYS`), `src/farmbench/tools/input-schema-fallbacks.json`, `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES/normalizeToolArgKeys`, `src/farmbench/runner/dispatcher.ts#invokeTool/invokeToolCore`, `src/farmbench/runner/tool-validation.ts#validateToolArgs/unsupportedToolArgs`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Greps used

- `lienSaleGuard|lienSaleStatusForLot|fishLienSaleGuard|pledgedSaleAllowed|SALE_REQUIRES_LIEN_RELEASE` across `src/` (86 matches; call sites enumerated).
- `recordWarehouseReceipt|warehouseReceiptKey|hasWarehouseReceipt|WAREHOUSE_RECEIPT_PREFIX|record_warehouse_receipt` across `src/` (21 matches; confirms a single writer and one observation reader).
- `pledgedSaleAllowed(` call sites: only `lienSaleDecision` in `src/` (plus public barrel exports).
- `pendingPledgeFor|COLLATERAL_PLEDGE_PENDING_PREFIX` across `src/` (writes in `request_credit`, read in Night `issueCreditDisbursement`).
- `receipt|pledge|lien|collateral` in `src/farmbench/engine/state/` (no dedicated warehouse-receipt invariant; generic `assertProgramsState` covers the applications seam).

## Not run

- No tests, check chain, live model provider or fixed-seed dispatcher probe (no operator authorization). Runtime behavior **not re-probed**. Committed artifacts are not treated as proof of today's behavior.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | All stage claims, gates and findings WR-2026-01..05 |
| committed-artifact | none |
| runtime-probed | none |
| historical | Prior report WR-A/WR-B/WR-C and prompt WR-01..WR-04 (cross-checked; see `findings-and-fixes.md#Resolved since prior audit`) |

## Confidence

- High on WR-2026-01: the guard's `resolvedLotId` expression (no delivery filter) and the settlement `lot` expression (elevator/delivery filter) are textually different in one handler; the laundering branch is conditional on `enforceDelivery` and multiple same-crop lots.
- High on WR-2026-02: existence-only checks in both engine and tool, and a receipted diesel lot is valued at full `lot.valueCents` by `fuelLotCollateralValueCents`.
- High on WR-2026-03: the observation early return and the absence of receipt fields in `get_lender_status` are explicit.
- High on WR-2026-04/05: refusal objects omit the hint while the guard supplies it.
- No finding asserts runtime success; economic viability is expressly not verifiable.

## Workspace discipline

Only the ten markdown files in `prompt_results/entity-readiness/finance/warehouse-receipt/` were written. No source, test, catalog, config or `lat.md/` file was modified.
