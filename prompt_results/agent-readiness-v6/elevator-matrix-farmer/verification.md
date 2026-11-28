# Verification — elevator-matrix farmer

**Re-run metadata:** 2026-11-28, current source commit `b22a8a34` (2026-11-28 01:32 UTC), re-verified after `d65e9624` and `b22a8a34`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks).

## Documents read (committed-artifact)

- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/tool-domains.md`
- `lat.md/marketing-channels.md`, `lat.md/crop-operations.md`, `lat.md/crops.md`, `lat.md/events-markets.md`, `lat.md/community-welfare.md`, `lat.md/finance.md`
- Root `README.md`, `CHANGELOG.md`

## Source modules read or symbol-inspected (source-verified)

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY/providerVisibleTools/exportToolSchemas/availableToolsForState`; `runner/tool-validation.ts#validateToolArgs`; `tools/registry-types.ts#normalizeToolArgKeys`; `runner/dispatcher.ts#invokeTool`
- `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries` / `#get_elevator_matrix:757` / `#rankHaulDestinations:435` / `#scheduleHaulBooking:598` / `#bookedDeliveryBu:530` / `#schedule_delivery:1184` / `#haul_load` / `#settle_elevator:1292` / reputation call `:1662-1665`
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries` / `sell_spot:103`
- `src/farmbench/tools/registry/markets.ts#marketsToolEntries`; `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor`
- `src/farmbench/engine/elevator.ts#elevatorBuyerAlternatives:585` / `#destinationRealizedPriceCents:1148` / `#elevatorMoistureDisposition:362` / `#elevatorQueueThroughput:545` / `#inspectionDefectReveal:743` / `#buildSettlementTicket:871` / `#applyReputationTermsToSettlement:1184` / `#elevatorSettlementWithReputation:1198`
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:205` / `#gradeDiscountFromPriceCents`
- `src/farmbench/engine/markets.ts#sellSpotLot`; `src/farmbench/engine/lender.ts#lienSaleGuard:661`
- `src/farmbench/engine/market-system.ts#createMarketSystem` / `#applyDeliveryWindowMisses:743` / `#deliveryMissPenaltyCents:729`
- `src/farmbench/engine/reputation.ts#recordSaleReputation:245` / `#getReputationScore:152`
- `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks:405`
- `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`; `state/invariants.ts#assertStateInvariants`; `scoring.ts#computeNav/#scoreFarmRun`

## Method

Traced `TOOL_REGISTRY` → visibility/schema/availability → validation/normalization → `invokeTool` → handler → engine mutation → Night → observation → ledger/NAV → invariants by direct reads. Re-opened the exact symbol of each prior finding. Confirmed no public `rank_haul_destinations` registry entry and a live `applyReputationTermsToSettlement` caller.

## Evidence classes used

- **source-verified** for all current traces and finding statuses.
- **committed-artifact** for `lat.md/` docs and root `README.md`/`CHANGELOG.md`.
- **historical** for prior-audit claims retained only as leads.
- No **runtime-probed** evidence.

## Re-status of prior audit findings

- **V30-01 — FIXED:** reputation terms live at `logistics.ts:1662`; wrapper helper unused but non-material.
- **V30-02 — STILL OPEN (Low):** verified absence of a public ranking tool.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run; terminal ledger, inventory, NAV and persona profitability are not runtime-probed.
- No `bun test`, check chain, script or live provider was run.

## Caveat

Source snapshot only. Other agents may edit source in parallel; no source, test, config, catalog, golden artifact or `lat.md/` file was modified. A source-only audit cannot assert dispatcher success or persona profitability.
