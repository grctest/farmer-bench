# Verification — Supplier-standing shock-hedger farmer

Re-run 2026-11-28; current source commit `b170effbbb0f7473ba89e2949e8633039fece41e`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/events-markets.md`, `lat.md/community-welfare.md`, `lat.md/finance.md`, `lat.md/machinery-labor.md`, `lat.md/marketing-channels.md`, `lat.md/scoring.md`, root `README.md`, root `CHANGELOG.md`.

## Source modules read or symbol-inspected (source-verified)

`tools/registry.ts#TOOL_REGISTRY/#availableToolsForState/#providerVisibleTools/#exportToolSchemas`; `runner/tool-validation.ts#validateToolArgs`; `tools/registry-types.ts#normalizeToolArgKeys`; `runner/dispatcher.ts#invokeTool`; `engine/supply-shocks.ts#supplyShockPriceMultiplier:109`, `#supplyShockRationingPct:131`, `#activeRationingShock:147`, `#supplyShockSubstitutes:165`, `#rationedSupplyQuantity:180`, `#expireSupplyShocks:96`, `#advanceSupplyShocks:257`; `engine/input-market.ts#supplierOrderFill:127`, `#inputAvailability:158`, `:624-709`; `engine/input-supplier-standing.ts#withSupplierSettlementStanding:24`, `#inputSupplierSettlementKey:13`; `engine/reputation.ts#getInputSupplierReputationScore:315`, `#recordInputSupplierStanding:333`; `tools/registry/market-input-quote.ts#inputMarketQuote:54-144`; `tools/registry/markets.ts:1505-1546`; `tools/registry/finance-credit.ts:966`, `:1043`, `:1175`; `engine/credit.ts#SUPPLIER_HOLD_PREFIX:664`, `#supplierHoldOnRecord:697`, `:625`; `engine/market-system.ts:210`.

## Method

Traced `TOOL_REGISTRY` → provider schemas → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → Night/tick → observation → ledger/NAV → invariants with direct reads. Confirmed SUP-01 by comparing the quote's `supplierOrderFill` call to the order path's standing/stock-aware fill.

## Evidence classes used

- **source-verified** for every trace and the SUP-01 status.
- **committed-artifact** for design docs and root README/CHANGELOG.
- **historical** for older audit folders used only as leads.
- No **runtime-probed** evidence.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run; terminal state and profitability are not runtime-probed.
- SUP-01 requires an authorized quote-vs-order probe before closure.

## Caveat

Source snapshot only. Other agents may edit source in parallel; no source, test, config, catalog, golden artifact or `lat.md/` file was modified.

## Renewal verification

Renewed 2026-11-30 by direct source reads only. No runtime provider, fixed-seed dispatcher probe, `bun test`, or full suite was run. Exact reads used: symbol-name greps across `src/farmbench/**/*.ts` for `inputMarketQuote`, `placeInputOrder`, `inputAvailability`, `getInputSupplierReputationScore`, `shockFrequencyMultiplier`; targeted file reads of the handler/engine sites named in [findings-and-fixes.md](findings-and-fixes.md); registry provider-visibility via `src/farmbench/tools/registry.ts#TOOL_REGISTRY`/`providerVisibleTools`/`exportToolSchemas`; read `lat.md/remediation-state.md`, root `README.md` and `CHANGELOG.md` as committed-artifact context. All renewed status claims are source-verified; runtime behavior is not re-probed.
