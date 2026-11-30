# Verification — elevator-matrix farmer

**Re-run metadata:** 2026-11-28, current source commit `b170effbbb0f7473ba89e2949e8633039fece41e`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

**Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days (1460 ticks).

## Documents read (committed-artifact)

`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/tool-domains.md`, `lat.md/marketing-channels.md`, `lat.md/crop-operations.md`, `lat.md/crops.md`, `lat.md/events-markets.md`, `lat.md/community-welfare.md`, `lat.md/finance.md`, root `README.md`, `CHANGELOG.md`. Lat semantic search was unavailable, so direct reads were used.

## Source modules read or symbol-inspected (source-verified)

- `tools/registry.ts#TOOL_REGISTRY/exportToolSchemas/availableToolsForState`; `runner/tool-validation.ts#validateToolArgs:43-76`; `runner/dispatcher.ts:1291`; `tools/registry-types.ts#normalizeToolArgKeys`.
- `tools/registry/logistics.ts#logisticsToolEntries`, `#get_elevator_matrix:757`, `#rankHaulDestinations:435` + callers `:798/:950/:1444`, `#scheduleHaulBooking:598`, `#bookedDeliveryBu:530`, `#schedule_delivery`, `#haul_load`, `#settle_elevator`, reputation call `:1662`; `tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`.
- `tools/registry/markets.ts#marketsToolEntries`; `tools/registry/market-sale-redirect.ts#cropSaleRedirectFor`.
- `engine/elevator.ts#elevatorBuyerAlternatives`, `#destinationRealizedPriceCents`, `#elevatorMoistureDisposition`, `#elevatorQueueThroughput`, `#inspectionDefectReveal`, `#buildSettlementTicket`, `#applyReputationTermsToSettlement:1184`, `#elevatorSettlementWithReputation:1198`.
- `engine/market-sale-paths.ts#settledLotPriceCents`, `#gradeDiscountFromPriceCents`; `engine/markets.ts#sellSpotLot`; `engine/lender.ts#lienSaleGuard`; `engine/market-system.ts#applyDeliveryWindowMisses/#deliveryMissPenaltyCents`; `engine/reputation.ts`; `engine/storage-logistics.ts#advanceWetHoldingClocks`; `engine/crop-completion.ts`; `engine/state/invariants.ts`; `engine/scoring.ts`.

## Method

Traced registry → schema/availability → validation → `invokeTool` → handler → engine → Night → observation → ledger/NAV → invariants by direct reads; re-opened each prior finding's exact symbol. Confirmed one live reputation call and no public ranking registry entry. No dispatcher run, `bun test`, check chain or live provider.

## Evidence classes used

**source-verified** for current traces; **committed-artifact** for `lat.md/`/root docs; **historical** for prior text; no **runtime-probed** evidence.

## Re-status of prior findings

- **V30-01 — FIXED (re-verified).** Reputation reaches posted cash at `logistics.ts:1662`.
- **V30-02 — STILL OPEN (Low).** Verified absence of a public ranking tool.

## Unresolved checks / blockers

No fixed-seed 365-day run; terminal ledger, inventory, NAV and persona profitability not runtime-probed.

## Caveat

Source snapshot only; nothing outside this folder was modified. Source-only audit cannot assert dispatcher success or persona profitability.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`; changed files `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/storage-logistics.ts`, `src/farmbench/tools/registry/markets.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
