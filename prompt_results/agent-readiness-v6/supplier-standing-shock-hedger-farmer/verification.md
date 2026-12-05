# 119 Verification

Method: read-only audit. No bash/shell, tests, lint, typecheck, `lat check`, scripts
or providers were run (operator hard constraint; overrides AGENTS.md post-task steps
for this audit; source/tests/catalogs/lat.md untouched). Runtime **not re-probed**;
claims source-verified unless labelled historical (prompt notes).

## §1 documents read
`README.md`, `CHANGELOG.md`, focus files in full: `lat.md/events-markets.md`
(#Supply shocks and competitors), `lat.md/community-welfare.md` (#Counterparty
reputation), `lat.md/finance.md` (#Credit and debt), `lat.md/machinery-labor.md`
(#Inputs and upkeep), plus `lat.md/information-programs.md`,
`lat.md/enterprise-economics.md`, `lat.md/scoring.md`. §1-listed map files
`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`,
`navigation.md` do not exist under `lat.md/` (glob-verified); `lat_locate` returned
no matches for §1 headings, direct reads used. Full `lat.md/*.md` inventory (58
files) taken by glob per §1.

## Trace chain verified
`TOOL_REGISTRY` (`tools/registry.ts:195` inputs, `:282` finance-credit via finance) →
`providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → handlers
(`tools/registry/inputs.ts#order_input`, `tools/registry/markets.ts#get_input_market`,
`tools/registry/finance-credit.ts`) → engine (`input-market.ts#placeInputOrder`,
`supply-shocks.ts`, `input-supplier-standing.ts`, `reputation.ts`, `credit.ts`) →
tick systems (`systems.ts:100`, `market-system.ts:315` shock advance;
`market-system.ts:853` morning delivery) → observation → ledger (prepaid→inventory) →
`computeNav` (`scoring.ts:782`).

## Symbol / caller checks (grep over `src/`)
- `rationedSupplyQuantity`, `supplyShockPriceMultiplier`: callers in quote, order,
  diesel quote, work-order costing, market-rhythm read context — live.
- `withSupplierSettlementStanding`: sole caller `placeInputOrder` (`input-market.ts:962`)
  — live but pre-delivery (SUP-03).
- `getInputSupplierReputationScore`: caller `placeInputOrder` only — quote never reads
  standing (SUP-01).
- `supplierHoldOnRecord`: caller `request_credit` only — `placeInputOrder` never reads
  it (SUP-02).
- `deliverDueInputOrders`: caller `market-system.ts:853` — live.
- `shockFrequencyMultiplierFor`: used in events/facade, not in supply-shock advance
  (SUP-06).

## Not verified
Runtime dispatcher/provider rendering, seeded draw outcomes for any concrete seed,
tick-ordering interactions between the two shock-advance call sites in a live run.
