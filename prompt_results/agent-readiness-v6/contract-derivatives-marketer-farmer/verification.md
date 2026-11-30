# Verification — contract and derivatives marketer

**Re-run metadata:** 2026-11-28, current source commit `b170effbbb0f7473ba89e2949e8633039fece41e`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

**Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days (1460 ticks).

## Documents read (committed-artifact)

`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/tool-domains.md`, `lat.md/marketing-channels.md`, `lat.md/enterprise-economics.md`, `lat.md/events-markets.md`, `lat.md/finance.md`, `lat.md/community-welfare.md`, `lat.md/scoring.md`, `lat.md/invariants.md`, root `README.md`, `CHANGELOG.md`. Lat semantic search unavailable; direct reads used.

## Source modules read or symbol-inspected (source-verified)

- `tools/registry.ts#TOOL_REGISTRY:579-633`; `runner/tool-validation.ts:43-76`; `runner/dispatcher.ts:1291`; `tools/registry/schema-extras.ts#schemaWithExtraArgs:20-46`.
- `tools/registry/markets.ts#marketsToolEntries`, `#price_hta`; `tools/registry/advanced-systems.ts#get_options:170`, `#openOptionTool:676-759`, `#settleOptionTool:860-984`, `#roll_forward_contract`, `#cancel_forward_contract`, `#claim_force_majeure`; `tools/registry/market-channels.ts#get_market_standing:311`, `#appeal_contract_default`; `tools/registry/observe.ts#get_market_prices:856`; `tools/registry/info-economy.ts#record_marketing_plan/#submit_forecast`; `tools/registry/market-rhythm.ts#manage_markets`.
- `engine/marketing-contracts.ts#signForwardContract/#forwardOfferPriceCents/#settleDueForwardContracts/#settleDueCollections/#contractRollOutcome/#contractCancelOutcome/#clearBuyerDefaultMarkers/#appealEvidenceSatisfied`; `engine/options.ts#openOptionPosition:202`, `#settleOptionPosition:392-444`, `#optionSettlementCashFlowCents:473-498`; `engine/market-system.ts#futuresSettlementEntries/#markOptionsToMarket/#postOptionMarginCalls`; `engine/market-rhythm.ts#advanceMarketRhythmNight`; `engine/marketing-plan.ts`; `engine/negotiation.ts`; `engine/markets.ts#sellSpotLot`; `tools/registry/market-sale-redirect.ts#cropSaleRedirectFor`; `engine/lender.ts#lienSaleGuard`; `engine/observe.ts#buildObservation`; `engine/state/invariants.ts`; `engine/scoring.ts#computeNav/#scoreFarmRun`.

## Method

Traced registry → schema/availability → validation → `invokeTool` → handler → engine → Night → observation → ledger/NAV → invariants by direct reads. Re-opened every prior finding's exact symbol; the former Critical double-post was re-derived across handler and engine helpers and found guarded at three points. No dispatcher run, `bun test`, check chain or live provider.

## Evidence classes used

**source-verified** for current traces; **committed-artifact** for `lat.md/`/root docs; **historical** for prior text; no **runtime-probed** evidence.

## Re-status of prior findings

- **V35-01 — FIXED (Critical resolved).** `ALREADY_SETTLED` guard, zero-flow guard, margin cleared.
- **V35-02 — STILL OPEN (Medium).** Hedge constraint not enforced.
- **V35-03 — STILL OPEN (Low).** Stale owner citations.

## Unresolved checks / blockers

No fixed-seed 365-day run; terminal ledger, receivables, margin, both NAV bases and persona profitability not runtime-probed.

## Caveat

Source snapshot only; nothing outside this folder was modified. Source-only audit cannot assert dispatcher success or persona profitability.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_ENABLING_TOOL`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_CURE_DAYS`; changed files `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/options.ts`, `src/farmbench/engine/markets.ts`, `src/farmbench/tools/registry/markets.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
